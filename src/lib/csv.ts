import { getStudentPhotoFilename, Student } from '../types';
import { triggerBlobDownload } from './photoFolder';

export interface ParsedCsv {
  headers: string[];
  rows: string[][];
  delimiter: ';' | ',';
}

export type StudentCsvField =
  | 'ignore'
  | 'id'
  | 'firstName'
  | 'lastName'
  | 'fullName'
  | 'className'
  | 'email'
  | 'personalCode'
  | 'validUntil'
  | 'lockerNumber'
  | 'lockerPin';

export async function readCsvFileWithSwedishEncoding(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const utf8Text = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
  // If replacement character appears, file is likely Windows-1252 / ISO-8859-1 from Swedish Excel
  if (utf8Text.includes('\uFFFD')) {
    return new TextDecoder('windows-1252').decode(buffer);
  }
  return utf8Text.replace(/^\uFEFF/, '');
}

export function detectDelimiter(sampleText: string): ';' | ',' {
  const firstLine = sampleText.split(/\r?\n/).find((line) => line.trim().length > 0) ?? '';
  const semicolons = (firstLine.match(/;/g) || []).length;
  const commas = (firstLine.match(/,/g) || []).length;
  return semicolons >= commas ? ';' : ',';
}

export function parseCsvText(rawText: string, explicitDelimiter?: ';' | ','): ParsedCsv {
  const text = rawText.replace(/^\uFEFF/, '').trim();
  const delimiter = explicitDelimiter ?? detectDelimiter(text);
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentVal = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentVal += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentVal += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        currentRow.push(currentVal.trim());
        currentVal = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentVal.trim());
        rows.push(currentRow);
        currentRow = [];
        currentVal = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentVal.trim());
        rows.push(currentRow);
        currentRow = [];
        currentVal = '';
      } else {
        currentVal += ch;
      }
    }
  }

  if (currentVal.length > 0 || currentRow.length > 0) {
    currentRow.push(currentVal.trim());
    rows.push(currentRow);
  }

  const nonEmptyRows = rows.filter((r) => r.some((cell) => cell.length > 0));
  if (nonEmptyRows.length === 0) {
    return { headers: [], rows: [], delimiter };
  }

  const headers = nonEmptyRows[0];
  const dataRows = nonEmptyRows.slice(1);
  return { headers, rows: dataRows, delimiter };
}

export function guessColumnMapping(headers: string[]): StudentCsvField[] {
  return headers.map((raw) => {
    const h = raw.toLowerCase().replace(/[^a-zåäö0-9]/g, '');
    if (['elevid', 'id', 'studentid', 'nummer', 'elevnr', 'kortnummer'].includes(h)) return 'id';
    if (['förnamn', 'fornamn', 'firstname', 'givenname'].includes(h)) return 'firstName';
    if (['efternamn', 'lastname', 'surname', 'familyname'].includes(h)) return 'lastName';
    if (['namn', 'elevnamn', 'fullname', 'name', 'elev'].includes(h)) return 'fullName';
    if (['klass', 'class', 'classname', 'grupp', 'program', 'mentor'].includes(h)) return 'className';
    if (['epost', 'email', 'mail', 'mejl'].includes(h)) return 'email';
    if (['personnummer', 'pnr', 'personkod', 'personalcode', 'födelsedatum'].includes(h))
      return 'personalCode';
    if (['giltig', 'giltigtom', 'validuntil', 'utgångsdatum', 'expiry'].includes(h))
      return 'validUntil';
    if (['skåp', 'skap', 'skåpnummer', 'skapnummer', 'locker', 'lockernumber'].includes(h))
      return 'lockerNumber';
    if (['pin', 'pinkod', 'kod', 'skåpkod', 'lockerpin'].includes(h)) return 'lockerPin';
    return 'ignore';
  });
}

function escapeCsvCell(value: string, delimiter: ';' | ','): string {
  if (value.includes(delimiter) || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildMagicardCsv(
  students: Student[],
  delimiter: ';' | ',',
  photoPrefix: string
): string {
  const headers = [
    'ElevID',
    'Fornamn',
    'Efternamn',
    'FullstandigtNamn',
    'Klass',
    'GiltigTom',
    'Skapnummer',
    'Personkod',
    'FotoFilnamn',
    'FotoSokvag',
  ];

  const lines: string[] = [headers.join(delimiter)];
  for (const s of students) {
    const filename = s.photoDataUrl ? getStudentPhotoFilename(s) : '';
    const fullPath = filename ? `${photoPrefix}${filename}` : '';
    const row = [
      s.id,
      s.firstName,
      s.lastName,
      `${s.firstName} ${s.lastName}`.trim(),
      s.className,
      s.validUntil || '',
      s.lockerNumber || '',
      s.personalCode || '',
      filename,
      fullPath,
    ].map((cell) => escapeCsvCell(cell, delimiter));
    lines.push(row.join(delimiter));
  }

  // UTF-8 BOM for Swedish characters in Excel & Windows Magicard software
  return '\uFEFF' + lines.join('\r\n');
}

export function downloadSampleCsvTemplate(): void {
  const csv =
    '\uFEFF' +
    [
      'ElevID;Förnamn;Efternamn;Klass;E-post;Personkod;Giltig t.o.m.;Skåpnummer;PIN-kod',
      'UTBMLT;Maja;Lindqvist;NA24A;maja.lindqvist@example.invalid;DEMO-01;2027-06-15;A-101;4829',
      'UTBOBM;Oscar;Bergström;NA24A;oscar.bergstrom@example.invalid;DEMO-02;2027-06-15;A-102;7315',
      'UTBNSG;Nora;Sjöberg;TE24B;nora.sjoberg@example.invalid;DEMO-03;2027-06-15;B-204;2940',
    ].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  triggerBlobDownload(blob, 'elevregister_fiktiv_demomall.csv');
}

export function downloadStudentsCsv(students: Student[], delimiter: ';' | ',' = ';'): void {
  const headers = [
    'ElevID',
    'Förnamn',
    'Efternamn',
    'Klass',
    'E-post',
    'Personkod',
    'Giltig t.o.m.',
    'Skåpnummer',
    'PIN-kod',
    'Kvittensstatus',
    'Kvitterad datum',
    'Foto',
  ];
  const lines = [headers.join(delimiter)];
  for (const s of students) {
    const row = [
      s.id,
      s.firstName,
      s.lastName,
      s.className,
      s.email,
      s.personalCode,
      s.validUntil,
      s.lockerNumber,
      s.lockerPin,
      s.receiptStatus === 'kvitterad' ? 'Kvitterad' : 'Ej kvitterad',
      s.receiptSignedAt ? s.receiptSignedAt.slice(0, 10) : '',
      s.photoDataUrl ? getStudentPhotoFilename(s) : '',
    ].map((c) => escapeCsvCell(c || '', delimiter));
    lines.push(row.join(delimiter));
  }
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  triggerBlobDownload(blob, `elevregister_${new Date().toISOString().slice(0, 10)}.csv`);
}
