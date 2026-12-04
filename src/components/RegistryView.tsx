import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  CreditCard,
  Download,
  FileDown,
  FileSpreadsheet,
  KeyRound,
  LayoutGrid,
  List,
  Plus,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react';
import { CardTemplate, Student } from '../types';
import { downloadStudentsCsv } from '../lib/csv';
import { exportClassPhotoDirectoryPdf } from '../lib/pdfExport';

type StatusFilter = 'all' | 'missing_photo' | 'missing_locker' | 'unreceipted' | 'ready';
type ViewMode = 'table' | 'grid';

interface RegistryViewProps {
  students: Student[];
  template: CardTemplate;
  loading: boolean;
  onAddStudent: () => void;
  onEditStudent: (student: Student) => void;
  onZoomPhoto: (studentId: string, visibleList: Student[], rect: DOMRect) => void;
  onOpenPhotoStudio: (studentId: string) => void;
  onOpenCards: (studentId: string) => void;
  onOpenReceipt: (student: Student) => void;
  onOpenImport: () => void;
  onLoadSampleData: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function RegistryView({
  students,
  template,
  loading,
  onAddStudent,
  onEditStudent,
  onZoomPhoto,
  onOpenPhotoStudio,
  onOpenCards,
  onOpenReceipt,
  onOpenImport,
  onLoadSampleData,
  onNotify,
}: RegistryViewProps) {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [exportingPdf, setExportingPdf] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);

