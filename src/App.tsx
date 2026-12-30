import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  CreditCard,
  Database,
  FolderCheck,
  HardDrive,
  Info,
  KeyRound,
  Menu,
  Plus,
  Upload,
  Users,
  X,
  AlertCircle,
} from 'lucide-react';
import {
  AppSettings,
  CardTemplate,
  DEFAULT_APP_SETTINGS,
  DEFAULT_CARD_TEMPLATE,
  isDemoStudent,
  getReceiptPhotoFilename,
  getStudentPhotoFilename,
  LockerLogEntry,
  NavSection,
  ReceiptMethod,
  Student,
  ToastMessage,
} from './types';
import {
  clearAllStudents,
  clearDirectoryHandle,
  deleteStudent,
  ensureDailyBackup,
  getAllStudents,
  getAppSettings,
  getCardTemplate,
  getSavedDirectoryHandle,
  hasAppliedInitialCardDesign,
  hasMigratedUtbIds,
  hasSeededFortyStudents,
  hasSeededInitialDemo,
  markAppliedInitialCardDesign,
  markMigratedUtbIds,
  markSeededFortyStudents,
  markSeededInitialDemo,
  putStudent,
  putStudentsBatch,
  saveAppSettings,
  saveCardTemplate,
  saveDirectoryHandle,
} from './lib/db';
import {
  createCompressedThumbnail,
  pickLocalPhotoFolder,
  syncAllPhotosToLocalFolder,
  writeDataUrlToLocalFolder,
} from './lib/photoFolder';
import { buildSampleStudents, LEGACY_TO_UTB_ID_MAP } from './lib/sampleData';
import { RegistryView } from './components/RegistryView';
import { PhotoStudioView } from './components/PhotoStudioView';
import { IdCardsView } from './components/IdCardsView';
import { LockersView } from './components/LockersView';
import { ImportStorageView } from './components/ImportStorageView';
import { StudentDrawerModal } from './components/StudentDrawerModal';
import { ReceiptModal } from './components/ReceiptModal';
import { IdCardPreview } from './components/IdCardPreview';
import { Cr80CalibrationCard } from './components/Cr80CalibrationCard';
import { LightboxOriginRect, PhotoLightboxModal } from './components/PhotoLightboxModal';

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof Users }[] = [
  { id: 'registry', label: 'Elevregister', icon: Users },
  { id: 'photo', label: 'Fotostudio', icon: Camera },
  { id: 'cards', label: 'ID-kort & Prima 4', icon: CreditCard },
  { id: 'lockers', label: 'Skåp & Kvittenser', icon: KeyRound },
  { id: 'storage', label: 'Import & Lagring', icon: Database },
];

