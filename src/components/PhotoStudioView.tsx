import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  CameraOff,
  Check,
  Copy,
  FlipHorizontal2,
  FolderCheck,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  ZoomIn,
} from 'lucide-react';
import { getStudentPhotoFilename, Student } from '../types';
import { useCopyFeedback } from '../lib/clipboard';

interface PhotoStudioViewProps {
  students: Student[];
  initialStudentId?: string | null;
  folderLinkedName: string | null;
  onSavePhoto: (studentId: string, photoDataUrl: string) => Promise<void>;
  onRemovePhoto: (studentId: string) => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function PhotoStudioView({
  students,
  initialStudentId,
  folderLinkedName,
  onSavePhoto,
  onRemovePhoto,
  onNotify,
}: PhotoStudioViewProps) {
  const [selectedClass, setSelectedClass] = useState('ALL');
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [search, setSearch] = useState('');
  const [activeId, setActiveId] = useState<string>(
    initialStudentId || students[0]?.id || ''
  );

  // Camera state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [mirrored, setMirrored] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);
  const [saving, setSaving] = useState(false);
  const { copiedKey, copy } = useCopyFeedback();

  const classes = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.className.trim()) set.add(s.className.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'sv'));
  }, [students]);

  const queue = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (selectedClass !== 'ALL' && s.className !== selectedClass) return false;
      if (onlyMissing && s.photoDataUrl) return false;
      if (!q) return true;
      return `${s.firstName} ${s.lastName} ${s.id} ${s.className}`.toLowerCase().includes(q);
    });
  }, [students, selectedClass, onlyMissing, search]);

  useEffect(() => {
    if (initialStudentId && students.some((s) => s.id === initialStudentId)) {
      setActiveId(initialStudentId);
    }
  }, [initialStudentId, students]);

  useEffect(() => {
    if (!students.some((s) => s.id === activeId) && queue.length > 0) {
      setActiveId(queue[0].id);
    }
  }, [activeId, queue, students]);

  const activeStudent = useMemo(
    () => students.find((s) => s.id === activeId) || queue[0] || null,
    [students, queue, activeId]
  );

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(
    async (deviceId?: string) => {
      setCameraError(null);
      stopCamera();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Webbläsaren saknar kamerastöd på denna adress. Använd "Ladda upp bildfil" nedan istället.'
        );
        return;
      }
      try {
        const constraints: MediaStreamConstraints = {
          video: deviceId
            ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 960 } }
            : { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } },
          audio: false,
        };
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraActive(true);
        const enumerated = await navigator.mediaDevices.enumerateDevices();
        const videoInputs = enumerated.filter((d) => d.kind === 'videoinput');
        setDevices(videoInputs);
        if (!deviceId && videoInputs[0]) {
          setSelectedDeviceId(videoInputs[0].deviceId);
        }
      } catch (err) {
        const msg =
          err instanceof DOMException && err.name === 'NotAllowedError'
            ? 'Kamerabehörighet nekades. Tillåt kamera i webbläsaren eller ladda upp bildfil.'
            : 'Kunde inte starta kameran. Kontrollera att en webbkamera är ansluten eller ladda upp en bildfil.';
        setCameraError(msg);
      }
    },
    [stopCamera]
  );

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const captureFromVideo = useCallback(() => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const outW = 600;
    const outH = 800; // 3:4 portrait ID ratio
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const targetRatio = outW / outH;
    const videoRatio = vw / vh;

    let baseSw = vw;
    let baseSh = vh;
    if (videoRatio > targetRatio) {
      baseSw = vh * targetRatio;
    } else {
      baseSh = vw / targetRatio;
    }

    const sw = baseSw / zoom;
    const sh = baseSh / zoom;
    const sx = (vw - sw) / 2;
    const sy = (vh - sh) / 2;

    ctx.save();
    if (mirrored) {
      ctx.translate(outW, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, outW, outH);
    ctx.restore();

    setFlash(true);
    setTimeout(() => setFlash(false), 180);
    setCapturedUrl(canvas.toDataURL('image/jpeg', 0.9));
  }, [mirrored, zoom]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const outW = 600;
        const outH = 800;
        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const targetRatio = outW / outH;
        const imgRatio = img.width / img.height;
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
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
        setCapturedUrl(canvas.toDataURL('image/jpeg', 0.9));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleConfirmSave = async (advanceNext: boolean) => {
    if (!activeStudent || !capturedUrl) return;
    setSaving(true);
    try {
      await onSavePhoto(activeStudent.id, capturedUrl);
      setCapturedUrl(null);
      if (advanceNext) {
        const idx = queue.findIndex((s) => s.id === activeStudent.id);
        const nextMissing =
          queue.slice(idx + 1).find((s) => !s.photoDataUrl) ||
          queue[idx + 1] ||
          queue.find((s) => s.id !== activeStudent.id && !s.photoDataUrl);
        if (nextMissing) {
          setActiveId(nextMissing.id);
        }
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Kunde inte spara fotot.');
    } finally {
      setSaving(false);
    }
  };

  if (students.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
        <p className="text-sm font-medium text-slate-800">Inga elever i registret ännu</p>
        <p className="text-xs text-slate-500 mt-1">
          Importera elever via CSV eller lägg till en elev i Elevregistret för att börja fotografera.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Column: Student Queue */}
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col max-h-[calc(100vh-148px)]">
        <div className="p-3.5 border-b border-slate-200 space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Sök elev i kö..."
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:border-[#1B365D]"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-700"
            >
              <option value="ALL">Alla klasser</option>
              {classes.map((c) => (
                <option key={c} value={c}>
                  Klass {c}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer shrink-0 select-none">
              <input
                type="checkbox"
                checked={onlyMissing}
                onChange={(e) => setOnlyMissing(e.target.checked)}
                className="rounded border-slate-300 text-[#1B365D] focus:ring-[#1B365D]"
              />
              Endast utan foto
            </label>
          </div>
        </div>

        <div className="overflow-y-auto divide-y divide-slate-100 flex-1">
          {queue.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Alla elever i detta urval har redan ett foto.
            </div>
          ) : (
            queue.map((s) => {
              const isSelected = activeStudent?.id === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setActiveId(s.id);
                    setCapturedUrl(null);
                  }}
                  className={`w-full px-3.5 py-2.5 text-left flex items-center gap-3 transition-colors ${
                    isSelected ? 'bg-[#EEF3F8]' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="w-8 h-10 rounded overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center">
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
                    <div
                      className={`text-sm truncate ${
                        isSelected ? 'font-semibold text-[#1B365D]' : 'font-medium text-slate-900'
                      }`}
                    >
                      {s.firstName} {s.lastName}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-1.5">
                      <span>{s.className || '—'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{s.id}</span>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-medium shrink-0 ${
                      s.photoDataUrl ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {s.photoDataUrl ? 'Klar' : 'Saknas'}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Column: Live Camera Studio */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5 space-y-5">
        {activeStudent ? (
          <>
            {/* Active Student Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <h2 className="font-display font-bold text-lg text-slate-900">
                  {activeStudent.firstName} {activeStudent.lastName}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                  <span>Klass {activeStudent.className || '—'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">ID {activeStudent.id}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">
                    Filnamn: {getStudentPhotoFilename(activeStudent)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const file = getStudentPhotoFilename(activeStudent);
                      const pathText = folderLinkedName ? `${folderLinkedName}/${file}` : file;
                      void copy('photo-file', pathText);
                    }}
                    title="Kopiera filsökväg"
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 hover:text-[#1B365D] bg-slate-100 hover:bg-slate-200/70 rounded"
                  >
                    {copiedKey === 'photo-file' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-700" />
                        <span className="text-emerald-700">Kopierad</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Kopiera
                      </>
                    )}
                  </button>
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-600">
                {folderLinkedName ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                    <FolderCheck className="w-4 h-4" />
                    Synkar automatiskt till mapp: {folderLinkedName}
                  </span>
                ) : (
                  <span>Sparar i lokal IndexedDB</span>
                )}
              </div>
            </div>

            {/* Camera & Preview Grid */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              {/* Main 3:4 Capture Viewport */}
              <div className="md:col-span-7 space-y-3">
                <div className="relative aspect-[3/4] max-h-[460px] mx-auto bg-slate-950 rounded-lg overflow-hidden border border-slate-200 flex items-center justify-center">
                  {/* Live Video */}
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className={`w-full h-full object-cover transition-transform duration-150 ${
                      cameraActive && !capturedUrl ? 'block' : 'hidden'
                    }`}
                    style={{
                      transform: `${mirrored ? 'scaleX(-1)' : ''} scale(${zoom})`,
                    }}
                  />

                  {/* Captured Freeze Preview */}
                  {capturedUrl && (
                    <img
                      src={capturedUrl}
                      alt="Tagen bild"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}

                  {/* Idle / Error Screen */}
                  {!cameraActive && !capturedUrl && (
                    <div className="text-center px-6 py-8 max-w-xs">
                      <Camera className="w-10 h-10 text-slate-500 mx-auto mb-3" />
                      <p className="text-sm font-medium text-white">
                        Kameran är avstängd
                      </p>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {cameraError ||
                          'Starta datorns kamera för att ta elevfoto i 3:4-format, eller ladda upp en befintlig bild.'}
                      </p>
                      <div className="mt-4 flex flex-col gap-2">
                        <button
                          type="button"
                          onClick={() => startCamera(selectedDeviceId || undefined)}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#254675] rounded-md transition-colors"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          Starta kamera
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 3:4 Portrait Head/Shoulder Guide Overlay */}
                  {cameraActive && !capturedUrl && (
                    <svg
                      viewBox="0 0 300 400"
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 w-full h-full"
                    >
                      <ellipse
                        cx="150"
                        cy="155"
                        rx="72"
                        ry="94"
                        fill="none"
                        stroke="rgba(255,255,255,0.65)"
                        strokeWidth="1.5"
                        strokeDasharray="6 5"
                      />
                      <path
                        d="M 55 375 C 65 295, 235 295, 245 375"
                        fill="none"
                        stroke="rgba(255,255,255,0.45)"
                        strokeWidth="1.5"
                        strokeDasharray="6 5"
                      />
                    </svg>
                  )}

                  {/* Shutter Flash */}
                  {flash && (
                    <div className="pointer-events-none absolute inset-0 bg-white/85 transition-opacity" />
                  )}
                </div>

                {/* Camera Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {!capturedUrl ? (
                    <>
                      <div className="flex items-center gap-2">
                        {cameraActive ? (
                          <button
                            type="button"
                            onClick={captureFromVideo}
                            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1B365D] hover:bg-[#142847] rounded-md transition-colors whitespace-nowrap"
                          >
                            <Camera className="w-4 h-4" />
                            Ta foto
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startCamera(selectedDeviceId || undefined)}
                            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1B365D] hover:bg-[#142847] rounded-md transition-colors whitespace-nowrap"
                          >
                            <Camera className="w-4 h-4" />
                            Starta kamera
                          </button>
                        )}

                        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer transition-colors whitespace-nowrap">
                          <Upload className="w-4 h-4" />
                          Ladda upp bild
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileUpload}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {cameraActive && (
                        <button
                          type="button"
                          onClick={stopCamera}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-md"
                        >
                          <CameraOff className="w-3.5 h-3.5" />
                          Stäng kamera
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 w-full">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleConfirmSave(true)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1B365D] hover:bg-[#142847] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
                      >
                        <Check className="w-4 h-4" />
                        Spara &amp; nästa elev
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleConfirmSave(false)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
                      >
                        Spara foto
                      </button>
                      <button
                        type="button"
                        onClick={() => setCapturedUrl(null)}
                        className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-md whitespace-nowrap"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Ta om
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Mini Panel: Camera Settings + Existing Saved Photo */}
              <div className="md:col-span-5 space-y-5">
                {/* Camera Adjustments */}
                <div className="space-y-3 pb-4 border-b border-slate-200">
                  <div className="text-xs font-semibold text-slate-500">Kamerainställningar</div>

                  {devices.length > 1 && (
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">Kamera</label>
                      <select
                        value={selectedDeviceId}
                        onChange={(e) => {
                          setSelectedDeviceId(e.target.value);
                          if (cameraActive) startCamera(e.target.value);
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                      >
                        {devices.map((d, idx) => (
                          <option key={d.deviceId} value={d.deviceId}>
                            {d.label || `Kamera ${idx + 1}`}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                      <span className="inline-flex items-center gap-1">
                        <ZoomIn className="w-3.5 h-3.5" />
                        Digital zoom
                      </span>
                      <span className="font-mono tabular-nums">{zoom.toFixed(1)}×</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="2"
                      step="0.1"
                      value={zoom}
                      onChange={(e) => setZoom(parseFloat(e.target.value))}
                      className="w-full accent-[#1B365D]"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setMirrored((m) => !m)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                      mirrored
                        ? 'bg-[#EEF3F8] border-[#1B365D]/30 text-[#1B365D]'
                        : 'bg-white border-slate-300 text-slate-700'
                    }`}
                  >
                    <FlipHorizontal2 className="w-3.5 h-3.5" />
                    Spegelvänd bild: {mirrored ? 'På' : 'Av'}
                  </button>
                </div>

                {/* Currently Saved Photo */}
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-slate-500">Nuvarande sparat foto</div>
                  {activeStudent.photoDataUrl ? (
                    <div className="space-y-2.5">
                      <div className="w-32 aspect-[3/4] rounded-md overflow-hidden border border-slate-200 bg-slate-100">
                        <img
                          src={activeStudent.photoDataUrl}
                          alt={`${activeStudent.firstName} ${activeStudent.lastName}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemovePhoto(activeStudent.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 hover:text-red-800"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Ta bort sparat foto
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Eleven saknar sparat foto. Fotot beskärs automatiskt till 600×800 px (3:4) för
                      bästa skärpa på Magicard Prima 4.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
