import React, { useState } from 'react';

// Honest, crisp white-background hardware component visuals for spare parts & components.
// Rule: NEVER show whole-phone product photos on spare part listings!
// When an actual part photo exists (like SP-0001 A64V04M), render that real <img>.
// Otherwise, render a clean technical component illustration clearly marked as a diagram.

function PartDiagramSvg({ type }) {
  const t = String(type || '').toLowerCase();

  if (t.includes('camera')) {
    return (
      <svg viewBox="0 0 200 200" className="w-full h-full max-w-[168px] max-h-[168px]" aria-hidden="true">
        <rect x="60" y="20" width="80" height="80" rx="12" fill="#E2E8F0" stroke="#475569" strokeWidth="3" />
        <rect x="67" y="27" width="66" height="66" rx="8" fill="#1E293B" />
        <circle cx="100" cy="60" r="24" fill="#0F172A" stroke="#64748B" strokeWidth="3" />
        <circle cx="100" cy="60" r="14" fill="#1D4ED8" fillOpacity="0.35" stroke="#93C5FD" strokeWidth="2" />
        <circle cx="100" cy="60" r="7" fill="#020617" />
        <circle cx="95" cy="55" r="2.5" fill="#FFFFFF" fillOpacity="0.7" />
        {/* Flex Cable */}
        <path d="M84 100 L84 152 L116 152 L116 100 Z" fill="#92400E" stroke="#78350F" strokeWidth="2" />
        <text x="100" y="124" textAnchor="middle" fill="#FEF3C7" fontSize="8" fontFamily="monospace" fontWeight="bold">CAM FLEX</text>
        <text x="100" y="136" textAnchor="middle" fill="#FDE68A" fontSize="7" fontFamily="monospace">PCB MARK</text>
        {/* FPC Connector */}
        <rect x="74" y="150" width="52" height="24" rx="5" fill="#475569" stroke="#1E293B" strokeWidth="2" />
        <rect x="82" y="157" width="36" height="10" rx="2" fill="#CBD5E1" />
        {[86, 92, 98, 104, 110].map((x) => (
          <line key={x} x1={x} y1="158" x2={x} y2="166" stroke="#B45309" strokeWidth="1.5" />
        ))}
      </svg>
    );
  }

  if (t.includes('glass_only') || t.includes('glass')) {
    return (
      <svg viewBox="0 0 200 200" className="w-full h-full max-w-[168px] max-h-[168px]" aria-hidden="true">
        {/* Back OCA layer */}
        <rect x="66" y="18" width="84" height="156" rx="14" fill="#EFF5FF" stroke="#93C5FD" strokeWidth="2" strokeDasharray="4 3" />
        {/* Front Outer Glass Sheet */}
        <rect x="52" y="26" width="84" height="156" rx="14" fill="#FFFFFF" fillOpacity="0.92" stroke="#1458DD" strokeWidth="2.5" />
        <rect x="58" y="32" width="72" height="144" rx="10" fill="#DBEAFE" fillOpacity="0.35" stroke="#60A5FA" strokeWidth="1.2" />
        {/* Notch cutout */}
        <rect x="78" y="32" width="32" height="8" rx="4" fill="#FFFFFF" stroke="#1458DD" strokeWidth="1.2" />
        {/* Diagonal glass sheen */}
        <path d="M62 72 L106 34 L118 34 L62 86 Z" fill="#FFFFFF" fillOpacity="0.85" />
        <path d="M62 98 L126 42 L126 52 L62 110 Z" fill="#FFFFFF" fillOpacity="0.55" />
        <text x="94" y="118" textAnchor="middle" fill="#103FA3" fontSize="9" fontWeight="bold" fontFamily="sans-serif">GLASS ONLY</text>
        <text x="94" y="131" textAnchor="middle" fill="#475569" fontSize="7.5" fontFamily="sans-serif">No OLED / No Touch</text>
        <text x="94" y="143" textAnchor="middle" fill="#64748B" fontSize="7" fontFamily="monospace">+ OCA SHEET</text>
      </svg>
    );
  }

  if (t.includes('display') || t.includes('oled') || t.includes('screen')) {
    return (
      <svg viewBox="0 0 200 200" className="w-full h-full max-w-[168px] max-h-[168px]" aria-hidden="true">
        {/* Display Assembly Frame */}
        <rect x="54" y="16" width="84" height="142" rx="12" fill="#0F172A" stroke="#334155" strokeWidth="3" />
        <rect x="60" y="22" width="72" height="130" rx="8" fill="#1E293B" />
        <rect x="64" y="26" width="64" height="122" rx="6" fill="url(#oledGrad)" />
        <defs>
          <linearGradient id="oledGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1E3A8A" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#312E81" stopOpacity="0.65" />
          </linearGradient>
        </defs>
        {/* Top sensor cutout */}
        <rect x="82" y="26" width="28" height="7" rx="3.5" fill="#020617" />
        {/* Dual Display + Touch Flex Ribbons */}
        <path d="M74 158 L74 180 L92 180 L92 158 Z" fill="#B45309" stroke="#78350F" strokeWidth="1.5" />
        <path d="M100 158 L100 182 L120 182 L120 158 Z" fill="#92400E" stroke="#78350F" strokeWidth="1.5" />
        {/* Gold FPC connectors */}
        <rect x="70" y="176" width="26" height="8" rx="2" fill="#1E293B" />
        <rect x="96" y="178" width="28" height="8" rx="2" fill="#1E293B" />
        <text x="96" y="88" textAnchor="middle" fill="#DBEAFE" fontSize="9" fontWeight="bold" fontFamily="sans-serif">OLED + TOUCH</text>
        <text x="96" y="101" textAnchor="middle" fill="#93C5FD" fontSize="7" fontFamily="monospace">FULL ASSEMBLY</text>
        <text x="96" y="113" textAnchor="middle" fill="#CBD5E1" fontSize="6.5" fontFamily="monospace">ESD FLEX RIBBON</text>
      </svg>
    );
  }

  if (t.includes('battery') || t.includes('power')) {
    return (
      <svg viewBox="0 0 200 200" className="w-full h-full max-w-[168px] max-h-[168px]" aria-hidden="true">
        {/* Li-Ion Pouch Cell */}
        <rect x="52" y="34" width="96" height="146" rx="10" fill="#1E293B" stroke="#475569" strokeWidth="3" />
        <rect x="60" y="46" width="80" height="122" rx="4" fill="#334155" />
        {/* Protection Board (BMS) + Flex */}
        <rect x="66" y="20" width="48" height="18" rx="3" fill="#B45309" stroke="#78350F" strokeWidth="2" />
        <rect x="74" y="12" width="32" height="12" rx="2" fill="#475569" stroke="#0F172A" strokeWidth="1.5" />
        <line x1="82" y1="14" x2="82" y2="22" stroke="#FBBF24" strokeWidth="2" />
        <line x1="90" y1="14" x2="90" y2="22" stroke="#FBBF24" strokeWidth="2" />
        <line x1="98" y1="14" x2="98" y2="22" stroke="#FBBF24" strokeWidth="2" />
        {/* Label */}
        <text x="100" y="88" textAnchor="middle" fill="#F8FAFC" fontSize="11" fontWeight="bold" fontFamily="sans-serif">Li-ion Cell</text>
        <text x="100" y="106" textAnchor="middle" fill="#FDE047" fontSize="8" fontFamily="monospace">BMS + FLEX</text>
        <text x="100" y="122" textAnchor="middle" fill="#CBD5E1" fontSize="7" fontFamily="monospace">3.85V · NOMINAL</text>
        <rect x="70" y="138" width="60" height="14" rx="2" fill="#0F172A" />
        <text x="100" y="148" textAnchor="middle" fill="#94A3B8" fontSize="6.5" fontFamily="monospace">SERIAL / LOT ID</text>
      </svg>
    );
  }

  if (t.includes('charging') || t.includes('sub-board') || t.includes('usb')) {
    return (
      <svg viewBox="0 0 200 200" className="w-full h-full max-w-[168px] max-h-[168px]" aria-hidden="true">
        {/* Green PCB Sub-board */}
        <path d="M24 90 L64 90 L70 72 L130 72 L136 90 L176 90 L176 142 L24 142 Z" fill="#065F46" stroke="#064E3B" strokeWidth="3" />
        {/* USB-C Port */}
        <rect x="82" y="122" width="36" height="26" rx="5" fill="#CBD5E1" stroke="#334155" strokeWidth="2" />
        <rect x="89" y="130" width="22" height="9" rx="3" fill="#0F172A" />
        {/* Gold pads & IC */}
        <rect x="40" y="102" width="22" height="18" rx="2" fill="#1E293B" />
        <rect x="138" y="104" width="18" height="14" rx="2" fill="#D97706" />
        <circle cx="38" cy="128" r="5" fill="#FDE047" stroke="#064E3B" strokeWidth="1.5" />
        <circle cx="162" cy="128" r="5" fill="#FDE047" stroke="#064E3B" strokeWidth="1.5" />
        {/* Top FPC connector */}
        <rect x="82" y="76" width="36" height="12" rx="2" fill="#1E293B" stroke="#CBD5E1" strokeWidth="1" />
        <text x="100" y="108" textAnchor="middle" fill="#D1FAE5" fontSize="8" fontFamily="monospace" fontWeight="bold">USB-C SUB PCB</text>
      </svg>
    );
  }

  if (t.includes('storage') || t.includes('ssd') || t.includes('nvme')) {
    return (
      <svg viewBox="0 0 200 200" className="w-full h-full max-w-[168px] max-h-[168px]" aria-hidden="true">
        <rect x="20" y="72" width="160" height="56" rx="6" fill="#0F172A" stroke="#334155" strokeWidth="2.5" />
        <rect x="20" y="84" width="12" height="32" fill="#FBBF24" />
        <line x1="20" y1="94" x2="32" y2="94" stroke="#0F172A" strokeWidth="2" />
        <rect x="44" y="82" width="36" height="36" rx="3" fill="#334155" />
        <rect x="90" y="82" width="36" height="36" rx="3" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
        <rect x="136" y="82" width="32" height="36" rx="3" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
        <text x="108" y="104" textAnchor="middle" fill="#E2E8F0" fontSize="8.5" fontFamily="monospace" fontWeight="bold">M.2 NVMe</text>
      </svg>
    );
  }

  if (t.includes('tool') || t.includes('hotair') || t.includes('rework')) {
    return (
      <svg viewBox="0 0 200 200" className="w-full h-full max-w-[168px] max-h-[168px]" aria-hidden="true">
        <rect x="34" y="54" width="108" height="96" rx="10" fill="#1E293B" stroke="#475569" strokeWidth="3" />
        <rect x="48" y="70" width="80" height="34" rx="4" fill="#0F172A" />
        <text x="88" y="92" textAnchor="middle" fill="#38BDF8" fontSize="14" fontFamily="monospace" fontWeight="bold">350°C</text>
        <circle cx="66" cy="126" r="9" fill="#FFB800" />
        <circle cx="110" cy="126" r="9" fill="#CBD5E1" />
        <path d="M142 96 Q168 96 164 134 L158 158" fill="none" stroke="#475569" strokeWidth="6" strokeLinecap="round" />
        <rect x="150" y="50" width="16" height="44" rx="5" fill="#64748B" />
      </svg>
    );
  }

  if (t.includes('consumable') || t.includes('adhesive') || t.includes('t7000')) {
    return (
      <svg viewBox="0 0 200 200" className="w-full h-full max-w-[168px] max-h-[168px]" aria-hidden="true">
        <path d="M96 22 L104 22 L108 54 L92 54 Z" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
        <rect x="74" y="54" width="52" height="114" rx="8" fill="#15243B" stroke="#334155" strokeWidth="2.5" />
        <rect x="78" y="78" width="44" height="58" rx="3" fill="#FFB800" />
        <text x="100" y="104" textAnchor="middle" fill="#15243B" fontSize="10" fontWeight="bold" fontFamily="sans-serif">SEALANT</text>
        <text x="100" y="118" textAnchor="middle" fill="#15243B" fontSize="8" fontFamily="monospace">50 ml</text>
      </svg>
    );
  }

  // Generic electronic component module
  return (
    <svg viewBox="0 0 200 200" className="w-full h-full max-w-[168px] max-h-[168px]" aria-hidden="true">
      <rect x="44" y="44" width="112" height="112" rx="10" fill="#1E293B" stroke="#475569" strokeWidth="3" />
      {[64, 82, 100, 118, 136].map((p) => (
        <g key={p}>
          <rect x={p - 4} y="32" width="8" height="12" fill="#D97706" />
          <rect x={p - 4} y="156" width="8" height="12" fill="#D97706" />
          <rect x="32" y={p - 4} width="12" height="8" fill="#D97706" />
          <rect x="156" y={p - 4} width="12" height="8" fill="#D97706" />
        </g>
      ))}
      <text x="100" y="104" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontFamily="monospace" fontWeight="bold">COMPONENT</text>
    </svg>
  );
}

