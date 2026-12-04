export type ReceiptStatus = 'ej_kvitterad' | 'kvitterad';
export type ReceiptMethod = 'signatur' | 'foto';
export type CardCodeType = 'qr' | 'barcode' | 'none';
export type CardCodeField = 'id' | 'personalCode' | 'lockerNumber';
export type NavSection = 'registry' | 'photo' | 'cards' | 'lockers' | 'storage';

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  className: string;
  email: string;
  personalCode: string;
  validUntil: string;
  photoDataUrl?: string;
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
  createdAt: string;
  updatedAt: string;
}

export interface CardTemplate {
  schoolName: string;
  subtitle: string;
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
}

export const DEFAULT_CARD_TEMPLATE: CardTemplate = {
  schoolName: 'Neptunigymnasium',
  subtitle: 'Elevlegitimation · Läsår 2026/2027',
  primaryColor: '#1B365D',
  accentColor: '#3B6BA5',
  logoDataUrl: '/assets/aistudio/images_dbc3b460.jpeg',
  codeType: 'qr',
  codeField: 'id',
  showClass: true,
  showValidUntil: true,
  showLocker: false,
  footerText: 'Kortet är personligt och tillhör skolan. Upphittat kort lämnas till expeditionen.',
  bleedPreview: true,
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  magicardPhotoPrefix: 'foto\\',
  csvDelimiter: ';',
  receiptTermsText:
    'Jag kvitterar härmed tilldelat elevskåp och personlig PIN-kod. Jag förbinder mig att inte lämna ut koden till obehöriga, att hålla skåpet i gott skick och att tömma skåpet vid läsårets slut.',
  autoSyncFolder: true,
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
