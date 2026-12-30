import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  UserRound,
  X,
} from 'lucide-react';
import { Student, isDemoStudent } from '../types';

export interface LightboxOriginRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface PhotoLightboxModalProps {
  students: Student[];
  activeStudentId: string;
  originRect: LightboxOriginRect | null;
  onSelectStudent: (studentId: string) => void;
  onClose: () => void;
  onOpenDetails: (student: Student) => void;
  onOpenPhotoStudio: (studentId: string) => void;
  onOpenCards: (studentId: string) => void;
}

export function PhotoLightboxModal({
  students,
  activeStudentId,
  originRect,
  onSelectStudent,
  onClose,
  onOpenDetails,
  onOpenPhotoStudio,
  onOpenCards,
}: PhotoLightboxModalProps) {
  const currentIndex = useMemo(
    () => students.findIndex((s) => s.id === activeStudentId),
    [students, activeStudentId]
  );
  const student = currentIndex >= 0 ? students[currentIndex] : null;

  const [entered, setEntered] = useState(false);
  const [closing, setClosing] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, glareX: 50, glareY: 50, active: false });
  const cardRef = useRef<HTMLDivElement | null>(null);

  // Trigger Apple TV spring-zoom entrance from origin thumbnail
  useEffect(() => {
    const raf1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setEntered(true);
      });
    });
    return () => cancelAnimationFrame(raf1);
  }, []);

  const triggerClose = () => {
    if (closing) return;
    setClosing(true);
    setEntered(false);
    setTilt({ rx: 0, ry: 0, glareX: 50, glareY: 50, active: false });
    window.setTimeout(() => {
      onClose();
    }, 260);
  };

  const goPrev = () => {
    if (students.length <= 1 || currentIndex < 0) return;
    const prevIdx = (currentIndex - 1 + students.length) % students.length;
    onSelectStudent(students[prevIdx].id);
  };

  const goNext = () => {
    if (students.length <= 1 || currentIndex < 0) return;
    const nextIdx = (currentIndex + 1) % students.length;
    onSelectStudent(students[nextIdx].id);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') triggerClose();
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!student) return null;

  const initials =
    `${student.firstName.charAt(0)}${student.lastName.charAt(0)}`.toUpperCase() || 'EL';

  // Compute initial transform delta from clicked thumbnail to viewport center
  let collapsedTransform = 'translate3d(0px, 14px, 0px) scale(0.72)';
  if (originRect && typeof window !== 'undefined') {
    const targetW = Math.min(window.innerWidth * 0.84, 390);
    const targetH = targetW * (4 / 3);
    const targetCenterX = window.innerWidth / 2;
    const targetCenterY = window.innerHeight / 2 - 28;
    const originCenterX = originRect.left + originRect.width / 2;
    const originCenterY = originRect.top + originRect.height / 2;
    const dx = Math.round(originCenterX - targetCenterX);
    const dy = Math.round(originCenterY - targetCenterY);
    const scale = Math.max(0.14, Math.min(0.85, originRect.width / Math.max(1, targetW)));
    const scaleY = Math.max(0.14, Math.min(0.85, originRect.height / Math.max(1, targetH)));
    const uniformScale = Number(((scale + scaleY) / 2).toFixed(3));
    collapsedTransform = `translate3d(${dx}px, ${dy}px, 0px) scale(${uniformScale})`;
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!entered || closing) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width; // 0..1
    const py = (e.clientY - rect.top) / rect.height; // 0..1
    const ry = (px - 0.5) * 11; // -5.5..+5.5 deg
    const rx = (0.5 - py) * 11; // -5.5..+5.5 deg
    setTilt({
      rx,
      ry,
      glareX: Math.round(px * 100),
      glareY: Math.round(py * 100),
      active: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, glareX: 50, glareY: 50, active: false });
  };

  const zoomedTransform = tilt.active
    ? `perspective(1100px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) scale(1.025)`
    : 'perspective(1100px) rotateX(0deg) rotateY(0deg) scale(1)';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Elevfoto för ${student.firstName} ${student.lastName}`}
      onClick={triggerClose}
      className={`fixed inset-0 z-[60] flex flex-col items-center justify-center p-4 sm:p-6 transition-all duration-300 ${
        entered && !closing
          ? 'bg-slate-950/75 backdrop-blur-md opacity-100'
          : 'bg-slate-950/0 backdrop-blur-none opacity-0'
      }`}
    >
      {/* Top-right Close Button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          triggerClose();
        }}
        aria-label="Stäng bildvisning"
        className={`fixed top-4 right-4 sm:top-6 sm:right-6 z-20 p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 backdrop-blur-md transition-all duration-200 ${
          entered && !closing ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
        }`}
      >
        <X className="w-5 h-5" />
      </button>

      {/* Previous / Next Class Navigation */}
      {students.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Föregående elev"
            className={`hidden sm:flex fixed left-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 items-center justify-center rounded-full bg-white/12 hover:bg-white/25 text-white border border-white/15 backdrop-blur-md transition-all duration-200 ${
              entered && !closing ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-3'
            }`}
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            aria-label="Nästa elev"
            className={`hidden sm:flex fixed right-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 items-center justify-center rounded-full bg-white/12 hover:bg-white/25 text-white border border-white/15 backdrop-blur-md transition-all duration-200 ${
              entered && !closing ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-3'
            }`}
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </>
      )}

      {/* Apple TV Zooming Poster Card */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex flex-col items-center max-w-full"
      >
        <div
          ref={cardRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          style={{
            transform: entered && !closing ? zoomedTransform : collapsedTransform,
            transition: tilt.active
              ? 'transform 90ms ease-out, box-shadow 220ms ease-out'
              : 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1), opacity 260ms ease, box-shadow 380ms cubic-bezier(0.16, 1, 0.3, 1)',
            boxShadow:
              entered && !closing
                ? tilt.active
                  ? '0 36px 80px -16px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255, 255, 255, 0.22)'
                  : '0 28px 65px -16px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.16)'
                : '0 8px 20px rgba(0, 0, 0, 0.2)',
          }}
          className="relative w-[min(84vw,390px)] aspect-[3/4] rounded-2xl overflow-hidden bg-slate-900 select-none will-change-transform"
        >
          {student.photoDataUrl ? (
            <img
              src={student.photoDataUrl}
              alt={`${student.firstName} ${student.lastName}`}
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full h-full object-cover block"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-b from-slate-100 to-slate-200 flex flex-col items-center justify-center text-center p-6">
              <div className="font-display font-bold text-6xl text-slate-300">
                {initials}
              </div>
              <div className="text-sm font-medium text-slate-500 mt-3">
                Saknar elevfoto ännu
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPhotoStudio(student.id);
                }}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#142847] rounded-md transition-colors"
              >
                <Camera className="w-3.5 h-3.5" />
                Fotografera i Fotostudio
              </button>
            </div>
          )}

          {/* Subtle Apple TV Dynamic Specular Sheen */}
          <div
            aria-hidden="true"
            style={{
              opacity: tilt.active ? 1 : 0,
              background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 34%, rgba(255,255,255,0) 68%)`,
            }}
            className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          />

          {/* Subtle inner rim highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/20"
          />
        </div>

        {/* Floating Info & Quick Actions Bar Below Portrait */}
        <div
          style={{
            transition: 'transform 340ms cubic-bezier(0.16, 1, 0.3, 1), opacity 240ms ease',
            transform: entered && !closing ? 'translateY(0px)' : 'translateY(12px)',
            opacity: entered && !closing ? 1 : 0,
          }}
          className="mt-4 w-[min(92vw,440px)] bg-white/10 backdrop-blur-xl border border-white/15 rounded-xl px-4 py-3 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="min-w-0">
            {isDemoStudent(student) && <div className="text-[11px] font-semibold text-amber-200">FIKTIV ELEV · AI-GENERERAT FOTO</div>}
            <div className="font-display font-bold text-base leading-tight truncate">
              {student.firstName} {student.lastName}
            </div>
            <div className="text-xs text-slate-200/90 mt-0.5 flex items-center gap-1.5 flex-wrap">
              <span className="font-semibold text-white">{student.className || '—'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{student.id}</span>
              {student.lockerNumber && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">Skåp {student.lockerNumber}</span>
                </>
              )}
              {students.length > 1 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-300">
                    {currentIndex + 1}/{students.length}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDetails(student);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
            >
              <UserRound className="w-3.5 h-3.5" />
              Elevkort
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPhotoStudio(student.id);
              }}
              title="Byt foto i Fotostudio"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-white/15 hover:bg-white/25 rounded-lg transition-colors whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5" />
              Foto
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCards(student.id);
              }}
              title="Visa ID-kort"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-white/15 hover:bg-white/25 rounded-lg transition-colors whitespace-nowrap"
            >
              <CreditCard className="w-3.5 h-3.5" />
              Kort
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
