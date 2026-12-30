import {
  AppSettings,
  CardTemplate,
  DailyBackupRecord,
  DEFAULT_APP_SETTINGS,
  DEFAULT_CARD_TEMPLATE,
  Student,
} from '../types';

const DB_NAME = 'skolkortet-local-db';
const DB_VERSION = 2;
const STORE_STUDENTS = 'students';
const STORE_SETTINGS = 'settings';
const STORE_HANDLES = 'handles';
const STORE_DAILY_BACKUPS = 'dailyBackups';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_STUDENTS)) {
        const studentStore = db.createObjectStore(STORE_STUDENTS, { keyPath: 'id' });
        studentStore.createIndex('className', 'className', { unique: false });
        studentStore.createIndex('lastName', 'lastName', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_HANDLES)) {
        db.createObjectStore(STORE_HANDLES, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_DAILY_BACKUPS)) {
        db.createObjectStore(STORE_DAILY_BACKUPS, { keyPath: 'date' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Kunde inte öppna IndexedDB'));
  });
  return dbPromise;
}

function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB-fel'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB-transaktionsfel'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB-transaktion avbruten'));
  });
}

export async function getAllStudents(): Promise<Student[]> {
  const db = await openDb();
  const tx = db.transaction(STORE_STUDENTS, 'readonly');
  const store = tx.objectStore(STORE_STUDENTS);
  const items = await reqToPromise(store.getAll() as IDBRequest<Student[]>);
  return items.sort((a, b) => {
    const cls = a.className.localeCompare(b.className, 'sv');
    if (cls !== 0) return cls;
    const ln = a.lastName.localeCompare(b.lastName, 'sv');
    if (ln !== 0) return ln;
    return a.firstName.localeCompare(b.firstName, 'sv');
  });
}

export async function getStudentById(id: string): Promise<Student | undefined> {
  const db = await openDb();
  const tx = db.transaction(STORE_STUDENTS, 'readonly');
  return reqToPromise(
    tx.objectStore(STORE_STUDENTS).get(id) as IDBRequest<Student | undefined>
  );
}

export async function putStudent(student: Student): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_STUDENTS, 'readwrite');
  tx.objectStore(STORE_STUDENTS).put(student);
  await txDone(tx);
}

export async function putStudentsBatch(students: Student[]): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_STUDENTS, 'readwrite');
  const store = tx.objectStore(STORE_STUDENTS);
  for (const s of students) {
    store.put(s);
  }
  await txDone(tx);
}

export async function deleteStudent(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_STUDENTS, 'readwrite');
  tx.objectStore(STORE_STUDENTS).delete(id);
  await txDone(tx);
}

export async function clearAllStudents(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_STUDENTS, 'readwrite');
  tx.objectStore(STORE_STUDENTS).clear();
  await txDone(tx);
}

export async function getCardTemplate(): Promise<CardTemplate> {
  const db = await openDb();
  const tx = db.transaction(STORE_SETTINGS, 'readonly');
  const record = await reqToPromise(
    tx.objectStore(STORE_SETTINGS).get('cardTemplate') as IDBRequest<
      { key: string; value: CardTemplate } | undefined
    >
  );
  return record ? { ...DEFAULT_CARD_TEMPLATE, ...record.value } : DEFAULT_CARD_TEMPLATE;
}

export async function saveCardTemplate(template: CardTemplate): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_SETTINGS, 'readwrite');
  tx.objectStore(STORE_SETTINGS).put({ key: 'cardTemplate', value: template });
  await txDone(tx);
}

export async function getAppSettings(): Promise<AppSettings> {
  const db = await openDb();
  const tx = db.transaction(STORE_SETTINGS, 'readonly');
  const record = await reqToPromise(
    tx.objectStore(STORE_SETTINGS).get('appSettings') as IDBRequest<
      { key: string; value: AppSettings } | undefined
    >
  );
  return record ? { ...DEFAULT_APP_SETTINGS, ...record.value } : DEFAULT_APP_SETTINGS;
}

export async function saveAppSettings(settings: AppSettings): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_SETTINGS, 'readwrite');
  tx.objectStore(STORE_SETTINGS).put({ key: 'appSettings', value: settings });
  await txDone(tx);
}

// Legacy setting-key strings are retained for existing IndexedDB installations.
export async function hasSeededInitialDemo(): Promise<boolean> {
  const db = await openDb();
  const tx = db.transaction(STORE_SETTINGS, 'readonly');
  const record = await reqToPromise(
    tx.objectStore(STORE_SETTINGS).get('neptuniSeededV2') as IDBRequest<
      { key: string; value: boolean } | undefined
    >
  );
  return Boolean(record?.value);
}

export async function markSeededInitialDemo(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_SETTINGS, 'readwrite');
  tx.objectStore(STORE_SETTINGS).put({ key: 'neptuniSeededV2', value: true });
  await txDone(tx);
}

