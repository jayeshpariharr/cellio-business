import React from 'react';

// Final approved transparent PNG brand assets — DO NOT redraw, recolour, stretch, crop, or modify.
const APPROVED_ASSETS = {
  customer: {
    src: './assets/Cellio_Logo_Transparent.png',
    width: 1090,
    height: 299,
    alt: 'Cellio',
  },
  business: {
    src: './assets/Cellio_Business_Logo_Transparent.png',
    width: 498,
    height: 162,
    alt: 'Cellio Business',
  },
  symbol: {
    src: './assets/Cellio_Symbol_Transparent.png',
    width: 297,
    height: 259,
    alt: 'Cellio',
  },
};

export function BrandLogo({
  surface = 'business', // 'business' | 'customer'
  variant = 'light',    // 'light' | 'dark' (dark wraps untouched PNG on crisp white plate)
  compact = false,
  size = 'md',          // 'sm' | 'md' | 'lg'
  className = '',
}) {
  const asset = compact
    ? APPROVED_ASSETS.symbol
    : (APPROVED_ASSETS[surface] || APPROVED_ASSETS.business);

  const heightClass = compact
    ? (size === 'sm' ? 'h-6' : size === 'lg' ? 'h-10' : 'h-8')
    : surface === 'business'
    ? (size === 'sm' ? 'h-7' : size === 'lg' ? 'h-11' : 'h-9')
    : (size === 'sm' ? 'h-6' : size === 'lg' ? 'h-10' : 'h-8');

  const imgEl = (
    <img
      src={asset.src}
      alt={asset.alt}
      width={asset.width}
      height={asset.height}
      draggable={false}
      className={`${heightClass} w-auto object-contain block shrink-0 select-none`}
    />
  );

  if (variant === 'dark') {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-xl bg-white shadow-sm ${
          compact ? 'p-1' : 'px-2.5 py-1.5'
        } ${className}`}
      >
        {imgEl}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center shrink-0 ${className}`}>
      {imgEl}
    </span>
  );
}
