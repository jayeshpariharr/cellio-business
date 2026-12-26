import React, { useState } from 'react';

function fmtCompact(val) {
  const n = Number(val) || 0;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}k`;
  return `₹${n.toLocaleString('en-IN')}`;
}

export function BarChart({ data = [], height = 210, primaryKey = 'value', secondaryKey, primaryColor = '#1458DD', secondaryColor = '#FFB800', primaryLabel = 'Value', secondaryLabel = 'Secondary', currency = true }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  if (!data.length) return <div className="flex h-40 items-center justify-center text-xs text-[#64748B]">No chart data</div>;

  const maxVal = Math.max(
    1,
    ...data.map((d) => Math.max(Number(d[primaryKey]) || 0, secondaryKey ? Number(d[secondaryKey]) || 0 : 0))
  );
  const w = 640;
  const padL = 48;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const chartW = w - padL - padR;
  const chartH = height - padT - padB;
  const slotW = chartW / data.length;
  const barW = secondaryKey ? Math.min(20, slotW * 0.34) : Math.min(34, slotW * 0.56);

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${w} ${height}`} className="w-full h-auto overflow-visible" role="img" aria-label="Bar chart">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + chartH - t * chartH;
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#E2E8F0" strokeDasharray={t === 0 ? undefined : '3 3'} />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#64748B">
                {currency ? fmtCompact(maxVal * t) : Math.round(maxVal * t)}
              </text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const cx = padL + i * slotW + slotW / 2;
          const v1 = Number(d[primaryKey]) || 0;
          const h1 = (v1 / maxVal) * chartH;
          const v2 = secondaryKey ? Number(d[secondaryKey]) || 0 : 0;
          const h2 = secondaryKey ? (v2 / maxVal) * chartH : 0;
          const active = hoverIdx === i;
          return (
            <g
              key={d.label || i}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer"
            >
              {active && (
                <rect x={padL + i * slotW + 2} y={padT} width={slotW - 4} height={chartH} rx="6" fill="#EFF5FF" />
              )}
              <rect
                x={secondaryKey ? cx - barW - 2 : cx - barW / 2}
                y={padT + chartH - h1}
                width={barW}
                height={Math.max(2, h1)}
                rx="4"
                fill={primaryColor}
                opacity={active ? 1 : 0.9}
              />
              {secondaryKey && (
                <rect
                  x={cx + 2}
                  y={padT + chartH - h2}
                  width={barW}
                  height={Math.max(2, h2)}
                  rx="4"
                  fill={secondaryColor}
                  opacity={active ? 1 : 0.92}
                />
              )}
              <text x={cx} y={height - 10} textAnchor="middle" fontSize="11" fill={active ? '#172033' : '#64748B'} fontWeight={active ? '600' : '500'}>
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
      {hoverIdx !== null && data[hoverIdx] && (
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DCE8FF] bg-[#EFF5FF] px-3 py-1.5 text-xs text-[#172033]">
          <span className="font-semibold">{data[hoverIdx].label}</span>
          <div className="flex items-center gap-4 tabular">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: primaryColor }} />
              {primaryLabel}: <strong>{currency ? `₹${(Number(data[hoverIdx][primaryKey]) || 0).toLocaleString('en-IN')}` : data[hoverIdx][primaryKey]}</strong>
            </span>
            {secondaryKey && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: secondaryColor }} />
                {secondaryLabel}: <strong>{currency ? `₹${(Number(data[hoverIdx][secondaryKey]) || 0).toLocaleString('en-IN')}` : data[hoverIdx][secondaryKey]}</strong>
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function DonutChart({ segments = [], size = 148, stroke = 20, centerLabel = '', centerValue = '' }) {
  const total = segments.reduce((s, x) => s + (Number(x.value) || 0), 0) || 1;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90 w-full h-full" role="img" aria-label="Breakdown chart">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EFF5FF" strokeWidth={stroke} />
          {segments.map((seg, i) => {
            const val = Number(seg.value) || 0;
            if (val <= 0) return null;
            const dash = (val / total) * circ;
            const curOffset = offset;
            offset += dash;
            return (
              <circle
                key={seg.label || i}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth={stroke}
                strokeDasharray={`${dash} ${circ - dash}`}
                strokeDashoffset={-curOffset}
                strokeLinecap="butt"
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          {centerValue && <div className="text-base font-bold text-[#172033] tabular leading-tight">{centerValue}</div>}
          {centerLabel && <div className="text-[11px] font-medium text-[#64748B] mt-0.5">{centerLabel}</div>}
        </div>
      </div>
      <div className="flex-1 w-full space-y-2">
        {segments.map((seg, i) => {
          const pct = total > 0 ? Math.round(((Number(seg.value) || 0) / total) * 100) : 0;
          return (
            <div key={seg.label || i} className="flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                <span className="text-[#475569] truncate font-medium">{seg.label}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0 tabular">
                <span className="font-semibold text-[#172033]">{seg.displayValue ?? seg.value}</span>
                <span className="text-[#64748B] w-8 text-right">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HorizontalBarList({ items = [], color = '#1458DD', formatValue = (v) => v }) {
  const max = Math.max(1, ...items.map((x) => Number(x.value) || 0));
  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const pct = Math.max(2, Math.round(((Number(item.value) || 0) / max) * 100));
        return (
          <div key={item.label || idx}>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-medium text-[#172033] truncate pr-2">{item.label}</span>
              <span className="font-semibold text-[#172033] tabular shrink-0">{formatValue(item.value)}</span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#EFF5FF] overflow-hidden">
              <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: item.color || color }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