export async function hasAppliedInitialCardDesign(): Promise<boolean> {
  const db = await openDb();
  const tx = db.transaction(STORE_SETTINGS, 'readonly');
  const record = await reqToPromise(
    tx.objectStore(STORE_SETTINGS).get('neptuniCardDesignV3') as IDBRequest<
      { key: string; value: boolean } | undefined
    >
  );
  return Boolean(record?.value);
}

export async function markAppliedInitialCardDesign(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_SETTINGS, 'readwrite');
  tx.objectStore(STORE_SETTINGS).put({ key: 'neptuniCardDesignV3', value: true });
  await txDone(tx);
}

export async function hasMigratedUtbIds(): Promise<boolean> {
  const db = await openDb();
  const tx = db.transaction(STORE_SETTINGS, 'readonly');
  const record = await reqToPromise(
    tx.objectStore(STORE_SETTINGS).get('neptuniUtbIdsV4') as IDBRequest<
      { key: string; value: boolean } | undefined
    >
  );
  return Boolean(record?.value);
}

export async function markMigratedUtbIds(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_SETTINGS, 'readwrite');
  tx.objectStore(STORE_SETTINGS).put({ key: 'neptuniUtbIdsV4', value: true });
  await txDone(tx);
}

export async function hasSeededFortyStudents(): Promise<boolean> {
  const db = await openDb();
  const tx = db.transaction(STORE_SETTINGS, 'readonly');
  const record = await reqToPromise(
    tx.objectStore(STORE_SETTINGS).get('neptuniFortyStudentsV6') as IDBRequest<
      { key: string; value: boolean } | undefined
    >
  );
  return Boolean(record?.value);
}

export async function markSeededFortyStudents(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_SETTINGS, 'readwrite');
  tx.objectStore(STORE_SETTINGS).put({ key: 'neptuniFortyStudentsV6', value: true });
  await txDone(tx);
}

export async function saveDirectoryHandle(handle: FileSystemDirectoryHandle): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_HANDLES, 'readwrite');
  tx.objectStore(STORE_HANDLES).put({ key: 'fotoDir', handle });
  await txDone(tx);
}

export async function getSavedDirectoryHandle(): Promise<FileSystemDirectoryHandle | null> {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_HANDLES, 'readonly');
    const record = await reqToPromise(
      tx.objectStore(STORE_HANDLES).get('fotoDir') as IDBRequest<
        { key: string; handle: FileSystemDirectoryHandle } | undefined
      >
    );
    return record?.handle ?? null;
  } catch {
    return null;
  }
}

export async function clearDirectoryHandle(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_HANDLES, 'readwrite');
  tx.objectStore(STORE_HANDLES).delete('fotoDir');
  await txDone(tx);
}

export interface StorageStats {
  usageBytes: number;
  quotaBytes: number;
  estimatedDbBytes: number;
}

export async function getStorageStats(students: Student[]): Promise<StorageStats> {
  const serialized = JSON.stringify(students);
  const estimatedDbBytes = new Blob([serialized]).size;
  if (navigator.storage && navigator.storage.estimate) {
    try {
      const est = await navigator.storage.estimate();
      return {
        usageBytes: est.usage ?? estimatedDbBytes,
        quotaBytes: est.quota ?? 0,
        estimatedDbBytes,
      };
    } catch {
      // Fallback below
    }
  }
  return {
    usageBytes: estimatedDbBytes,
    quotaBytes: 0,
    estimatedDbBytes,
  };
}

export interface FullBackupPayload {
  version: number;
  exportedAt: string;
  students: Student[];
  cardTemplate: CardTemplate;
  appSettings: AppSettings;
}

export async function exportFullBackupJson(): Promise<string> {
  const [students, cardTemplate, appSettings] = await Promise.all([
    getAllStudents(),
    getCardTemplate(),
    getAppSettings(),
  ]);
  const payload: FullBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    students,
    cardTemplate,
    appSettings,
  };
  return JSON.stringify(payload, null, 2);
}

export async function importFullBackupJson(jsonText: string): Promise<{
  studentsCount: number;
}> {
  const parsed = JSON.parse(jsonText) as Partial<FullBackupPayload>;
  if (!Array.isArray(parsed.students)) {
    throw new Error('Filen saknar giltig elevlista.');
  }
  await clearAllStudents();
  await putStudentsBatch(parsed.students);
  if (parsed.cardTemplate) {
    await saveCardTemplate({ ...DEFAULT_CARD_TEMPLATE, ...parsed.cardTemplate });
  }
  if (parsed.appSettings) {
    await saveAppSettings({ ...DEFAULT_APP_SETTINGS, ...parsed.appSettings });
  }
  return { studentsCount: parsed.students.length };
}

// ============================================================================
// Automatic Daily Backups (YYYY-MM-DD) with 100-Day Retention
// ============================================================================

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getCutoffDateKey(retentionDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() - Math.max(1, retentionDays));
  return getLocalDateKey(d);
}

export async function listDailyBackups(): Promise<DailyBackupRecord[]> {
  const db = await openDb();
  const tx = db.transaction(STORE_DAILY_BACKUPS, 'readonly');
  const items = await reqToPromise(
    tx.objectStore(STORE_DAILY_BACKUPS).getAll() as IDBRequest<DailyBackupRecord[]>
  );
  return items.sort((a, b) => b.date.localeCompare(a.date));
}