  const classes = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.className.trim()) set.add(s.className.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'sv'));
  }, [students]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (classFilter !== 'ALL' && s.className !== classFilter) return false;
      if (statusFilter === 'missing_photo' && s.photoDataUrl) return false;
      if (statusFilter === 'missing_locker' && s.lockerNumber.trim()) return false;
      if (statusFilter === 'unreceipted' && s.receiptStatus === 'kvitterad') return false;
      if (
        statusFilter === 'ready' &&
        (!s.photoDataUrl || s.receiptStatus !== 'kvitterad')
      ) {
        return false;
      }
      if (!q) return true;
      const hay = `${s.firstName} ${s.lastName} ${s.id} ${s.className} ${s.lockerNumber} ${s.email}`.toLowerCase();
      return hay.includes(q);
    });
  }, [students, search, classFilter, statusFilter]);

  const stats = useMemo(() => {
    const total = students.length;
    const withPhoto = students.filter((s) => Boolean(s.photoDataUrl)).length;
    const receipted = students.filter((s) => s.receiptStatus === 'kvitterad').length;
    const printed = students.filter((s) => Boolean(s.cardPrintedAt)).length;
    return { total, withPhoto, receipted, printed };
  }, [students]);

  const handleExportPdf = async () => {
    if (filtered.length === 0) {
      onNotify('info', 'Det finns inga elever i nuvarande urval att exportera.');
      return;
    }
    setExportingPdf(true);
    try {
      const heading =
        classFilter !== 'ALL'
          ? `Klasslista med foton — Klass ${classFilter}`
          : search.trim()
          ? `Elevkatalog — Sökning "${search.trim()}"`
          : 'Elevkatalog med foton — Alla klasser';
      await exportClassPhotoDirectoryPdf(
        filtered,
        heading,
        template.schoolName,
        template.primaryColor
      );
      onNotify('success', `PDF exporterad med ${filtered.length} elever.`);
    } catch {
      onNotify('error', 'Kunde inte skapa PDF-filen.');
    } finally {
      setExportingPdf(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 border border-slate-200 rounded-lg overflow-hidden">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="bg-white p-4 h-20" />
          ))}
        </div>
        <div className="bg-white border border-slate-200 rounded-lg h-80" />
      </div>
    );
  }

  if (students.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 max-w-2xl mx-auto mt-8 text-center">
        <h2 className="font-display font-bold text-2xl text-slate-900 text-balance">
          Välkommen till Skolkortet
        </h2>
        <p className="text-sm text-slate-600 mt-2 max-w-lg mx-auto leading-relaxed">
          Ditt lokala elevregister är tomt. Importera skolans elevlista via CSV, lägg till elever
          manuellt eller ladda in en färdig exempelklass för att prova fotografering, ID-kort för
          Magicard Prima 4 och skåpkvittenser.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1B365D] hover:bg-[#142847] rounded-md transition-colors whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            Importera CSV-fil
          </button>
          <button
            type="button"
            disabled={loadingSample}
            onClick={async () => {
              setLoadingSample(true);
              try {
                await onLoadSampleData();
              } finally {
                setLoadingSample(false);
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4 text-[#1B365D]" />
            {loadingSample
              ? 'Laddar Malmö Neptunigymnasium...'
              : 'Ladda Neptunigymnasium (40 elever · 4 klasser)'}
          </button>
          <button
            type="button"
            onClick={onAddStudent}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 hover:text-slate-900 rounded-md transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Lägg till elev manuellt
          </button>
        </div>

        <p className="text-xs text-slate-500 mt-6">
          All data och alla foton lagras lokalt på din dator i IndexedDB — ingen extern server krävs.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Compact Metric Strip (Single-Elevation, Zero Nested Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="px-5 py-3.5">
          <div className="text-xs text-slate-500">Elever i registret</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono tabular-nums font-semibold text-2xl text-slate-900">
              {stats.total}
            </span>
            <span className="text-xs text-slate-500">{classes.length} klasser</span>
          </div>
        </div>
        <div className="px-5 py-3.5">
          <div className="text-xs text-slate-500">Fotograferade</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono tabular-nums font-semibold text-2xl text-slate-900">
              {stats.withPhoto}
            </span>
            <span className="text-xs text-slate-500">
              av {stats.total} ({Math.round((stats.withPhoto / Math.max(1, stats.total)) * 100)}%)
            </span>
          </div>
        </div>
        <div className="px-5 py-3.5">
          <div className="text-xs text-slate-500">Kvitterade skåp</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono tabular-nums font-semibold text-2xl text-slate-900">
              {stats.receipted}
            </span>
            <span className="text-xs text-slate-500">
              {stats.total - stats.receipted} ej kvitterade
            </span>
          </div>
        </div>
        <div className="px-5 py-3.5">
          <div className="text-xs text-slate-500">Utskrivna ID-kort</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono tabular-nums font-semibold text-2xl text-slate-900">
              {stats.printed}
            </span>
            <span className="text-xs text-slate-500">CR80 Prima 4</span>
          </div>
        </div>
      </div>

      {/* Filter & Actions Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Sök elev, klass, ID eller skåp..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B365D]/20 focus:border-[#1B365D]"
            />
          </div>

          {/* Class Selector */}
          <select
            aria-label="Filtrera på klass"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1B365D]/20 focus:border-[#1B365D]"
          >
            <option value="ALL">Alla klasser ({students.length})</option>
            {classes.map((cls) => {
              const count = students.filter((s) => s.className === cls).length;
              return (
                <option key={cls} value={cls}>
                  Klass {cls} ({count})
                </option>
              );
            })}
          </select>

          {/* Segmented Status Filter */}
          <div className="flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200/70 overflow-x-auto">
            {(
              [
                ['all', 'Alla'],
                ['missing_photo', 'Saknar foto'],
                ['missing_locker', 'Saknar skåp'],
                ['unreceipted', 'Ej kvitterad'],
                ['ready', 'Klara'],
              ] as [StatusFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Right Controls: View Switch + Export */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200/70">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              title="Tabellvy"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Tabell
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              title="Klassfotovy"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                viewMode === 'grid'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Fotogalleri
            </button>
          </div>

          <button
            type="button"
            disabled={exportingPdf || filtered.length === 0}
            onClick={handleExportPdf}
            title="Exportera klassfotokatalog på A4 (upp till 30 elever per sida)"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#142847] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <FileDown className="w-3.5 h-3.5" />
            {exportingPdf ? 'Skapar PDF...' : 'A4-PDF (Lärare)'}
          </button>

          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => {
              downloadStudentsCsv(filtered);
              onNotify('success', `CSV exporterad med ${filtered.length} elever.`);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            CSV
          </button>
        </div>
      </div>

      {/* Results meta line */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-0.5">
        <span>
          Visar <strong className="font-mono tabular-nums text-slate-800">{filtered.length}</strong>{' '}
          av <span className="font-mono tabular-nums">{students.length}</span> elever
          {classFilter !== 'ALL' ? ` · Klass ${classFilter}` : ''}
        </span>
        {(search || classFilter !== 'ALL' || statusFilter !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setClassFilter('ALL');
              setStatusFilter('all');
            }}
            className="text-[#1B365D] hover:underline font-medium"
          >
            Rensa filter
          </button>
        )}
      </div>

      {/* Empty Search Result */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg py-14 px-6 text-center">
          <p className="text-sm font-medium text-slate-800">Inga elever matchar din sökning</p>
          <p className="text-xs text-slate-500 mt-1">
            Prova att ändra klassfilter, sökord eller statusval.
          </p>
        </div>
      ) : viewMode === 'table' ? (
        /* High-Density Table View */
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pl-4 pr-3">Elev</th>
                  <th className="py-2.5 px-3">Klass</th>
                  <th className="py-2.5 px-3">Elev-ID</th>
                  <th className="py-2.5 px-3">Skåp</th>
                  <th className="py-2.5 px-3">Foto</th>
                  <th className="py-2.5 px-3">Kvittens</th>
                  <th className="py-2.5 pl-3 pr-4 text-right">Åtgärder</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((s) => {
                  const initials =
                    `${s.firstName.charAt(0)}${s.lastName.charAt(0)}`.toUpperCase() || 'EL';
                  return (
                    <tr
                      key={s.id}
                      onClick={() => onEditStudent(s)}
                      className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 pl-4 pr-3">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onZoomPhoto(
                                s.id,
                                filtered,
                                e.currentTarget.getBoundingClientRect()
                              );
                            }}
                            title={
                              s.photoDataUrl
                                ? `Zooma in foto på ${s.firstName} ${s.lastName}`
                                : `Visa / lägg till foto för ${s.firstName} ${s.lastName}`
                            }
                            className="apple-tv-thumb cursor-zoom-in w-8 h-10 rounded overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-[#1B365D]/40"
                          >
                            {s.photoDataUrl ? (
                              <img
                                src={s.photoDataUrl}
                                alt={`${s.firstName} ${s.lastName}`}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-[11px] font-semibold text-slate-400">
                                {initials}
                              </span>
                            )}
                          </button>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditStudent(s);
                              }}
                              className="font-medium text-slate-900 hover:text-[#1B365D] hover:underline truncate block text-left"
                            >
                              {s.firstName} {s.lastName}
                            </button>
                            <div className="text-xs text-slate-500 truncate">
                              {s.email || 'Ingen e-post angiven'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-800 whitespace-nowrap">
                        {s.className || '—'}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        {s.id}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {s.lockerNumber.trim() ? (
                          <span className="font-mono tabular-nums text-xs text-slate-700">
                            {s.lockerNumber}
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-amber-700">
                            Saknar skåp
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {s.photoDataUrl ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Foto klart
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Saknar foto
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {s.receiptStatus === 'kvitterad' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Kvitterad
                          </span>
                        ) : (
                          <span className="text-xs text-slate-500">Ej kvitterad</span>
                        )}
                      </td>
                      <td
                        className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenPhotoStudio(s.id)}
                            title="Fotografera elev"
                            className="p-1.5 rounded text-slate-500 hover:text-[#1B365D] hover:bg-slate-100 transition-colors"
                          >
                            <Camera className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenCards(s.id)}
                            title="ID-kort & utskrift"
                            className="p-1.5 rounded text-slate-500 hover:text-[#1B365D] hover:bg-slate-100 transition-colors"
                          >
                            <CreditCard className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenReceipt(s)}
                            title="Skåp & kvittens"
                            className="p-1.5 rounded text-slate-500 hover:text-[#1B365D] hover:bg-slate-100 transition-colors"
                          >
                            <KeyRound className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Compact Teacher-Friendly Class Photo Sheet Grid */
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-2.5">
            {filtered.map((s) => {
              const initials =
                `${s.firstName.charAt(0)}${s.lastName.charAt(0)}`.toUpperCase() || 'EL';
              return (
                <div
                  key={s.id}
                  className="bg-white border border-slate-200 hover:border-slate-300 rounded-md p-2 transition-colors flex flex-col"
                >
                  <button
                    type="button"
                    onClick={(e) =>
                      onZoomPhoto(s.id, filtered, e.currentTarget.getBoundingClientRect())
                    }
                    title={
                      s.photoDataUrl
                        ? `Klicka för att zooma in foto på ${s.firstName} ${s.lastName}`
                        : `Saknar foto — klicka för att visa eller fotografera`
                    }
                    className="apple-tv-thumb cursor-zoom-in aspect-[3/4] w-full rounded bg-slate-100 relative overflow-hidden flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-[#1B365D]/40"
                  >
                    {s.photoDataUrl ? (
                      <img
                        src={s.photoDataUrl}
                        alt={`${s.firstName} ${s.lastName}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover block"
                      />
                    ) : (
                      <div className="text-center px-1.5">
                        <div className="font-display font-bold text-lg text-slate-300 leading-none">
                          {initials}
                        </div>
                        <div className="text-[10px] text-amber-700/80 font-medium mt-1">
                          Saknar foto
                        </div>
                      </div>
                    )}
                  </button>

                  <div className="pt-1.5 flex-1 flex flex-col justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditStudent(s)}
                      title={`Öppna elevkort för ${s.firstName} ${s.lastName}`}
                      className="min-w-0 text-left group/name focus:outline-none"
                    >
                      <div className="font-display font-semibold text-xs text-slate-900 group-hover/name:text-[#1B365D] group-hover/name:underline truncate leading-snug">
                        {s.firstName} {s.lastName}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1 truncate">
                        <span className="font-medium text-slate-700">{s.className || '—'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums truncate">{s.id}</span>
                      </div>
                    </button>

                    <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenPhotoStudio(s.id)}
                        title={s.photoDataUrl ? 'Byt foto' : 'Fotografera elev'}
                        className={`inline-flex items-center gap-1 text-[11px] font-medium hover:underline whitespace-nowrap ${
                          s.photoDataUrl ? 'text-[#1B365D]' : 'text-amber-700'
                        }`}
                      >
                        <Camera className="w-3 h-3 shrink-0" />
                        {s.photoDataUrl ? 'Foto' : 'Ta foto'}
                      </button>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => onOpenCards(s.id)}
                          title="ID-kort & utskrift"
                          className="p-1 rounded text-slate-400 hover:text-[#1B365D] hover:bg-slate-100 transition-colors"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenReceipt(s)}
                          title="Skåp & kvittens"
                          className="p-1 rounded text-slate-400 hover:text-[#1B365D] hover:bg-slate-100 transition-colors"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Subtle Bottom Action Hint for PDF */}
      {filtered.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1">
          <span>
            Klicka på en bild för att zooma in, eller på elevens namn för att öppna elevkortet.
          </span>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1 text-slate-600 hover:text-[#1B365D] font-medium"
          >
            <Download className="w-3.5 h-3.5" />
            Skriv ut / ladda ner visad klass som A4-fotokatalog (upp till 30 elever/ark)
          </button>
        </div>
      )}
    </div>
  );
}
