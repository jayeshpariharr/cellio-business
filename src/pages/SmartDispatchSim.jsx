import React, { useState } from 'react';
import { Radio, Clock, CheckCircle2, XCircle, ShieldCheck } from 'lucide-react';
import { PageHeader, Card, Button, Badge } from '../components/UI';
import {
  DEFAULT_RADIUS_KM,
  createDispatchRequest,
  acceptDispatchRequest,
  declineDispatchRequest,
  advanceDispatchClock,
  finalizeDispatchPayment,
  getDispatchStage,
} from '../utils/dispatchEngine';

const SIM_MERCHANTS_12 = [
  { id: 'm1', name: 'Gunjan Mobile Hub', distanceKm: 1.2, price: 17200, stockQty: 4, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 6, reliability: 0.96 },
  { id: 'm2', name: 'Char Rasta Digital', distanceKm: 2.1, price: 17200, stockQty: 3, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 1, reliability: 0.94 },
  { id: 'm3', name: 'Heena Telecom Plaza', distanceKm: 1.8, price: 17200, stockQty: 2, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 3, reliability: 0.95 },
  { id: 'm4', name: 'Chala Smart Point', distanceKm: 4.5, price: 17200, stockQty: 5, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 2, reliability: 0.92 },
  { id: 'm5', name: 'GIDC Gadget House', distanceKm: 5.8, price: 17200, stockQty: 2, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 4, reliability: 0.91 },
  { id: 'm6', name: 'Daman Express Hub', distanceKm: 11.4, price: 17200, stockQty: 3, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 0, reliability: 0.93 },
  { id: 'm7', name: 'Silvassa Mobile Mart', distanceKm: 14.2, price: 17200, stockQty: 2, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 1, reliability: 0.90 },
  { id: 'm8', name: 'Pardi Phone Corner', distanceKm: 16.5, price: 17200, stockQty: 1, variant: '8/128GB', homeDeliveryServiceable: false, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 0, reliability: 0.89 },
  { id: 'm9', name: 'Valsad Flagship Desk', distanceKm: 23.0, price: 17200, stockQty: 4, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 2, reliability: 0.94 },
  { id: 'm10', name: 'Surat Outer Depot', distanceKm: 32.0, price: 17150, stockQty: 6, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 0, reliability: 0.95 },
  { id: 'm11', name: 'Umbergaon Cell Hub', distanceKm: 19.8, price: 17200, stockQty: 2, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 3, reliability: 0.91 },
  { id: 'm12', name: 'Vapi Station Hub', distanceKm: 3.1, price: 17200, stockQty: 2, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 5, reliability: 0.92 },
];

