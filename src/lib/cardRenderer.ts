import { DEMO_CARD_NOTICE, isDemoStudent } from '../types';
import JsBarcode from 'jsbarcode';
import JSZip from 'jszip';
import QRCode from 'qrcode';
import {
  AppSettings,
  CardTemplate,
  getStudentPhotoFilename,
  sanitizeFilenameId,
  Student,
} from '../types';
import { buildMagicardCsv } from './csv';
import { dataUrlToBlob, triggerBlobDownload } from './photoFolder';

// CR80 ISO/IEC 7810 ID-1 at 300 DPI: 85.6mm x 53.98mm -> 1012 x 638 px
export const CR80_WIDTH_PX = 1012;
export const CR80_HEIGHT_PX = 638;

export function getCardCodeValue(student: Student, template: CardTemplate): string {
  if (template.codeField === 'personalCode' && student.personalCode.trim()) {
    return student.personalCode.trim();
  }
  if (template.codeField === 'lockerNumber' && student.lockerNumber.trim()) {
    return student.lockerNumber.trim();
  }
  return student.id.trim() || '0000';
}

export async function generateQrDataUrl(value: string, size = 220): Promise<string> {
  return await QRCode.toDataURL(value || '0000', {
    width: size,
    margin: 1,
    color: {
      dark: '#0F172A',
      light: '#FFFFFF',
    },
    errorCorrectionLevel: 'M',
  });
}

