import React, { useState } from 'react';
import { Plus, Repeat, Store, ShieldCheck, BatteryCharging } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import {
  PageHeader, Card, Button, Badge, StatusPill, Modal, formatINR,
} from '../components/UI';
import { REPICK_GRADES } from '../constants/config';

export function RepickExchange() {
  const { state, updateState, checkDuplicateIMEI, can, canViewPurchasePrice, canViewMargins, toast, genId, nowDate } = useBusiness();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    source: 'Customer Exchange', brand: '', model: '', storage: '128GB', color: '',
    imei: '', batteryHealth: 85, cosmeticGrade: 'Excellent', functionalStatus: 'All checks passed',
    repairHistory: 'None reported', knownDefects: '', ownershipDoc: 'Signed declaration + bill check pending',
    purchaseCost: '', refurbCost: 0, expectedResale: '',
  });

  const handleAdd = (e) => {
    e.preventDefault();
    if (!form.brand || !form.model || !form.expectedResale) {
      toast('Brand, model & expected resale price are required.', 'error');
      return;
    }
    if (form.imei) {
      const dup = checkDuplicateIMEI(form.imei);
      if (dup) {
        toast(`Duplicate IMEI blocked: already in ${dup.where}`, 'error');
        return;
      }
    }
    updateState((prev) => ({
      ...prev,
      repickDevices: [
        {
          id: genId('RP'), ...form,
          batteryHealth: Number(form.batteryHealth) || 0,
          purchaseCost: Number(form.purchaseCost) || 0,
          refurbCost: Number(form.refurbCost) || 0,
          expectedResale: Number(form.expectedResale) || 0,
          status: 'Under Inspection', published: false, photos: 0, hasVideo: false, isSampleVideo: false,
          branchId: prev.activeBranchId === 'all' ? 'b1' : prev.activeBranchId, intakeDate: nowDate(),
        },
        ...prev.repickDevices,
      ],
    }));
    setShowAdd(false);
    toast('RePick device logged as Under Inspection (complete photos & check before publishing).', 'success');
  };

  const togglePublish = (id) => {
    const dev = state.repickDevices.find((d) => d.id === id);
    if (!dev) return;
    if (!dev.published) {
      if (state.verificationTier === 'unverified') return toast('Verify business before publishing publicly.', 'warning');
      if ((dev.photos || 0) < 1 || dev.status !== 'Ready for Sale') {
        return toast('Publish blocked: mark Ready for Sale and attach ≥1 actual photo first.', 'error');
      }
    }
    updateState((prev) => ({
      ...prev,
      repickDevices: prev.repickDevices.map((d) => (d.id === id ? { ...d, published: !d.published } : d)),
    }));
    toast(!dev.published ? 'RePick published (no cost or full IMEI exposed).' : 'RePick listing paused.', 'success');
  };

  return (
    <div>
      <PageHeader
        title="RePick & Exchange Management"
        subtitle="Previously owned device intake, buyback, inspection, refurbishment cost & Cellio RePick publishing."
        actions={can('repick', 'create') && <Button size="sm" icon={Plus} onClick={() => setShowAdd(true)}>Add Buyback / Exchange</Button>}
      />

      {/* Grade Legend + Honest Ownership Note */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
        {REPICK_GRADES.map((g) => (
          <div key={g.id} className="card-base p-3.5 text-xs">
            <Badge tone={g.id === 'Pristine' ? 'green' : g.id === 'Excellent' ? 'blue' : 'amber'}>{g.label}</Badge>
            <p className="mt-1.5 text-[#64748B] leading-snug">{g.desc}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 rounded-xl border border-[#F6DF98] bg-[#FFF3D1] px-4 py-2.5 text-xs text-[#8A5A00] flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span><strong>Ownership Check Policy:</strong> IMEI alone does <em>not</em> prove ownership. Record purchase invoice or signed customer declaration separately from cosmetic &amp; functional grades.</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {state.repickDevices.map((d) => {
          const totalCost = d.purchaseCost + d.refurbCost;
          const estMargin = d.expectedResale - totalCost;
          return (
            <Card key={d.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-[#172033]">{d.brand} {d.model} · {d.storage}</span>
                    <Badge tone={d.cosmeticGrade === 'Pristine' ? 'green' : d.cosmeticGrade === 'Excellent' ? 'blue' : 'amber'}>
                      Cosmetic: {d.cosmeticGrade}
                    </Badge>
                  </div>
                  <div className="text-[11px] text-[#64748B] mt-1">{d.id} · {d.source} · {d.color || 'N/A'} · IMEI ••••{d.imei.slice(-4)}</div>
                </div>
                <StatusPill status={d.status} />
              </div>

              <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs bg-slate-50 rounded-lg p-3 border border-[#E2E8F0]">
                <div><span className="text-[#64748B] block text-[10px]">Battery Health</span><span className="font-bold inline-flex items-center gap-1"><BatteryCharging className="h-3.5 w-3.5 text-[#16865B]" />{d.batteryHealth}%</span></div>
                <div><span className="text-[#64748B] block text-[10px]">Functional Test</span><span className="font-semibold text-[#172033]">{d.functionalStatus}</span></div>
                <div><span className="text-[#64748B] block text-[10px]">Media</span><span className="font-semibold">{d.photos} photo(s) {d.hasVideo ? '+ Video' : ''}</span></div>
              </div>

              <div className="mt-3 space-y-1 text-xs text-[#475569]">
                <div><strong>Ownership Doc:</strong> {d.ownershipDoc}</div>
                <div><strong>Repair History:</strong> {d.repairHistory}</div>
                {d.knownDefects && <div><strong>Known Defects:</strong> {d.knownDefects}</div>}
              </div>

              <div className="mt-3 pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-3 text-xs tabular">
                  {canViewPurchasePrice && <span>Buy: <strong>{formatINR(d.purchaseCost)}</strong></span>}
                  {canViewPurchasePrice && <span>Refurb: <strong>{formatINR(d.refurbCost)}</strong></span>}
                  <span>Resale: <strong className="text-[#103FA3]">{formatINR(d.expectedResale)}</strong></span>
                  {canViewMargins && <span className="text-[#16865B]">Est. Margin: <strong>{formatINR(estMargin)}</strong></span>}
                </div>
                <Button size="xs" variant={d.published ? 'ghost' : 'soft'} icon={Store} onClick={() => togglePublish(d.id)}>
                  {d.published ? 'Unpublish RePick' : 'Publish on Cellio'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Exchange / Buyback Device" size="lg">
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="label-base">Source</label>
              <select className="input-base" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
                <option>Customer Exchange</option><option>Direct Buyback</option><option>Cellio Exchange Request</option>
              </select>
            </div>
            <div><label className="label-base">Brand *</label><input className="input-base" required value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} /></div>
            <div><label className="label-base">Model *</label><input className="input-base" required value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} /></div>
            <div><label className="label-base">Storage</label><input className="input-base" value={form.storage} onChange={(e) => setForm({ ...form, storage: e.target.value })} /></div>
            <div><label className="label-base">IMEI</label><input className="input-base font-mono" value={form.imei} onChange={(e) => setForm({ ...form, imei: e.target.value })} /></div>
            <div><label className="label-base">Battery Health (%)</label><input className="input-base" type="number" max="100" value={form.batteryHealth} onChange={(e) => setForm({ ...form, batteryHealth: e.target.value })} /></div>
            <div>
              <label className="label-base">Cosmetic Grade (separate)</label>
              <select className="input-base" value={form.cosmeticGrade} onChange={(e) => setForm({ ...form, cosmeticGrade: e.target.value })}>
                {REPICK_GRADES.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
              </select>
            </div>
            <div><label className="label-base">Functional Test Result</label><input className="input-base" value={form.functionalStatus} onChange={(e) => setForm({ ...form, functionalStatus: e.target.value })} /></div>
            <div><label className="label-base">Ownership Documentation</label><input className="input-base" value={form.ownershipDoc} onChange={(e) => setForm({ ...form, ownershipDoc: e.target.value })} /></div>
            <div><label className="label-base">Purchase Cost (₹)</label><input className="input-base tabular" type="number" value={form.purchaseCost} onChange={(e) => setForm({ ...form, purchaseCost: e.target.value })} /></div>
            <div><label className="label-base">Refurb Cost (₹)</label><input className="input-base tabular" type="number" value={form.refurbCost} onChange={(e) => setForm({ ...form, refurbCost: e.target.value })} /></div>
            <div><label className="label-base">Expected Resale (₹) *</label><input className="input-base tabular" type="number" required value={form.expectedResale} onChange={(e) => setForm({ ...form, expectedResale: e.target.value })} /></div>
          </div>
          <div><label className="label-base">Known Defects / Repair History</label><input className="input-base" value={form.knownDefects} onChange={(e) => setForm({ ...form, knownDefects: e.target.value })} placeholder="Disclose honestly" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button type="submit" icon={Repeat}>Save RePick Device</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
