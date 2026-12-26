import React, { useState } from 'react';
import { Plus, ShoppingBag, Building2, IndianRupee } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import {
  PageHeader, Card, Button, Badge, StatusPill, Tabs, Modal, formatINR,
} from '../components/UI';

export function PurchasesSuppliers() {
  const { state, updateState, can, toast, genId, nowDate } = useBusiness();
  const [tab, setTab] = useState('purchases'); // purchases | suppliers
  const [showPur, setShowPur] = useState(false);
  const [showSup, setShowSup] = useState(false);
  const [payModal, setPayModal] = useState(null);
  const [payAmt, setPayAmt] = useState('');

  const [purForm, setPurForm] = useState({
    supplierId: state.suppliers[0]?.id || '', type: 'Retail Devices', itemsSummary: '', total: '', paid: '', dueDate: '',
  });
  const [supForm, setSupForm] = useState({ name: '', type: 'Mobile Distributor', phone: '', city: 'Vapi', creditDays: 15 });

  const handleAddPurchase = (e) => {
    e.preventDefault();
    const total = Number(purForm.total) || 0;
    const paid = Math.min(total, Number(purForm.paid) || 0);
    const due = total - paid;
    const sup = state.suppliers.find((s) => s.id === purForm.supplierId);
    const purId = genId('PUR');
    updateState((prev) => ({
      ...prev,
      purchases: [
        {
          id: purId, date: nowDate(), supplierId: purForm.supplierId,
          supplierName: sup?.name || 'Supplier', branchId: prev.activeBranchId === 'all' ? 'b1' : prev.activeBranchId,
          type: purForm.type, itemsSummary: purForm.itemsSummary, total, paid,
          status: due <= 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid', dueDate: purForm.dueDate,
        },
        ...prev.purchases,
      ],
      suppliers: prev.suppliers.map((s) => (s.id === purForm.supplierId ? { ...s, balance: (s.balance || 0) + due, lastPurchase: nowDate() } : s)),
      financeEntries: paid > 0
        ? [{ id: genId('FIN'), date: nowDate(), type: 'Expense', category: purForm.type === 'Spare Parts' ? 'Spare Parts Purchase' : 'Inventory Purchase', mode: 'Bank Transfer', amount: paid, branchId: 'b1', ref: purId, note: `Paid to ${sup?.name || 'Supplier'}` }, ...prev.financeEntries]
        : prev.financeEntries,
    }));
    setShowPur(false);
    setPurForm({ ...purForm, itemsSummary: '', total: '', paid: '' });
    toast(`Purchase ${purId} recorded & supplier ledger updated.`, 'success');
  };

  const handleAddSupplier = (e) => {
    e.preventDefault();
    updateState((prev) => ({
      ...prev,
      suppliers: [{ id: genId('sup'), ...supForm, balance: 0, gst: 'Demo GST', lastPurchase: '' }, ...prev.suppliers],
    }));
    setShowSup(false);
    setSupForm({ name: '', type: 'Mobile Distributor', phone: '', city: 'Vapi', creditDays: 15 });
    toast('Supplier added.', 'success');
  };

  const handlePaySupplier = () => {
    if (!payModal) return;
    const amt = Number(payAmt) || 0;
    if (amt <= 0) return;
    updateState((prev) => ({
      ...prev,
      suppliers: prev.suppliers.map((s) => (s.id === payModal.id ? { ...s, balance: Math.max(0, s.balance - amt) } : s)),
      financeEntries: [
        { id: genId('FIN'), date: nowDate(), type: 'Expense', category: 'Supplier Payment', mode: 'Bank Transfer', amount: amt, branchId: 'b1', ref: payModal.id, note: `Ledger payment to ${payModal.name}` },
        ...prev.financeEntries,
      ],
    }));
    setPayModal(null);
    setPayAmt('');
    toast('Supplier payment recorded.', 'success');
  };

  const totalPayable = state.suppliers.reduce((s, sp) => s + (Number(sp.balance) || 0), 0);

  return (
    <div>
      <PageHeader
        title="Purchases & Suppliers"
        subtitle="Shared procurement for mobile distributors, accessories, spare parts & external service partners."
        actions={
          <>
            {can('purchases', 'create') && (
              <>
                <Button variant="secondary" size="sm" icon={Building2} onClick={() => setShowSup(true)}>Add Supplier</Button>
                <Button size="sm" icon={Plus} onClick={() => setShowPur(true)}>New Purchase</Button>
              </>
            )}
          </>
        }
      />

      <div className="mb-4 rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#103FA3]">
        <span>Continue buying from your own existing distributors — future optional <strong>Cellio Trade</strong> integration will never force wholesale through Cellio.</span>
        <span className="font-bold tabular">Total Supplier Payable: {formatINR(totalPayable)}</span>
      </div>

      <Tabs
        className="mb-4"
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'purchases', label: 'Purchase Invoices & GRN', count: state.purchases.length, icon: ShoppingBag },
          { id: 'suppliers', label: 'Suppliers & Ledgers', count: state.suppliers.length, icon: Building2 },
        ]}
      />

      {tab === 'purchases' ? (
        <Card bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold">Invoice #</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Supplier &amp; Type</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Items</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Total</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Balance</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.purchases.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 font-bold text-[#103FA3]">{p.id}<div className="text-[10px] text-[#64748B] font-normal tabular">{p.date}</div></td>
                    <td className="px-4 py-2.5"><div className="font-semibold text-[#172033]">{p.supplierName}</div><Badge tone="blue">{p.type}</Badge></td>
                    <td className="px-4 py-2.5 text-[#475569]">{p.itemsSummary}</td>
                    <td className="px-4 py-2.5 text-right font-bold tabular">{formatINR(p.total)}</td>
                    <td className="px-4 py-2.5 text-right tabular font-semibold text-[#B7791F]">{formatINR(Math.max(0, p.total - p.paid))}</td>
                    <td className="px-4 py-2.5"><StatusPill status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3.5">
          {state.suppliers.map((s) => (
            <Card key={s.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-[#172033]">{s.name}</div>
                  <div className="mt-1 flex items-center gap-2"><Badge tone="blue">{s.type}</Badge><span className="text-[11px] text-[#64748B]">{s.city} · {s.creditDays}d credit</span></div>
                  <div className="text-xs text-[#64748B] mt-1.5">{s.phone} · Last order: {s.lastPurchase || 'N/A'}</div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-[#64748B] font-semibold">Payable</div>
                  <div className={`text-base font-extrabold tabular ${s.balance > 0 ? 'text-[#C93636]' : 'text-[#16865B]'}`}>{formatINR(s.balance)}</div>
                </div>
              </div>
              {s.balance > 0 && can('purchases', 'edit') && (
                <div className="mt-3 pt-3 border-t border-[#E2E8F0] flex justify-end">
                  <Button size="xs" variant="soft" icon={IndianRupee} onClick={() => { setPayModal(s); setPayAmt(String(s.balance)); }}>Record Payment</Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal open={showPur} onClose={() => setShowPur(false)} title="Record Purchase / Goods Received" size="md">
        <form onSubmit={handleAddPurchase} className="space-y-3">
          <div>
            <label className="label-base">Supplier</label>
            <select className="input-base" value={purForm.supplierId} onChange={(e) => setPurForm({ ...purForm, supplierId: e.target.value })}>
              {state.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.type})</option>)}
            </select>
          </div>
          <div>
            <label className="label-base">Procurement Type</label>
            <select className="input-base" value={purForm.type} onChange={(e) => setPurForm({ ...purForm, type: e.target.value })}>
              <option>Retail Devices</option><option>Accessories</option><option>Spare Parts</option><option>Workshop Tools</option>
            </select>
          </div>
          <div><label className="label-base">Items Summary *</label><input className="input-base" required value={purForm.itemsSummary} onChange={(e) => setPurForm({ ...purForm, itemsSummary: e.target.value })} placeholder="e.g. Samsung A55 × 3, OnePlus Buds × 5" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label-base">Invoice Total (₹) *</label><input className="input-base tabular" type="number" required value={purForm.total} onChange={(e) => setPurForm({ ...purForm, total: e.target.value })} /></div>
            <div><label className="label-base">Paid Now (₹)</label><input className="input-base tabular" type="number" value={purForm.paid} onChange={(e) => setPurForm({ ...purForm, paid: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setShowPur(false)}>Cancel</Button>
            <Button type="submit">Save Purchase</Button>
          </div>
        </form>
      </Modal>

      <Modal open={showSup} onClose={() => setShowSup(false)} title="Add Supplier / Distributor" size="sm">
        <form onSubmit={handleAddSupplier} className="space-y-3">
          <div><label className="label-base">Supplier Name *</label><input className="input-base" required value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} /></div>
          <div>
            <label className="label-base">Type</label>
            <select className="input-base" value={supForm.type} onChange={(e) => setSupForm({ ...supForm, type: e.target.value })}>
              <option>Mobile Distributor</option><option>Accessories Supplier</option><option>Spare Parts Supplier</option><option>Service Partner</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label-base">Phone</label><input className="input-base" value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} /></div>
            <div><label className="label-base">City</label><input className="input-base" value={supForm.city} onChange={(e) => setSupForm({ ...supForm, city: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setShowSup(false)}>Cancel</Button>
            <Button type="submit">Save Supplier</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!payModal} onClose={() => setPayModal(null)} title={payModal ? `Pay ${payModal.name}` : ''} size="sm">
        <div className="space-y-3">
          <p className="text-xs text-[#64748B]">Current payable balance: <strong>{formatINR(payModal?.balance || 0)}</strong></p>
          <div><label className="label-base">Amount to Pay (₹)</label><input className="input-base tabular" type="number" value={payAmt} onChange={(e) => setPayAmt(e.target.value)} /></div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPayModal(null)}>Cancel</Button>
            <Button onClick={handlePaySupplier}>Record Payment</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