export function generateBarcodeDataUrl(value: string): string {
  const canvas = document.createElement('canvas');
  const safeVal = (value || '0000').replace(/[^\x20-\x7E]/g, '') || '0000';
  try {
    JsBarcode(canvas, safeVal, {
      format: 'CODE128',
      displayValue: true,
      fontSize: 20,
      font: 'monospace',
      height: 68,
      width: 2.2,
      margin: 6,
      background: '#FFFFFF',
      lineColor: '#0F172A',
    });
    return canvas.toDataURL('image/png');
  } catch {
    return '';
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Kunde inte ladda bild för kortrendering'));
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function renderCr80CardToDataUrl(
  student: Student,
  template: CardTemplate,
  format: 'image/png' | 'image/jpeg' = 'image/png'
): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = CR80_WIDTH_PX;
  canvas.height = CR80_HEIGHT_PX;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas saknas');

  const isLightLayout = (template.cardStyle || 'neptuni_light') === 'neptuni_light';
  const primary = template.primaryColor || '#006837';
  const accent = template.accentColor || '#8BB8E8';

  // Full-bleed crisp white background (over-the-edge for Magicard Prima 4 retransfer)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, CR80_WIDTH_PX, CR80_HEIGHT_PX);

  // Light layout: wave motif + full-bleed left edge color rail
  if (isLightLayout) {
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(568, CR80_HEIGHT_PX);
    ctx.bezierCurveTo(674, 508, 840, 496, CR80_WIDTH_PX, 419);
    ctx.lineTo(CR80_WIDTH_PX, CR80_HEIGHT_PX);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = 0.08;
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(698, CR80_HEIGHT_PX);
    ctx.bezierCurveTo(798, 550, 904, 544, CR80_WIDTH_PX, 490);
    ctx.lineTo(CR80_WIDTH_PX, CR80_HEIGHT_PX);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Top header band
  const headerH = 148;
  if (isLightLayout) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, CR80_WIDTH_PX, headerH);
    // Two-tone accent stripe
    ctx.fillStyle = primary;
    ctx.fillRect(0, headerH, Math.round(CR80_WIDTH_PX * 0.75), 10);
    ctx.fillStyle = accent;
    ctx.fillRect(
      Math.round(CR80_WIDTH_PX * 0.75),
      headerH,
      CR80_WIDTH_PX - Math.round(CR80_WIDTH_PX * 0.75),
      10
    );
  } else {
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, CR80_WIDTH_PX, headerH);
    ctx.fillStyle = accent;
    ctx.fillRect(0, headerH, CR80_WIDTH_PX, 10);
  }

  // Optional school logo on the LEFT side beside school name
  const leftOffset = 48;
  let textStartX = leftOffset;
  if (template.logoDataUrl) {
    try {
      const logoImg = await loadImage(template.logoDataUrl);
      const maxLogoH = isLightLayout ? 112 : 98;
      const maxLogoW = isLightLayout ? 124 : 112;
      const ratio = Math.min(maxLogoW / logoImg.width, maxLogoH / logoImg.height);
      const lw = logoImg.width * ratio;
      const lh = logoImg.height * ratio;

      if (isLightLayout) {
        const ly = (headerH - lh) / 2;
        ctx.drawImage(logoImg, leftOffset, ly, lw, lh);
        textStartX = leftOffset + lw + 26;
      } else {
        const pad = 10;
        const boxW = lw + pad * 2;
        const boxH = lh + pad * 2;
        const boxY = (headerH - boxH) / 2;

        ctx.save();
        drawRoundedRectPath(ctx, leftOffset, boxY, boxW, boxH, 12);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.drawImage(logoImg, leftOffset + pad, boxY + pad, lw, lh);
        ctx.restore();

        textStartX = leftOffset + boxW + 26;
      }
    } catch {
      // Ignore logo load error
    }
  }

  const titleMaxWidth = CR80_WIDTH_PX - textStartX - 44;

  // School name & subtitle
  ctx.fillStyle = isLightLayout ? primary : '#FFFFFF';
  ctx.font = '800 39px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(template.schoolName || 'Skolkortet Demo', textStartX, 56, titleMaxWidth);

  ctx.fillStyle = isLightLayout ? '#64748B' : 'rgba(255,255,255,0.82)';
  ctx.font = '500 22px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(template.subtitle || 'Elevlegitimation', textStartX, 104, titleMaxWidth);

  // Portrait frame (3:4 ratio)
  const photoX = 48;
  const photoY = 196;
  const photoW = 246;
  const photoH = 328;

  ctx.save();
  drawRoundedRectPath(ctx, photoX, photoY, photoW, photoH, 14);
  ctx.clip();
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(photoX, photoY, photoW, photoH);

  if (student.photoDataUrl) {
    try {
      const portrait = await loadImage(student.photoDataUrl);
      drawCoverImage(ctx, portrait, photoX, photoY, photoW, photoH);
    } catch {
      // Fallback initials
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '700 72px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `${student.firstName.charAt(0)}${student.lastName.charAt(0)}`.toUpperCase(),
        photoX + photoW / 2,
        photoY + photoH / 2
      );
      ctx.textAlign = 'left';
    }
  } else {
    ctx.fillStyle = '#94A3B8';
    ctx.font = '700 76px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `${student.firstName.charAt(0)}${student.lastName.charAt(0)}`.toUpperCase() || 'EL',
      photoX + photoW / 2,
      photoY + photoH / 2
    );
    ctx.textAlign = 'left';
  }
  ctx.restore();

  // Subtle photo frame border
  ctx.strokeStyle = isLightLayout ? `${primary}55` : '#CBD5E1';
  ctx.lineWidth = 2;
  drawRoundedRectPath(ctx, photoX, photoY, photoW, photoH, 14);
  ctx.stroke();

  // Student Details Column
  const infoX = 334;
  const codeIsQr = template.codeType === 'qr';
  const infoMaxW = codeIsQr ? 440 : 620;

  ctx.fillStyle = isLightLayout ? primary : '#64748B';
  ctx.font = '700 18px "DM Sans", sans-serif';
  ctx.fillText(isDemoStudent(student) ? 'DEMO · EJ GILTIGT ID' : 'ELEV', infoX, 212);

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 44px "Plus Jakarta Sans", sans-serif';
  const fullName = `${student.firstName} ${student.lastName}`.trim() || 'Namn saknas';
  ctx.fillText(fullName, infoX, 256, infoMaxW);

  // Subtle divider line
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(infoX, 294);
  ctx.lineTo(infoX + infoMaxW, 294);
  ctx.stroke();

  // Metadata grid (2 columns)
  let rowY = 332;
  const col2X = infoX + 220;

  // Elev-ID
  ctx.fillStyle = '#64748B';
  ctx.font = '500 18px "DM Sans", sans-serif';
  ctx.fillText('Elev-ID', infoX, rowY);
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 28px "JetBrains Mono", monospace';
  ctx.fillText(student.id || '—', infoX, rowY + 34, 200);

  if (template.showClass) {
    ctx.fillStyle = '#64748B';
    ctx.font = '500 18px "DM Sans", sans-serif';
    ctx.fillText('Klass', col2X, rowY);
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(student.className || '—', col2X, rowY + 34, 210);
  }

  rowY += 86;

  if (template.showValidUntil) {
    ctx.fillStyle = '#64748B';
    ctx.font = '500 18px "DM Sans", sans-serif';
    ctx.fillText('Giltig t.o.m.', infoX, rowY);
    ctx.fillStyle = '#0F172A';
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText(student.validUntil || '—', infoX, rowY + 32, 200);
  }

  if (template.showLocker && student.lockerNumber) {
    ctx.fillStyle = '#64748B';
    ctx.font = '500 18px "DM Sans", sans-serif';
    ctx.fillText('Skåp', col2X, rowY);
    ctx.fillStyle = '#0F172A';
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText(student.lockerNumber, col2X, rowY + 32, 200);
  }

  // Code rendering (QR or Code 128 Barcode)
  const codeValue = getCardCodeValue(student, template);
  if (template.codeType === 'qr') {
    const qrDataUrl = await generateQrDataUrl(codeValue, 210);
    const qrImg = await loadImage(qrDataUrl);
    const qrSize = 176;
    const qrX = CR80_WIDTH_PX - 48 - qrSize;
    const qrY = 344;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(qrX - 6, qrY - 6, qrSize + 12, qrSize + 12);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.strokeRect(qrX - 6, qrY - 6, qrSize + 12, qrSize + 12);
    ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
  } else if (template.codeType === 'barcode') {
    const bcDataUrl = generateBarcodeDataUrl(codeValue);
    if (bcDataUrl) {
      const bcImg = await loadImage(bcDataUrl);
      const maxW = 460;
      const maxH = 88;
      const scale = Math.min(maxW / bcImg.width, maxH / bcImg.height);
      const bw = bcImg.width * scale;
      const bh = bcImg.height * scale;
      ctx.drawImage(bcImg, infoX, 464, bw, bh);
    }
  }

  // Footer strip
  ctx.fillStyle = isLightLayout ? '#F4F8F6' : '#F8FAFC';
  ctx.fillRect(0, CR80_HEIGHT_PX - 56, CR80_WIDTH_PX, 56);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, CR80_HEIGHT_PX - 56);
  ctx.lineTo(CR80_WIDTH_PX, CR80_HEIGHT_PX - 56);
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = '400 17px "DM Sans", sans-serif';
  ctx.fillText(
    isDemoStudent(student) ? DEMO_CARD_NOTICE : template.footerText || 'Personligt elevkort.',
    48,
    CR80_HEIGHT_PX - 28,
    CR80_WIDTH_PX - 96
  );

  return canvas.toDataURL(format, 0.96);
}

