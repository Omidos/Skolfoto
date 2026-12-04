import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  Check,
  Copy,
  Database,
  Download,
  FileArchive,
  FileSpreadsheet,
  FolderOpen,
  FolderSync,
  HardDrive,
  RotateCcw,
  Sparkles,
  Trash2,
  Unlink,
  Upload,
} from 'lucide-react';
import {
  AppSettings,
  DailyBackupRecord,
  formatSvDateTime,
  generateUtbStudentId,
  Student,
} from '../types';
import {
  downloadSampleCsvTemplate,
  guessColumnMapping,
  parseCsvText,
  ParsedCsv,
  readCsvFileWithSwedishEncoding,
  StudentCsvField,
} from '../lib/csv';
import {
  ensureDailyBackup,
  exportFullBackupJson,
  getLocalDateKey,
  getStorageStats,
  importFullBackupJson,
  listDailyBackups,
  restoreDailyBackup,
  StorageStats,
} from '../lib/db';
import { useCopyFeedback } from '../lib/clipboard';
import {
  downloadPhotosFolderZip,
  isFolderSyncSupported,
  triggerBlobDownload,
} from '../lib/photoFolder';

interface ImportStorageViewProps {
  students: Student[];
  settings: AppSettings;
  folderHandle: FileSystemDirectoryHandle | null;
  onUpdateSettings: (next: AppSettings) => Promise<void>;
  onImportStudents: (
    incoming: Student[],
    mode: 'merge' | 'skip'
  ) => Promise<{ added: number; updated: number; skipped: number }>;
  onPickFolder: () => Promise<void>;
  onSyncFolderNow: () => Promise<void>;
  onDisconnectFolder: () => Promise<void>;
  onReloadFromDb: () => Promise<void>;
  onLoadSampleData: () => Promise<void>;
  onClearAllData: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const FIELD_OPTIONS: { value: StudentCsvField; label: string }[] = [
  { value: 'ignore', label: 'Ignorera kolumn' },
  { value: 'id', label: 'Elev-ID' },
  { value: 'firstName', label: 'Förnamn' },
  { value: 'lastName', label: 'Efternamn' },
  { value: 'fullName', label: 'Fullständigt namn (delas)' },
  { value: 'className', label: 'Klass' },
  { value: 'email', label: 'E-post' },
  { value: 'personalCode', label: 'Personkod' },
  { value: 'validUntil', label: 'Giltig t.o.m.' },
  { value: 'lockerNumber', label: 'Skåpnummer' },
  { value: 'lockerPin', label: 'PIN-kod' },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ImportStorageView({
  students,
  settings,
  folderHandle,
  onUpdateSettings,
  onImportStudents,
  onPickFolder,
  onSyncFolderNow,
  onDisconnectFolder,
  onReloadFromDb,
  onLoadSampleData,
  onClearAllData,
  onNotify,
}: ImportStorageViewProps) {
  const [parsedCsv, setParsedCsv] = useState<ParsedCsv | null>(null);
  const [csvFileName, setCsvFileName] = useState('');
  const [mapping, setMapping] = useState<StudentCsvField[]>([]);
  const [duplicateMode, setDuplicateMode] = useState<'merge' | 'skip'>('merge');
  const [importing, setImporting] = useState(false);

  const [storageStats, setStorageStats] = useState<StorageStats | null>(null);
  const [dailyBackups, setDailyBackups] = useState<DailyBackupRecord[]>([]);
  const [restoringDate, setRestoringDate] = useState<string | null>(null);
  const [syncingFolder, setSyncingFolder] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const { copiedKey, copy } = useCopyFeedback();

  const photoCount = students.filter((s) => Boolean(s.photoDataUrl)).length;
  const receiptCount = students.filter((s) => Boolean(s.receiptImageDataUrl)).length;
  const todayKey = getLocalDateKey();

  useEffect(() => {
    getStorageStats(students)
      .then(setStorageStats)
      .catch(() => setStorageStats(null));
    listDailyBackups()
      .then(setDailyBackups)
      .catch(() => setDailyBackups([]));
  }, [students]);

  const handleRunDailyCheckNow = async () => {
    const res = await ensureDailyBackup(settings.retentionDays || 100);
    setDailyBackups(await listDailyBackups());
    if (res.created) {
      onNotify('success', `Daglig säkerhetskopia skapad för ${res.date}.`);
    } else {
      onNotify(
        'info',
        `Daglig säkerhetskopia för ${res.date} finns redan (skrivs inte över).`
      );
    }
  };

  const handleRestoreDaily = async (date: string) => {
    setRestoringDate(date);
    try {
      const res = await restoreDailyBackup(date);
      await onReloadFromDb();
      onNotify(
        'success',
        `Återställde daglig backup ${date} (${res.studentsCount} elever, ${res.preservedPhotos} lokala foton bibehållna).`
      );
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Kunde inte återställa daglig backup.'
      );
    } finally {
      setRestoringDate(null);
    }
  };

  const handleCsvFile = async (file: File) => {
    try {
      const text = await readCsvFileWithSwedishEncoding(file);
      const parsed = parseCsvText(text);
      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        onNotify('error', 'CSV-filen verkar vara tom eller saknar rader.');
        return;
      }
      setParsedCsv(parsed);
      setCsvFileName(file.name);
      setMapping(guessColumnMapping(parsed.headers));
    } catch {
      onNotify('error', 'Kunde inte läsa CSV-filen.');
    }
  };

