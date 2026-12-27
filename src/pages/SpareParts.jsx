import React, { useState, useMemo } from 'react';
import { Plus, Cpu, AlertTriangle, ShieldAlert, ArrowLeftRight } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import {
  PageHeader, Card, Button, Badge, SearchInput, Modal, formatINR, EmptyState,
} from '../components/UI';
import { SPARE_PART_CATEGORIES, PART_QUALITY_CATEGORIES } from '../constants/config';

export function SpareParts() {
  const { state, updateState, can, canViewPurchasePrice, toast, genId, navigate } = useBusiness();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [showAdd, setShowAdd] = useState(false);
  const [adjustPart, setAdjustPart] = useState(null);
  const [adjustQty, setAdjustQty] = useState(1);

  const [form, setForm] = useState({
    name: '', category: 'Displays', compatible: '', sku: '', supplierId: state.suppliers[2]?.id || state.suppliers[0]?.id || '',
    qty: 2, purchaseCost: '', installPrice: '', quality: PART_QUALITY_CATEGORIES[1],
    warranty: '90 days replacement warranty', batch: '', location: 'Bin A1', reorderLevel: 2, branchId: 'b1',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.spareParts.filter((sp) => {
      if (catFilter !== 'All' && sp.category !== catFilter) return false;
      if (state.activeBranchId !== 'all' && sp.branchId !== state.activeBranchId) return false;
      if (!q) return true;
      return `${sp.name} ${sp.sku} ${sp.category} ${sp.compatible.join(' ')} ${sp.quality}`.toLowerCase().includes(q);
    });
  }, [state.spareParts, search, catFilter, state.activeBranchId]);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!form.name || !form.installPrice) return toast('Part name & install price required.', 'error');
    const newPart = {
      id: genId('sp'),
      name: form.name,
      category: form.category,
      compatible: form.compatible.split(',').map((s) => s.trim()).filter(Boolean),
      sku: form.sku || `PRT-${Math.floor(100 + Math.random() * 900)}`,
      supplierId: form.supplierId,
      qty: Number(form.qty) || 0,
      reservedQty: 0,
      reorderLevel: Number(form.reorderLevel) || 2,
      purchaseCost: Number(form.purchaseCost) || 0,
      installPrice: Number(form.installPrice) || 0,
      quality: form.quality,
      warranty: form.warranty,
      batch: form.batch || 'BAT-NEW',
      location: form.location,
      branchId: form.branchId,
    };
    updateState((prev) => ({ ...prev, spareParts: [newPart, ...prev.spareParts] }));
    setShowAdd(false);
    setForm({ ...form, name: '', compatible: '', sku: '', purchaseCost: '', installPrice: '' });
    toast('Spare part added to workshop inventory.', 'success');
  };

  const applyAdjust = (delta, reason) => {
    if (!adjustPart) return;
    updateState((prev) => ({
      ...prev,
      spareParts: prev.spareParts.map((sp) =>
        sp.id === adjustPart.id ? { ...sp, qty: Math.max(0, sp.qty + delta) } : sp
      ),
      stockMovements: [
        { id: genId('SM'), date: new Date().toISOString().slice(0, 16).replace('T', ' '), item: adjustPart.name, sku: adjustPart.sku, qty: delta, reason, branchId: adjustPart.branchId },
        ...prev.stockMovements,
      ],
    }));
    toast(`Adjusted ${adjustPart.sku} by ${delta > 0 ? `+${delta}` : delta} (${reason}).`, 'success');
    setAdjustPart(null);
  };

  const lowCount = state.spareParts.filter((sp) => sp.qty <= sp.reorderLevel).length;
  const totalValue = state.spareParts.reduce((s, sp) => s + sp.qty * sp.purchaseCost, 0);

  return (
    <div>
      <PageHeader
        title="Spare Parts Inventory"
        subtitle="Dedicated repair components with compatibility search, quality honesty labels, reservations & batch tracking."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="soft" onClick={() => navigate('master_catalog', { tab: 'spare_parts' })}>Browse Master Catalogue</Button>
            {can('spare_parts', 'create') && <Button size="sm" icon={Plus} onClick={() => setShowAdd(true)}>Add Spare Part</Button>}
          </div>
        }
      />

      <div className="mb-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="card-base p-3.5 flex items-center justify-between">
          <div><div className="text-[#64748B]">Total Part SKUs</div><div className="text-xl font-bold text-[#172033] tabular">{state.spareParts.length}</div></div>
          <Cpu className="h-6 w-6 text-[#1458DD]" />
        </div>
        <div className="card-base p-3.5 flex items-center justify-between">
          <div><div className="text-[#64748B]">Low-Stock Components</div><div className={`text-xl font-bold tabular ${lowCount > 0 ? 'text-[#C93636]' : 'text-[#16865B]'}`}>{lowCount}</div></div>
          <AlertTriangle className={`h-6 w-6 ${lowCount > 0 ? 'text-[#C93636]' : 'text-[#16865B]'}`} />
        </div>
        <div className="card-base p-3.5 flex items-center justify-between">
          <div><div className="text-[#64748B]">{canViewPurchasePrice ? 'Parts Valuation (Cost)' : 'Total Units Available'}</div><div className="text-xl font-bold text-[#172033] tabular">{canViewPurchasePrice ? formatINR(totalValue) : state.spareParts.reduce((s, p) => s + p.qty, 0)}</div></div>
          <Badge tone="blue">Separate from Tools</Badge>
        </div>
      </div>

      <div className="mb-4 rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-2.5 text-xs text-[#103FA3] flex items-center gap-2">
        <ShieldAlert className="h-4 w-4 shrink-0" />
        <span><strong>Quality Transparency:</strong> Only documented manufacturer parts may be labelled Genuine. Unverified aftermarket items default to <em>Compatible replacement</em>.</span>
      </div>

      <div className="mb-4 flex flex-col sm:flex-row gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Search compatible phone model (e.g. iPhone 13), SKU or part..." className="flex-1" />
        <select className="input-base sm:w-56" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="All">All 18 Categories</option>
          {SPARE_PART_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No spare parts found" description="Try searching by compatible model name." />
      ) : (
        <Card bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold min-w-[230px]">Part &amp; SKU</th>
                  <th className="px-4 py-2.5 text-left font-semibold min-w-[160px]">Compatible Models</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Quality Category</th>
                  <th className="px-4 py-2.5 text-center font-semibold">Qty (Resv.)</th>
                  {canViewPurchasePrice && <th className="px-4 py-2.5 text-right font-semibold">Cost</th>}
                  <th className="px-4 py-2.5 text-right font-semibold">Install Price</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((sp) => {
                  const low = sp.qty <= sp.reorderLevel;
                  const avail = Math.max(0, sp.qty - (sp.reservedQty || 0));
                  return (
                    <tr key={sp.id} className="hover:bg-[#EFF5FF]/40">
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#172033] flex flex-wrap items-center gap-1.5">
                          <span>{sp.name}</span>
                          {sp.masterPartId && <Badge tone="blue">{sp.masterPartId} · Shared Pool</Badge>}
                        </div>
                        <div className="text-[11px] text-[#64748B] font-mono">{sp.sku} · {sp.location} · {sp.batch}</div>
                      </td>
                      <td className="px-4 py-3 text-[#475569]">{sp.compatible.join(', ') || 'Universal'}</td>
                      <td className="px-4 py-3">
                        <Badge tone={sp.quality.startsWith('Genuine') ? 'green' : sp.quality.startsWith('Salvaged') ? 'amber' : 'slate'}>
                          {sp.quality}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-center tabular">
                        <span className={`font-bold ${low ? 'text-[#C93636]' : 'text-[#172033]'}`}>{avail}</span>
                        <span className="text-[10px] text-[#64748B]"> / {sp.qty} ({sp.reservedQty || 0} rsv)</span>
                        {low && <div className="text-[10px] font-bold text-[#C93636]">Reorder ≤ {sp.reorderLevel}</div>}
                      </td>
                      {canViewPurchasePrice && <td className="px-4 py-3 text-right tabular text-[#475569]">{formatINR(sp.purchaseCost)}</td>}
                      <td className="px-4 py-3 text-right tabular font-bold text-[#103FA3]">{formatINR(sp.installPrice)}</td>
                      <td className="px-4 py-3 text-right">
                        {can('spare_parts', 'edit') && (
                          <Button variant="ghost" size="xs" icon={ArrowLeftRight} onClick={() => { setAdjustPart(sp); setAdjustQty(1); }}>
                            Adjust / Claim
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Spare Part / Consumable" size="lg">
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div><label className="label-base">Part Name *</label><input className="input-base" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Samsung S23 Charging Flex" /></div>
            <div>
              <label className="label-base">Category</label>
              <select className="input-base" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {SPARE_PART_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2"><label className="label-base">Compatible Brands &amp; Models (comma-separated)</label><input className="input-base" value={form.compatible} onChange={(e) => setForm({ ...form, compatible: e.target.value })} placeholder="Samsung Galaxy S23, S23+" /></div>
            <div className="sm:col-span-2">
              <label className="label-base">Quality Category (be transparent)</label>
              <select className="input-base" value={form.quality} onChange={(e) => setForm({ ...form, quality: e.target.value })}>
                {PART_QUALITY_CATEGORIES.map((q) => <option key={q} value={q}>{q}</option>)}
              </select>
            </div>
            <div><label className="label-base">Purchase Cost (₹)</label><input className="input-base tabular" type="number" value={form.purchaseCost} onChange={(e) => setForm({ ...form, purchaseCost: e.target.value })} /></div>
            <div><label className="label-base">Install / Selling Price (₹) *</label><input className="input-base tabular" type="number" required value={form.installPrice} onChange={(e) => setForm({ ...form, installPrice: e.target.value })} /></div>
            <div><label className="label-base">Quantity</label><input className="input-base tabular" type="number" min="0" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} /></div>
            <div><label className="label-base">Reorder Level</label><input className="input-base tabular" type="number" min="0" value={form.reorderLevel} onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })} /></div>
            <div><label className="label-base">Storage Bin / Location</label><input className="input-base" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
            <div><label className="label-base">Warranty Terms</label><input className="input-base" value={form.warranty} onChange={(e) => setForm({ ...form, warranty: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button type="submit">Save Spare Part</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!adjustPart} onClose={() => setAdjustPart(null)} title={adjustPart ? `Adjust Stock: ${adjustPart.name}` : ''} size="sm">
        {adjustPart && (
          <div className="space-y-3 text-xs">
            <p className="text-[#64748B]">Current stock: <strong>{adjustPart.qty}</strong> · Reserved: <strong>{adjustPart.reservedQty || 0}</strong></p>
            <div><label className="label-base">Quantity</label><input className="input-base tabular" type="number" min="1" value={adjustQty} onChange={(e) => setAdjustQty(Math.max(1, Number(e.target.value) || 1))} /></div>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="soft" onClick={() => applyAdjust(+adjustQty, 'Restocked / Unused Return')}>+ Restock / Return</Button>
              <Button variant="danger" onClick={() => applyAdjust(-adjustQty, 'Defective / Supplier Warranty Claim')}>− Defective / Claim</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
