import React from 'react';

export function BrandLogo({ variant = 'light', compact = false, className = '' }) {
  // variant: 'light' (for white/light surfaces), 'dark' (for navy/blue surfaces)
  const iconSrc = './assets/cellio-icon.svg';

  if (compact) {
    return (
      <div className={`inline-flex items-center gap-2 ${className}`}>
        <img src={iconSrc} alt="Cellio" className="h-8 w-8 rounded-lg shrink-0" />
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2 select-none ${className}`}>
      <img src={iconSrc} alt="" className="h-7 w-7 rounded-lg shrink-0" aria-hidden="true" />
      <span
        className={`inline-flex items-baseline text-[22px] font-extrabold leading-none tracking-[-0.045em] ${
          variant === 'dark' ? 'text-white' : 'text-[#1458DD]'
        }`}
        aria-label="Cellio"
      >
        <span>cell</span>
        <span className="relative inline-block">
          <span>ı</span>
          <span
            className="absolute left-1/2 -translate-x-1/2 top-[0.04em] h-[0.23em] w-[0.23em] rounded-full bg-[#FFB800]"
            aria-hidden="true"
          />
        </span>
        <span>o</span>
      </span>
      <span
        className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${
          variant === 'dark'
            ? 'border-white/20 bg-white/10 text-[#FFB800]'
            : 'border-[#DCE8FF] bg-[#EFF5FF] text-[#103FA3]'
        }`}
      >
        Business
      </span>
    </div>
  );
}
