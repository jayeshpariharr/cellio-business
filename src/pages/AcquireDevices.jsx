import React, { useState } from 'react';
import { ShieldCheck, HandCoins, CheckCircle2, ArrowRight, Camera, BatteryCharging, Calendar } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, Badge, StatusPill, Tabs, Modal, EmptyState, formatINR } from '../components/UI';

export function AcquireDevices() {
  const { state, submitC2BBid, convertC2BToRepick, navigate, toast } = useBusiness();
  const [tab, setTab] = useState('needs_bid'); // needs_bid | active_bids | accepted | purchased
  const [bidReq, setBidReq] = useState(null);
  const [bidAmount, setBidAmount] = useState('');
  const [handoverReq, setHandoverReq] = useState(null);
  const [imei, setImei] = useState('');
  const [docNote, setDocNote] = useState('Original invoice + signed declaration verified (demo)');
  const [finalCost, setFinalCost] = useState('');

  const filtered = state.c2bRequests.filter((r) => {
    if (tab === 'needs_bid') return r.status === 'Needs Bid';
    if (tab === 'active_bids') return r.status === 'Bid Submitted';
    if (tab === 'accepted') return r.status === 'Offer Accepted';
    return r.status.startsWith('Purchased');
  });

  const handleSubmitBid = () => {
    if (!bidReq) return;
    const amt = Number(bidAmount) || 0;
    if (amt <= 0) return toast('Enter a valid bid amount.', 'error');
    submitC2BBid(bidReq.id, amt);
    setBidReq(null);
    setBidAmount('');
  };

  const handleConvert = () => {
    if (!handoverReq) return;
    const ok = convertC2BToRepick(handoverReq.id, {
      imei: imei.trim(),
      ownershipDoc: docNote.trim(),
      finalCost: Number(finalCost) || handoverReq.myBid,
    });
    if (ok) {
      setHandoverReq(null);
      setImei('');
    }
  };

  return (
    <div>
      <PageHeader
        title="Acquire Devices (C2B Bidding)"
        subtitle="Source used smartphones, laptops & tablets directly from local sellers with private anti-bypass bidding."
        actions={<Button variant="secondary" size="sm" onClick={() => navigate('repick')}>View RePick Inventory →</Button>}
      />

      <div className="mb-4 rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-2.5 text-xs text-[#103FA3] flex items-start gap-2">
        <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
        <span><strong>Privacy &amp; Fair Bidding:</strong> Seller mobile numbers and IMEIs stay hidden while bidding. Contact unlocks only after a seller accepts your offer. Always verify bill + ID + live device condition at handover — IMEI alone does not prove ownership.</span>
      </div>

      <Tabs
        className="mb-4"
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'needs_bid', label: 'Needs Bid', count: state.c2bRequests.filter((r) => r.status === 'Needs Bid').length },
          { id: 'active_bids', label: 'Active Bids', count: state.c2bRequests.filter((r) => r.status === 'Bid Submitted').length },
          { id: 'accepted', label: 'Accepted Offers', count: state.c2bRequests.filter((r) => r.status === 'Offer Accepted').length },
          { id: 'purchased', label: 'Purchased → RePick', count: state.c2bRequests.filter((r) => r.status.startsWith('Purchased')).length },
        ]}
      />

      {filtered.length === 0 ? (
        <EmptyState title="No sell requests in this tab" description="New consumer Sell & Upgrade requests will appear here as they arrive." />
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          {filtered.map((r) => (
            <Card key={r.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-[#103FA3]">{r.id}</span>
                    <Badge tone="blue">{r.category}</Badge>
                    <StatusPill status={r.status} />
                  </div>
                  <h3 className="text-sm font-bold text-[#172033] mt-1">{r.brand} {r.model} · {r.variant}</h3>
                  <div className="text-[11px] text-[#64748B] mt-0.5">{r.approxArea} · {r.ageMonths} mo old · {r.sellerAlias} ({r.maskedPhone})</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[10px] font-semibold text-[#64748B]">Ref. Est. Range</div>
                  <div className="text-xs font-bold text-[#172033] tabular">{r.bidRange}</div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-slate-50 rounded-lg p-2.5 border border-[#E2E8F0]">
                <div><span className="text-[#64748B] block text-[10px]">Condition</span><strong>{r.condition}</strong></div>
                <div><span className="text-[#64748B] block text-[10px]">Battery</span><strong className="inline-flex items-center gap-0.5"><BatteryCharging className="h-3.5 w-3.5 text-[#16865B]" />{r.battery}</strong></div>
                <div><span className="text-[#64748B] block text-[10px]">Kit</span><strong>{[r.hasBill && 'Bill', r.hasBox && 'Box', r.hasCharger && 'Charger'].filter(Boolean).join(', ') || 'Phone only'}</strong></div>
                <div><span className="text-[#64748B] block text-[10px]">Media</span><strong className="inline-flex items-center gap-1"><Camera className="h-3.5 w-3.5 text-[#1458DD]" />{r.photos} photos</strong></div>
              </div>

              <div className="mt-2.5 text-xs text-[#475569]">
                <div><strong>Repair History:</strong> {r.repairHistory}</div>
                {r.notes && <div className="mt-0.5"><strong>Seller Note:</strong> {r.notes}</div>}
                {r.inspectionDate && <div className="mt-1 inline-flex items-center gap-1 font-semibold text-[#1458DD]"><Calendar className="h-3.5 w-3.5" /> Handover / Inspection: {r.inspectionDate}</div>}
              </div>

              <div className="mt-3 pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs tabular">
                  {r.myBid ? (
                    <span className="font-bold text-[#16865B]">Your Bid: {formatINR(r.myBid)}</span>
                  ) : (
                    <span className="text-[#64748B]">Base guide: {formatINR(r.estimatedBase)}</span>
                  )}
                </div>
                <div className="flex gap-2">
                  {(r.status === 'Needs Bid' || r.status === 'Bid Submitted') && (
                    <Button size="xs" icon={HandCoins} onClick={() => { setBidReq(r); setBidAmount(String(r.myBid || r.estimatedBase)); }}>
                      {r.myBid ? 'Revise Bid' : 'Submit Private Bid'}
                    </Button>
                  )}
                  {r.status === 'Offer Accepted' && (
                    <Button size="xs" variant="success" icon={CheckCircle2} onClick={() => { setHandoverReq(r); setFinalCost(String(r.myBid || r.estimatedBase)); }}>
                      Verify &amp; Move to RePick
                    </Button>
                  )}
                  {r.linkedRepickId && (
                    <Button size="xs" variant="soft" icon={ArrowRight} onClick={() => navigate('repick')}>Open {r.linkedRepickId}</Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!bidReq} onClose={() => setBidReq(null)} title={bidReq ? `Submit Blind Bid — ${bidReq.brand} ${bidReq.model}` : ''} size="sm">
        {bidReq && (
          <div className="space-y-3 text-xs">
            <p className="text-[#64748B]">Condition: <strong>{bidReq.condition}</strong> · Guide range: <strong>{bidReq.bidRange}</strong>. Other shops cannot see your bid.</p>
            <div>
              <label className="label-base">Your Acquisition Bid (₹)</label>
              <input className="input-base tabular" type="number" min="500" value={bidAmount} onChange={(e) => setBidAmount(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setBidReq(null)}>Cancel</Button>
              <Button onClick={handleSubmitBid}>Submit Bid</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!handoverReq} onClose={() => setHandoverReq(null)} title={handoverReq ? `Handover Check → RePick (${handoverReq.id})` : ''} size="sm">
        {handoverReq && (
          <div className="space-y-3 text-xs">
            <div className="rounded-lg border border-[#F6DF98] bg-[#FFF3D1] p-2.5 text-[#8A5A00]">
              Confirm live device condition, original bill (if claimed), and seller ID handover before recording purchase cost.
            </div>
            <div><label className="label-base">Verified IMEI / Serial</label><input className="input-base font-mono" value={imei} onChange={(e) => setImei(e.target.value)} placeholder="15-digit IMEI or serial" /></div>
            <div><label className="label-base">Ownership Verification Record</label><input className="input-base" value={docNote} onChange={(e) => setDocNote(e.target.value)} /></div>
            <div><label className="label-base">Final Purchase Cost (₹)</label><input className="input-base tabular" type="number" value={finalCost} onChange={(e) => setFinalCost(e.target.value)} /></div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setHandoverReq(null)}>Cancel</Button>
              <Button variant="success" onClick={handleConvert}>Confirm &amp; Add to RePick</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
