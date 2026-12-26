import React, { useEffect } from 'react';
import { X, Search, Inbox, Printer } from 'lucide-react';

export function formatINR(value) {
  const num = Number(value) || 0;
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
}

export function PageHeader({ title, subtitle, actions, badge }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#172033]">{title}</h1>
          {badge}
        </div>
        {subtitle && <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function Button({ children, variant = 'primary', size = 'md', className = '', icon: Icon, ...props }) {
  const variants = {
    primary: 'bg-[#1458DD] text-white hover:bg-[#103FA3] border border-transparent shadow-sm',
    amber: 'bg-[#FFB800] text-[#172033] hover:bg-[#F0AD00] border border-transparent font-semibold',
    secondary: 'bg-white text-[#172033] hover:bg-[#EFF5FF] border border-[#E2E8F0]',
    soft: 'bg-[#EFF5FF] text-[#103FA3] hover:bg-[#DCE8FF] border border-[#DCE8FF]',
    danger: 'bg-[#FEF2F2] text-[#C93636] hover:bg-[#FEE2E2] border border-[#FECACA]',
    ghost: 'bg-transparent text-[#475569] hover:bg-[#EFF5FF] hover:text-[#172033] border border-transparent',
    success: 'bg-[#16865B] text-white hover:bg-[#116B48] border border-transparent',
  };
  const sizes = {
    xs: 'px-2.5 py-1 text-xs rounded-md gap-1',
    sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
    md: 'px-3.5 py-2 text-sm rounded-lg gap-2',
    lg: 'px-4 py-2.5 text-sm rounded-xl gap-2',
  };
  return (
    <button
      className={`inline-flex items-center justify-center font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {Icon && <Icon className={size === 'xs' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />}
      {children}
    </button>
  );
}

const TONE_MAP = {
  blue: 'bg-[#EFF5FF] text-[#103FA3] border-[#DCE8FF]',
  amber: 'bg-[#FFF3D1] text-[#8A5A00] border-[#F6DF98]',
  green: 'bg-[#ECFDF5] text-[#16865B] border-[#A7F3D0]',
  red: 'bg-[#FEF2F2] text-[#C93636] border-[#FECACA]',
  slate: 'bg-slate-100 text-[#475569] border-[#E2E8F0]',
  navy: 'bg-[#15243B] text-white border-[#15243B]',
};

export function Badge({ children, tone = 'slate', className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${TONE_MAP[tone] || TONE_MAP.slate} ${className}`}>
      {children}
    </span>
  );
}

export function StatusPill({ status }) {
  const s = String(status || '').toLowerCase();
  let tone = 'slate';
  if (/(available|active|paid|approved|completed|delivered|passed|good|excellent|pristine|ready|confirmed|published|present|verified|resolved|returned & tested)/.test(s)) tone = 'green';
  else if (/(pending|awaiting|partial|progress|reserved|draft|review|under repair|diagnosis|estimate|on hold|paused|needs attention|leave|everyday|with partner)/.test(s)) tone = 'amber';
  else if (/(overdue|fail|damaged|rejected|cancelled|error|unpaid|unrepairable|quarantined|expired|lost|absent|no-show)/.test(s)) tone = 'red';
  else if (/(received|new|display|in transit|converted|accepted|outsourced|reopened|warranty|info)/.test(s)) tone = 'blue';
  return <Badge tone={tone}>{status}</Badge>;
}

export function KpiCard({ label, value, sub, icon: Icon, tone = 'blue', onClick, trend }) {
  const iconStyles = {
    blue: 'bg-[#EFF5FF] text-[#1458DD]',
    amber: 'bg-[#FFF3D1] text-[#B7791F]',
    green: 'bg-[#ECFDF5] text-[#16865B]',
    red: 'bg-[#FEF2F2] text-[#C93636]',
    navy: 'bg-[#15243B] text-[#FFB800]',
    slate: 'bg-slate-100 text-[#475569]',
  };
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`card-base p-4 text-left w-full flex flex-col justify-between transition ${onClick ? 'hover:border-[#5487ED] hover:shadow-elevated cursor-pointer' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-semibold text-[#64748B] leading-snug">{label}</span>
        {Icon && (
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconStyles[tone] || iconStyles.blue}`}>
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <div className="mt-2.5 flex items-baseline gap-2 flex-wrap">
        <span className="text-xl sm:text-2xl font-bold tracking-tight text-[#172033] tabular">{value}</span>
        {trend && <span className={`text-[11px] font-semibold ${trend.startsWith('+') ? 'text-[#16865B]' : 'text-[#C93636]'}`}>{trend}</span>}
      </div>
      {sub && <div className="mt-1 text-[11px] text-[#64748B] leading-snug">{sub}</div>}
    </Comp>
  );
}

