import { useEffect, useState } from 'react';
import { CardTemplate, Student, DEMO_CARD_NOTICE, isDemoStudent } from '../types';
import {
  generateBarcodeDataUrl,
  generateQrDataUrl,
  getCardCodeValue,
} from '../lib/cardRenderer';

interface IdCardPreviewProps {
  student: Student;
  template: CardTemplate;
  showBleedGuide?: boolean;
  forPrint?: boolean;
}

export function IdCardPreview({
  student,
  template,
  showBleedGuide = false,
  forPrint = false,
}: IdCardPreviewProps) {
  const [codeDataUrl, setCodeDataUrl] = useState<string>('');
  const codeValue = getCardCodeValue(student, template);
  const isLightLayout = (template.cardStyle || 'neptuni_light') === 'neptuni_light';
  const primary = template.primaryColor || '#006837';
  const accent = template.accentColor || '#8BB8E8';

  useEffect(() => {
    let active = true;
    if (template.codeType === 'qr') {
      generateQrDataUrl(codeValue, 180)
        .then((url) => {
          if (active) setCodeDataUrl(url);
        })
        .catch(() => {
          if (active) setCodeDataUrl('');
        });
    } else if (template.codeType === 'barcode') {
      setCodeDataUrl(generateBarcodeDataUrl(codeValue));
    } else {
      setCodeDataUrl('');
    }
    return () => {
      active = false;
    };
  }, [codeValue, template.codeType]);

  const initials =
    `${student.firstName.charAt(0)}${student.lastName.charAt(0)}`.toUpperCase() || 'EL';

  return (
    <div
      className={
        forPrint
          ? 'cr80-print-page bg-white select-none overflow-hidden flex flex-col justify-between relative'
          : 'relative w-full aspect-[85.6/54] bg-white rounded-xl overflow-hidden border border-slate-300/90 shadow-sm select-none flex flex-col justify-between'
      }
      style={forPrint ? { width: '85.6mm', height: '54mm' } : undefined}
    >
      {/* Subtle wave motif */}
      {isLightLayout && (
        <svg
          viewBox="0 0 856 540"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full"
        >
          <path
            d="M 480 540 C 570 430, 710 420, 856 355 L 856 540 Z"
            fill={accent}
            fillOpacity="0.16"
          />
          <path
            d="M 590 540 C 675 465, 765 460, 856 415 L 856 540 Z"
            fill={primary}
            fillOpacity="0.08"
          />
        </svg>
      )}

      {/* Top Header */}
      <div className="relative z-10">
        {isLightLayout ? (
          <>
            <div className="px-[4.7%] py-[2.8%] bg-white flex items-center gap-3">
              {template.logoDataUrl && (
                <div className="shrink-0 flex items-center justify-center">
                  <img
                    src={template.logoDataUrl}
                    alt="Skollogotyp"
                    referrerPolicy="no-referrer"
                    className={
                      forPrint
                        ? 'h-[10.5mm] w-auto max-w-[14mm] object-contain block'
                        : 'h-10 sm:h-12 w-auto max-w-[48px] object-contain block'
                    }
                  />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div
                  className="font-display font-extrabold leading-tight truncate text-[clamp(11px,2.2cqw,18px)] tracking-tight"
                  style={{ color: primary }}
                >
                  {template.schoolName || 'Skolkortet Demo'}
                </div>
                <div className="text-slate-500 font-medium leading-tight truncate text-[clamp(8px,1.3cqw,11px)] mt-0.5">
                  {template.subtitle || 'Elevlegitimation'}
                </div>
              </div>
            </div>
            {/* Two-tone accent stripe */}
            <div className="flex h-[3px] w-full">
              <div className="flex-[3]" style={{ backgroundColor: primary }} />
              <div className="flex-1" style={{ backgroundColor: accent }} />
            </div>
          </>
        ) : (
          <>
            <div
              className="px-[4.7%] py-[2.8%] flex items-center gap-3"
              style={{ backgroundColor: primary }}
            >
              {template.logoDataUrl && (
                <div className="bg-white rounded-md p-1 shadow-xs shrink-0 flex items-center justify-center">
                  <img
                    src={template.logoDataUrl}
                    alt="Skollogotyp"
                    referrerPolicy="no-referrer"
                    className={
                      forPrint
                        ? 'h-[9.5mm] w-auto max-w-[14mm] object-contain block'
                        : 'h-9 sm:h-11 w-auto max-w-[46px] object-contain block'
                    }
                  />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="font-display font-bold text-white leading-tight truncate text-[clamp(11px,2.2cqw,18px)]">
                  {template.schoolName || 'Skolkortet Demo'}
                </div>
                <div className="text-white/80 leading-tight truncate text-[clamp(8px,1.3cqw,11px)] mt-0.5">
                  {template.subtitle || 'Elevlegitimation'}
                </div>
              </div>
            </div>
            <div className="h-[3px] w-full" style={{ backgroundColor: accent }} />
          </>
        )}
      </div>

      {/* Main Card Body */}
      <div className="relative z-10 flex-1 px-[4.7%] py-[3.2%] flex items-stretch gap-[4.2%] min-h-0">
        {/* 3:4 Portrait */}
        <div
          className="w-[25.5%] aspect-[3/4] self-center rounded-md overflow-hidden bg-slate-100 shrink-0 flex items-center justify-center"
          style={{
            border: isLightLayout
              ? `1.5px solid ${primary}33`
              : '1px solid #E2E8F0',
          }}
        >
          {student.photoDataUrl ? (
            <img
              src={student.photoDataUrl}
              alt={`${student.firstName} ${student.lastName}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="font-display font-bold text-slate-400 text-lg">{initials}</span>
          )}
        </div>

        {/* Details + Optional Barcode/QR */}
        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
          <div>
            <div
              className="text-[9px] font-bold tracking-wider"
              style={{ color: isLightLayout ? primary : '#64748B' }}
            >
              {isDemoStudent(student) ? "DEMO · EJ GILTIGT ID" : "ELEV"}
            </div>
            <div className="font-display font-bold text-slate-900 leading-tight truncate text-[15px] sm:text-[18px] mt-0.5">
              {student.firstName} {student.lastName}
            </div>
            <div className="h-px bg-slate-200/90 my-1.5" />

            <div className="flex items-start justify-between gap-2">
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 flex-1 min-w-0">
                <div>
                  <div className="text-[8.5px] text-slate-500 leading-none">Elev-ID</div>
                  <div className="font-mono tabular-nums font-semibold text-slate-900 text-[11px] sm:text-[12.5px] mt-0.5 truncate">
                    {student.id || '—'}
                  </div>
                </div>
                {template.showClass && (
                  <div>
                    <div className="text-[8.5px] text-slate-500 leading-none">Klass</div>
                    <div className="font-display font-bold text-slate-900 text-[11px] sm:text-[12.5px] mt-0.5 truncate">
                      {student.className || '—'}
                    </div>
                  </div>
                )}
                {template.showValidUntil && (
                  <div>
                    <div className="text-[8.5px] text-slate-500 leading-none">Giltig t.o.m.</div>
                    <div className="font-mono tabular-nums font-medium text-slate-800 text-[10px] sm:text-[11px] mt-0.5 truncate">
                      {student.validUntil || '—'}
                    </div>
                  </div>
                )}
                {template.showLocker && student.lockerNumber && (
                  <div>
                    <div className="text-[8.5px] text-slate-500 leading-none">Skåp</div>
                    <div className="font-mono tabular-nums font-medium text-slate-800 text-[10px] sm:text-[11px] mt-0.5 truncate">
                      {student.lockerNumber}
                    </div>
                  </div>
                )}
              </div>

              {template.codeType === 'qr' && codeDataUrl && (
                <div className="w-[62px] h-[62px] sm:w-[70px] sm:h-[70px] p-1 bg-white border border-slate-200 rounded shrink-0 flex items-center justify-center">
                  <img
                    src={codeDataUrl}
                    alt={`QR-kod ${codeValue}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
              )}
            </div>
          </div>

          {template.codeType === 'barcode' && codeDataUrl && (
            <div className="mt-1 h-[32px] sm:h-[36px] flex items-center">
              <img
                src={codeDataUrl}
                alt={`Streckkod ${codeValue}`}
                referrerPolicy="no-referrer"
                className="max-h-full max-w-[88%] object-contain object-left"
              />
            </div>
          )}
        </div>
      </div>

      {/* Footer Strip */}
      <div
        className={`relative z-10 px-[4.7%] py-[1.6%] border-t border-slate-200/80 text-[8px] sm:text-[9px] text-slate-600 truncate ${
          isLightLayout ? 'bg-[#F4F8F6]/90' : 'bg-slate-50'
        }`}
      >
        {isDemoStudent(student) ? DEMO_CARD_NOTICE : template.footerText || 'Personligt elevkort.'}
      </div>

      {/* Optional Magicard Prima 4 Retransfer Safe-Area Guide (Screen Only) */}
      {showBleedGuide && !forPrint && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[2.6%] border border-dashed border-sky-500/60 rounded-[6px] z-20"
        >
          <span className="absolute bottom-1 right-1.5 bg-white/90 px-1 text-[9px] font-mono text-sky-700">
            Prima 4 säkerhetszon · CR80 85,6×54 mm
          </span>
        </div>
      )}
    </div>
  );
}
