export type ReceiptStatus = 'ej_kvitterad' | 'kvitterad';
export type ReceiptMethod = 'signatur' | 'foto';
export type CardCodeType = 'qr' | 'barcode' | 'none';
export type CardCodeField = 'id' | 'personalCode' | 'lockerNumber';
export type CardLayoutStyle = 'neptuni_light' | 'classic_band';
export type NavSection = 'registry' | 'photo' | 'cards' | 'lockers' | 'storage';

export type LockerLogAction = 'tilldelad' | 'uppdaterad' | 'kvitterad' | 'aterlamnad' | 'rensad';

export interface LockerLogEntry {
  timestamp: string;
  action: LockerLogAction;
  lockerNumber?: string;
  by: string;
  note?: string;
}

export interface DailyBackupRecord {
  date: string; // YYYY-MM-DD (unique key per calendar day)
  createdAt: string;
  createdBy: string;
  studentCount: number;
  photoCount: number;
  lockerCount: number;
  sizeBytes: number;
  payloadJson: string;
}

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  className: string;
  email: string;
  personalCode: string;
  validUntil: string;
  photoDataUrl?: string;
  photoThumbDataUrl?: string;
  photoFilename?: string;
  photoUpdatedAt?: string;
  cardPrintedAt?: string;
  lockerNumber: string;
  lockerPin: string;
  receiptStatus: ReceiptStatus;
  receiptMethod?: ReceiptMethod;
  receiptImageDataUrl?: string;
  receiptSignedAt?: string;
  receiptNote?: string;
  lockerUpdatedAt?: string;
  lockerUpdatedBy?: string;
  lockerReturnedAt?: string;
  lockerHistory?: LockerLogEntry[];
  createdAt: string;
  updatedAt: string;
  updatedBy?: string;
}

export interface CardTemplate {
  schoolName: string;
  subtitle: string;
  cardStyle: CardLayoutStyle;
  primaryColor: string;
  accentColor: string;
  logoDataUrl?: string;
  codeType: CardCodeType;
  codeField: CardCodeField;
  showClass: boolean;
  showValidUntil: boolean;
  showLocker: boolean;
  footerText: string;
  bleedPreview: boolean;
}

export interface AppSettings {
  magicardPhotoPrefix: string;
  csvDelimiter: ';' | ',';
  receiptTermsText: string;
  autoSyncFolder: boolean;
  operatorName: string;
  retentionDays: number;
}

export const DEFAULT_CARD_TEMPLATE: CardTemplate = {
  schoolName: 'Malmö Neptunigymnasium',
  subtitle: 'Läsår 2026/2027',
  cardStyle: 'neptuni_light',
  primaryColor: '#006837',
  accentColor: '#8BB8E8',
  logoDataUrl: '/assets/aistudio/images_dbc3b460.jpeg',
  codeType: 'qr',
  codeField: 'id',
  showClass: true,
  showValidUntil: true,
  showLocker: false,
  footerText: 'Malmö Neptunigymnasium · Citadellsvägen 7, 211 18 Malmö · Upphittat kort lämnas till expeditionen.',
  bleedPreview: true,
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  magicardPhotoPrefix: 'foto\\',
  csvDelimiter: ';',
  receiptTermsText:
    'Jag kvitterar härmed tilldelat elevskåp och personlig PIN-kod. Jag förbinder mig att inte lämna ut koden till obehöriga, att hålla skåpet i gott skick och att tömma skåpet vid läsårets slut.',
  autoSyncFolder: true,
  operatorName: 'Expedition',
  retentionDays: 100,
};

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export function sanitizeFilenameId(id: string): string {
  return id
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_') || 'elev';
}

export function getStudentPhotoFilename(student: Pick<Student, 'id' | 'photoFilename'>): string {
  return student.photoFilename || `${sanitizeFilenameId(student.id)}.jpg`;
}

export function getReceiptPhotoFilename(student: Pick<Student, 'id'>): string {
  return `kvittens_${sanitizeFilenameId(student.id)}.jpg`;
}

export function formatSvDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('sv-SE');
}

export function formatSvDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.toLocaleDateString('sv-SE')} ${d.toLocaleTimeString('sv-SE', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

export function generateRandomPin(length = 4): string {
  let pin = '';
  for (let i = 0; i < length; i++) {
    pin += Math.floor(Math.random() * 10).toString();
  }
  return pin;
}

function normalizeAsciiLetters(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase();
}

export function generateUtbStudentId(
  firstName: string,
  lastName: string,
  existingIds: string[] = []
): string {
  const f = normalizeAsciiLetters(firstName);
  const l = normalizeAsciiLetters(lastName);
  const firstInitial = f.charAt(0) || 'X';
  const lastFirst = l.charAt(0) || 'X';
  const lastEnd = l.length > 1 ? l.charAt(l.length - 1) : l.charAt(0) || 'X';

  const base = `UTB${firstInitial}${lastFirst}${lastEnd}`;
  const existingSet = new Set(existingIds.map((id) => id.toUpperCase()));
  if (!existingSet.has(base)) return base;

  // Try second character of last name before appending a digit
  if (l.length > 2) {
    const alt = `UTB${firstInitial}${lastFirst}${l.charAt(1)}`;
    if (!existingSet.has(alt)) return alt;
  }

  let n = 2;
  while (existingSet.has(`${base}${n}`)) {
    n++;
  }
  return `${base}${n}`;
}