export function SmartDispatchSim() {
  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS_KM);
  const [strategy, setStrategy] = useState('fair_batch');
  const [dispatchReq, setDispatchReq] = useState(() => createDispatchRequest({
    requestId: 'DSP-501',
    productName: 'Moto G86 Power',
    variant: '8/128GB',
    qty: 1,
    agreedPrice: 17200,
    requiredGifts: ['Cover', 'Glass'],
    fulfilmentMethod: 'home_delivery',
    strategy: 'fair_batch',
    merchants: SIM_MERCHANTS_12,
    radiusKm: 25,
  }));

  const stageInfo = getDispatchStage(dispatchReq.elapsedSec);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Smart Dispatch Simulator"
        badge={<Badge tone="amber">Simulated Prototype</Badge>}
        subtitle="Moved out of Sales & Billing so counter billing stays fast. Demonstrates 25 km radius, delivery validation, Stage A/B rotation & atomic locks."
      />

      <div className="rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-2.5 text-xs text-[#103FA3] flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span><strong>Simulation Notice:</strong> This screen tests dispatch allocation logic using sample merchants. Live order dispatch requires the Cellio backend service.</span>
      </div>

      <Card
        title="5-Minute Smart Dispatch Simulator"
        subtitle="Stage A (0–120s) → Stage B (120–300s) rotation → Stage C timeout."
        action={<Badge tone="amber" className="inline-flex items-center gap-1"><Radio className="h-3 w-3" /> Simulated</Badge>}
      >
        <div className="flex flex-wrap items-center gap-2 mb-3 text-xs">
          <label className="flex items-center gap-1.5 font-bold">
            Radius (km):
            <input
              type="number"
              min="5"
              max="50"
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value) || 25)}
              className="w-16 h-8 px-2 rounded-lg border border-[#CBD5E1] tabular"
            />
          </label>
          <select value={strategy} onChange={(e) => setStrategy(e.target.value)} className="h-8 px-2.5 rounded-lg border border-[#CBD5E1] font-bold bg-white">
            <option value="fair_batch">Stage A: Fair Batch</option>
            <option value="open_broadcast">Stage A: Open Broadcast</option>
          </select>
          <Button
            size="xs"
            onClick={() => setDispatchReq(createDispatchRequest({
              requestId: `DSP-${Math.floor(500 + Math.random() * 499)}`,
              productName: 'Moto G86 Power',
              variant: '8/128GB',
              qty: 1,
              agreedPrice: 17200,
              requiredGifts: ['Cover', 'Glass'],
              fulfilmentMethod: 'home_delivery',
              strategy,
              merchants: SIM_MERCHANTS_12,
              radiusKm,
            }))}
          >
            Restart Request
          </Button>
          <Button size="xs" variant="soft" icon={Clock} onClick={() => setDispatchReq((r) => advanceDispatchClock(r, 125, SIM_MERCHANTS_12))}>
            +125s (Stage B)
          </Button>
          <Button size="xs" variant="danger" onClick={() => setDispatchReq((r) => advanceDispatchClock(r, 200, SIM_MERCHANTS_12))}>
            Trigger 5m Timeout
          </Button>
        </div>

        <div className="grid sm:grid-cols-4 gap-2.5 text-xs mb-3 tabular">
          <div className="rounded-xl bg-[#F8FAFD] border border-[#E2E8F0] p-3">
            <div className="text-[#64748B]">Status</div>
            <div className="font-extrabold uppercase text-[#1458DD]">{dispatchReq.status}</div>
          </div>
          <div className="rounded-xl bg-[#F8FAFD] border border-[#E2E8F0] p-3">
            <div className="text-[#64748B]">Stage</div>
            <div className="font-extrabold">{stageInfo.stage} ({dispatchReq.elapsedSec}s)</div>
          </div>
          <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-3">
            <div className="text-[#166534]">Eligible (≤{radiusKm} km + Delivery)</div>
            <div className="text-lg font-extrabold text-[#16865B]">{dispatchReq.eligibleIds.length}</div>
          </div>
          <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3">
            <div className="text-[#991B1B]">Excluded</div>
            <div className="text-lg font-extrabold text-[#C93636]">{dispatchReq.excludedCount}</div>
          </div>
        </div>

        {dispatchReq.status === 'accepted_locked' && (
          <div className="mb-3 rounded-xl bg-[#EFF5FF] border-2 border-[#1458DD] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span><strong>Locked by {dispatchReq.lockedMerchantName}</strong> — awaiting customer confirmation &amp; payment.</span>
            <div className="flex gap-2">
              <Button size="xs" variant="success" icon={CheckCircle2} onClick={() => setDispatchReq((r) => finalizeDispatchPayment(r, { paymentSucceeded: true }).request)}>
                Payment OK → Confirm
              </Button>
              <Button size="xs" variant="danger" icon={XCircle} onClick={() => setDispatchReq((r) => finalizeDispatchPayment(r, { paymentSucceeded: false }).request)}>
                Payment Failed (Release)
              </Button>
            </div>
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs mb-3">
          {dispatchReq.notifiedIds.map((id) => {
            const m = SIM_MERCHANTS_12.find((x) => x.id === id);
            if (!m) return null;
            const locked = dispatchReq.lockedMerchantId === m.id;
            const declined = dispatchReq.declinedIds.includes(m.id);
            return (
              <div
                key={m.id}
                className={`rounded-xl border p-2.5 space-y-1.5 ${locked ? 'border-2 border-[#16865B] bg-[#ECFDF5]' : declined ? 'bg-[#FEF2F2] border-[#FECACA] opacity-75' : 'bg-white border-[#E2E8F0]'}`}
              >
                <div className="font-bold">{m.name}</div>
                <div className="text-[11px] text-[#64748B]">{m.distanceKm} km · Recent opps: {m.recentOpportunities}</div>
                {!locked && !declined && dispatchReq.status === 'matching' && (
                  <div className="flex gap-1.5">
                    <Button size="xs" variant="success" onClick={() => setDispatchReq((r) => acceptDispatchRequest(r, m.id, SIM_MERCHANTS_12).request)}>
                      Accept
                    </Button>
                    <Button size="xs" variant="danger" onClick={() => setDispatchReq((r) => declineDispatchRequest(r, m.id, 'Sold at counter', SIM_MERCHANTS_12))}>
                      Decline
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="rounded-xl bg-[#F8FAFD] border border-[#E2E8F0] p-3 text-[11px] space-y-1 text-[#475569]">
          {dispatchReq.history.map((h, i) => (
            <div key={i}><strong>[{h.atSec}s] {h.event}:</strong> {h.detail}</div>
          ))}
        </div>
      </Card>
    </div>
  );
}
