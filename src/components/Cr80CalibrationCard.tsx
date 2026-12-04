interface Cr80CalibrationCardProps {
  schoolName: string;
}

/**
 * Exact 85.6 × 54 mm CR80 calibration card rendered inside .cr80-print-root
 * when triggering a direct print scale/alignment check on Magicard Prima 4.
 */
export function Cr80CalibrationCard({ schoolName }: Cr80CalibrationCardProps) {
  const today = new Date().toLocaleDateString('sv-SE');

  return (
    <div
      className="cr80-print-page bg-white text-slate-900 select-none relative"
      style={{
        width: '85.6mm',
        height: '54mm',
        boxSizing: 'border-box',
        border: '0.25mm solid #0F172A',
      }}
    >
      {/* 2 mm Safe Zone Frame */}
      <div
        className="absolute"
        style={{
          inset: '2mm',
          border: '0.25mm dashed #006837',
        }}
      />

      {/* Center Crosshair */}
      <div
        className="absolute"
        style={{
          left: '38.8mm',
          top: '27mm',
          width: '8mm',
          height: '0.2mm',
          backgroundColor: '#94A3B8',
        }}
      />
      <div
        className="absolute"
        style={{
          left: '42.8mm',
          top: '23mm',
          width: '0.2mm',
          height: '8mm',
          backgroundColor: '#94A3B8',
        }}
      />

      {/* Header */}
      <div className="absolute" style={{ left: '5mm', top: '4.5mm', right: '5mm' }}>
        <div style={{ fontSize: '7.5pt', fontWeight: 700, lineHeight: 1.2 }}>
          KALIBRERINGSKORT · CR80 (85,6 × 54 mm)
        </div>
        <div style={{ fontSize: '5.5pt', color: '#475569', marginTop: '0.8mm' }}>
          {schoolName || 'Skolkortet'} · Magicard Prima 4 · {today}
        </div>
      </div>

      {/* Exact 50 mm Horizontal Verification Ruler */}
      <div
        className="absolute"
        style={{
          left: '17.8mm',
          top: '18.5mm',
          width: '50mm',
        }}
      >
        <div className="relative" style={{ height: '4mm', borderBottom: '0.3mm solid #0F172A' }}>
          {[0, 10, 20, 25, 30, 40, 50].map((mm) => (
            <div
              key={mm}
              className="absolute bottom-0"
              style={{
                left: `${mm}mm`,
                width: '0.25mm',
                height: mm % 10 === 0 ? '3mm' : '1.8mm',
                backgroundColor: '#0F172A',
              }}
            />
          ))}
        </div>
        <div
          className="flex justify-between font-mono"
          style={{ fontSize: '5.5pt', marginTop: '1mm', color: '#0F172A' }}
        >
          <span>0</span>
          <span>25 mm</span>
          <span>50 mm</span>
        </div>
      </div>

      {/* Footer Checklist */}
      <div
        className="absolute text-center"
        style={{
          left: '4mm',
          right: '4mm',
          bottom: '4.5mm',
          fontSize: '5.5pt',
          color: '#334155',
          lineHeight: 1.45,
        }}
      >
        <div>Skala: 100 % · Marginaler: 0 mm · Bakgrundsgrafik: På</div>
        <div>Streckad grön ram = 2 mm säkerhetszon · Kontrollmät 50 mm-linjalen</div>
      </div>
    </div>
  );
}