export async function deleteDailyBackup(date: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_DAILY_BACKUPS, 'readwrite');
  tx.objectStore(STORE_DAILY_BACKUPS).delete(date);
  await txDone(tx);
}

/**
 * Ensures one lightweight daily backup exists for today's calendar date (YYYY-MM-DD)
 * without overwriting an existing backup for today, and prunes backups older than
 * `retentionDays` (default 100 days).
 */
export async function ensureDailyBackup(retentionDays = 100): Promise<{
  created: boolean;
  date: string;
  prunedCount: number;
  totalBackups: number;
}> {
  const today = getLocalDateKey();
  const cutoff = getCutoffDateKey(retentionDays);
  const db = await openDb();

  // Read existing daily backup keys and check if today's backup already exists
  const existingBackups = await listDailyBackups();
  const hasToday = existingBackups.some((b) => b.date === today);

  // Prune records older than retentionDays
  const expiredDates = existingBackups
    .filter((b) => b.date < cutoff)
    .map((b) => b.date);

  if (expiredDates.length > 0) {
    const pruneTx = db.transaction(STORE_DAILY_BACKUPS, 'readwrite');
    const store = pruneTx.objectStore(STORE_DAILY_BACKUPS);
    for (const oldDate of expiredDates) {
      store.delete(oldDate);
    }
    await txDone(pruneTx);
  }

  let created = false;
  if (!hasToday) {
    const [students, cardTemplate, appSettings] = await Promise.all([
      getAllStudents(),
      getCardTemplate(),
      getAppSettings(),
    ]);

    if (students.length > 0) {
      // Store lightweight records in daily backups: omit heavy raw photo/receipt blobs
      // while preserving filename references, thumbnails, lockers, PINs, and history.
      const lightweightStudents: Student[] = students.map((s) => ({
        ...s,
        photoDataUrl: undefined,
        receiptImageDataUrl: undefined,
      }));

      const payload: FullBackupPayload = {
        version: 2,
        exportedAt: new Date().toISOString(),
        students: lightweightStudents,
        cardTemplate,
        appSettings,
      };
      const payloadJson = JSON.stringify(payload);
      const record: DailyBackupRecord = {
        date: today,
        createdAt: payload.exportedAt,
        createdBy: appSettings.operatorName || 'Expedition',
        studentCount: students.length,
        photoCount: students.filter((s) => Boolean(s.photoDataUrl || s.photoFilename)).length,
        lockerCount: students.filter((s) => Boolean(s.lockerNumber.trim())).length,
        sizeBytes: new Blob([payloadJson]).size,
        payloadJson,
      };

      const writeTx = db.transaction(STORE_DAILY_BACKUPS, 'readwrite');
      writeTx.objectStore(STORE_DAILY_BACKUPS).put(record);
      await txDone(writeTx);
      created = true;
    }
  }

  const remaining = await listDailyBackups();
  return {
    created,
    date: today,
    prunedCount: expiredDates.length,
    totalBackups: remaining.length,
  };
}

/**
 * Restores a stored daily backup while preserving any currently stored full-resolution
 * portraits and receipt images for matching student IDs.
 */
export async function restoreDailyBackup(date: string): Promise<{
  studentsCount: number;
  preservedPhotos: number;
}> {
  const db = await openDb();
  const tx = db.transaction(STORE_DAILY_BACKUPS, 'readonly');
  const record = await reqToPromise(
    tx.objectStore(STORE_DAILY_BACKUPS).get(date) as IDBRequest<DailyBackupRecord | undefined>
  );
  if (!record) {
    throw new Error(`Hittade ingen daglig säkerhetskopia för ${date}.`);
  }

  const parsed = JSON.parse(record.payloadJson) as Partial<FullBackupPayload>;
  if (!Array.isArray(parsed.students)) {
    throw new Error('Daglig säkerhetskopia saknar giltig elevlista.');
  }

  const currentStudents = await getAllStudents();
  const currentMap = new Map(currentStudents.map((s) => [s.id, s]));
  let preservedPhotos = 0;

  const merged: Student[] = parsed.students.map((s) => {
    const existing = currentMap.get(s.id);
    const photoDataUrl = s.photoDataUrl || existing?.photoDataUrl || s.photoThumbDataUrl;
    const receiptImageDataUrl = s.receiptImageDataUrl || existing?.receiptImageDataUrl;
    if (!s.photoDataUrl && existing?.photoDataUrl) preservedPhotos++;
    return {
      ...s,
      photoDataUrl,
      receiptImageDataUrl,
    };
  });

  await clearAllStudents();
  await putStudentsBatch(merged);

  if (parsed.cardTemplate) {
    await saveCardTemplate({ ...DEFAULT_CARD_TEMPLATE, ...parsed.cardTemplate });
  }
  if (parsed.appSettings) {
    await saveAppSettings({ ...DEFAULT_APP_SETTINGS, ...parsed.appSettings });
  }

  return { studentsCount: merged.length, preservedPhotos };
}
