import { jsPDF } from 'jspdf';
import { CardTemplate, formatSvDate, formatSvDateTime, Student, isDemoStudent } from '../types';
import { renderCr80CardToDataUrl } from './cardRenderer';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [27, 54, 93];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export async function exportClassPhotoDirectoryPdf(
  students: Student[],
  heading: string,
  schoolName: string,
  primaryHex = '#006837'
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const [r, g, b] = hexToRgb(primaryHex);
  const pageW = 210;
  const pageH = 297;
  const marginX = 10;

  // 5x6 = 30 elever per A4 (standard), eller 5x7 = 35 elever om en hel klass är 31–35 elever
  const cols = 5;
  const rows = students.length > 30 && students.length <= 35 ? 7 : 6;
  const perPage = cols * rows;
  const gapX = 3.5;
  const gapY = rows === 7 ? 2.4 : 3.2;
  const headerH = 16;
  const startY = 20;
  const bottomLimit = pageH - 9;
  const cardW = (pageW - marginX * 2 - gapX * (cols - 1)) / cols;
  const cardH = (bottomLimit - startY - gapY * (rows - 1)) / rows;
  const totalPages = Math.max(1, Math.ceil(students.length / perPage));

  const imgH = rows === 7 ? 23.6 : 28.4;
  const imgW = imgH * 0.75; // 3:4 passfoto-proportioner

  for (let p = 0; p < totalPages; p++) {
    if (p > 0) doc.addPage();

    // Compact A4 Header
    doc.setFillColor(r, g, b);
    doc.rect(0, 0, pageW, headerH, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.text(students.some(isDemoStudent) ? 'Innehåller fiktiva demodata – ' + (schoolName || 'Skolkortet') : schoolName || 'Skolkortet', marginX, 7.2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`${heading}  ·  ${students.length} elever`, marginX, 12.6);

    doc.setFontSize(8);
    doc.text(
      `Utskriven ${new Date().toLocaleDateString('sv-SE')}  ·  Sida ${p + 1} av ${totalPages}`,
      pageW - marginX,
      12.6,
      { align: 'right' }
    );

    const slice = students.slice(p * perPage, (p + 1) * perPage);
    slice.forEach((student, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = marginX + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);

      // Subtle card border
      doc.setDrawColor(226, 232, 240);
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(x, y, cardW, cardH, 1.5, 1.5, 'FD');

      // Centered 3:4 portrait thumbnail
      const imgX = x + (cardW - imgW) / 2;
      const imgY = y + 2;

      if (student.photoDataUrl) {
        try {
          const fmt = student.photoDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
          doc.addImage(student.photoDataUrl, fmt, imgX, imgY, imgW, imgH, undefined, 'FAST');
          doc.setDrawColor(226, 232, 240);
          doc.rect(imgX, imgY, imgW, imgH, 'S');
        } catch {
          doc.setFillColor(241, 245, 249);
          doc.rect(imgX, imgY, imgW, imgH, 'F');
        }
      } else {
        doc.setFillColor(241, 245, 249);
        doc.rect(imgX, imgY, imgW, imgH, 'F');
        doc.setDrawColor(226, 232, 240);
        doc.rect(imgX, imgY, imgW, imgH, 'S');
        doc.setTextColor(148, 163, 184);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        const initials = `${student.firstName.charAt(0)}${student.lastName.charAt(0)}`.toUpperCase();
        doc.text(initials || '—', imgX + imgW / 2, imgY + imgH / 2 + 1.2, { align: 'center' });
      }

      // Centered Name + Compact Class/ID under photo
      const centerX = x + cardW / 2;
      const maxTextW = cardW - 2.6;
      const fullName = `${student.firstName} ${student.lastName}`.trim() || '—';

      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(rows === 7 ? 7 : 7.5);
      const nameLine = doc.splitTextToSize(fullName, maxTextW)[0] || fullName;
      doc.text(nameLine, centerX, imgY + imgH + (rows === 7 ? 3.8 : 4.4), { align: 'center' });

      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(rows === 7 ? 6 : 6.4);
      const subText = student.lockerNumber
        ? `${student.className || '—'} · ${student.id} · ${student.lockerNumber}`
        : `${student.className || '—'} · ${student.id}`;
      const subLine = doc.splitTextToSize(subText, maxTextW)[0] || subText;
      doc.text(subLine, centerX, imgY + imgH + (rows === 7 ? 7.2 : 8.2), { align: 'center' });
    });

    // Bottom page footer
    doc.setTextColor(148, 163, 184);
    doc.setFontSize(7.5);
    doc.text(
      `Skolkortet — Lärarutskrift (${perPage} elever/A4)`,
      marginX,
      pageH - 4.8
    );
  }

  const stamp = new Date().toISOString().slice(0, 10);
  doc.save(`klassfotokatalog_a4_${stamp}.pdf`);
}

