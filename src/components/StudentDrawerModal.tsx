import React, { useEffect, useState } from 'react';
import {
  Camera,
  CreditCard,
  Dices,
  KeyRound,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  formatSvDateTime,
  generateRandomPin,
  generateUtbStudentId,
  getStudentPhotoFilename,
  Student,
} from '../types';
import { isDemoStudent } from '../types';

interface StudentDrawerModalProps {
  student: Student | null;
  isNew: boolean;
  existingIds: string[];
  existingClasses: string[];
  onClose: () => void;
  onSave: (student: Student) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  onOpenPhotoStudio?: (studentId: string) => void;
  onOpenCards?: (studentId: string) => void;
  onOpenReceipt?: (student: Student) => void;
  onZoomPhoto?: (studentId: string, rect: DOMRect) => void;
}

export function StudentDrawerModal({
  student,
  isNew,
  existingIds,
  existingClasses,
  onClose,
  onSave,
  onDelete,
  onOpenPhotoStudio,
  onOpenCards,
  onOpenReceipt,
  onZoomPhoto,
}: StudentDrawerModalProps) {
  const [idManuallyEdited, setIdManuallyEdited] = useState(!isNew);
  const [form, setForm] = useState<Student>(() => {
    if (student) return { ...student };
    const now = new Date().toISOString();
    const nextYear = `${new Date().getFullYear() + 1}-06-15`;
    return {
      id: '',
      firstName: '',
      lastName: '',
      className: existingClasses[0] || '',
      email: '',
      personalCode: '',
      validUntil: nextYear,
      lockerNumber: '',
      lockerPin: '',
      receiptStatus: 'ej_kvitterad',
      createdAt: now,
      updatedAt: now,
    };
  });

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 600;
        canvas.height = 800;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const imgRatio = img.width / img.height;
        const targetRatio = 600 / 800;
        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;
        if (imgRatio > targetRatio) {
          sw = img.height * targetRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / targetRatio;
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 600, 800);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
        setForm((prev) => ({
          ...prev,
          photoDataUrl: dataUrl,
          photoFilename: getStudentPhotoFilename({ id: prev.id || 'elev' }),
          photoUpdatedAt: new Date().toISOString(),
        }));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmedId = form.id.trim();
    if (!trimmedId) {
      setError('Elev-ID måste anges.');
      return;
    }
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError('Både förnamn och efternamn krävs.');
      return;
    }
    if (isNew && existingIds.includes(trimmedId)) {
      setError(`Elev-ID "${trimmedId}" finns redan i registret.`);
      return;
    }
    setSaving(true);
    try {
      await onSave({
        ...form,
        id: trimmedId,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        className: form.className.trim(),
        email: form.email.trim(),
        personalCode: form.personalCode.trim(),
        lockerNumber: form.lockerNumber.trim(),
        lockerPin: form.lockerPin.trim(),
        photoFilename: form.photoDataUrl
          ? getStudentPhotoFilename({ id: trimmedId })
          : form.photoFilename,
        updatedAt: new Date().toISOString(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kunde inte spara elev.');
    } finally {
      setSaving(false);
    }
  };

  const initials =
    `${form.firstName.charAt(0)}${form.lastName.charAt(0)}`.toUpperCase() || 'EL';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? 'Lägg till elev' : `${form.firstName} ${form.lastName}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl border border-slate-200/90 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-lg text-slate-900 truncate">
              {isNew ? 'Lägg till elev' : `${form.firstName} ${form.lastName}`}
            </h2>
            {!isNew && isDemoStudent(form) && <p className="text-xs font-semibold text-amber-800">FIKTIV ELEV · DEMODATA</p>}
            <p className="text-xs text-slate-500 mt-0.5">
              {isNew
                ? 'Sparas lokalt i din IndexedDB-databas'
                : `Elev-ID ${form.id} · Klass ${form.className || 'Ej angiven'}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Stäng"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Portrait & Quick Actions */}
          <div className="flex items-start gap-5 pb-5 border-b border-slate-200">
            <button
              type="button"
              disabled={!form.photoDataUrl || !onZoomPhoto || isNew}
              onClick={(e) => {
                if (form.photoDataUrl && onZoomPhoto && !isNew) {
                  onZoomPhoto(form.id, e.currentTarget.getBoundingClientRect());
                }
              }}
              title={form.photoDataUrl && onZoomPhoto && !isNew ? 'Klicka för att zooma in foto' : undefined}
              className={`w-24 h-32 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center ${
                form.photoDataUrl && onZoomPhoto && !isNew ? 'apple-tv-thumb cursor-zoom-in' : ''
              }`}
            >
              {form.photoDataUrl ? (
                <img
                  src={form.photoDataUrl}
                  alt="Elevfoto"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-display font-bold text-xl text-slate-400">
                  {initials}
                </span>
              )}
            </button>

            <div className="flex-1 min-w-0 space-y-3">
              <div>
                <div className="text-sm font-semibold text-slate-900">Elevfoto</div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {form.photoDataUrl
                    ? `Sparad (${form.photoFilename || `${form.id}.jpg`}) · Uppdaterad ${formatSvDateTime(form.photoUpdatedAt)}`
                    : 'Inget foto taget ännu. Fotografera i Fotostudio eller ladda upp en bild.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!isNew && onOpenPhotoStudio && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPhotoStudio(form.id);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#142847] rounded-md transition-colors whitespace-nowrap"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    Fotografera
                  </button>
                )}
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer transition-colors whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  Ladda upp bild
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
                {!isNew && onOpenCards && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCards(form.id);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    ID-kort
                  </button>
                )}
              </div>
            </div>
          </div>

          {error && (
            <div className="px-3.5 py-2.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          {/* Basic Student Details */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-slate-500 tracking-wide">
              Grunduppgifter
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Elev-ID *
                </label>
                <input
                  type="text"
                  value={form.id}
                  disabled={!isNew}
                  onChange={(e) => {
                    setIdManuallyEdited(true);
                    setForm({ ...form, id: e.target.value.toUpperCase() });
                  }}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B365D]/20 focus:border-[#1B365D] disabled:bg-slate-100 disabled:text-slate-500"
                  placeholder="t.ex. UTBAHG"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Klass
                </label>
                <input
                  type="text"
                  list="existing-classes-list"
                  value={form.className}
                  onChange={(e) => setForm({ ...form, className: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B365D]/20 focus:border-[#1B365D]"
                  placeholder="t.ex. NA24A"
                />
                <datalist id="existing-classes-list">
                  {existingClasses.map((cls) => (
                    <option key={cls} value={cls} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Förnamn *
                </label>
                <input
                  type="text"
                  value={form.firstName}
                  onChange={(e) => {
                    const nextFirst = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      firstName: nextFirst,
                      id:
                        isNew && !idManuallyEdited && (nextFirst.trim() || prev.lastName.trim())
                          ? generateUtbStudentId(nextFirst, prev.lastName, existingIds)
                          : prev.id,
                    }));
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B365D]/20 focus:border-[#1B365D]"
                  placeholder="Förnamn"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Efternamn *
                </label>
                <input
                  type="text"
                  value={form.lastName}
                  onChange={(e) => {
                    const nextLast = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      lastName: nextLast,
                      id:
                        isNew && !idManuallyEdited && (prev.firstName.trim() || nextLast.trim())
                          ? generateUtbStudentId(prev.firstName, nextLast, existingIds)
                          : prev.id,
                    }));
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B365D]/20 focus:border-[#1B365D]"
                  placeholder="Efternamn"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  E-post
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B365D]/20 focus:border-[#1B365D]"
                  placeholder="fornamn.efternamn@skola.se"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Personkod / Födelsedatum
                </label>
                <input
                  type="text"
                  value={form.personalCode}
                  onChange={(e) => setForm({ ...form, personalCode: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B365D]/20 focus:border-[#1B365D]"
                  placeholder="ÅÅMMDD"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kort giltigt t.o.m.
                </label>
                <input
                  type="date"
                  value={form.validUntil}
                  onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B365D]/20 focus:border-[#1B365D]"
                />
              </div>
            </div>
          </div>

          {/* Locker & PIN */}
          <div className="pt-5 border-t border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-500 tracking-wide">
                Skåp &amp; PIN-kod
              </h3>
              {!isNew && onOpenReceipt && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenReceipt(form);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B365D] hover:underline whitespace-nowrap"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  {form.receiptStatus === 'kvitterad' ? 'Visa / ny kvittens' : 'Kvittera skåp'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Skåpnummer
                </label>
                <input
                  type="text"
                  value={form.lockerNumber}
                  onChange={(e) => setForm({ ...form, lockerNumber: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B365D]/20 focus:border-[#1B365D]"
                  placeholder="t.ex. A-104"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  PIN-kod
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.lockerPin}
                    onChange={(e) => setForm({ ...form, lockerPin: e.target.value })}
                    className="flex-1 min-w-0 px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B365D]/20 focus:border-[#1B365D]"
                    placeholder="4–6 siffror"
                  />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, lockerPin: generateRandomPin(4) })}
                    title="Slumpa 4-siffrig PIN"
                    className="px-2.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors shrink-0 inline-flex items-center gap-1"
                  >
                    <Dices className="w-3.5 h-3.5" />
                    Slumpa
                  </button>
                </div>
              </div>
            </div>

            {!isNew && (
              <div className="text-xs text-slate-600">
                Kvittensstatus:{' '}
                <span
                  className={
                    form.receiptStatus === 'kvitterad'
                      ? 'font-semibold text-emerald-700'
                      : 'font-semibold text-amber-700'
                  }
                >
                  {form.receiptStatus === 'kvitterad'
                    ? `Kvitterad (${form.receiptMethod === 'foto' ? 'foto' : 'signatur'}) · ${formatSvDateTime(form.receiptSignedAt)}`
                    : 'Ej kvitterad'}
                </span>
              </div>
            )}
          </div>

          {/* Delete danger zone */}
          {!isNew && onDelete && (
            <div className="pt-5 border-t border-slate-200">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 hover:text-red-800"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Ta bort elev från registret
                </button>
              ) : (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between gap-3">
                  <span className="text-xs text-red-800">
                    Bekräfta radering av {form.firstName} {form.lastName}?
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded"
                    >
                      Avbryt
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await onDelete(form.id);
                        onClose();
                      }}
                      className="px-2.5 py-1 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded"
                    >
                      Radera
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </form>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <div className="text-[11px] text-slate-500">
            {!isNew && form.updatedAt ? (
              <span>
                Uppdaterad{' '}
                <span className="font-mono tabular-nums">{formatSvDateTime(form.updatedAt)}</span>
                {form.updatedBy ? ` · ${form.updatedBy}` : ''}
              </span>
            ) : (
              <span />
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
            >
              Avbryt
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={(e) => {
                const formEl = e.currentTarget.closest('div')?.parentElement?.previousElementSibling as HTMLFormElement | null;
                formEl?.requestSubmit();
              }}
              className="px-5 py-2 text-sm font-medium text-white bg-[#1B365D] hover:bg-[#142847] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
            >
              {saving ? 'Sparar...' : isNew ? 'Skapa elev' : 'Spara ändringar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