export function Card({ title, subtitle, action, children, className = '', bodyClass = 'p-4 sm:p-5' }) {
  return (
    <div className={`card-base overflow-hidden ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] px-4 py-3 sm:px-5">
          <div className="min-w-0">
            {title && <h2 className="text-sm font-bold text-[#172033] truncate">{title}</h2>}
            {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className={bodyClass}>{children}</div>
    </div>
  );
}

export function Tabs({ tabs, active, onChange, className = '' }) {
  return (
    <div className={`flex items-center gap-1 overflow-x-auto border-b border-[#E2E8F0] no-scrollbar ${className}`} role="tablist">
      {tabs.map((tab) => {
        const isActive = active === tab.id;
        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={isActive}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`relative inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition border-b-2 -mb-px ${
              isActive
                ? 'border-[#1458DD] text-[#1458DD]'
                : 'border-transparent text-[#64748B] hover:text-[#172033]'
            }`}
          >
            {tab.icon && <tab.icon className="h-4 w-4" />}
            {tab.label}
            {typeof tab.count === 'number' && (
              <span className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular ${isActive ? 'bg-[#EFF5FF] text-[#1458DD]' : 'bg-slate-100 text-[#64748B]'}`}>
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search...', className = '' }) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#94A3B8]" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="input-base pl-9 pr-8"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#172033]"
          aria-label="Clear search"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title = 'No records yet', description = '', action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-slate-50/50 px-6 py-10 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EFF5FF] text-[#1458DD] mb-3">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-bold text-[#172033]">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-xs text-[#64748B]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, size = 'lg', children, footer }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const maxW = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-3xl',
    xl: 'max-w-5xl',
    full: 'max-w-6xl',
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 no-print" role="dialog" aria-modal="true" aria-label={title}>
      <div className="fixed inset-0 bg-[#15243B]/50 backdrop-blur-[1px]" onClick={onClose} />
      <div className={`relative z-10 flex max-h-[92vh] w-full flex-col rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl ${maxW[size] || maxW.lg} animate-fade-in`}>
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#172033]">{title}</h2>
            {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#EFF5FF] hover:text-[#172033]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E2E8F0] bg-slate-50/70 px-5 py-3 rounded-b-2xl">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function PrintPreviewModal({ open, onClose, title, thermal = false, onToggleThermal, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-[#15243B]/55 no-print" onClick={onClose} />
      <div className="relative z-10 flex max-h-[92vh] w-full max-w-3xl flex-col rounded-2xl bg-white shadow-2xl border border-[#E2E8F0] print-area">
        <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] px-5 py-3 no-print">
          <h2 className="text-sm font-bold text-[#172033]">{title}</h2>
          <div className="flex items-center gap-2">
            {onToggleThermal && (
              <Button variant="secondary" size="xs" onClick={onToggleThermal}>
                {thermal ? 'Switch to A4' : 'Switch to Thermal 80mm'}
              </Button>
            )}
            <Button variant="primary" size="xs" icon={Printer} onClick={() => window.print()}>
              Print
            </Button>
            <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100" aria-label="Close">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className={`flex-1 overflow-y-auto p-5 ${thermal ? 'print-thermal max-w-sm mx-auto w-full text-xs' : ''}`}>
          {children}
        </div>
      </div>
    </div>
  );
}

export function downloadCSV(filename, rows) {
  if (!rows || !rows.length) return;
  const headers = Object.keys(rows[0]);
  const esc = (v) => {
    const s = String(v ?? '').replace(/"/g, '""');
    return /[",\n]/.test(s) ? `"${s}"` : s;
  };
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