  const handleRunImport = async () => {
    if (!parsedCsv) return;
    setImporting(true);
    try {
      const now = new Date().toISOString();
      const defaultValid = `${new Date().getFullYear() + 1}-06-15`;
      const built: Student[] = [];

      const usedIds = students.map((s) => s.id);

      parsedCsv.rows.forEach((row) => {
        const record: Partial<Student> = {};
        let fullNameRaw = '';

        mapping.forEach((field, colIdx) => {
          const val = (row[colIdx] ?? '').trim();
          if (!val || field === 'ignore') return;
          if (field === 'fullName') {
            fullNameRaw = val;
          } else {
            record[field] = val;
          }
        });

        if (fullNameRaw && (!record.firstName || !record.lastName)) {
          const parts = fullNameRaw.split(/\s+/);
          record.firstName = record.firstName || parts[0] || '';
          record.lastName = record.lastName || parts.slice(1).join(' ') || '';
        }

        const firstName = (record.firstName || '').trim();
        const lastName = (record.lastName || '').trim();
        if (!firstName && !lastName) return;

        const id =
          (record.id || '').trim().toUpperCase() ||
          generateUtbStudentId(firstName, lastName, usedIds);
        usedIds.push(id);

        built.push({
          id,
          firstName,
          lastName,
          className: (record.className || '').trim(),
          email: (record.email || '').trim(),
          personalCode: (record.personalCode || '').trim(),
          validUntil: (record.validUntil || defaultValid).trim(),
          lockerNumber: (record.lockerNumber || '').trim(),
          lockerPin: (record.lockerPin || '').trim(),
          receiptStatus: 'ej_kvitterad',
          createdAt: now,
          updatedAt: now,
        });
      });

      if (built.length === 0) {
        onNotify('error', 'Inga giltiga elevrader hittades. Kontrollera kolumnmappningen.');
        return;
      }

      const result = await onImportStudents(built, duplicateMode);
      onNotify(
        'success',
        `Import klar: ${result.added} nya, ${result.updated} uppdaterade, ${result.skipped} överhoppade.`
      );
      setParsedCsv(null);
      setCsvFileName('');
    } catch {
      onNotify('error', 'Ett fel uppstod vid importen.');
    } finally {
      setImporting(false);
    }
  };

  const handleDownloadBackup = async () => {
    const json = await exportFullBackupJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    triggerBlobDownload(blob, `skolkortet_backup_${new Date().toISOString().slice(0, 10)}.json`);
    onNotify('success', 'Fullständig säkerhetskopia (JSON) sparad.');
  };