export async function exportLockerReportPdf(
  students: Student[],
  heading: string,
  schoolName: string,
  includePins: boolean,
  primaryHex = '#1B365D'
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const [r, g, b] = hexToRgb(primaryHex);
  const marginX = 14;
  const pageW = 210;
  let y = 30;

  const drawHeader = (pageNum: number) => {
    doc.setFillColor(r, g, b);
    doc.rect(0, 0, pageW, 20, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(students.some(isDemoStudent) ? 'Innehåller fiktiva demodata – ' + (schoolName || 'Skolkortet') : schoolName || 'Skolkortet', marginX, 9.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(`${heading}  ·  ${students.length} elever`, marginX, 15.5);
    doc.setFontSize(8.5);
    doc.text(`Sida ${pageNum}  ·  ${new Date().toLocaleDateString('sv-SE')}`, pageW - marginX, 15.5, {
      align: 'right',
    });

    // Table column headers
    doc.setFillColor(241, 245, 249);
    doc.rect(marginX, 24, pageW - marginX * 2, 8, 'F');
    doc.setTextColor(51, 65, 85);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('Skåp', marginX + 2, 29.2);
    doc.text('Elev', marginX + 22, 29.2);
    doc.text('Klass', marginX + 74, 29.2);
    doc.text('PIN', marginX + 94, 29.2);
    doc.text('Status', marginX + 114, 29.2);
    doc.text('Kvitterad', marginX + 144, 29.2);
    doc.text('Signatur', marginX + 168, 29.2);
    y = 36;
  };

  let pageNum = 1;
  drawHeader(pageNum);

  for (const s of students) {
    if (y > 272) {
      doc.addPage();
      pageNum++;
      drawHeader(pageNum);
    }

    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, y + 9, pageW - marginX, y + 9);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(s.lockerNumber || '—', marginX + 2, y + 4.5);

    doc.setFont('helvetica', 'normal');
    doc.text(`${s.firstName} ${s.lastName}`.slice(0, 26), marginX + 22, y + 4.5);
    doc.text(s.className || '—', marginX + 74, y + 4.5);
    doc.text(includePins ? s.lockerPin || '—' : s.lockerPin ? '••••' : '—', marginX + 94, y + 4.5);

    if (s.receiptStatus === 'kvitterad') {
      doc.setTextColor(21, 128, 61);
      doc.text(s.receiptMethod === 'foto' ? 'Kvitterad (foto)' : 'Kvitterad', marginX + 114, y + 4.5);
    } else {
      doc.setTextColor(180, 83, 9);
      doc.text('Ej kvitterad', marginX + 114, y + 4.5);
    }

    doc.setTextColor(71, 85, 105);
    doc.setFontSize(8);
    doc.text(s.receiptSignedAt ? formatSvDate(s.receiptSignedAt) : '—', marginX + 144, y + 4.5);

    if (s.receiptImageDataUrl) {
      try {
        const fmt = s.receiptImageDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
        doc.addImage(s.receiptImageDataUrl, fmt, marginX + 166, y - 1, 15, 8.5, undefined, 'FAST');
      } catch {
        // Skip thumbnail error
      }
    }

    y += 11;
  }

  doc.save(`skaprapport_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export async function exportSingleReceiptPdf(
  student: Student,
  schoolName: string,
  termsText: string,
  primaryHex = '#1B365D'
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const [r, g, b] = hexToRgb(primaryHex);
  const marginX = 20;
  const pageW = 210;

  doc.setFillColor(r, g, b);
  doc.rect(0, 0, pageW, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(schoolName || 'Skolkortet', marginX, 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(isDemoStudent(student) ? 'FIKTIV DEMOKVITTENS – ej giltig kvittens' : 'Kvittens av elevskåp och PIN-kod', marginX, 21);

  let y = 44;

  // Student info box
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(marginX, y, pageW - marginX * 2, 42, 2, 2, 'FD');

  doc.setTextColor(100, 116, 139);
  doc.setFontSize(8.5);
  doc.text('ELEV', marginX + 6, y + 8);
  doc.text('KLASS', marginX + 90, y + 8);
  doc.text('ELEV-ID', marginX + 130, y + 8);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`${student.firstName} ${student.lastName}`, marginX + 6, y + 15);
  doc.text(student.className || '—', marginX + 90, y + 15);
  doc.text(student.id, marginX + 130, y + 15);

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('TILLDELAT SKÅPNUMMER', marginX + 6, y + 27);
  doc.text('KVITTERINGSFORM', marginX + 90, y + 27);
  doc.text('DATUM & TID', marginX + 130, y + 27);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(student.lockerNumber || '—', marginX + 6, y + 34);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(
    student.receiptMethod === 'foto' ? 'Fotograferad papperskvittens' : 'Digital skärmsignatur',
    marginX + 90,
    y + 34
  );
  doc.text(formatSvDateTime(student.receiptSignedAt), marginX + 130, y + 34);

  y += 54;

  // Terms
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Villkor för nyttjande av elevskåp', marginX, y);
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  const wrappedTerms = doc.splitTextToSize(termsText, pageW - marginX * 2);
  doc.text(wrappedTerms, marginX, y);
  y += wrappedTerms.length * 5.5 + 10;

  if (student.receiptNote) {
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(71, 85, 105);
    doc.text(`Anteckning: ${student.receiptNote}`, marginX, y);
    y += 10;
  }

  // Signature / Photo proof box
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10.5);
  doc.text(
    student.receiptMethod === 'foto' ? 'Fotograferad kvittens' : 'Elevens namnteckning',
    marginX,
    y
  );
  y += 5;

  const boxH = student.receiptMethod === 'foto' ? 95 : 55;
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(marginX, y, pageW - marginX * 2, boxH, 2, 2, 'FD');

  if (student.receiptImageDataUrl) {
    try {
      const fmt = student.receiptImageDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
      const innerW = student.receiptMethod === 'foto' ? 120 : 130;
      const innerH = boxH - 10;
      const imgX = marginX + (pageW - marginX * 2 - innerW) / 2;
      doc.addImage(student.receiptImageDataUrl, fmt, imgX, y + 5, innerW, innerH, undefined, 'FAST');
    } catch {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(148, 163, 184);
      doc.text('Kunde inte bädda in kvittensbild.', marginX + 8, y + 16);
    }
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text('Ingen signatur registrerad.', marginX + 8, y + 16);
  }

  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(
    'Genererad lokalt av Skolkortet — PIN-kod utelämnas av säkerhetsskäl i arkivkopia.',
    marginX,
    284
  );

  doc.save(`kvittens_${student.id}_${student.lockerNumber || 'skap'}.pdf`);
}

export async function exportIdCardsPdf(
  students: Student[],
  template: CardTemplate,
  mode: 'cr80' | 'a4',
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  if (students.length === 0) return;

  if (mode === 'cr80') {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: [85.6, 54],
    });

    for (let i = 0; i < students.length; i++) {
      if (i > 0) doc.addPage([85.6, 54], 'landscape');
      const cardDataUrl = await renderCr80CardToDataUrl(students[i], template, 'image/png');
      doc.addImage(cardDataUrl, 'PNG', 0, 0, 85.6, 54, undefined, 'FAST');
      onProgress?.(i + 1, students.length);
    }

    doc.save(`idkort_cr80_prima4_${new Date().toISOString().slice(0, 10)}.pdf`);
    return;
  }

  // A4 proofing sheet: 2 columns x 4 rows = 8 CR80 cards per sheet with crop marks
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const cardW = 85.6;
  const cardH = 54;
  const gapX = 10;
  const gapY = 10;
  const marginX = (210 - (cardW * 2 + gapX)) / 2;
  const marginY = (297 - (cardH * 4 + gapY * 3)) / 2;

  for (let i = 0; i < students.length; i++) {
    const pos = i % 8;
    if (i > 0 && pos === 0) doc.addPage();
    const col = pos % 2;
    const row = Math.floor(pos / 2);
    const x = marginX + col * (cardW + gapX);
    const y = marginY + row * (cardH + gapY);

    const cardDataUrl = await renderCr80CardToDataUrl(students[i], template, 'image/png');
    doc.addImage(cardDataUrl, 'PNG', x, y, cardW, cardH, undefined, 'FAST');

    // Subtle crop marks
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.2);
    const mark = 3;
    // Top-left
    doc.line(x - mark, y, x - 0.8, y);
    doc.line(x, y - mark, x, y - 0.8);
    // Top-right
    doc.line(x + cardW + 0.8, y, x + cardW + mark, y);
    doc.line(x + cardW, y - mark, x + cardW, y - 0.8);
    // Bottom-left
    doc.line(x - mark, y + cardH, x - 0.8, y + cardH);
    doc.line(x, y + cardH + 0.8, x, y + cardH + mark);
    // Bottom-right
    doc.line(x + cardW + 0.8, y + cardH, x + cardW + mark, y + cardH);
    doc.line(x + cardW, y + cardH + 0.8, x + cardW, y + cardH + mark);

    onProgress?.(i + 1, students.length);
  }

  doc.save(`idkort_a4_ark_${new Date().toISOString().slice(0, 10)}.pdf`);
}

/**
 * Generates an exact millimeter-scaled print calibration / scale-check PDF
 * for verifying browser/driver 100% scale and 0 mm margins before batch printing.
 */
export function exportPrintCalibrationPdf(mode: 'cr80' | 'a4', schoolName: string): void {
  const stamp = new Date().toISOString().slice(0, 10);

  if (mode === 'cr80') {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: [85.6, 54],
    });

    // Exact outer CR80 boundary (85.6 x 54 mm)
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.25);
    doc.rect(0.2, 0.2, 85.2, 53.6, 'S');

    // 2 mm Magicard Prima 4 safe-zone border
    doc.setDrawColor(0, 104, 55);
    doc.setLineWidth(0.2);
    doc.setLineDashPattern([1.5, 1], 0);
    doc.rect(2, 2, 81.6, 50, 'S');
    doc.setLineDashPattern([], 0);

    // Center crosshair
    const cx = 42.8;
    const cy = 27;
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.15);
    doc.line(cx - 5, cy, cx + 5, cy);
    doc.line(cx, cy - 5, cx, cy + 5);

    // Corner alignment ticks (2 mm inset)
    doc.setDrawColor(27, 54, 93);
    doc.setLineWidth(0.3);
    const corners: [number, number, number, number][] = [
      [2, 2, 1, 1],
      [83.6, 2, -1, 1],
      [2, 52, 1, -1],
      [83.6, 52, -1, -1],
    ];
    corners.forEach(([x, y, dx, dy]) => {
      doc.line(x, y, x + dx * 4, y);
      doc.line(x, y, x, y + dy * 4);
    });

    // Header text
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('KALIBRERINGSKORT · CR80 (85,6 × 54 mm)', 6, 9);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`${schoolName || 'Skolkortet'} · Magicard Prima 4 · ${stamp}`, 6, 13.5);

    // 50 mm horizontal scale verification bar
    const barX = 17.8;
    const barY = 21;
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.3);
    doc.line(barX, barY, barX + 50, barY);
    for (let mm = 0; mm <= 50; mm += 5) {
      const tickH = mm % 10 === 0 ? 2.4 : 1.3;
      doc.line(barX + mm, barY - tickH, barX + mm, barY + tickH);
    }
    doc.setFontSize(6);
    doc.setTextColor(15, 23, 42);
    doc.text('0', barX, barY + 5, { align: 'center' });
    doc.text('25 mm', barX + 25, barY + 5, { align: 'center' });
    doc.text('50 mm', barX + 50, barY + 5, { align: 'center' });

    // 20 mm vertical scale verification bar on left
    const vX = 8;
    const vY = 20;
    doc.line(vX, vY, vX, vY + 20);
    for (let mm = 0; mm <= 20; mm += 5) {
      const tickW = mm % 10 === 0 ? 1.8 : 1;
      doc.line(vX - tickW, vY + mm, vX + tickW, vY + mm);
    }
    doc.setFontSize(5.5);
    doc.text('20 mm', vX, vY + 23.5, { align: 'center' });

    // Verification checklist
    doc.setFontSize(6.2);
    doc.setTextColor(51, 65, 85);
    doc.text('Skala: 100 % (Faktisk storlek) · Marginaler: 0 mm (Inga)', 42.8, 39.5, {
      align: 'center',
    });
    doc.text('Streckad grön ram = 2 mm säkerhetszon. Kontrollmät 50 mm-linjalen.', 42.8, 43.5, {
      align: 'center',
    });
    doc.text('Bakgrundsgrafik: På · Liggande orientering (85,6 × 54 mm)', 42.8, 47.5, {
      align: 'center',
    });

    doc.save(`kalibrering_cr80_prima4_${stamp}.pdf`);
    return;
  }

  // A4 Calibration & Scale-Check Sheet
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = 210;
  const pageH = 297;

  // 10 mm A4 printable margin check frame
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.25);
  doc.setLineDashPattern([2, 1.5], 0);
  doc.rect(10, 10, pageW - 20, pageH - 20, 'S');
  doc.setLineDashPattern([], 0);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Utskriftskalibrering & Skalkontroll (A4 + CR80)', 18, 24);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${schoolName || 'Skolkortet'} · Genererad ${stamp} · Kontrollera 100 % skala innan batchutskrift`,
    18,
    31
  );

  // 100 mm Horizontal Ruler
  const rX = 18;
  const rY = 50;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.35);
  doc.line(rX, rY, rX + 100, rY);
  for (let mm = 0; mm <= 100; mm += 5) {
    const tickH = mm % 10 === 0 ? 4 : 2.2;
    doc.line(rX + mm, rY - tickH, rX + mm, rY + tickH);
    if (mm % 20 === 0) {
      doc.setFontSize(7.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`${mm}`, rX + mm, rY + 8, { align: 'center' });
    }
  }
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text('Horisontell kontrollinjal: ska mäta exakt 100 mm (10,0 cm)', rX, rY - 7);

  // 50 mm Vertical Ruler
  const vrX = 148;
  const vrY = 46;
  doc.line(vrX, vrY, vrX, vrY + 50);
  for (let mm = 0; mm <= 50; mm += 5) {
    const tickW = mm % 10 === 0 ? 3.5 : 2;
    doc.line(vrX - tickW, vrY + mm, vrX + tickW, vrY + mm);
    if (mm % 10 === 0) {
      doc.setFontSize(7.5);
      doc.text(`${mm} mm`, vrX + 6, vrY + mm + 1);
    }
  }
  doc.setFontSize(8.5);
  doc.text('Vertikal 50 mm-linjal', vrX - 6, vrY - 4);

  // Actual-Size CR80 Test Box (85.6 x 54 mm) with crop marks
  const boxX = 18;
  const boxY = 82;
  const cardW = 85.6;
  const cardH = 54;
  doc.setDrawColor(27, 54, 93);
  doc.setLineWidth(0.35);
  doc.rect(boxX, boxY, cardW, cardH, 'S');
  doc.setDrawColor(0, 104, 55);
  doc.setLineWidth(0.2);
  doc.setLineDashPattern([1.5, 1], 0);
  doc.rect(boxX + 2, boxY + 2, cardW - 4, cardH - 4, 'S');
  doc.setLineDashPattern([], 0);

  // Crop marks around CR80 test box
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.25);
  const m = 4;
  doc.line(boxX - m, boxY, boxX - 1, boxY);
  doc.line(boxX, boxY - m, boxX, boxY - 1);
  doc.line(boxX + cardW + 1, boxY, boxX + cardW + m, boxY);
  doc.line(boxX + cardW, boxY - m, boxX + cardW, boxY - 1);
  doc.line(boxX - m, boxY + cardH, boxX - 1, boxY + cardH);
  doc.line(boxX, boxY + cardH + 1, boxX, boxY + cardH + m);
  doc.line(boxX + cardW + 1, boxY + cardH, boxX + cardW + m, boxY + cardH);
  doc.line(boxX + cardW, boxY + cardH + 1, boxX + cardW, boxY + cardH + m);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('CR80-referensram: 85,6 × 54,0 mm', boxX + cardW / 2, boxY + 24, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Lägg ett fysiskt plastkort över rutan för snabb kontroll', boxX + cardW / 2, boxY + 31, {
    align: 'center',
  });
  doc.text('Grön streckad ram = 2 mm säkerhetszon', boxX + cardW / 2, boxY + 37, {
    align: 'center',
  });

  // Checklist Box
  const listY = 154;
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(18, listY, pageW - 36, 48, 2, 2, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Checklista före utskrift', 24, listY + 10);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  const items = [
    '1. Skriv ut med Skala: 100 % / Faktisk storlek (stäng av "Anpassa till sida").',
    '2. För Magicard Prima 4 direktutskrift: välj papper CR80 (85,6 × 54 mm), marginaler 0 mm och Bakgrundsgrafik: På.',
    '3. För A4-klassfotokataloger: kontrollera att den streckade yttre 10 mm-ramen syns helt på alla fyra sidor.',
    '4. Kontrollmät 100 mm-linjalen ovan — avvikelse > 1 mm innebär att webbläsaren eller drivrutinen skalar om sidan.',
  ];
  items.forEach((line, i) => {
    doc.text(line, 24, listY + 19 + i * 7);
  });

  doc.save(`kalibrering_a4_${stamp}.pdf`);
}