const SECTION_META: Record<NavSection, { title: string; subtitle: string }> = {
  registry: {
    title: 'Elevregister',
    subtitle: 'Sök elever, filtrera klasser och exportera klasskatalog till PDF',
  },
  photo: {
    title: 'Fotostudio',
    subtitle: 'Fotografera elever via kamera direkt till lokal databas och foto-mapp',
  },
  cards: {
    title: 'ID-kort & Magicard Prima 4',
    subtitle: 'Anpassa liggande CR80-mall, skriv ut direkt eller exportera paket',
  },
  lockers: {
    title: 'Skåp, PIN-koder & Kvittenser',
    subtitle: 'Tilldela elevskåp och samla in skärmsignatur eller fotokvittens',
  },
  storage: {
    title: 'Import, Export & Lokal lagring',
    subtitle: 'CSV-import, synk till lokal foto-mapp och säkerhetskopiering av IndexedDB',
  },
};

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('registry');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Core state synced with IndexedDB
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [template, setTemplate] = useState<CardTemplate>(DEFAULT_CARD_TEMPLATE);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [folderHandle, setFolderHandle] = useState<FileSystemDirectoryHandle | null>(null);

  // Contextual navigation & modal state
  const [focusedStudentId, setFocusedStudentId] = useState<string | null>(null);
  const [drawerStudent, setDrawerStudent] = useState<{ student: Student | null; isNew: boolean } | null>(
    null
  );
  const [receiptStudent, setReceiptStudent] = useState<Student | null>(null);
  const [photoLightbox, setPhotoLightbox] = useState<{
    studentId: string;
    list: Student[];
    originRect: LightboxOriginRect | null;
  } | null>(null);
  const [printBatch, setPrintBatch] = useState<Student[]>([]);
  const [printCalibration, setPrintCalibration] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const loadAllFromDb = useCallback(async () => {
    setLoading(true);
    try {
      const [
        loadedStudents,
        loadedTpl,
        loadedSettings,
        savedHandle,
        alreadySeeded,
        appliedInitialDesign,
        migratedUtbIds,
        seededForty,
      ] = await Promise.all([
        getAllStudents(),
        getCardTemplate(),
        getAppSettings(),
        getSavedDirectoryHandle(),
        hasSeededInitialDemo(),
        hasAppliedInitialCardDesign(),
        hasMigratedUtbIds(),
        hasSeededFortyStudents(),
      ]);

      let finalStudents = loadedStudents;
      let finalTemplate = loadedTpl;

      if (!alreadySeeded) {
        const samples = await buildSampleStudents();
        const existingMap = new Map(loadedStudents.map((s) => [s.id, s]));
        const mergedSamples = samples.map((sample) => {
          const existing = existingMap.get(sample.id);
          if (!existing) return sample;
          return {
            ...existing,
            photoDataUrl: existing.photoDataUrl || sample.photoDataUrl,
            photoFilename: existing.photoFilename || sample.photoFilename,
            photoUpdatedAt: existing.photoUpdatedAt || sample.photoUpdatedAt,
          };
        });
        await putStudentsBatch(mergedSamples);
        finalStudents = await getAllStudents();
        await markSeededInitialDemo();
        await markMigratedUtbIds();
        await markSeededFortyStudents();
      } else {
        if (!migratedUtbIds) {
          const legacyIdsPresent = finalStudents.filter((s) =>
            Boolean(LEGACY_TO_UTB_ID_MAP[s.id])
          );
          if (legacyIdsPresent.length > 0) {
            const upgraded: Student[] = legacyIdsPresent.map((s) => {
              const nextId = LEGACY_TO_UTB_ID_MAP[s.id];
              return {
                ...s,
                id: nextId,
                photoFilename: s.photoDataUrl ? `${nextId}.jpg` : s.photoFilename,
              };
            });
            await putStudentsBatch(upgraded);
            for (const oldStudent of legacyIdsPresent) {
              await deleteStudent(oldStudent.id);
            }
            finalStudents = await getAllStudents();
          }
          await markMigratedUtbIds();
        }

        if (!seededForty && finalStudents.length > 0) {
          const samples = await buildSampleStudents();
          const existingMap = new Map(finalStudents.map((s) => [s.id, s]));
          const toUpsert: Student[] = [];
          for (const sample of samples) {
            const existing = existingMap.get(sample.id);
            if (!existing) {
              toUpsert.push(sample);
            } else if (!existing.photoDataUrl && sample.photoDataUrl) {
              toUpsert.push({
                ...existing,
                photoDataUrl: sample.photoDataUrl,
                photoFilename: existing.photoFilename || sample.photoFilename,
                photoUpdatedAt: sample.photoUpdatedAt,
              });
            }
          }
          if (toUpsert.length > 0) {
            await putStudentsBatch(toUpsert);
            finalStudents = await getAllStudents();
          }
          await markSeededFortyStudents();
        }
      }

      if (!appliedInitialDesign) {
        finalTemplate = {
          ...finalTemplate,
          ...DEFAULT_CARD_TEMPLATE,
        };
        await saveCardTemplate(finalTemplate);
        await markAppliedInitialCardDesign();
      } else if (finalTemplate.logoDataUrl === '/assets/aistudio/images_dbc3b460.jpeg') {
        // Replace the retired bundled logo/template only; leave custom local templates intact.
        finalTemplate = {
          ...finalTemplate,
          schoolName: DEFAULT_CARD_TEMPLATE.schoolName,
          subtitle: DEFAULT_CARD_TEMPLATE.subtitle,
          logoDataUrl: DEFAULT_CARD_TEMPLATE.logoDataUrl,
          footerText: DEFAULT_CARD_TEMPLATE.footerText,
        };
        await saveCardTemplate(finalTemplate);
      }

      setStudents(finalStudents);
      setTemplate(finalTemplate);
      setSettings(loadedSettings);
      setFolderHandle(savedHandle);

      // Run automatic daily backup (1 per YYYY-MM-DD, never overwrites today's backup, 100-day retention)
      void ensureDailyBackup(loadedSettings.retentionDays || 100).catch(() => {
        // Non-blocking background maintenance
      });
    } catch {
      notify('error', 'Kunde inte läsa från den lokala IndexedDB-databasen.');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadAllFromDb();
  }, [loadAllFromDb]);

  const existingClasses = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.className.trim()) set.add(s.className.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'sv'));
  }, [students]);

  const operatorName = settings.operatorName?.trim() || 'Expedition';

  const appendLockerLog = (
    existing: LockerLogEntry[] | undefined,
    entry: LockerLogEntry
  ): LockerLogEntry[] => {
    return [entry, ...(existing || [])].slice(0, 20);
  };

  // Handlers
  const handleSaveStudent = async (student: Student) => {
    const now = new Date().toISOString();
    const prev = students.find((s) => s.id === student.id);
    const photoThumbDataUrl =
      student.photoDataUrl && student.photoDataUrl !== prev?.photoDataUrl
        ? await createCompressedThumbnail(student.photoDataUrl)
        : student.photoThumbDataUrl;

    const lockerChanged =
      !prev ||
      prev.lockerNumber !== student.lockerNumber ||
      prev.lockerPin !== student.lockerPin;

    const lockerHistory =
      lockerChanged && student.lockerNumber.trim()
        ? appendLockerLog(student.lockerHistory, {
            timestamp: now,
            action: prev?.lockerNumber ? 'uppdaterad' : 'tilldelad',
            lockerNumber: student.lockerNumber.trim(),
            by: operatorName,
          })
        : student.lockerHistory;

    const enriched: Student = {
      ...student,
      photoThumbDataUrl,
      lockerUpdatedAt: lockerChanged ? now : student.lockerUpdatedAt,
      lockerUpdatedBy: lockerChanged ? operatorName : student.lockerUpdatedBy,
      lockerHistory,
      updatedAt: now,
      updatedBy: operatorName,
    };

    await putStudent(enriched);
    const updated = await getAllStudents();
    setStudents(updated);
    if (enriched.photoDataUrl && folderHandle && settings.autoSyncFolder) {
      try {
        await writeDataUrlToLocalFolder(
          folderHandle,
          getStudentPhotoFilename(enriched),
          enriched.photoDataUrl
        );
      } catch {
        // Silent fallback: already safely stored in IndexedDB
      }
    }
    notify('success', `${enriched.firstName} ${enriched.lastName} sparad lokalt.`);
  };

  const handleDeleteStudent = async (id: string) => {
    await deleteStudent(id);
    setStudents((prev) => prev.filter((s) => s.id !== id));
    notify('info', 'Eleven togs bort från registret.');
  };

  const handleSavePhoto = async (studentId: string, photoDataUrl: string) => {
    const target = students.find((s) => s.id === studentId);
    if (!target) return;
    const now = new Date().toISOString();
    const filename = getStudentPhotoFilename(target);
    const thumbDataUrl = await createCompressedThumbnail(photoDataUrl);
    const updatedStudent: Student = {
      ...target,
      photoDataUrl,
      photoThumbDataUrl: thumbDataUrl,
      photoFilename: filename,
      photoUpdatedAt: now,
      updatedAt: now,
      updatedBy: operatorName,
    };
    await putStudent(updatedStudent);
    setStudents((prev) => prev.map((s) => (s.id === studentId ? updatedStudent : s)));

    let syncedToDisk = false;
    if (folderHandle && settings.autoSyncFolder) {
      try {
        await writeDataUrlToLocalFolder(folderHandle, filename, photoDataUrl);
        syncedToDisk = true;
      } catch {
        // Fallback: stored in IndexedDB
      }
    }

    notify(
      'success',
      syncedToDisk
        ? `Elevfoto sparat i IndexedDB och ${folderHandle?.name}/${filename}.`
        : `Elevfoto sparat lokalt för ${target.firstName} ${target.lastName}.`
    );
  };

  const handleRemovePhoto = async (studentId: string) => {
    const target = students.find((s) => s.id === studentId);
    if (!target) return;
    const now = new Date().toISOString();
    const updated: Student = {
      ...target,
      photoDataUrl: undefined,
      photoThumbDataUrl: undefined,
      photoUpdatedAt: undefined,
      updatedAt: now,
      updatedBy: operatorName,
    };
    await putStudent(updated);
    setStudents((prev) => prev.map((s) => (s.id === studentId ? updated : s)));
    notify('info', 'Elevfotot har tagits bort.');
  };

  const handleUpdateLocker = async (
    studentId: string,
    lockerNumber: string,
    lockerPin: string
  ) => {
    const target = students.find((s) => s.id === studentId);
    if (!target) return;
    const now = new Date().toISOString();
    const action = !target.lockerNumber.trim() && lockerNumber.trim() ? 'tilldelad' : 'uppdaterad';
    const updated: Student = {
      ...target,
      lockerNumber,
      lockerPin,
      lockerUpdatedAt: now,
      lockerUpdatedBy: operatorName,
      lockerHistory: appendLockerLog(target.lockerHistory, {
        timestamp: now,
        action,
        lockerNumber: lockerNumber.trim() || undefined,
        by: operatorName,
      }),
      updatedAt: now,
      updatedBy: operatorName,
    };
    await putStudent(updated);
    setStudents((prev) => prev.map((s) => (s.id === studentId ? updated : s)));
    notify('success', `Skåpuppgifter sparade för ${target.firstName} ${target.lastName}.`);
  };

  const handleSaveReceipt = async (
    studentId: string,
    payload: { method: ReceiptMethod; imageDataUrl: string; note: string }
  ) => {
    const target = students.find((s) => s.id === studentId);
    if (!target) return;
    const now = new Date().toISOString();
    const updated: Student = {
      ...target,
      receiptStatus: 'kvitterad',
      receiptMethod: payload.method,
      receiptImageDataUrl: payload.imageDataUrl,
      receiptSignedAt: now,
      receiptNote: payload.note,
      lockerUpdatedAt: now,
      lockerUpdatedBy: operatorName,
      lockerHistory: appendLockerLog(target.lockerHistory, {
        timestamp: now,
        action: 'kvitterad',
        lockerNumber: target.lockerNumber || undefined,
        by: operatorName,
        note: payload.method === 'foto' ? 'Fotokvittens' : 'Skärmsignatur',
      }),
      updatedAt: now,
      updatedBy: operatorName,
    };
    await putStudent(updated);
    setStudents((prev) => prev.map((s) => (s.id === studentId ? updated : s)));

    if (folderHandle && settings.autoSyncFolder) {
      try {
        await writeDataUrlToLocalFolder(
          folderHandle,
          getReceiptPhotoFilename(updated),
          payload.imageDataUrl
        );
      } catch {
        // Safely stored in IndexedDB
      }
    }

    notify('success', `Skåpkvittens sparad för ${target.firstName} ${target.lastName}.`);
  };

  const handleResetReceipt = async (studentId: string) => {
    const target = students.find((s) => s.id === studentId);
    if (!target) return;
    const now = new Date().toISOString();
    const updated: Student = {
      ...target,
      receiptStatus: 'ej_kvitterad',
      receiptMethod: undefined,
      receiptImageDataUrl: undefined,
      receiptSignedAt: undefined,
      receiptNote: undefined,
      lockerUpdatedAt: now,
      lockerUpdatedBy: operatorName,
      lockerHistory: appendLockerLog(target.lockerHistory, {
        timestamp: now,
        action: 'rensad',
        lockerNumber: target.lockerNumber || undefined,
        by: operatorName,
        note: 'Kvittens återställd',
      }),
      updatedAt: now,
      updatedBy: operatorName,
    };
    await putStudent(updated);
    setStudents((prev) => prev.map((s) => (s.id === studentId ? updated : s)));
    notify('info', `Kvittens återställd för ${target.firstName} ${target.lastName}.`);
  };

  const handleReturnLocker = async (studentId: string) => {
    const target = students.find((s) => s.id === studentId);
    if (!target) return;
    const now = new Date().toISOString();
    const prevLocker = target.lockerNumber.trim();
    const updated: Student = {
      ...target,
      lockerNumber: '',
      lockerPin: '',
      receiptStatus: 'ej_kvitterad',
      receiptMethod: undefined,
      receiptImageDataUrl: undefined,
      receiptSignedAt: undefined,
      receiptNote: undefined,
      lockerReturnedAt: now,
      lockerUpdatedAt: now,
      lockerUpdatedBy: operatorName,
      lockerHistory: appendLockerLog(target.lockerHistory, {
        timestamp: now,
        action: 'aterlamnad',
        lockerNumber: prevLocker || undefined,
        by: operatorName,
        note: prevLocker ? `Skåp ${prevLocker} återlämnat och rensat` : 'Skåp & PIN rensade',
      }),
      updatedAt: now,
      updatedBy: operatorName,
    };
    await putStudent(updated);
    setStudents((prev) => prev.map((s) => (s.id === studentId ? updated : s)));
    notify(
      'info',
      `Skåp ${prevLocker || ''} återlämnat och PIN/kvittens rensade för ${target.firstName} ${target.lastName}.`
    );
  };

  const handlePurgeLockers = async (studentIds: string[], note?: string) => {
    const idSet = new Set(studentIds);
    const now = new Date().toISOString();
    const updatedList: Student[] = students
      .filter((s) => idSet.has(s.id) && (s.lockerNumber.trim() || s.lockerPin.trim() || s.receiptStatus === 'kvitterad'))
      .map((s) => ({
        ...s,
        lockerNumber: '',
        lockerPin: '',
        receiptStatus: 'ej_kvitterad',
        receiptMethod: undefined,
        receiptImageDataUrl: undefined,
        receiptSignedAt: undefined,
        receiptNote: undefined,
        lockerReturnedAt: now,
        lockerUpdatedAt: now,
        lockerUpdatedBy: operatorName,
        lockerHistory: appendLockerLog(s.lockerHistory, {
          timestamp: now,
          action: 'rensad',
          lockerNumber: s.lockerNumber.trim() || undefined,
          by: operatorName,
          note: note || 'Terminsrensning av skåp, PIN & kvittens',
        }),
        updatedAt: now,
        updatedBy: operatorName,
      }));
    if (updatedList.length === 0) {
      notify('info', 'Inga aktiva skåp, PIN-koder eller kvittenser att rensa i valt urval.');
      return;
    }
    await putStudentsBatch(updatedList);
    setStudents(await getAllStudents());
    notify(
      'success',
      `Rensade skåp, PIN och kvittenser för ${updatedList.length} elever (elevuppgifter & foton behölls).`
    );
  };

  const handleImportStudents = async (
    incoming: Student[],
    mode: 'merge' | 'skip'
  ): Promise<{ added: number; updated: number; skipped: number }> => {
    const map = new Map(students.map((s) => [s.id, s]));
    const toWrite: Student[] = [];
    let added = 0;
    let updated = 0;
    let skipped = 0;
    const now = new Date().toISOString();

    for (const row of incoming) {
      const existing = map.get(row.id);
      if (!existing) {
        toWrite.push({
          ...row,
          updatedAt: now,
          updatedBy: operatorName,
        });
        added++;
      } else if (mode === 'skip') {
        skipped++;
      } else {
        toWrite.push({
          ...existing,
          firstName: row.firstName || existing.firstName,
          lastName: row.lastName || existing.lastName,
          className: row.className || existing.className,
          email: row.email || existing.email,
          personalCode: row.personalCode || existing.personalCode,
          validUntil: row.validUntil || existing.validUntil,
          lockerNumber: row.lockerNumber || existing.lockerNumber,
          lockerPin: row.lockerPin || existing.lockerPin,
          updatedAt: now,
          updatedBy: operatorName,
        });
        updated++;
      }
    }

    if (toWrite.length > 0) {
      await putStudentsBatch(toWrite);
      setStudents(await getAllStudents());
    }
    return { added, updated, skipped };
  };

  const handleUpdateTemplate = async (next: CardTemplate) => {
    setTemplate(next);
    await saveCardTemplate(next);
  };

  const handleUpdateSettings = async (next: AppSettings) => {
    setSettings(next);
    await saveAppSettings(next);
  };

  const handleTriggerDirectPrint = (targetStudents: Student[]) => {
    setPrintCalibration(false);
    setPrintBatch(targetStudents);
    setTimeout(() => {
      window.print();
    }, 180);
  };

  const handleTriggerCalibrationPrint = () => {
    setPrintBatch([]);
    setPrintCalibration(true);
    setTimeout(() => {
      window.print();
      setTimeout(() => setPrintCalibration(false), 600);
    }, 180);
  };

  const handleMarkPrinted = async (studentIds: string[]) => {
    const now = new Date().toISOString();
    const idSet = new Set(studentIds);
    const updatedList = students
      .filter((s) => idSet.has(s.id))
      .map((s) => ({ ...s, cardPrintedAt: now, updatedAt: now, updatedBy: operatorName }));
    if (updatedList.length === 0) return;
    await putStudentsBatch(updatedList);
    setStudents(await getAllStudents());
    notify('success', `${updatedList.length} ID-kort markerade som utskrivna.`);
  };

  const handlePickFolder = async () => {
    try {
      const handle = await pickLocalPhotoFolder();
      await saveDirectoryHandle(handle);
      setFolderHandle(handle);
      notify('success', `Lokal mapp "${handle.name}" kopplad för fotosynk.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Kunde inte koppla mapp.');
    }
  };

  const handleSyncFolderNow = async () => {
    if (!folderHandle) return;
    try {
      const res = await syncAllPhotosToLocalFolder(folderHandle, students);
      notify(
        'success',
        `Synk klar till "${folderHandle.name}": ${res.portraitsWritten} elevfoton och ${res.receiptsWritten} kvittenser skrivna.`
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Kunde inte synka till mappen.');
    }
  };

  const handleDisconnectFolder = async () => {
    await clearDirectoryHandle();
    setFolderHandle(null);
    notify('info', 'Kopplingen till den lokala foto-mappen har tagits bort.');
  };

  const handleLoadSampleData = async () => {
    try {
      const samples = await buildSampleStudents();
      await putStudentsBatch(samples);
      setStudents(await getAllStudents());
      await markSeededInitialDemo();
      await markMigratedUtbIds();
      await markSeededFortyStudents();
      notify(
        'success',
        `Fiktivt demoregister laddat: ${samples.length} elever i 4 klasser (10 per klass, 9 med foto och 1 utan).`
      );
    } catch {
      notify('error', 'Kunde inte ladda exempeldata.');
    }
  };

  const handleClearAllData = async () => {
    await clearAllStudents();
    setStudents([]);
    notify('info', 'Alla elever har raderats från den lokala databasen.');
  };

  const photoCount = useMemo(
    () => students.filter((s) => Boolean(s.photoDataUrl)).length,
    [students]
  );

  return (
    <>
      {/* Main Screen UI (hidden when printing CR80 cards) */}
      <div className="no-print min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
        {/* Mobile Sidebar Backdrop */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-40 bg-slate-900/35 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        {/* Fixed Left Sidebar (256px desktop) */}
        <aside
          className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div>
            {/* Brand Zone */}
            <div className="h-12 px-5 border-b border-slate-200 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setActiveNav('registry');
                  setMobileMenuOpen(false);
                }}
                className="font-display font-extrabold text-lg tracking-tight text-[#1B365D] whitespace-nowrap shrink-0"
              >
                Skolkortet
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Stäng meny"
                className="p-1.5 rounded text-slate-500 hover:bg-slate-100 lg:hidden"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Primary Navigation */}
            <nav className="p-3 space-y-1" aria-label="Huvudmeny">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-md text-sm transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#EEF3F8] text-[#1B365D] font-semibold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-medium'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-[#1B365D]' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.id === 'registry' && students.length > 0 && (
                      <span className="font-mono tabular-nums text-xs text-slate-500">
                        {students.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom Local Storage Footnote */}
          <div className="p-4 border-t border-slate-200 space-y-2 text-xs text-slate-500">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                <HardDrive className="w-3.5 h-3.5 text-[#1B365D]" />
                Lokal IndexedDB
              </span>
              <span className="font-mono tabular-nums">
                {photoCount}/{students.length} foton
              </span>
            </div>
            {folderHandle ? (
              <div className="flex items-center gap-1.5 text-emerald-700 truncate">
                <FolderCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Mapp: {folderHandle.name}</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setActiveNav('storage');
                  setMobileMenuOpen(false);
                }}
                className="text-left text-[11px] text-slate-500 hover:text-[#1B365D] transition-colors"
              >
                Koppla lokal &quot;foto&quot;-mapp →
              </button>
            )}
          </div>
        </aside>

        {/* Main Workspace Viewport */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Compact Top Bar */}
          <header className="sticky top-0 z-30 h-12 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-3 sm:px-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Öppna meny"
                className="p-1.5 -ml-1.5 rounded-md text-slate-600 hover:bg-slate-100 lg:hidden"
              >
                <Menu className="w-5 h-5" />
              </button>
              <h1 className="font-display font-bold text-base text-slate-900 truncate leading-tight">
                {SECTION_META[activeNav].title}
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {activeNav !== 'storage' && (
                <button
                  type="button"
                  onClick={() => setActiveNav('storage')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Importera CSV
                </button>
              )}
              <button
                type="button"
                onClick={() => setDrawerStudent({ student: null, isNew: true })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#142847] rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Ny elev
              </button>
            </div>
          </header>

          <div className="px-3 sm:px-5 py-2 bg-amber-50 border-b border-amber-200 text-xs text-amber-900 leading-relaxed" role="note">
            <strong>FIKTIVT DEMOMATERIAL</strong> · Medföljande elever, foton, uppgifter, skola och kvittenser är påhittade. Foton är AI-genererade. Ingen verklig skola representeras.
            {students.some((student) => !isDemoStudent(student)) && (
              <span> Egna importerade eller ändrade uppgifter kan vara verkliga och omfattas inte av demomärkningen.</span>
            )}
          </div>

          {/* Main Content Area */}
          <main className="flex-1 px-3 py-3 sm:px-5 sm:py-3.5 max-w-[1440px] w-full mx-auto">
            {activeNav === 'registry' && (
              <RegistryView
                students={students}
                template={template}
                loading={loading}
                onAddStudent={() => setDrawerStudent({ student: null, isNew: true })}
                onEditStudent={(student) => setDrawerStudent({ student, isNew: false })}
                onZoomPhoto={(studentId, visibleList, rect) =>
                  setPhotoLightbox({
                    studentId,
                    list: visibleList,
                    originRect: {
                      top: rect.top,
                      left: rect.left,
                      width: rect.width,
                      height: rect.height,
                    },
                  })
                }
                onOpenPhotoStudio={(id) => {
                  setFocusedStudentId(id);
                  setActiveNav('photo');
                }}
                onOpenCards={(id) => {
                  setFocusedStudentId(id);
                  setActiveNav('cards');
                }}
                onOpenReceipt={(student) => setReceiptStudent(student)}
                onOpenImport={() => setActiveNav('storage')}
                onLoadSampleData={handleLoadSampleData}
                onNotify={notify}
              />
            )}

            {activeNav === 'photo' && (
              <PhotoStudioView
                students={students}
                initialStudentId={focusedStudentId}
                folderLinkedName={folderHandle?.name ?? null}
                onSavePhoto={handleSavePhoto}
                onRemovePhoto={handleRemovePhoto}
                onNotify={notify}
              />
            )}

            {activeNav === 'cards' && (
              <IdCardsView
                students={students}
                initialStudentId={focusedStudentId}
                template={template}
                settings={settings}
                onUpdateTemplate={handleUpdateTemplate}
                onUpdateSettings={handleUpdateSettings}
                onTriggerDirectPrint={handleTriggerDirectPrint}
                onTriggerCalibrationPrint={handleTriggerCalibrationPrint}
                onMarkPrinted={handleMarkPrinted}
                onNotify={notify}
              />
            )}

            {activeNav === 'lockers' && (
              <LockersView
                students={students}
                template={template}
                settings={settings}
                onUpdateLocker={handleUpdateLocker}
                onReturnLocker={handleReturnLocker}
                onPurgeLockers={handlePurgeLockers}
                onOpenReceipt={(student) => setReceiptStudent(student)}
                onNotify={notify}
              />
            )}

            {activeNav === 'storage' && (
              <ImportStorageView
                students={students}
                settings={settings}
                folderHandle={folderHandle}
                onUpdateSettings={handleUpdateSettings}
                onImportStudents={handleImportStudents}
                onPickFolder={handlePickFolder}
                onSyncFolderNow={handleSyncFolderNow}
                onDisconnectFolder={handleDisconnectFolder}
                onReloadFromDb={loadAllFromDb}
                onLoadSampleData={handleLoadSampleData}
                onClearAllData={handleClearAllData}
                onNotify={notify}
              />
            )}
          </main>
        </div>

        {/* Modals */}
        {drawerStudent && (
          <StudentDrawerModal
            student={drawerStudent.student}
            isNew={drawerStudent.isNew}
            existingIds={students.map((s) => s.id)}
            existingClasses={existingClasses}
            onClose={() => setDrawerStudent(null)}
            onSave={handleSaveStudent}
            onDelete={handleDeleteStudent}
            onOpenPhotoStudio={(id) => {
              setFocusedStudentId(id);
              setActiveNav('photo');
            }}
            onOpenCards={(id) => {
              setFocusedStudentId(id);
              setActiveNav('cards');
            }}
            onOpenReceipt={(student) => setReceiptStudent(student)}
            onZoomPhoto={(studentId, rect) =>
              setPhotoLightbox({
                studentId,
                list: students,
                originRect: {
                  top: rect.top,
                  left: rect.left,
                  width: rect.width,
                  height: rect.height,
                },
              })
            }
          />
        )}

        {photoLightbox && (
          <PhotoLightboxModal
            students={photoLightbox.list}
            activeStudentId={photoLightbox.studentId}
            originRect={photoLightbox.originRect}
            onSelectStudent={(nextId) =>
              setPhotoLightbox((prev) => (prev ? { ...prev, studentId: nextId, originRect: null } : null))
            }
            onClose={() => setPhotoLightbox(null)}
            onOpenDetails={(student) => setDrawerStudent({ student, isNew: false })}
            onOpenPhotoStudio={(id) => {
              setFocusedStudentId(id);
              setActiveNav('photo');
            }}
            onOpenCards={(id) => {
              setFocusedStudentId(id);
              setActiveNav('cards');
            }}
          />
        )}

        {receiptStudent && (
          <ReceiptModal
            student={
              students.find((s) => s.id === receiptStudent.id) || receiptStudent
            }
            schoolName={template.schoolName}
            primaryColor={template.primaryColor}
            termsText={settings.receiptTermsText}
            onClose={() => setReceiptStudent(null)}
            onSaveReceipt={handleSaveReceipt}
            onResetReceipt={handleResetReceipt}
          />
        )}

        {/* Toast Stack */}
        {toasts.length > 0 && (
          <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
            {toasts.map((t) => (
              <div
                key={t.id}
                className={`px-4 py-3 rounded-lg border shadow-sm text-xs font-medium flex items-start gap-2.5 bg-white ${
                  t.type === 'success'
                    ? 'border-emerald-200 text-emerald-900'
                    : t.type === 'error'
                    ? 'border-red-200 text-red-900'
                    : 'border-slate-200 text-slate-800'
                }`}
              >
                {t.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : t.type === 'error' ? (
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                ) : (
                  <Info className="w-4 h-4 text-[#1B365D] shrink-0 mt-0.5" />
                )}
                <span className="leading-snug">{t.text}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Dedicated CR80 Direct-Print Container (visible ONLY when printing to Magicard Prima 4) */}
      <div className="hidden cr80-print-root">
        {printCalibration ? (
          <Cr80CalibrationCard schoolName={template.schoolName} />
        ) : (
          printBatch.map((student) => (
            <IdCardPreview
              key={student.id}
              student={student}
              template={template}
              forPrint={true}
            />
          ))
        )}
      </div>
    </>
  );
}
