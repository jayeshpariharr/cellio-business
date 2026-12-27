import React, { useState } from 'react';
import { Plus, ShoppingBag, FileText, CheckCircle2, Truck } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, Badge, StatusPill, Tabs, Modal, formatINR } from '../components/UI';
import { PRODUCT_CATEGORIES } from '../constants/config';

export function WholesaleRFQ() {
  const { state, updateState, convertRfqQuoteToPO, navigate, toast, genId, nowDate } = useBusiness();
  const [tab, setTab] = useState('rfqs'); // rfqs | catalog
  const [showRfq, setShowRfq] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'Spare Parts', qty: 5, neededBy: '' });

  const handleCreateRfq = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const id = genId('RFQ');
    updateState((prev) => ({
      ...prev,
      wholesaleRfqs: [
        { id, ...form, qty: Math.max(1, Number(form.qty) || 1), createdAt: nowDate(), status: 'Awaiting Quotes', selectedQuoteId: '', linkedPoId: '', quotes: [] },
        ...prev.wholesaleRfqs,
      ],
    }));
    setShowRfq(false);
    setForm({ title: '', category: 'Spare Parts', qty: 5, neededBy: '' });
    toast(`RFQ ${id} created — compare supplier quotes when received.`, 'success');
  };

  const requestQuickRfq = (item) => {
    const id = genId('RFQ');
    updateState((prev) => ({
      ...prev,
      wholesaleRfqs: [
        {
          id, title: item.title, category: item.category, qty: item.moq, createdAt: nowDate(),
          neededBy: 'Within 2–3 days', status: 'Quotes Received', selectedQuoteId: '', linkedPoId: '',
          quotes: [{
            id: `qt-${Date.now().toString(36).slice(-4)}`, supplierId: item.supplierId, supplierName: item.supplierName,
            unitPrice: item.unitPrice, gstRate: item.gstRate, moq: item.moq, creditDays: 14,
            leadTime: item.leadTime, quality: 'Verified Distributor Lot (demo)', note: item.creditAvailable,
          }],
        },
        ...prev.wholesaleRfqs,
      ],
    }));
    setTab('rfqs');
    toast(`Quote requested from ${item.supplierName} (${id}).`, 'success');
  };

  return (
    <div>
      <PageHeader
        title="Buy for Business — Wholesale & RFQs"
        subtitle="Optional B2B distributor discovery, multi-supplier RFQ comparison & one-click Purchase Order creation."
        actions={<Button size="sm" icon={Plus} onClick={() => setShowRfq(true)}>Post New RFQ</Button>}
      />

      <div className="mb-4 rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-2.5 text-xs text-[#103FA3]">
        <strong>Supplier Freedom:</strong> Keep buying from your existing local distributors and negotiated credit lines. Cellio Trade is an optional discovery &amp; comparison layer — never mandatory.
      </div>

      <Tabs
        className="mb-4"
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'rfqs', label: 'RFQs & Quote Comparison', count: state.wholesaleRfqs.length, icon: FileText },
          { id: 'catalog', label: 'Wholesale Discovery (Demo)', count: state.wholesaleCatalog.length, icon: ShoppingBag },
        ]}
      />

      {tab === 'rfqs' ? (
        <div className="space-y-4">
          {state.wholesaleRfqs.map((rfq) => (
            <Card key={rfq.id}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-[#103FA3]">{rfq.id}</span>
                    <Badge tone="blue">{rfq.category}</Badge>
                    <StatusPill status={rfq.status} />
                  </div>
                  <h3 className="text-sm font-bold text-[#172033] mt-1">{rfq.title}</h3>
                  <div className="text-[11px] text-[#64748B]">Qty: <strong>{rfq.qty}</strong> · Needed by: {rfq.neededBy || 'Flexible'} · Created: {rfq.createdAt}</div>
                </div>
                {rfq.linkedPoId && (
                  <Button size="xs" variant="soft" onClick={() => navigate('purchases')}>Open {rfq.linkedPoId} →</Button>
                )}
              </div>

              {rfq.quotes.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#CBD5E1] py-5 text-center text-xs text-[#64748B]">
                  Awaiting supplier quotations. (In production, matching verified distributors receive this RFQ automatically.)
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                      <tr>
                        <th className="px-3 py-2 text-left font-semibold">Supplier</th>
                        <th className="px-3 py-2 text-left font-semibold">Quality / Terms</th>
                        <th className="px-3 py-2 text-right font-semibold">Unit Price</th>
                        <th className="px-3 py-2 text-right font-semibold">Est. Lot Total</th>
                        <th className="px-3 py-2 text-right font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rfq.quotes.map((q) => {
                        const selected = rfq.selectedQuoteId === q.id;
                        return (
                          <tr key={q.id} className={selected ? 'bg-[#ECFDF5]/60' : ''}>
                            <td className="px-3 py-2.5"><div className="font-bold text-[#172033]">{q.supplierName}</div><div className="text-[10px] text-[#64748B]">MOQ: {q.moq} · {q.creditDays}d credit · {q.leadTime}</div></td>
                            <td className="px-3 py-2.5 text-[#475569]"><div>{q.quality}</div><div className="text-[10px] text-[#64748B]">{q.note}</div></td>
                            <td className="px-3 py-2.5 text-right tabular font-semibold">{formatINR(q.unitPrice)}</td>
                            <td className="px-3 py-2.5 text-right tabular font-extrabold text-[#103FA3]">{formatINR(q.unitPrice * rfq.qty)}</td>
                            <td className="px-3 py-2.5 text-right">
                              {selected ? (
                                <Badge tone="green"><CheckCircle2 className="h-3 w-3" /> Selected</Badge>
                              ) : rfq.status === 'PO Issued' ? (
                                <span className="text-[#94A3B8]">—</span>
                              ) : (
                                <Button size="xs" variant="success" onClick={() => convertRfqQuoteToPO(rfq.id, q.id)}>Issue PO</Button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {state.wholesaleCatalog.map((it) => (
            <Card key={it.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Badge tone="blue">{it.category}</Badge>
                  <h3 className="text-sm font-bold text-[#172033] mt-1.5">{it.title}</h3>
                  <div className="text-xs text-[#64748B] mt-0.5">{it.supplierName} {it.verified && '· ✓ Verified (Demo)'}</div>
                </div>
                <div className="text-right tabular">
                  <div className="text-base font-extrabold text-[#103FA3]">{formatINR(it.unitPrice)}</div>
                  <div className="text-[10px] text-[#64748B]">MRP {formatINR(it.mrp)} · GST {it.gstRate}%</div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E2E8F0] text-xs text-[#475569]">
                <span className="inline-flex items-center gap-1"><Truck className="h-3.5 w-3.5 text-[#1458DD]" /> MOQ {it.moq} · {it.leadTime} · {it.creditAvailable}</span>
                <Button size="xs" variant="soft" onClick={() => requestQuickRfq(it)}>Request Quote / PO</Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={showRfq} onClose={() => setShowRfq(false)} title="Post Request for Quotation (RFQ)" size="sm">
        <form onSubmit={handleCreateRfq} className="space-y-3">
          <div><label className="label-base">Item / Model Needed *</label><input className="input-base" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. 10× Samsung A55 8/128GB" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label-base">Category</label><select className="input-base" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['Spare Parts', ...PRODUCT_CATEGORIES].map((c) => <option key={c}>{c}</option>)}</select></div>
            <div><label className="label-base">Quantity</label><input className="input-base tabular" type="number" min="1" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} /></div>
          </div>
          <div><label className="label-base">Needed By</label><input className="input-base" type="date" value={form.neededBy} onChange={(e) => setForm({ ...form, neededBy: e.target.value })} /></div>
          <div className="flex justify-end gap-2"><Button variant="secondary" type="button" onClick={() => setShowRfq(false)}>Cancel</Button><Button type="submit">Post RFQ</Button></div>
        </form>
      </Modal>
    </div>
  );
}
