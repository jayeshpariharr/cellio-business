import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Plus, IndianRupee, Printer, MessageSquare, Users, Wallet, AlertCircle, RefreshCw } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import {
  PageHeader, Card, Button, Badge, SearchInput, Tabs, Modal, PrintPreviewModal, formatINR,
} from '../components/UI';
import { cellioApi, isLiveMode, getStoredToken } from '../utils/cellioBackendClient';

export function CustomersUdhari() {
  const { state, updateState, receiveUdhariPayment, can, toast, genId, nowDate } = useBusiness();
  const [tab, setTab] = useState('directory'); // directory | udhari | khata
  const [khataAccounts, setKhataAccounts] = useState([]);
  const [khataErr, setKhataErr] = useState('');
  const [khataLoading, setKhataLoading] = useState(false);
  const [khataModal, setKhataModal] = useState(null); // { account, type: 'debit'|'payment' }
  const [khataAmt, setKhataAmt] = useState('');
  const [khataNote, setKhataNote] = useState('');
  const live = isLiveMode();

  const loadKhata = useCallback(async () => {
    if (!live) return;
    const token = getStoredToken();
    if (!token) {
      setKhataErr('Sign in under Settings → Environment & API to manage live Digital Khata credit accounts.');
      return;
    }
    setKhataLoading(true);
    setKhataErr('');
    try {
      const data = await cellioApi.getKhata(token);
      setKhataAccounts(data || []);
    } catch (err) {
      setKhataErr(`Could not load Digital Khata: ${err.message}`);
    } finally {
      setKhataLoading(false);
    }
  }, [live]);

  useEffect(() => {
    if (tab === 'khata' && live) loadKhata();
  }, [tab, live, loadKhata]);

  const handleKhataSubmit = async () => {
    if (!khataModal || !khataAmt) return;
    try {
      const res = await cellioApi.postKhataEntry(getStoredToken(), khataModal.account.id, {
        type: khataModal.type,
        amountPaise: Math.round(Number(khataAmt) * 100),
        note: khataNote.trim(),
      });
      toast(`Khata ${khataModal.type} recorded. Available credit: ${formatINR(res.availableCreditPaise / 100)}`, 'success');
      setKhataModal(null);
      setKhataAmt('');
      setKhataNote('');
      await loadKhata();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [payCust, setPayCust] = useState(null);
  const [payAmt, setPayAmt] = useState('');
  const [payMode, setPayMode] = useState('UPI');
  const [statementCust, setStatementCust] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', area: 'Vapi', type: 'Both', notes: '', consent: true });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.customers.filter((c) => {
      if (tab === 'udhari' && (Number(c.udhari) || 0) <= 0) return false;
      if (!q) return true;
      return `${c.name} ${c.phone} ${c.area}`.toLowerCase().includes(q);
    });
  }, [state.customers, search, tab]);

  const totalUdhari = state.customers.reduce((s, c) => s + (Number(c.udhari) || 0), 0);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!form.name || !form.phone) return;
    updateState((prev) => ({
      ...prev,
      customers: [{ id: genId('c'), ...form, udhari: 0, dueDate: '', createdAt: nowDate() }, ...prev.customers],
    }));
    setShowAdd(false);
    setForm({ name: '', phone: '', area: 'Vapi', type: 'Both', notes: '', consent: true });
    toast('Customer added to shared CRM.', 'success');
  };

  const handleCollect = () => {
    if (!payCust) return;
    receiveUdhariPayment(payCust.id, Number(payAmt) || 0, payMode);
    setPayCust(null);
    setPayAmt('');
  };

  return (
    <div>
      <PageHeader
        title="Customers & Udhari Ledger"
        subtitle="Shared customer CRM across retail sales, repair jobs, warranties & credit collections."
        actions={can('customers', 'create') && <Button size="sm" icon={Plus} onClick={() => setShowAdd(true)}>Add Customer</Button>}
      />

      <div className="mb-4 grid sm:grid-cols-3 gap-3 text-xs">
        <div className="card-base p-3.5"><div className="text-[#64748B]">Total Customers</div><div className="text-xl font-bold tabular text-[#172033]">{state.customers.length}</div></div>
        <div className="card-base p-3.5"><div className="text-[#64748B]">Total Udhari Receivable</div><div className="text-xl font-bold tabular text-[#C93636]">{formatINR(totalUdhari)}</div></div>
        <div className="card-base p-3.5"><div className="text-[#64748B]">Customers With Balance</div><div className="text-xl font-bold tabular text-[#B7791F]">{state.customers.filter((c) => c.udhari > 0).length}</div></div>
      </div>

      <div className="mb-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder="Search customer name, phone or area..." className="flex-1 max-w-md" />
        <Tabs
          active={tab}
          onChange={setTab}
          tabs={[
            { id: 'directory', label: 'All Customers', count: state.customers.length, icon: Users },
            { id: 'udhari', label: 'Udhari Due', count: state.customers.filter((c) => c.udhari > 0).length, icon: IndianRupee },
            { id: 'khata', label: 'Digital Khata (B2B)', count: live ? khataAccounts.length : undefined, icon: Wallet },
          ]}
        />
      </div>

      {tab === 'khata' ? (
        !live ? (
          <Card><div className="py-4 text-xs text-[#475569]"><strong>Demo Mode:</strong> Live server-enforced B2B Digital Khata credit limits require switching to a connected environment inside <strong>Settings → Environment &amp; API</strong>.</div></Card>
        ) : khataErr ? (
          <Card><div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#991B1B]"><div className="flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0" /><span>{khataErr}</span></div><Button size="xs" variant="danger" onClick={loadKhata}>Retry</Button></div></Card>
        ) : khataLoading ? (
          <Card><div className="py-4 text-xs text-[#64748B]">Loading Digital Khata accounts...</div></Card>
        ) : khataAccounts.length === 0 ? (
          <Card><div className="py-4 text-xs text-[#64748B] flex items-center justify-between"><span>No active B2B Khata credit accounts for this business.</span><Button size="xs" variant="secondary" icon={RefreshCw} onClick={loadKhata}>Refresh</Button></div></Card>
        ) : (
          <div className="space-y-3">
            {khataAccounts.map((a) => (
              <Card key={a.id} title={a.counterpartyLabel} subtitle={`Account ${a.id} • Status: ${a.status}`} action={<Button size="xs" variant="secondary" icon={RefreshCw} onClick={loadKhata}>Refresh</Button>}>
                <div className="grid sm:grid-cols-3 gap-3 text-xs mb-3">
                  <div className="rounded-xl bg-[#F8FAFD] border border-[#E2E8F0] p-3"><div className="text-[#64748B]">Credit Limit</div><div className="text-lg font-extrabold tabular">{formatINR(a.creditLimitPaise / 100)}</div></div>
                  <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3"><div className="text-[#991B1B]">Outstanding</div><div className="text-lg font-extrabold tabular text-[#C93636]">{formatINR(a.outstandingPaise / 100)}</div></div>
                  <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-3"><div className="text-[#16865B]">Available Credit</div><div className="text-lg font-extrabold tabular text-[#16865B]">{formatINR(a.availableCreditPaise / 100)}</div></div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="xs" onClick={() => setKhataModal({ account: a, type: 'debit' })}>Record Credit Purchase</Button>
                  <Button size="xs" variant="success" onClick={() => setKhataModal({ account: a, type: 'payment' })}>Record Repayment</Button>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : (
      <Card bodyClass="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold">Customer</th>
                <th className="px-4 py-2.5 text-left font-semibold">History (Bills / Jobs)</th>
                <th className="px-4 py-2.5 text-left font-semibold">Consent</th>
                <th className="px-4 py-2.5 text-right font-semibold">Udhari Due</th>
                <th className="px-4 py-2.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((c) => {
                const invCount = state.invoices.filter((i) => i.customerId === c.id).length;
                const jobCount = state.repairJobs.filter((j) => j.customerId === c.id).length;
                return (
                  <tr key={c.id} className="hover:bg-[#EFF5FF]/40">
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#172033]">{c.name}</div>
                      <div className="text-[11px] text-[#64748B]">{c.phone} · {c.area}</div>
                      <Badge tone="blue" className="mt-1">{c.type}</Badge>
                    </td>
                    <td className="px-4 py-3 text-[#475569]">{invCount} bill(s) · {jobCount} repair(s)</td>
                    <td className="px-4 py-3">
                      <Badge tone={c.consent ? 'green' : 'slate'}>{c.consent ? 'Opted-in' : 'No promo msg'}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right tabular">
                      <div className={`font-extrabold ${c.udhari > 0 ? 'text-[#C93636]' : 'text-[#16865B]'}`}>{formatINR(c.udhari)}</div>
                      {c.dueDate && c.udhari > 0 && <div className="text-[10px] text-[#64748B]">Due: {c.dueDate}</div>}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                      {c.udhari > 0 && can('customers', 'edit') && (
                        <>
                          <Button size="xs" variant="success" onClick={() => { setPayCust(c); setPayAmt(String(c.udhari)); }}>Receive</Button>
                          <Button size="xs" variant="ghost" icon={MessageSquare} onClick={() => toast(c.consent ? `Reminder queued for ${c.name} (demo only).` : 'Customer has not opted in to reminders.', c.consent ? 'info' : 'warning')}>Remind</Button>
                        </>
                      )}
                      <Button size="xs" variant="secondary" icon={Printer} onClick={() => setStatementCust(c)}>Statement</Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      )}

      <Modal open={!!khataModal} onClose={() => setKhataModal(null)} title={khataModal ? `${khataModal.type === 'debit' ? 'Record Credit Purchase' : 'Record Repayment'} — ${khataModal.account.counterpartyLabel}` : ''} size="sm">
        <div className="space-y-3 text-xs">
          {khataModal && <div className="text-[#475569]">Available Credit: <strong className="text-[#16865B]">{formatINR(khataModal.account.availableCreditPaise / 100)}</strong></div>}
          <div><label className="label-base">Amount (₹) *</label><input type="number" className="input-base tabular" value={khataAmt} onChange={(e) => setKhataAmt(e.target.value)} placeholder="5000" /></div>
          <div><label className="label-base">Note</label><input className="input-base" value={khataNote} onChange={(e) => setKhataNote(e.target.value)} placeholder="Batch / UPI ref" /></div>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setKhataModal(null)}>Cancel</Button><Button variant={khataModal?.type === 'payment' ? 'success' : 'primary'} onClick={handleKhataSubmit}>Submit Entry</Button></div>
        </div>
      </Modal>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Customer" size="sm">
        <form onSubmit={handleAdd} className="space-y-3">
          <div><label className="label-base">Name *</label><input className="input-base" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label-base">Phone *</label><input className="input-base" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><label className="label-base">Area</label><input className="input-base" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} /></div>
          <div>
            <label className="label-base">Relationship</label>
            <select className="input-base" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option>Both</option><option>Retail</option><option>Repair</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs text-[#475569]">
            <input type="checkbox" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} />
            Customer consents to payment &amp; repair status reminders
          </label>
          <div className="flex justify-end gap-2"><Button variant="secondary" type="button" onClick={() => setShowAdd(false)}>Cancel</Button><Button type="submit">Save Customer</Button></div>
        </form>
      </Modal>

      <Modal open={!!payCust} onClose={() => setPayCust(null)} title={payCust ? `Receive Udhari — ${payCust.name}` : ''} size="sm">
        <div className="space-y-3 text-xs">
          <p className="text-[#64748B]">Current balance due: <strong className="text-[#C93636]">{formatINR(payCust?.udhari || 0)}</strong></p>
          <div><label className="label-base">Amount Received (₹)</label><input className="input-base tabular" type="number" value={payAmt} onChange={(e) => setPayAmt(e.target.value)} /></div>
          <div><label className="label-base">Payment Mode</label><select className="input-base" value={payMode} onChange={(e) => setPayMode(e.target.value)}><option>UPI</option><option>Cash</option><option>Card</option><option>Bank Transfer</option></select></div>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setPayCust(null)}>Cancel</Button><Button variant="success" onClick={handleCollect}>Record Receipt</Button></div>
        </div>
      </Modal>

      <PrintPreviewModal open={!!statementCust} onClose={() => setStatementCust(null)} title={statementCust ? `Statement — ${statementCust.name}` : ''}>
        {statementCust && (
          <div className="space-y-3 text-xs">
            <div className="border-b border-[#E2E8F0] pb-2">
              <div className="text-lg font-extrabold text-[#1458DD]">{state.businessProfile.name}</div>
              <div>Customer Statement: <strong>{statementCust.name}</strong> ({statementCust.phone})</div>
            </div>
            <div className="font-bold">Balance Due: <span className="text-[#C93636] tabular">{formatINR(statementCust.udhari)}</span></div>
            <div>
              <strong>Retail Invoices:</strong>
              <ul className="list-disc pl-5 mt-1 space-y-0.5">
                {state.invoices.filter((i) => i.customerId === statementCust.id).map((i) => (
                  <li key={i.id}>{i.id} ({i.date}) — {formatINR(i.total)} (Due {formatINR(i.udhariAmount)})</li>
                ))}
              </ul>
            </div>
            <div>
              <strong>Repair Jobs:</strong>
              <ul className="list-disc pl-5 mt-1 space-y-0.5">
                {state.repairJobs.filter((j) => j.customerId === statementCust.id).map((j) => (
                  <li key={j.id}>{j.id} — {j.brand} {j.model} ({j.status})</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </PrintPreviewModal>
    </div>
  );
}