  const handleRestoreBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = await importFullBackupJson(text);
      await onReloadFromDb();
      onNotify('success', `Säkerhetskopia återställd med ${res.studentsCount} elever.`);
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Kunde inte läsa säkerhetskopian.'
      );
    }
    e.target.value = '';
  };

  const handleDownloadPhotoZip = async () => {
    if (photoCount === 0 && receiptCount === 0) {
      onNotify('info', 'Det finns inga sparade foton eller kvittenser att paketera ännu.');
      return;
    }
    const count = await downloadPhotosFolderZip(students);
    onNotify('success', `Laddade ner foto.zip med ${count} bildfiler.`);
  };

  return (
    <div className="space-y-6">
      {/* Section 1: CSV Import Wizard */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900">
              Importera elevregister via CSV
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Stöder både semikolon (;) och kommatecken (,) samt svenska tecken (å, ä, ö) direkt
              från Excel eller skolsystem.
            </p>
          </div>
          <button
            type="button"
            onClick={downloadSampleCsvTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Ladda ner CSV-mall
          </button>
        </div>

        {!parsedCsv ? (
          <label className="block border-2 border-dashed border-slate-300 hover:border-[#1B365D] rounded-lg p-8 text-center cursor-pointer transition-colors bg-slate-50/50 hover:bg-[#F2F6FB]/50">
            <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2.5" />
            <div className="text-sm font-medium text-slate-900">
              Välj en CSV-fil från datorn
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Filen läses helt lokalt i din webbläsare och skickas aldrig till någon server.
            </div>
            <input
              type="file"
              accept=".csv,text/csv,text/plain"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleCsvFile(f);
                e.target.value = '';
              }}
              className="hidden"
            />
          </label>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-md">
              <div className="text-xs text-slate-700">
                Fil: <strong className="text-slate-900">{csvFileName}</strong> ·{' '}
                <strong className="font-mono tabular-nums">{parsedCsv.rows.length}</strong> rader ·
                Avgränsare:{' '}
                <span className="font-mono">
                  {parsedCsv.delimiter === ';' ? 'Semikolon (;)' : 'Komma (,)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setParsedCsv(null);
                  setCsvFileName('');
                }}
                className="text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                Välj annan fil
              </button>
            </div>

            {/* Column Mapping Grid */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">
                1. Kontrollera kolumnmappning
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {parsedCsv.headers.map((header, idx) => (
                  <div
                    key={`${header}-${idx}`}
                    className="p-3 bg-slate-50/70 border border-slate-200 rounded-md space-y-1.5"
                  >
                    <div className="text-xs font-medium text-slate-900 truncate" title={header}>
                      {header || `Kolumn ${idx + 1}`}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      Exempel: {parsedCsv.rows[0]?.[idx] || '—'}
                    </div>
                    <select
                      value={mapping[idx] || 'ignore'}
                      onChange={(e) => {
                        const next = [...mapping];
                        next[idx] = e.target.value as StudentCsvField;
                        setMapping(next);
                      }}
                      className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded"
                    >
                      {FIELD_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Preview First 4 Rows */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">
                2. Förhandsgranskning (första {Math.min(4, parsedCsv.rows.length)} raderna)
              </div>
              <div className="overflow-x-auto border border-slate-200 rounded-md">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      {parsedCsv.headers.map((h, i) => (
                        <th key={i} className="py-2 px-3 font-medium whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedCsv.rows.slice(0, 4).map((r, rIdx) => (
                      <tr key={rIdx}>
                        {parsedCsv.headers.map((_, cIdx) => (
                          <td key={cIdx} className="py-1.5 px-3 text-slate-700 whitespace-nowrap">
                            {r[cIdx] || '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Duplicate Strategy & Import Button */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-4 text-xs text-slate-700">
                <span className="font-medium text-slate-500">Vid befintligt Elev-ID:</span>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="dupeMode"
                    checked={duplicateMode === 'merge'}
                    onChange={() => setDuplicateMode('merge')}
                    className="text-[#1B365D]"
                  />
                  Uppdatera uppgifter (behåll foto &amp; kvittens)
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="dupeMode"
                    checked={duplicateMode === 'skip'}
                    onChange={() => setDuplicateMode('skip')}
                    className="text-[#1B365D]"
                  />
                  Hoppa över
                </label>
              </div>

              <button
                type="button"
                disabled={importing}
                onClick={handleRunImport}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#1B365D] hover:bg-[#142847] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
              >
                <Check className="w-4 h-4" />
                {importing
                  ? 'Importerar...'
                  : `Importera ${parsedCsv.rows.length} elever till IndexedDB`}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Local IndexedDB & "foto" Folder Sync */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Local "foto" Folder */}
        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <HardDrive className="w-5 h-5 text-[#1B365D] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display font-bold text-base text-slate-900">
                  Lokal &quot;foto&quot;-mapp på hårddisken
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  Alla foton sparas automatiskt i IndexedDB. Du kan även koppla en fysisk mapp (t.ex.{' '}
                  <span className="font-mono text-slate-700">foto</span>) så att elevbilder och
                  kvittensfoton skrivs direkt till hårddisken.
                </p>
              </div>
            </div>

            {folderHandle ? (
              <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-md space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-emerald-900 flex items-center gap-1.5 min-w-0">
                    <span className="truncate">
                      Kopplad mapp: <span className="font-mono">{folderHandle.name}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => void copy('folder-name', folderHandle.name)}
                      title="Kopiera mappnamn"
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium text-emerald-800 bg-white/80 hover:bg-white border border-emerald-200 rounded shrink-0"
                    >
                      {copiedKey === 'folder-name' ? (
                        <>
                          <Check className="w-3 h-3" />
                          Kopierad
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          Kopiera
                        </>
                      )}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={onDisconnectFolder}
                    className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-red-700 shrink-0"
                  >
                    <Unlink className="w-3.5 h-3.5" />
                    Koppla bort
                  </button>
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-emerald-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.autoSyncFolder}
                    onChange={(e) =>
                      void onUpdateSettings({ ...settings, autoSyncFolder: e.target.checked })
                    }
                    className="rounded border-emerald-400 text-[#1B365D]"
                  />
                  Skriv automatiskt nya elevfoton &amp; kvittensfoton direkt till mappen
                </label>
              </div>
            ) : (
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-600 leading-relaxed">
                {isFolderSyncSupported()
                  ? 'Ingen lokal mapp kopplad ännu. Klicka på knappen nedan för att välja din foto-mapp i Chrome eller Edge.'
                  : 'Din webbläsare saknar direkt mappskrivning. Använd knappen "Ladda ner foto-mapp (ZIP)" för att spara hela foto-mappen till hårddisken.'}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            {isFolderSyncSupported() && (
              <button
                type="button"
                onClick={onPickFolder}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#142847] rounded-md whitespace-nowrap"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                {folderHandle ? 'Byt foto-mapp' : 'Koppla lokal "foto"-mapp'}
              </button>
            )}

            {folderHandle && (
              <button
                type="button"
                disabled={syncingFolder}
                onClick={async () => {
                  setSyncingFolder(true);
                  try {
                    await onSyncFolderNow();
                  } finally {
                    setSyncingFolder(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap"
              >
                <FolderSync className="w-3.5 h-3.5" />
                {syncingFolder ? 'Synkar...' : 'Synka alla foton nu'}
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadPhotoZip}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap"
            >
              <FileArchive className="w-3.5 h-3.5" />
              Ladda ner foto-mapp (ZIP)
            </button>
          </div>
        </section>

        {/* IndexedDB Status & Full Backup */}
        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <Database className="w-5 h-5 text-[#1B365D] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display font-bold text-base text-slate-900">
                  Lokal IndexedDB &amp; Säkerhetskopia
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  All data lagras lokalt i webbläsarens IndexedDB utan krav på extern server.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center bg-slate-50 border border-slate-200 rounded-md p-3">
              <div>
                <div className="font-mono tabular-nums font-semibold text-base text-slate-900">
                  {students.length}
                </div>
                <div className="text-[11px] text-slate-500">Elever</div>
              </div>
              <div>
                <div className="font-mono tabular-nums font-semibold text-base text-slate-900">
                  {photoCount}
                </div>
                <div className="text-[11px] text-slate-500">Elevfoton</div>
              </div>
              <div>
                <div className="font-mono tabular-nums font-semibold text-base text-slate-900">
                  {storageStats ? formatBytes(storageStats.estimatedDbBytes) : '—'}
                </div>
                <div className="text-[11px] text-slate-500">Databasstorlek</div>
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#142847] rounded-md whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Exportera backup (.json)
              </button>

              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap">
                <Upload className="w-3.5 h-3.5" />
                Återställ backup
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleRestoreBackup}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => void onLoadSampleData()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 rounded-md whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#1B365D]" />
                Ladda Neptunigymnasium (4 klasser)
              </button>
            </div>

            <div className="pt-2 border-t border-slate-100">
              {!confirmClear ? (
                <button
                  type="button"
                  disabled={students.length === 0}
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 hover:text-red-800 disabled:opacity-40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Rensa alla elever i lokal databas
                </button>
              ) : (
                <div className="flex items-center justify-between gap-2 p-2.5 bg-red-50 border border-red-200 rounded-md">
                  <span className="text-xs text-red-800">
                    Radera alla {students.length} elever permanent?
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="px-2.5 py-1 text-xs bg-white border border-slate-300 rounded"
                    >
                      Avbryt
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await onClearAllData();
                        setConfirmClear(false);
                      }}
                      className="px-2.5 py-1 text-xs text-white bg-red-700 hover:bg-red-800 rounded"
                    >
                      Ja, rensa allt
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Section 2b: Automatic Daily Backups (100-Day Retention) */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <CalendarClock className="w-5 h-5 text-[#1B365D] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">
                Automatisk daglig backup ({settings.retentionDays || 100} dagars lagring)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Skapar en lättviktig daglig ögonblicksbild (ÅÅÅÅ-MM-DD) utan att skriva över dagens
                befintliga kopia. Kopior äldre än {settings.retentionDays || 100} dagar rensas
                automatiskt. Använd manuell JSON/ZIP-export ovan före större importer eller
                rensningar.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-slate-600 font-mono tabular-nums">
              {dailyBackups.length} sparade
            </span>
            <button
              type="button"
              onClick={() => void handleRunDailyCheckNow()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              {dailyBackups.some((b) => b.date === todayKey)
                ? `Dagens backup klar (${todayKey})`
                : 'Skapa dagens backup nu'}
            </button>
          </div>
        </div>

        {dailyBackups.length === 0 ? (
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-500">
            Ingen automatisk daglig backup sparad ännu. Skapas automatiskt när elevregistret
            innehåller elever.
          </div>
        ) : (
          <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-md divide-y divide-slate-100">
            {dailyBackups.map((backup) => (
              <div
                key={backup.date}
                className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-slate-50/70"
              >
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 min-w-0">
                  <span className="font-mono font-semibold text-slate-900">{backup.date}</span>
                  <span className="text-slate-500">
                    {backup.studentCount} elever · {backup.lockerCount} skåp ·{' '}
                    {formatBytes(backup.sizeBytes)}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    ({formatSvDateTime(backup.createdAt)} · {backup.createdBy})
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const blob = new Blob([backup.payloadJson], {
                        type: 'application/json;charset=utf-8',
                      });
                      triggerBlobDownload(blob, `skolkortet_daglig_${backup.date}.json`);
                    }}
                    className="inline-flex items-center gap-1 text-slate-600 hover:text-[#1B365D] font-medium"
                  >
                    <Download className="w-3.5 h-3.5" />
                    JSON
                  </button>
                  <button
                    type="button"
                    disabled={restoringDate === backup.date}
                    onClick={() => void handleRestoreDaily(backup.date)}
                    className="inline-flex items-center gap-1 text-[#1B365D] hover:underline font-medium disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {restoringDate === backup.date ? 'Återställer...' : 'Återställ'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 3: Receipt Terms, Operator & CSV Preferences */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <h2 className="font-display font-bold text-base text-slate-900">
          Handläggare, kvittensvillkor &amp; sökvägar
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Kvittenstext som visas för eleven vid signering
            </label>
            <textarea
              rows={3}
              value={settings.receiptTermsText}
              onChange={(e) =>
                void onUpdateSettings({ ...settings, receiptTermsText: e.target.value })
              }
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-[#1B365D]"
            />
          </div>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Handläggare (loggas som updatedBy)
              </label>
              <input
                type="text"
                value={settings.operatorName || ''}
                onChange={(e) =>
                  void onUpdateSettings({ ...settings, operatorName: e.target.value })
                }
                placeholder="t.ex. Expedition"
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#1B365D]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Standardavgränsare för Magicard CSV
              </label>
              <select
                value={settings.csvDelimiter}
                onChange={(e) =>
                  void onUpdateSettings({
                    ...settings,
                    csvDelimiter: e.target.value as ';' | ',',
                  })
                }
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              >
                <option value=";">Semikolon (;) — Svensk Excel &amp; Windows</option>
                <option value=",">Kommatecken (,) — Internationell standard</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-slate-700">Foto-sökvägsprefix</span>
                <button
                  type="button"
                  onClick={() => void copy('photo-prefix', settings.magicardPhotoPrefix || 'foto\\')}
                  className="inline-flex items-center gap-1 text-[11px] text-[#1B365D] hover:underline"
                >
                  {copiedKey === 'photo-prefix' ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-700" />
                      Kopierad
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Kopiera sökväg
                    </>
                  )}
                </button>
              </div>
              <div className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md text-slate-700 truncate">
                {settings.magicardPhotoPrefix || 'foto\\'}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