export async function exportMagicardPackageZip(
  students: Student[],
  template: CardTemplate,
  settings: AppSettings,
  include300DpiCards: boolean,
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  const zip = new JSZip();

  // 1. Magicard CSV with UTF-8 BOM
  const csvContent = buildMagicardCsv(
    students,
    settings.csvDelimiter,
    settings.magicardPhotoPrefix
  );
  zip.file('magicard_export.csv', csvContent);

  // 2. Readme guide in Swedish for Magicard Prima 4
  const readme = [
    'SKOLKORTET — EXPORTPAKET FÖR MAGICARD PRIMA 4',
    '==============================================',
    ...(students.some(isDemoStudent) ? ['OBS: Innehåller fiktivt demomaterial. Demopersoner och foton är påhittade; demokort är inte giltiga legitimationer.', ''] : []),
    `Exporterad: ${new Date().toLocaleString('sv-SE')}`,
    `Antal elever: ${students.length}`,
    '',
    'INNEHÅLL I PAKETET:',
    '1. magicard_export.csv  — Elevdata med kolumner för TrustID / CardExchange / CardPresso / AsureID.',
    '   Teckenkodning: UTF-8 med BOM (å, ä, ö stöds direkt i Windows).',
    `   Bildsökväg i CSV: ${settings.magicardPhotoPrefix}<ElevID>.jpg`,
    '2. foto/                — Elevbilder namngivna efter Elev-ID.',
    include300DpiCards
      ? '3. kort_300dpi/         — Färdigrenderade CR80-kort (85,6 x 54 mm, 300 DPI, kantlösa) för direktutskrift på Magicard Prima 4.'
      : '3. (300 DPI kortbilder ej inkluderade i denna export.)',
    '',
    'TIPS FÖR MAGICARD PRIMA 4:',
    '- Välj pappersformat CR80 (85,6 x 54 mm) i skrivardrivrutinen.',
    '- Prima 4 använder retransfer (over-the-edge), så marginaler ska vara 0 mm.',
  ].join('\r\n');
  zip.file('LAS_MIG_PRIMA4.txt', readme);

  // 3. Portrait photos folder
  const fotoDir = zip.folder('foto');
  const cardsDir = include300DpiCards ? zip.folder('kort_300dpi') : null;

  for (let i = 0; i < students.length; i++) {
    const s = students[i];
    if (s.photoDataUrl && fotoDir) {
      const blob = await dataUrlToBlob(s.photoDataUrl);
      fotoDir.file(getStudentPhotoFilename(s), blob);
    }
    if (include300DpiCards && cardsDir) {
      const cardDataUrl = await renderCr80CardToDataUrl(s, template, 'image/png');
      const cardBlob = await dataUrlToBlob(cardDataUrl);
      const safeName = `${sanitizeFilenameId(s.className)}_${sanitizeFilenameId(s.id)}_${sanitizeFilenameId(s.lastName)}.png`;
      cardsDir.file(safeName, cardBlob);
    }
    onProgress?.(i + 1, students.length);
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const stamp = new Date().toISOString().slice(0, 10);
  triggerBlobDownload(zipBlob, `magicard_prima4_export_${stamp}.zip`);
}
