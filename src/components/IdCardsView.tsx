import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  Copy,
  Download,
  FileDown,
  Package,
  Printer,
  RotateCcw,
  Ruler,
  Sliders,
  Square,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {
  AppSettings,
  CardCodeField,
  CardCodeType,
  CardLayoutStyle,
  CardTemplate,
  DEFAULT_CARD_TEMPLATE,
  getStudentPhotoFilename,
  Student,
} from '../types';
import { useCopyFeedback } from '../lib/clipboard';
import { exportMagicardPackageZip } from '../lib/cardRenderer';
import { exportIdCardsPdf, exportPrintCalibrationPdf } from '../lib/pdfExport';
import { IdCardPreview } from './IdCardPreview';

interface IdCardsViewProps {
  students: Student[];
  initialStudentId?: string | null;
  template: CardTemplate;
  settings: AppSettings;
  onUpdateTemplate: (tpl: CardTemplate) => Promise<void>;
  onUpdateSettings: (settings: AppSettings) => Promise<void>;
  onTriggerDirectPrint: (targetStudents: Student[]) => void;
  onTriggerCalibrationPrint: () => void;
  onMarkPrinted: (studentIds: string[]) => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const COLOR_PRESETS = [
  { name: 'Malmögrön', primary: '#006837', accent: '#8BB8E8' },
  { name: 'Neptuni Havsblå', primary: '#00527A', accent: '#9ABEAA' },
  { name: 'Malmö Gripröd', primary: '#B91C2E', accent: '#006837' },
  { name: 'Marinblå', primary: '#1B365D', accent: '#3B6BA5' },
];

export function IdCardsView({
  students,
  initialStudentId,
  template,
  settings,
  onUpdateTemplate,
  onUpdateSettings,
  onTriggerDirectPrint,
  onTriggerCalibrationPrint,
  onMarkPrinted,
  onNotify,
}: IdCardsViewProps) {
  const [rightTab, setRightTab] = useState<'template' | 'queue'>('template');
  const [previewId, setPreviewId] = useState<string>(
    initialStudentId || students[0]?.id || ''
  );
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => {
    if (initialStudentId) return new Set([initialStudentId]);
    return new Set(students[0] ? [students[0].id] : []);
  });
  const [queueClass, setQueueClass] = useState('ALL');
  const [include300Dpi, setInclude300Dpi] = useState(true);
  const [busyLabel, setBusyLabel] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const { copiedKey, copy } = useCopyFeedback();

  useEffect(() => {
    if (initialStudentId && students.some((s) => s.id === initialStudentId)) {
      setPreviewId(initialStudentId);
      setSelectedIds(new Set([initialStudentId]));
    }
  }, [initialStudentId, students]);

  useEffect(() => {
    if (!students.some((s) => s.id === previewId) && students[0]) {
      setPreviewId(students[0].id);
    }
  }, [previewId, students]);

