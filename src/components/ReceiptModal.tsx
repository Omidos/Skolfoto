import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Eraser,
  Eye,
  EyeOff,
  FileDown,
  PenLine,
  RefreshCw,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { formatSvDateTime, ReceiptMethod, Student, isDemoStudent } from '../types';
import { useCopyFeedback } from '../lib/clipboard';
import { exportSingleReceiptPdf } from '../lib/pdfExport';

interface ReceiptModalProps {
  student: Student;
  schoolName: string;
  primaryColor: string;
  termsText: string;
  onClose: () => void;
  onSaveReceipt: (
    studentId: string,
    payload: {
      method: ReceiptMethod;
      imageDataUrl: string;
      note: string;
    }
  ) => Promise<void>;
  onResetReceipt: (studentId: string) => Promise<void>;
}

export function ReceiptModal({
  student,
  schoolName,
  primaryColor,
  termsText,
  onClose,
  onSaveReceipt,
  onResetReceipt,
}: ReceiptModalProps) {
  const [viewingSaved, setViewingSaved] = useState<boolean>(
    student.receiptStatus === 'kvitterad' && Boolean(student.receiptImageDataUrl)
  );
  const [mode, setMode] = useState<ReceiptMethod>('signatur');
  const [showPin, setShowPin] = useState(false);
  const [note, setNote] = useState(student.receiptNote || '');
  const [saving, setSaving] = useState(false);
  const { copiedKey, copy } = useCopyFeedback();

  // Signature canvas refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [hasSignature, setHasSignature] = useState(false);

  // Photo receipt state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  useEffect(() => {
    if (mode !== 'foto') stopCamera();
  }, [mode, stopCamera]);

  // Initialize signature canvas crisp white background
  const clearSignature = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Subtle baseline
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(24, canvas.height - 34);
    ctx.lineTo(canvas.width - 24, canvas.height - 34);
    ctx.stroke();
    setHasSignature(false);
  }, []);

  useEffect(() => {
    if (!viewingSaved && mode === 'signatur') {
      const id = requestAnimationFrame(() => clearSignature());
      return () => cancelAnimationFrame(id);
    }
  }, [viewingSaved, mode, clearSignature]);

  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasCoords(e);
    drawingRef.current = true;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasSignature(true);
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const startReceiptCamera = async () => {
    setCameraError(null);
    stopCamera();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Kamera saknas. Ladda upp ett foto av papperskvittensen istället.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch {
      setCameraError(
        'Kunde inte öppna kameran. Tillåt kamerabehörighet eller ladda upp ett foto från fil.'
      );
    }
  };

  const captureReceiptPhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const maxW = 1000;
    const scale = Math.min(1, maxW / video.videoWidth);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    setPhotoPreview(canvas.toDataURL('image/jpeg', 0.85));
    stopCamera();
  };

  const handleUploadReceiptPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1000;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setPhotoPreview(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSave = async () => {
    let imageDataUrl = '';
    if (mode === 'signatur') {
      if (!hasSignature || !canvasRef.current) return;
      imageDataUrl = canvasRef.current.toDataURL('image/jpeg', 0.9);
    } else {
      if (!photoPreview) return;
      imageDataUrl = photoPreview;
    }

    setSaving(true);
    try {
      await onSaveReceipt(student.id, {
        method: mode,
        imageDataUrl,
        note: note.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#1B365D] text-white flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs text-white/75">{schoolName} · {isDemoStudent(student) ? "Fiktiv demokvittens" : "Elevskåp & PIN"}</div>
            <h2 className="font-display font-bold text-lg truncate">
              Kvittens — {student.firstName} {student.lastName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Stäng"
            className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Student Locker & PIN Summary Strip */}
          <div className="grid grid-cols-3 bg-slate-50 border border-slate-200 rounded-lg divide-x divide-slate-200">
            <div className="p-3.5">
              <div className="text-[11px] text-slate-500">Klass · Elev-ID</div>
              <div className="text-sm font-semibold text-slate-900 mt-0.5">
                {student.className || '—'}{' '}
                <span className="font-mono tabular-nums font-normal text-slate-500">
                  · {student.id}
                </span>
              </div>
            </div>
            <div className="p-3.5">
              <div className="text-[11px] text-slate-500">Tilldelat skåp</div>
              <div className="font-mono tabular-nums text-base font-bold text-[#1B365D] mt-0.5">
                {student.lockerNumber || 'Ej tilldelat'}
              </div>
            </div>
            <div className="p-3.5 flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] text-slate-500">Personlig PIN-kod</div>
                <div className="font-mono tabular-nums text-base font-bold text-slate-900 mt-0.5">
                  {student.lockerPin ? (showPin ? student.lockerPin : '••••') : '—'}
                </div>
              </div>
              {student.lockerPin && (
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowPin((v) => !v)}
                    title={showPin ? 'Dölj PIN' : 'Visa PIN'}
                    className="p-1.5 rounded text-slate-600 hover:bg-slate-200/70 transition-colors"
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void copy('modal-pin', student.lockerPin)}
                    title="Kopiera PIN-kod"
                    className="p-1.5 rounded text-slate-600 hover:bg-slate-200/70 transition-colors"
                  >
                    {copiedKey === 'modal-pin' ? (
                      <Check className="w-4 h-4 text-emerald-700" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>

          {viewingSaved ? (
            /* Saved Receipt Review View */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span>
                  Status: <strong className="text-emerald-700">Kvitterad</strong> · Metod:{' '}
                  <strong>
                    {student.receiptMethod === 'foto'
                      ? 'Fotograferad papperskvittens'
                      : 'Digital skärmsignatur'}
                  </strong>
                </span>
                <span className="font-mono tabular-nums">
                  {formatSvDateTime(student.receiptSignedAt)}
                </span>
              </div>

              {student.receiptImageDataUrl && (
                <div className="border border-slate-200 rounded-lg bg-slate-50 p-3 flex items-center justify-center">
                  <img
                    src={student.receiptImageDataUrl}
                    alt="Sparad kvittens"
                    referrerPolicy="no-referrer"
                    className="max-h-72 object-contain rounded"
                  />
                </div>
              )}

              {student.receiptNote && (
                <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-3 py-2">
                  Anteckning: {student.receiptNote}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      exportSingleReceiptPdf(student, schoolName, termsText, primaryColor)
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#142847] rounded-md transition-colors whitespace-nowrap"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    Ladda ner PDF-kvitto
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewingSaved(false)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Ta ny kvittens
                  </button>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await onResetReceipt(student.id);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Återställ kvittens
                </button>
              </div>
            </div>
          ) : (
            /* Capture New Receipt View */
            <>
              <div className="text-xs text-slate-600 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                {termsText}
              </div>

              {/* Dual Mode Segmented Switch */}
              <div className="flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200/80">
                <button
                  type="button"
                  onClick={() => setMode('signatur')}
                  className={`flex-1 inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    mode === 'signatur'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <PenLine className="w-3.5 h-3.5" />
                  Skriv under direkt på skärmen
                </button>
                <button
                  type="button"
                  onClick={() => setMode('foto')}
                  className={`flex-1 inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    mode === 'foto'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  Foto av papperskvittens
                </button>
              </div>

              {mode === 'signatur' ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      Elevens namnteckning (finger, penna eller mus)
                    </span>
                    <button
                      type="button"
                      onClick={clearSignature}
                      className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900"
                    >
                      <Eraser className="w-3.5 h-3.5" />
                      Rensa
                    </button>
                  </div>
                  <div className="border-2 border-dashed border-slate-300 rounded-lg overflow-hidden bg-white">
                    <canvas
                      ref={canvasRef}
                      width={680}
                      height={220}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onPointerCancel={handlePointerUp}
                      className="w-full h-[200px] touch-none cursor-crosshair block"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="relative bg-slate-950 rounded-lg overflow-hidden border border-slate-200 min-h-[220px] flex items-center justify-center">
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className={`w-full max-h-[300px] object-contain ${
                        cameraActive && !photoPreview ? 'block' : 'hidden'
                      }`}
                    />
                    {photoPreview && (
                      <img
                        src={photoPreview}
                        alt="Fotograferad kvittens"
                        referrerPolicy="no-referrer"
                        className="w-full max-h-[300px] object-contain"
                      />
                    )}
                    {!cameraActive && !photoPreview && (
                      <div className="text-center p-6 max-w-xs">
                        <Camera className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {cameraError ||
                            'Ta ett foto av den underskrivna papperskvittensen eller ladda upp en bild.'}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!photoPreview ? (
                      <>
                        {cameraActive ? (
                          <button
                            type="button"
                            onClick={captureReceiptPhoto}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#142847] rounded-md"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            Ta foto av kvittens
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={startReceiptCamera}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#142847] rounded-md"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            Starta kamera
                          </button>
                        )}
                        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          Ladda upp bildfil
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleUploadReceiptPhoto}
                            className="hidden"
                          />
                        </label>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPhotoPreview(null)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Ta ny bild
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Optional note */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Anteckning (valfritt)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="t.ex. Utdelat på expeditionen, nytt hänglås"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-[#1B365D]"
                />
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        {!viewingSaved && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap"
            >
              Avbryt
            </button>
            <button
              type="button"
              disabled={
                saving ||
                (mode === 'signatur' && !hasSignature) ||
                (mode === 'foto' && !photoPreview)
              }
              onClick={handleSave}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#1B365D] hover:bg-[#142847] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              {saving ? 'Sparar...' : 'Bekräfta & spara kvittens'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
