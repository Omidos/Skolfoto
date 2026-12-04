import { jsPDF } from 'jspdf';
import { CardTemplate, formatSvDate, formatSvDateTime, Student } from '../types';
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
    doc.text(schoolName || 'Skolkortet', marginX, 7.2);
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
    doc.text(schoolName || 'Skolkortet', marginX, 9.5);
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
  doc.text('Kvittens av elevskåp och PIN-kod', marginX, 21);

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
