import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Dices,
  Eye,
  EyeOff,
  FileDown,
  PenLine,
  Save,
  Search,
} from 'lucide-react';
import {
  AppSettings,
  CardTemplate,
  formatSvDate,
  generateRandomPin,
  Student,
} from '../types';
import { exportLockerReportPdf, exportSingleReceiptPdf } from '../lib/pdfExport';

type LockerFilter = 'all' | 'unreceipted' | 'receipted' | 'unassigned';

interface LockersViewProps {
  students: Student[];
  template: CardTemplate;
  settings: AppSettings;
  onUpdateLocker: (studentId: string, lockerNumber: string, lockerPin: string) => Promise<void>;
  onOpenReceipt: (student: Student) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function LockersView({
  students,
  template,
  settings,
  onUpdateLocker,
  onOpenReceipt,
  onNotify,
}: LockersViewProps) {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<LockerFilter>('all');
  const [revealAllPins, setRevealAllPins] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [includePinInPdf, setIncludePinInPdf] = useState(false);

  // Inline quick edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLocker, setEditLocker] = useState('');
  const [editPin, setEditPin] = useState('');

  const classes = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.className.trim()) set.add(s.className.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'sv'));
  }, [students]);

  // Detect duplicate locker assignments
  const duplicateLockers = useMemo(() => {
    const counts = new Map<string, number>();
    students.forEach((s) => {
      const k = s.lockerNumber.trim().toLowerCase();
      if (k) counts.set(k, (counts.get(k) ?? 0) + 1);
    });
    const dupes = new Set<string>();
    counts.forEach((count, key) => {
      if (count > 1) dupes.add(key);
    });
    return dupes;
  }, [students]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (classFilter !== 'ALL' && s.className !== classFilter) return false;
      if (statusFilter === 'receipted' && s.receiptStatus !== 'kvitterad') return false;
      if (statusFilter === 'unreceipted' && s.receiptStatus === 'kvitterad') return false;
      if (statusFilter === 'unassigned' && s.lockerNumber.trim()) return false;
      if (!q) return true;
      return `${s.firstName} ${s.lastName} ${s.id} ${s.className} ${s.lockerNumber}`
        .toLowerCase()
        .includes(q);
    });
  }, [students, search, classFilter, statusFilter]);

  const stats = useMemo(() => {
    const assigned = students.filter((s) => Boolean(s.lockerNumber.trim())).length;
    const receipted = students.filter((s) => s.receiptStatus === 'kvitterad').length;
    const missing = students.length - assigned;
    return { assigned, receipted, unreceipted: students.length - receipted, missing };
  }, [students]);

  const startInlineEdit = (s: Student) => {
    setEditingId(s.id);
    setEditLocker(s.lockerNumber);
    setEditPin(s.lockerPin);
  };

  const commitInlineEdit = async (studentId: string) => {
    const cleanLocker = editLocker.trim();
    if (cleanLocker) {
      const conflict = students.find(
        (other) =>
          other.id !== studentId &&
          other.lockerNumber.trim().toLowerCase() === cleanLocker.toLowerCase()
      );
      if (conflict) {
        onNotify(
          'info',
          `Obs: Skåp ${cleanLocker} är även tilldelat ${conflict.firstName} ${conflict.lastName}.`
        );
      }
    }
    await onUpdateLocker(studentId, cleanLocker, editPin.trim());
    setEditingId(null);
  };

  const togglePinVisibility = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleExportReport = async () => {
    if (filtered.length === 0) return;
    const heading =
      classFilter !== 'ALL'
        ? `Skåp- och kvittensrapport — Klass ${classFilter}`
        : 'Skåp- och kvittensrapport — Alla klasser';
    await exportLockerReportPdf(
      filtered,
      heading,
      template.schoolName,
      includePinInPdf,
      template.primaryColor
    );
    onNotify('success', `Skåprapport (PDF) exporterad för ${filtered.length} elever.`);
  };

  if (students.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
        <p className="text-sm font-medium text-slate-800">Inga elever i registret ännu</p>
        <p className="text-xs text-slate-500 mt-1">
          Importera elever via CSV eller lägg till en elev för att dela ut skåp och PIN-koder.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="px-5 py-3.5">
          <div className="text-xs text-slate-500">Tilldelade skåp</div>
          <div className="font-mono tabular-nums font-semibold text-2xl text-slate-900 mt-1">
            {stats.assigned}
          </div>
        </div>
        <div className="px-5 py-3.5">
          <div className="text-xs text-slate-500">Kvitterade av elev</div>
          <div className="font-mono tabular-nums font-semibold text-2xl text-emerald-700 mt-1">
            {stats.receipted}
          </div>
        </div>
        <div className="px-5 py-3.5">
          <div className="text-xs text-slate-500">Ej kvitterade</div>
          <div className="font-mono tabular-nums font-semibold text-2xl text-amber-700 mt-1">
            {stats.unreceipted}
          </div>
        </div>
        <div className="px-5 py-3.5">
          <div className="text-xs text-slate-500">Saknar skåpnummer</div>
          <div className="font-mono tabular-nums font-semibold text-2xl text-slate-900 mt-1">
            {stats.missing}
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Sök elev, klass eller skåp..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:border-[#1B365D]"
            />
          </div>

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-md text-slate-800"
          >
            <option value="ALL">Alla klasser</option>
            {classes.map((c) => (
              <option key={c} value={c}>
                Klass {c}
              </option>
            ))}
          </select>

          <div className="flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200/70">
            {(
              [
                ['all', 'Alla'],
                ['unreceipted', 'Ej kvitterade'],
                ['receipted', 'Kvitterade'],
                ['unassigned', 'Saknar skåp'],
              ] as [LockerFilter, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setStatusFilter(k)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === k
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setRevealAllPins((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap"
          >
            {revealAllPins ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {revealAllPins ? 'Dölj alla PIN' : 'Visa alla PIN'}
          </button>

          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={includePinInPdf}
              onChange={(e) => setIncludePinInPdf(e.target.checked)}
              className="rounded border-slate-300 text-[#1B365D]"
            />
            PIN i PDF
          </label>

          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleExportReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#142847] disabled:opacity-50 rounded-md whitespace-nowrap"
          >
            <FileDown className="w-3.5 h-3.5" />
            Skåprapport PDF
          </button>
        </div>
      </div>

      {/* Locker Assignment & Receipt Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                <th className="py-2.5 pl-4 pr-3">Elev</th>
                <th className="py-2.5 px-3">Klass</th>
                <th className="py-2.5 px-3">Skåpnummer</th>
                <th className="py-2.5 px-3">PIN-kod</th>
                <th className="py-2.5 px-3">Kvittens</th>
                <th className="py-2.5 pl-3 pr-4 text-right">Åtgärd</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((s) => {
                const isEditing = editingId === s.id;
                const isDupe =
                  Boolean(s.lockerNumber.trim()) &&
                  duplicateLockers.has(s.lockerNumber.trim().toLowerCase());
                const pinVisible = revealAllPins || revealedIds.has(s.id);

                return (
                  <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 pl-4 pr-3">
                      <div className="font-medium text-slate-900">
                        {s.firstName} {s.lastName}
                      </div>
                      <div className="text-xs font-mono tabular-nums text-slate-500">ID {s.id}</div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                      {s.className || '—'}
                    </td>

                    {/* Locker Number */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editLocker}
                          onChange={(e) => setEditLocker(e.target.value)}
                          placeholder="t.ex. A-104"
                          className="w-24 px-2 py-1 text-xs font-mono border border-[#1B365D] rounded focus:outline-none"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => startInlineEdit(s)}
                          className="inline-flex items-center gap-1.5 font-mono tabular-nums text-xs font-medium text-slate-900 hover:text-[#1B365D]"
                          title="Klicka för att ändra skåp och PIN"
                        >
                          {s.lockerNumber || (
                            <span className="font-sans font-normal text-slate-400 underline decoration-dotted">
                              Tilldela skåp
                            </span>
                          )}
                          {isDupe && (
                            <AlertTriangle
                              className="w-3.5 h-3.5 text-amber-600"
                              aria-label="Dubblett på skåpnummer"
                            />
                          )}
                        </button>
                      )}
                    </td>

                    {/* PIN Code */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="text"
                            value={editPin}
                            onChange={(e) => setEditPin(e.target.value)}
                            placeholder="PIN"
                            className="w-20 px-2 py-1 text-xs font-mono border border-[#1B365D] rounded focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setEditPin(generateRandomPin(4))}
                            title="Slumpa PIN"
                            className="p-1 text-slate-600 hover:text-[#1B365D] bg-slate-100 rounded"
                          >
                            <Dices className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : s.lockerPin ? (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-mono tabular-nums text-xs text-slate-800">
                            {pinVisible ? s.lockerPin : '••••'}
                          </span>
                          <button
                            type="button"
                            onClick={() => togglePinVisibility(s.id)}
                            aria-label={pinVisible ? 'Dölj PIN' : 'Visa PIN'}
                            className="p-1 text-slate-400 hover:text-slate-700"
                          >
                            {pinVisible ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startInlineEdit(s)}
                          className="text-xs text-slate-400 hover:text-[#1B365D]"
                        >
                          —
                        </button>
                      )}
                    </td>

                    {/* Receipt Status */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {s.receiptStatus === 'kvitterad' ? (
                        <div className="inline-flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Kvitterad
                          </span>
                          <span className="text-[11px] text-slate-500">
                            · {s.receiptMethod === 'foto' ? 'Foto' : 'Signatur'} ·{' '}
                            <span className="font-mono tabular-nums">
                              {formatSvDate(s.receiptSignedAt)}
                            </span>
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-amber-700 font-medium">Ej kvitterad</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => commitInlineEdit(s.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#142847] rounded"
                          >
                            <Save className="w-3.5 h-3.5" />
                            Spara
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900"
                          >
                            Avbryt
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startInlineEdit(s)}
                            className="text-xs font-medium text-slate-600 hover:text-slate-900"
                          >
                            Ändra
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenReceipt(s)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                              s.receiptStatus === 'kvitterad'
                                ? 'text-slate-700 bg-white border border-slate-300 hover:bg-slate-50'
                                : 'text-white bg-[#1B365D] hover:bg-[#142847]'
                            }`}
                          >
                            {s.receiptStatus === 'kvitterad' ? (
                              <>
                                {s.receiptMethod === 'foto' ? (
                                  <Camera className="w-3.5 h-3.5" />
                                ) : (
                                  <PenLine className="w-3.5 h-3.5" />
                                )}
                                Visa kvitto
                              </>
                            ) : (
                              <>
                                <PenLine className="w-3.5 h-3.5" />
                                Kvittera
                              </>
                            )}
                          </button>
                          {s.receiptStatus === 'kvitterad' && (
                            <button
                              type="button"
                              onClick={() =>
                                exportSingleReceiptPdf(
                                  s,
                                  template.schoolName,
                                  settings.receiptTermsText,
                                  template.primaryColor
                                )
                              }
                              title="Ladda ner individuellt PDF-kvitto"
                              className="p-1.5 rounded text-slate-500 hover:text-[#1B365D] hover:bg-slate-100"
                            >
                              <FileDown className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
