import React, { useState, useEffect } from 'react';
import { Bell, CheckCircle2, XCircle, Volume2, VolumeX, Clock, ShieldCheck, Gift, MapPin } from 'lucide-react';
import { Button, Badge, formatINR } from './UI';
import { DECLINE_REASONS } from '../utils/dispatchEngine';

/**
 * Prominent Real-Time Merchant Order Popup visible across all Cellio Business screens.
 * - Strict RBAC: Landed cost, gross margin & est. contribution visible ONLY to authorized financial roles.
 * - Privacy: Exact customer address & private phone are NEVER broadcast in the request popup.
 */
export function OrderDispatchPopup({ request, canViewFinancials, onAccept, onDecline, onClose }) {
  const [secondsLeft, setSecondsLeft] = useState(request?.responseWindowSec || 90);
  const [soundOn, setSoundOn] = useState(true);
  const [showDecline, setShowDecline] = useState(false);
  const [declineReason, setDeclineReason] = useState(DECLINE_REASONS[0]);

  useEffect(() => {
    if (!request) return undefined;
    setSecondsLeft(request.responseWindowSec || 90);
    setShowDecline(false);
    const id = setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [request]);

  if (!request) return null;

  const enableBrowserNotif = () => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 no-print" role="dialog" aria-modal="true" aria-label="Incoming Cellio Order Request">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden border-2 border-[#1458DD]">
        {/* Header */}
        <div className="bg-[#15243B] text-white px-5 py-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-[#FFB800] text-[#172033] flex items-center justify-center shrink-0">
              <Bell className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-extrabold truncate">Incoming Order Request</div>
              <div className="text-[11px] text-slate-300">{request.id} · Simulated Dispatch</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button type="button" onClick={() => setSoundOn((s) => !s)} className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center" title="Toggle alert sound">
              {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <span className={`px-2.5 py-1 rounded-full text-xs font-extrabold tabular flex items-center gap-1 ${secondsLeft <= 20 ? 'bg-[#C93636] text-white' : 'bg-[#FFB800] text-[#172033]'}`}>
              <Clock className="h-3 w-3" /> {secondsLeft}s
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-3.5 text-xs">
          <div className="flex gap-3 items-center">
            <div className="w-20 h-20 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-1.5 flex items-center justify-center shrink-0">
              <img src={request.image} alt={request.model} className="max-h-full max-w-full object-contain" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <Badge tone="blue">{request.fulfilmentLabel}</Badge>
              <div className="text-sm font-extrabold text-[#172033] leading-snug">{request.model}</div>
              <div className="text-[#64748B]">{request.variant} · Qty: <strong>{request.qty}</strong></div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 tabular">
            <div className="rounded-xl bg-[#EFF5FF] border border-[#DCE8FF] p-3">
              <div className="text-[10px] font-bold text-[#103FA3] uppercase">Customer-Agreed Price</div>
              <div className="text-lg font-extrabold text-[#172033]">{formatINR(request.sellingPrice)}</div>
            </div>
            <div className="rounded-xl bg-[#F8FAFD] border border-[#E2E8F0] p-3">
              <div className="text-[10px] font-bold text-[#64748B] uppercase">Cellio Commission</div>
              <div className="text-lg font-extrabold text-[#B7791F]">{formatINR(request.commission)}</div>
            </div>
          </div>

          <div className="space-y-1.5 rounded-xl bg-[#F8FAFD] border border-[#E2E8F0] p-3">
            <div className="flex items-center gap-1.5 text-[#172033] font-semibold">
              <Gift className="h-3.5 w-3.5 text-[#B7791F]" /> Required Gifts: {request.gifts.length ? request.gifts.join(', ') : 'Standard box only'}
            </div>
            <div className="flex items-center gap-1.5 text-[#475569]">
              <MapPin className="h-3.5 w-3.5 text-[#1458DD]" /> Approx. {request.distanceKm} km away · Prep time ~{request.prepMins} min
            </div>
            <div className="flex items-center gap-1.5 text-[#16865B] font-semibold">
              <ShieldCheck className="h-3.5 w-3.5" /> Customer address &amp; phone masked until confirmation
            </div>
          </div>

          {/* STRICT RBAC: Cost, Margin & Contribution visible ONLY to authorized finance roles */}
          {canViewFinancials ? (
            <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-3 grid grid-cols-3 gap-2 tabular text-center">
              <div><div className="text-[10px] text-[#166534]">Landed Cost</div><div className="font-extrabold text-[#172033]">{formatINR(request.landedCost)}</div></div>
              <div><div className="text-[10px] text-[#166534]">Gross Margin</div><div className="font-extrabold text-[#103FA3]">{formatINR(request.grossMargin)}</div></div>
              <div><div className="text-[10px] text-[#166534]">Est. Contrib.</div><div className="font-extrabold text-[#16865B]">{formatINR(request.contribution)}</div></div>
            </div>
          ) : (
            <div className="rounded-xl bg-slate-100 border border-[#E2E8F0] px-3 py-2 text-[11px] text-[#64748B]">
              Purchase cost, margin &amp; contribution are hidden for your active role.
            </div>
          )}

          {showDecline ? (
            <div className="space-y-2 pt-1">
              <select className="input-base" value={declineReason} onChange={(e) => setDeclineReason(e.target.value)}>
                {DECLINE_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" className="flex-1" onClick={() => setShowDecline(false)}>Back</Button>
                <Button size="sm" variant="danger" className="flex-1" icon={XCircle} onClick={() => onDecline(request.id, declineReason)}>Confirm Decline</Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button size="md" variant="danger" icon={XCircle} onClick={() => setShowDecline(true)}>Decline</Button>
              <Button size="md" variant="success" icon={CheckCircle2} disabled={secondsLeft === 0} onClick={() => onAccept(request.id)}>
                {secondsLeft === 0 ? 'Expired' : 'Accept Order'}
              </Button>
            </div>
          )}

          <div className="flex items-center justify-between text-[10px] text-[#64748B] pt-1">
            <button type="button" onClick={enableBrowserNotif} className="underline cursor-pointer">Enable browser notifications</button>
            <button type="button" onClick={onClose} className="hover:text-[#172033] cursor-pointer">Dismiss preview</button>
          </div>
        </div>
      </div>
    </div>
  );
}
