import React, { useState, useMemo } from 'react';
import { Plus, Download, Wallet, CheckCircle2, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, Badge, Modal, formatINR, downloadCSV } from '../components/UI';
import { EXPENSE_CATEGORIES } from '../constants/config';

export function Finance() {
  const { state, updateState, can, canViewFinancials, toast, genId, nowDate } = useBusiness();
  const [showVoucher, setShowVoucher] = useState(false);
  const [vForm, setVForm] = useState({ type: 'Expense', category: EXPENSE_CATEGORIES[0], mode: 'Cash', amount: '', ref: '', note: '' });

  const entries = useMemo(() => {
    return state.financeEntries.filter((f) => state.activeBranchId === 'all' || f.branchId === state.activeBranchId);
  }, [state.financeEntries, state.activeBranchId]);

  if (!canViewFinancials) {
    return (
      <Card title="Restricted Financial Records">
        <p className="text-sm text-[#64748B]">Your current role (<strong>{state.activeRole.replace(/_/g, ' ')}</strong>) is not authorized to view confidential business accounts or cashbooks.</p>
      </Card>
    );
  }

  const income = entries.filter((e) => e.type === 'Income').reduce((s, e) => s + e.amount, 0);
  const expenses = entries.filter((e) => e.type === 'Expense').reduce((s, e) => s + e.amount, 0);
  const cashIn = entries.filter((e) => e.type === 'Income' && e.mode === 'Cash').reduce((s, e) => s + e.amount, 0);
  const cashOut = entries.filter((e) => e.type === 'Expense' && e.mode === 'Cash').reduce((s, e) => s + e.amount, 0);
  const cashClosing = state.cashOpeningBalance + cashIn - cashOut;
  const receivables = state.customers.reduce((s, c) => s + (Number(c.udhari) || 0), 0);
  const payables = state.suppliers.reduce((s, sp) => s + (Number(sp.balance) || 0), 0);

  const handleAddVoucher = (e) => {
    e.preventDefault();
    const amt = Number(vForm.amount) || 0;
    if (amt <= 0) return;
    updateState((prev) => ({
      ...prev,
      financeEntries: [
        { id: genId('FIN'), date: nowDate(), ...vForm, amount: amt, branchId: prev.activeBranchId === 'all' ? 'b1' : prev.activeBranchId },
        ...prev.financeEntries,
      ],
    }));
    setShowVoucher(false);
    setVForm({ type: 'Expense', category: EXPENSE_CATEGORIES[0], mode: 'Cash', amount: '', ref: '', note: '' });
    toast(`${vForm.type} voucher recorded.`, 'success');
  };

  return (
    <div>
      <PageHeader
        title="Finance & Cashbook"
        badge={<Badge tone="amber">Operational Finance Tracking</Badge>}
        subtitle="Cashbook, bank/UPI collections, income & expense vouchers, daily cash closing & accountant exports."
        actions={
          <>
            <Button variant="secondary" size="sm" icon={Download} onClick={() => downloadCSV('cellio-finance-ledger.csv', entries)}>Export CSV</Button>
            {can('finance', 'create') && <Button size="sm" icon={Plus} onClick={() => setShowVoucher(true)}>Add Receipt / Expense</Button>}
          </>
        }
      />

      <div className="mb-4 rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-2.5 text-xs text-[#103FA3]">
        <strong>Accounting Transparency:</strong> This module provides <em>operational finance tracking</em> (cash flow, collections &amp; expenses). It is <strong>not</strong> a statutory double-entry general ledger — export CSVs for your CA/Tally reconciliation.
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5 mb-5">
        <div className="card-base p-4"><div className="text-xs text-[#64748B]">Total Collections</div><div className="text-xl font-bold tabular text-[#16865B] mt-1">{formatINR(income)}</div></div>
        <div className="card-base p-4"><div className="text-xs text-[#64748B]">Total Expenses</div><div className="text-xl font-bold tabular text-[#C93636] mt-1">{formatINR(expenses)}</div></div>
        <div className="card-base p-4"><div className="text-xs text-[#64748B]">Net Cashflow</div><div className="text-xl font-bold tabular text-[#103FA3] mt-1">{formatINR(income - expenses)}</div></div>
        <div className="card-base p-4"><div className="text-xs text-[#64748B]">Receivables (Udhari)</div><div className="text-xl font-bold tabular text-[#B7791F] mt-1">{formatINR(receivables)}</div></div>
        <div className="card-base p-4"><div className="text-xs text-[#64748B]">Payables (Suppliers)</div><div className="text-xl font-bold tabular text-[#C93636] mt-1">{formatINR(payables)}</div></div>
      </div>

      {/* Daily Cash Closing Card */}
      <Card className="mb-4" title="Daily Cash Closing & Reconciliation" action={
        <Button size="xs" variant={state.cashClosedToday ? 'success' : 'soft'} icon={state.cashClosedToday ? CheckCircle2 : Wallet} onClick={() => {
          updateState((p) => ({ ...p, cashClosedToday: !p.cashClosedToday }));
          toast(state.cashClosedToday ? 'Cash register reopened.' : 'Daily cash closing locked (demo).', 'success');
        }}>
          {state.cashClosedToday ? 'Closed Today' : 'Close Day Cash'}
        </Button>
      }>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular">
          <div className="rounded-lg bg-slate-50 border border-[#E2E8F0] p-3"><span className="text-[#64748B] block">Opening Cash</span><strong className="text-sm">{formatINR(state.cashOpeningBalance)}</strong></div>
          <div className="rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] p-3"><span className="text-[#166534] block">Cash In (+)</span><strong className="text-sm text-[#16865B]">{formatINR(cashIn)}</strong></div>
          <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] p-3"><span className="text-[#991B1B] block">Cash Out (−)</span><strong className="text-sm text-[#C93636]">{formatINR(cashOut)}</strong></div>
          <div className="rounded-lg bg-[#EFF5FF] border border-[#DCE8FF] p-3"><span className="text-[#103FA3] block">Expected Closing</span><strong className="text-base text-[#1458DD]">{formatINR(cashClosing)}</strong></div>
        </div>
      </Card>

      <Card title="Cashbook & Voucher Entries" bodyClass="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold">Date / ID</th>
                <th className="px-4 py-2.5 text-left font-semibold">Category &amp; Note</th>
                <th className="px-4 py-2.5 text-left font-semibold">Mode / Ref</th>
                <th className="px-4 py-2.5 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {entries.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-2.5 tabular"><div className="font-semibold text-[#172033]">{e.date}</div><div className="text-[10px] text-[#94A3B8]">{e.id}</div></td>
                  <td className="px-4 py-2.5"><div className="font-semibold text-[#172033]">{e.category}</div><div className="text-[11px] text-[#64748B]">{e.note}</div></td>
                  <td className="px-4 py-2.5"><Badge tone="slate">{e.mode}</Badge> <span className="text-[10px] font-mono text-[#64748B]">{e.ref}</span></td>
                  <td className={`px-4 py-2.5 text-right font-extrabold tabular ${e.type === 'Income' ? 'text-[#16865B]' : 'text-[#C93636]'}`}>
                    <span className="inline-flex items-center gap-0.5">
                      {e.type === 'Income' ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                      {formatINR(e.amount)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={showVoucher} onClose={() => setShowVoucher(false)} title="Record Receipt / Expense Voucher" size="sm">
        <form onSubmit={handleAddVoucher} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant={vForm.type === 'Expense' ? 'danger' : 'secondary'} size="sm" onClick={() => setVForm({ ...vForm, type: 'Expense', category: EXPENSE_CATEGORIES[0] })}>Expense Voucher</Button>
            <Button type="button" variant={vForm.type === 'Income' ? 'success' : 'secondary'} size="sm" onClick={() => setVForm({ ...vForm, type: 'Income', category: 'Other Income' })}>Receipt Voucher</Button>
          </div>
          <div>
            <label className="label-base">Category</label>
            <select className="input-base" value={vForm.category} onChange={(e) => setVForm({ ...vForm, category: e.target.value })}>
              {vForm.type === 'Expense'
                ? EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)
                : ['Retail Sales', 'Repair Income', 'Udhari Collection', 'Brand Incentive Received', 'Other Income'].map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label-base">Amount (₹) *</label><input className="input-base tabular" type="number" required value={vForm.amount} onChange={(e) => setVForm({ ...vForm, amount: e.target.value })} /></div>
            <div><label className="label-base">Mode</label><select className="input-base" value={vForm.mode} onChange={(e) => setVForm({ ...vForm, mode: e.target.value })}><option>Cash</option><option>UPI</option><option>Bank Transfer</option><option>Card</option></select></div>
          </div>
          <div><label className="label-base">Note / Description</label><input className="input-base" value={vForm.note} onChange={(e) => setVForm({ ...vForm, note: e.target.value })} /></div>
          <div className="flex justify-end gap-2"><Button variant="secondary" type="button" onClick={() => setShowVoucher(false)}>Cancel</Button><Button type="submit">Save Voucher</Button></div>
        </form>
      </Modal>
    </div>
  );
}