export function SparePartVisual({ item, className = '', showCaption = false, size = 'card' }) {
  const [imgErr, setImgErr] = useState(false);
  const src = item?.directPhotoUrl || item?.img || '';
  const hasRealImg = Boolean(src) && !imgErr;

  if (hasRealImg) {
    return (
      <div className={`relative w-full h-full flex items-center justify-center bg-white ${className}`}>
        <img
          referrerPolicy="no-referrer"
          loading="lazy"
          src={src}
          alt={item?.title || item?.name || 'Spare part photograph'}
          onError={() => setImgErr(true)}
          className="max-h-full max-w-full object-contain"
        />
        {showCaption && (
          <span className="absolute bottom-2 left-2 rounded-md bg-[#15243B]/85 px-2 py-0.5 text-[10px] font-semibold text-white">
            Reference part photo
          </span>
        )}
      </div>
    );
  }

  const diagramType = item?.componentType || item?.subCategory || item?.category || item?.title || '';
  return (
    <div className={`relative w-full h-full flex flex-col items-center justify-center bg-white p-3 ${className}`}>
      <PartDiagramSvg type={diagramType} />
      {size !== 'sm' && (
        <span className="mt-1 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] px-2.5 py-0.5 text-[9px] font-bold text-[#475569] uppercase tracking-wide">
          {showCaption ? 'Component illustration · Upload actual SKU photo' : 'Part diagram'}
        </span>
      )}
    </div>
  );
}