  const classes = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.className.trim()) set.add(s.className.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'sv'));
  }, [students]);

  const previewStudent = useMemo(
    () => students.find((s) => s.id === previewId) || students[0] || null,
    [students, previewId]
  );

  const queueFiltered = useMemo(() => {
    if (queueClass === 'ALL') return students;
    return students.filter((s) => s.className === queueClass);
  }, [students, queueClass]);

  const selectedStudents = useMemo(() => {
    const list = students.filter((s) => selectedIds.has(s.id));
    if (list.length > 0) return list;
    return previewStudent ? [previewStudent] : [];
  }, [students, selectedIds, previewStudent]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllFiltered = () => {
    setSelectedIds(new Set(queueFiltered.map((s) => s.id)));
  };

  const selectWithPhotoOnly = () => {
    setSelectedIds(new Set(queueFiltered.filter((s) => Boolean(s.photoDataUrl)).map((s) => s.id)));
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      void onUpdateTemplate({ ...template, logoDataUrl: String(reader.result) });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleExportZip = async () => {
    if (selectedStudents.length === 0) return;
    setBusyLabel('Packar Magicard Prima 4 ZIP...');
    setProgress({ current: 0, total: selectedStudents.length });
    try {
      await exportMagicardPackageZip(
        selectedStudents,
        template,
        settings,
        include300Dpi,
        (current, total) => setProgress({ current, total })
      );
      onNotify(
        'success',
        `Magicard-paket (ZIP) skapat för ${selectedStudents.length} elever.`
      );
    } catch {
      onNotify('error', 'Kunde inte skapa Magicard ZIP-paket.');
    } finally {
      setBusyLabel(null);
      setProgress(null);
    }
  };

  const handleExportPdf = async (mode: 'cr80' | 'a4') => {
    if (selectedStudents.length === 0) return;
    setBusyLabel(mode === 'cr80' ? 'Skapar CR80 PDF...' : 'Skapar A4-ark PDF...');
    setProgress({ current: 0, total: selectedStudents.length });
    try {
      await exportIdCardsPdf(selectedStudents, template, mode, (current, total) =>
        setProgress({ current, total })
      );
      onNotify(
        'success',
        `${mode === 'cr80' ? 'CR80' : 'A4'}-PDF skapad för ${selectedStudents.length} kort.`
      );
    } catch {
      onNotify('error', 'Kunde inte skapa ID-kort PDF.');
    } finally {
      setBusyLabel(null);
      setProgress(null);
    }
  };

  const handleDirectPrint = () => {
    if (selectedStudents.length === 0) return;
    onTriggerDirectPrint(selectedStudents);
  };

  if (students.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
        <p className="text-sm font-medium text-slate-800">Inga elever i registret ännu</p>
        <p className="text-xs text-slate-500 mt-1">
          Lägg till eller importera elever först för att förhandsgranska och skriva ut ID-kort.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Left Column: Live CR80 Card Preview + Magicard Prima 4 Print & Export Actions */}
      <div className="xl:col-span-7 space-y-5">
        {/* Card Stage */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-semibold text-base text-slate-900">
                Förhandsgranskning · CR80 Liggande (85,6 × 54 mm)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Retransfer kantlös design anpassad för Magicard Prima 4 (300 DPI)
              </p>
            </div>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={template.bleedPreview}
                  onChange={(e) =>
                    void onUpdateTemplate({ ...template, bleedPreview: e.target.checked })
                  }
                  className="rounded border-slate-300 text-[#1B365D] focus:ring-[#1B365D]"
                />
                Säkerhetszon
              </label>

              <select
                aria-label="Välj elev för förhandsgranskning"
                value={previewStudent?.id || ''}
                onChange={(e) => setPreviewId(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-800 max-w-[200px]"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.firstName} {s.lastName} ({s.className || '—'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-slate-100/90 border border-slate-200/80 rounded-lg p-5 sm:p-8 flex items-center justify-center">
            {previewStudent && (
              <div className="w-full max-w-[480px]">
                <IdCardPreview
                  student={previewStudent}
                  template={template}
                  showBleedGuide={template.bleedPreview}
                />
              </div>
            )}
          </div>
        </div>

        {/* Magicard Prima 4 Output & Export Panel */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h3 className="font-display font-semibold text-sm text-slate-900">
                Utskrift &amp; export till Magicard Prima 4
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Valt urval:{' '}
                <strong className="font-mono tabular-nums text-slate-800">
                  {selectedStudents.length}
                </strong>{' '}
                {selectedStudents.length === 1 ? 'elevkort' : 'elevkort'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onMarkPrinted(selectedStudents.map((s) => s.id))}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B365D] hover:underline whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              Markera urval som utskrivet
            </button>
          </div>

          {busyLabel && progress && (
            <div className="p-3 bg-[#F2F6FB] border border-[#1B365D]/20 rounded-md space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-[#1B365D]">
                <span>{busyLabel}</span>
                <span className="font-mono tabular-nums">
                  {progress.current} / {progress.total}
                </span>
              </div>
              <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1B365D] transition-all duration-150"
                  style={{
                    width: `${Math.round((progress.current / Math.max(1, progress.total)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Direct Print & PDF Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={Boolean(busyLabel)}
              onClick={handleDirectPrint}
              className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1B365D] hover:bg-[#142847] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Skriv ut direkt (CR80 Prima 4)
            </button>

            <button
              type="button"
              disabled={Boolean(busyLabel)}
              onClick={handleExportZip}
              className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
            >
              <Package className="w-4 h-4 text-[#1B365D]" />
              Exportera Magicard-paket (ZIP)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              disabled={Boolean(busyLabel)}
              onClick={() => handleExportPdf('cr80')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5" />
              CR80 PDF (1 kort/sida för Prima 4)
            </button>
            <button
              type="button"
              disabled={Boolean(busyLabel)}
              onClick={() => handleExportPdf('a4')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              A4-ark PDF med skärmärken
            </button>
          </div>

          {/* Magicard ZIP Config */}
          <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="block text-xs font-medium text-slate-600">
                  Bildsökväg i Magicard CSV (t.ex. TrustID / CardExchange)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const samplePath = `${settings.magicardPhotoPrefix || 'foto\\'}${
                      previewStudent ? getStudentPhotoFilename(previewStudent) : 'UTBAHG.jpg'
                    }`;
                    void copy('magicard-path', samplePath);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1B365D] hover:underline whitespace-nowrap shrink-0"
                >
                  {copiedKey === 'magicard-path' ? (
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
              <input
                type="text"
                value={settings.magicardPhotoPrefix}
                onChange={(e) =>
                  void onUpdateSettings({ ...settings, magicardPhotoPrefix: e.target.value })
                }
                placeholder="foto\"
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:border-[#1B365D]"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer pb-1.5 select-none">
              <input
                type="checkbox"
                checked={include300Dpi}
                onChange={(e) => setInclude300Dpi(e.target.checked)}
                className="rounded border-slate-300 text-[#1B365D] focus:ring-[#1B365D]"
              />
              Inkludera färdiga 300 DPI kortbilder (PNG) i ZIP
            </label>
          </div>

          {/* Print Calibration & Scale-Check Safeguards (CR80 + A4) */}
          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <Ruler className="w-3.5 h-3.5 text-[#1B365D]" />
                Utskriftskalibrering &amp; skalkontroll (före batchutskrift)
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                CR80 85,6 × 54 mm · Skala 100 % · 0 mm marginal
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onTriggerCalibrationPrint}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#1B365D] bg-[#F2F6FB] border border-[#1B365D]/25 hover:bg-[#E8EFF7] rounded-md transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                Skriv ut kalibreringskort (CR80)
              </button>
              <button
                type="button"
                onClick={() => {
                  exportPrintCalibrationPdf('cr80', template.schoolName);
                  onNotify('success', 'CR80-kalibreringskort (PDF) nedladdat.');
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
              >
                <FileDown className="w-3.5 h-3.5" />
                Kalibrerings-PDF (CR80)
              </button>
              <button
                type="button"
                onClick={() => {
                  exportPrintCalibrationPdf('a4', template.schoolName);
                  onNotify('success', 'A4-kalibreringsark (PDF) nedladdat.');
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
              >
                <FileDown className="w-3.5 h-3.5" />
                Kalibrerings-PDF (A4)
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Verifiera att <span className="font-mono text-[11px] text-slate-800">50 mm</span>- och{' '}
              <span className="font-mono text-[11px] text-slate-800">100 mm</span>-linjalerna mäter
              exakt och att{' '}
              <span className="font-mono text-[11px] text-slate-800">
                Papper: CR80 (85,6×54 mm) · Marginaler: Inga · Skala: 100 % · Bakgrundsgrafik: På
              </span>{' '}
              är valt i utskriftsdialogen innan större serier skrivs ut på Magicard Prima 4.
            </p>
          </div>
        </div>
      </div>

      {/* Right Column: Template Editor / Print Queue */}
      <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
        {/* Segmented Tab Header */}
        <div className="p-2 bg-slate-50 border-b border-slate-200 flex items-center gap-1">
          <button
            type="button"
            onClick={() => setRightTab('template')}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              rightTab === 'template'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200/70'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            Mallredigerare
          </button>
          <button
            type="button"
            onClick={() => setRightTab('queue')}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              rightTab === 'queue'
                ? 'bg-white text-slate-900 shadow-xs border border-slate-200/70'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Utskriftskö ({selectedStudents.length})
          </button>
        </div>

        {rightTab === 'template' ? (
          <div className="p-5 space-y-5">
            {/* Card Layout Style */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-700">Kortdesign &amp; stil</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['neptuni_light', 'Malmö Neptuni (Ljus)'],
                    ['classic_band', 'Färgat sidhuvud'],
                  ] as [CardLayoutStyle, string][]
                ).map(([style, label]) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => void onUpdateTemplate({ ...template, cardStyle: style })}
                    className={`py-2 px-2.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                      (template.cardStyle || 'neptuni_light') === style
                        ? 'bg-[#1B365D] text-white border-[#1B365D]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* School Identity */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Skolans namn
                </label>
                <input
                  type="text"
                  value={template.schoolName}
                  onChange={(e) =>
                    void onUpdateTemplate({ ...template, schoolName: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1B365D]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Underrubrik / Läsår
                </label>
                <input
                  type="text"
                  value={template.subtitle}
                  onChange={(e) =>
                    void onUpdateTemplate({ ...template, subtitle: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1B365D]"
                />
              </div>
            </div>

            {/* Colors */}
            <div className="space-y-2.5 pt-4 border-t border-slate-100">
              <div className="text-xs font-medium text-slate-700">Kortets profilfärg</div>
              <div className="flex flex-wrap items-center gap-2">
                {COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() =>
                      void onUpdateTemplate({
                        ...template,
                        primaryColor: preset.primary,
                        accentColor: preset.accent,
                      })
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-md border transition-colors ${
                      template.primaryColor.toLowerCase() === preset.primary.toLowerCase()
                        ? 'border-[#1B365D] bg-[#F2F6FB] font-medium text-slate-900'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-xs shrink-0"
                      style={{ backgroundColor: preset.primary }}
                    />
                    {preset.name}
                  </button>
                ))}
                <label className="inline-flex items-center gap-1.5 px-2 py-1 text-xs border border-slate-200 rounded-md cursor-pointer text-slate-700 hover:bg-slate-50">
                  <input
                    type="color"
                    value={template.primaryColor}
                    onChange={(e) =>
                      void onUpdateTemplate({ ...template, primaryColor: e.target.value })
                    }
                    className="w-4 h-4 border-0 p-0 bg-transparent cursor-pointer"
                  />
                  Egen
                </label>
              </div>
            </div>

            {/* Logo Upload */}
            <div className="space-y-2 pt-4 border-t border-slate-100">
              <div className="text-xs font-medium text-slate-700">Skollogotyp (valfritt)</div>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  {template.logoDataUrl ? 'Byt logotyp' : 'Ladda upp logotyp'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                {template.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      void onUpdateTemplate({ ...template, logoDataUrl: undefined })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-red-700 hover:bg-red-50 rounded-md"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Ta bort
                  </button>
                )}
              </div>
            </div>

            {/* Barcode / QR Code Config */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div className="text-xs font-medium text-slate-700">Kod på ID-kortet</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['qr', 'QR-kod'],
                    ['barcode', 'Streckkod 128'],
                    ['none', 'Ingen kod'],
                  ] as [CardCodeType, string][]
                ).map(([type, label]) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => void onUpdateTemplate({ ...template, codeType: type })}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                      template.codeType === type
                        ? 'bg-[#1B365D] text-white border-[#1B365D]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {template.codeType !== 'none' && (
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    Värde i kod (skannas t.ex. i bibliotek/matsal)
                  </label>
                  <select
                    value={template.codeField}
                    onChange={(e) =>
                      void onUpdateTemplate({
                        ...template,
                        codeField: e.target.value as CardCodeField,
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    <option value="id">Elev-ID</option>
                    <option value="personalCode">Personkod</option>
                    <option value="lockerNumber">Skåpnummer</option>
                  </select>
                </div>
              )}
            </div>

            {/* Visible Fields */}
            <div className="space-y-2 pt-4 border-t border-slate-100">
              <div className="text-xs font-medium text-slate-700">Synliga fält</div>
              <div className="flex flex-wrap gap-4 text-xs text-slate-700">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={template.showClass}
                    onChange={(e) =>
                      void onUpdateTemplate({ ...template, showClass: e.target.checked })
                    }
                    className="rounded border-slate-300 text-[#1B365D]"
                  />
                  Klass
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={template.showValidUntil}
                    onChange={(e) =>
                      void onUpdateTemplate({ ...template, showValidUntil: e.target.checked })
                    }
                    className="rounded border-slate-300 text-[#1B365D]"
                  />
                  Giltig t.o.m.
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={template.showLocker}
                    onChange={(e) =>
                      void onUpdateTemplate({ ...template, showLocker: e.target.checked })
                    }
                    className="rounded border-slate-300 text-[#1B365D]"
                  />
                  Skåpnummer
                </label>
              </div>
            </div>

            {/* Footer Text */}
            <div className="pt-4 border-t border-slate-100">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Sidfot på kortet
              </label>
              <input
                type="text"
                value={template.footerText}
                onChange={(e) =>
                  void onUpdateTemplate({ ...template, footerText: e.target.value })
                }
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-[#1B365D]"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => void onUpdateTemplate(DEFAULT_CARD_TEMPLATE)}
                className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Återställ standardmall
              </button>
            </div>
          </div>
        ) : (
          /* Batch Selection Queue */
          <div className="flex flex-col max-h-[600px]">
            <div className="p-3.5 border-b border-slate-200 space-y-2.5">
              <div className="flex items-center gap-2">
                <select
                  value={queueClass}
                  onChange={(e) => setQueueClass(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value="ALL">Alla klasser ({students.length})</option>
                  {classes.map((c) => (
                    <option key={c} value={c}>
                      Klass {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={selectAllFiltered}
                  className="text-[#1B365D] font-medium hover:underline"
                >
                  Välj alla ({queueFiltered.length})
                </button>
                <span className="text-slate-300">·</span>
                <button
                  type="button"
                  onClick={selectWithPhotoOnly}
                  className="text-[#1B365D] font-medium hover:underline"
                >
                  Endast med foto
                </button>
                <span className="text-slate-300">·</span>
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="text-slate-600 hover:underline"
                >
                  Avmarkera
                </button>
              </div>
            </div>

            <div className="overflow-y-auto divide-y divide-slate-100 flex-1">
              {queueFiltered.map((s) => {
                const checked = selectedIds.has(s.id);
                return (
                  <div
                    key={s.id}
                    onClick={() => toggleSelect(s.id)}
                    className={`px-3.5 py-2.5 flex items-center gap-3 cursor-pointer transition-colors ${
                      checked ? 'bg-[#F2F6FB]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      aria-label={`Välj ${s.firstName} ${s.lastName}`}
                      className="text-[#1B365D] shrink-0"
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                    <div className="w-7 h-9 rounded overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center">
                      {s.photoDataUrl ? (
                        <img
                          src={s.photoDataUrl}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[10px] font-semibold text-slate-400">
                          {`${s.firstName.charAt(0)}${s.lastName.charAt(0)}`.toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium text-slate-900 truncate">
                        {s.firstName} {s.lastName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {s.className || '—'} · <span className="font-mono">{s.id}</span>
                        {s.cardPrintedAt ? ' · Utskriven' : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewId(s.id);
                      }}
                      className="text-[11px] font-medium text-slate-600 hover:text-[#1B365D] whitespace-nowrap"
                    >
                      Visa
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
