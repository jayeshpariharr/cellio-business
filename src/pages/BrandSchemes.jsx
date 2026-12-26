import React, { useState } from 'react';
import { Plus, Award } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, Badge, StatusPill, Modal, formatINR } from '../components/UI';

export function BrandSchemes() {
  const { state, updateState, can, toast, genId } = useBusiness();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ brand: '', title: '', targetUnits: 10, slabReward: 10000, claimType: 'Volume Target', expiryDate: '' });

  const handleAdd = (e) => {
    e.preventDefault();
    updateState((prev) => ({
      ...prev,
      brandSchemes: [
        { id: genId('SCH'), ...form, targetUnits: Number(form.targetUnits) || 1, achievedUnits: 0, slabReward: Number(form.slabReward) || 0, eligibleSales: 0, status: 'In Progress' },
        ...prev.brandSchemes,
      ],
    }));
    setShowAdd(false);
    toast('Merchant-configured scheme rule added.', 'success');
  };

  return (
    <div>
      <PageHeader
        title="Brand Schemes & Incentives"
        subtitle="Track brand/distributor targets, exchange incentives & cashback claims using merchant-configured rules."
        actions={can('schemes', 'create') && <Button size="sm" icon={Plus} onClick={() => setShowAdd(true)}>Add Scheme Rule</Button>}
      />

      <div className="mb-4 rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-2.5 text-xs text-[#103FA3]">
        All schemes below are <strong>merchant-configured demo rules</strong> — Cellio Business does not invent real OEM incentive programs.
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {state.brandSchemes.map((sc) => {
          const pct = Math.min(100, Math.round((sc.achievedUnits / Math.max(1, sc.targetUnits)) * 100));
          return (
            <Card key={sc.id}>
              <div className="flex items-start justify-between gap-2">
                <Badge tone="blue">{sc.brand}</Badge>
                <StatusPill status={sc.status} />
              </div>
              <h3 className="text-sm font-bold text-[#172033] mt-2">{sc.title}</h3>
              <p className="text-[11px] text-[#64748B] mt-0.5">{sc.claimType} · Expires: {sc.expiryDate || 'N/A'}</p>
              <div className="mt-3">
                <div className="flex justify-between text-xs mb-1 tabular">
                  <span className="font-semibold text-[#475569]">Progress: {sc.achievedUnits} / {sc.targetUnits} units</span>
                  <span className="font-bold text-[#1458DD]">{pct}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EFF5FF] overflow-hidden">
                  <div className="h-full rounded-full bg-[#1458DD]" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
                <span className="text-[#64748B]">Reward Slab: <strong className="text-[#16865B] tabular">{formatINR(sc.slabReward)}</strong></span>
                {sc.status === 'Claim Pending' && can('schemes', 'edit') && (
                  <Button size="xs" variant="success" onClick={() => {
                    updateState((p) => ({ ...p, brandSchemes: p.brandSchemes.map((x) => (x.id === sc.id ? { ...x, status: 'Approved' } : x)) }));
                    toast('Claim marked Approved (demo).', 'success');
                  }}>Mark Approved</Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Brand / Distributor Scheme" size="sm">
        <form onSubmit={handleAdd} className="space-y-3">
          <div><label className="label-base">Brand *</label><input className="input-base" required value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} /></div>
          <div><label className="label-base">Scheme Title *</label><input className="input-base" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label-base">Target Units</label><input className="input-base tabular" type="number" value={form.targetUnits} onChange={(e) => setForm({ ...form, targetUnits: e.target.value })} /></div>
            <div><label className="label-base">Slab Reward (₹)</label><input className="input-base tabular" type="number" value={form.slabReward} onChange={(e) => setForm({ ...form, slabReward: e.target.value })} /></div>
          </div>
          <div><label className="label-base">Expiry Date</label><input className="input-base" type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} /></div>
          <div className="flex justify-end gap-2"><Button variant="secondary" type="button" onClick={() => setShowAdd(false)}>Cancel</Button><Button type="submit" icon={Award}>Save Scheme</Button></div>
        </form>
      </Modal>
    </div>
  );
}
