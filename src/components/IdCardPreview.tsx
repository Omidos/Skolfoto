import { useEffect, useState } from 'react';
import { CardTemplate, Student } from '../types';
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
          ? 'cr80-print-page bg-white select-none overflow-hidden flex flex-col justify-between'
          : 'relative w-full aspect-[85.6/54] bg-white rounded-xl overflow-hidden border border-slate-300/90 shadow-sm select-none flex flex-col justify-between'
      }
      style={forPrint ? { width: '85.6mm', height: '54mm' } : undefined}
    >
      {/* Top Full-Bleed Header */}
      <div>
        <div
          className="px-[4.7%] py-[2.8%] flex items-center gap-3"
          style={{ backgroundColor: template.primaryColor || '#1B365D' }}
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
              {template.schoolName || 'Skola'}
            </div>
            <div className="text-white/80 leading-tight truncate text-[clamp(8px,1.3cqw,11px)] mt-0.5">
              {template.subtitle || 'Elevlegitimation'}
            </div>
          </div>
        </div>
        <div
          className="h-[3px] w-full"
          style={{ backgroundColor: template.accentColor || '#3B6BA5' }}
        />
      </div>

      {/* Main Card Body */}
      <div className="flex-1 px-[4.7%] py-[3.4%] flex items-stretch gap-[4.2%] min-h-0">
        {/* 3:4 Portrait */}
        <div className="w-[25.5%] aspect-[3/4] self-center rounded-md overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center">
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
            <div className="text-[9px] font-semibold tracking-wider text-slate-500">ELEV</div>
            <div className="font-display font-bold text-slate-900 leading-tight truncate text-[15px] sm:text-[18px] mt-0.5">
              {student.firstName} {student.lastName}
            </div>
            <div className="h-px bg-slate-200 my-1.5" />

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
      <div className="px-[4.7%] py-[1.6%] bg-slate-50 border-t border-slate-200 text-[8px] sm:text-[9px] text-slate-500 truncate">
        {template.footerText || 'Personligt elevkort.'}
      </div>

      {/* Optional Magicard Prima 4 Retransfer Safe-Area Guide (Screen Only) */}
      {showBleedGuide && !forPrint && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[2.6%] border border-dashed border-sky-500/60 rounded-[6px]"
        >
          <span className="absolute bottom-1 right-1.5 bg-white/90 px-1 text-[9px] font-mono text-sky-700">
            Prima 4 säkerhetszon · CR80 85,6×54 mm
          </span>
        </div>
      )}
    </div>
  );
}
