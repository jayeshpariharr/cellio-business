import React, { useState, useMemo } from 'react';
import {
  Receipt, Plus, Trash2, Printer, RotateCcw, ShoppingCart, CreditCard, CheckCircle2,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import {
  PageHeader, Card, Button, Badge, StatusPill, SearchInput, Tabs, PrintPreviewModal,
  formatINR, EmptyState,
} from '../components/UI';
import { PAYMENT_MODES } from '../constants/config';
import { BrandLogo } from '../components/BrandLogo';

export function POSBilling() {
  const { state, completeSale, reverseInvoice, can, toast } = useBusiness();
  const [tab, setTab] = useState('pos'); // pos | history
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [discount, setDiscount] = useState(0);
  const [exchangeCredit, setExchangeCredit] = useState(0);
  const [applyTax, setApplyTax] = useState(false);
  const [payments, setPayments] = useState([{ mode: 'UPI', amount: '' }]);
  const [billType, setBillType] = useState('Sale');
  const [printInv, setPrintInv] = useState(null);
  const [thermal, setThermal] = useState(false);

  // Flatten sellable items
  const catalogItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = [];
    state.products.forEach((p) => {
      p.variants.forEach((v) => {
        if (p.serialized) {
          v.units.filter((u) => u.status === 'Available').forEach((u) => {
            const label = `${p.brand} ${p.model} · ${v.label}`;
            if (!q || `${label} ${u.imei1} ${u.imei2} ${v.sku} ${v.barcode}`.toLowerCase().includes(q)) {
              list.push({
                key: u.id, productId: p.id, variantId: v.id, unitId: u.id,
                name: label, sku: v.sku, imei: u.imei1, unitPrice: v.sellingPrice,
                cost: u.cost || v.purchasePrice, taxRate: p.taxRate, maxQty: 1, serialized: true,
              });
            }
          });
        } else {
          const totalQty = Object.values(v.qtyByBranch || {}).reduce((a, b) => a + Number(b), 0);
          if (totalQty > 0) {
            const label = `${p.brand} ${p.model} · ${v.label}`;
            if (!q || `${label} ${v.sku} ${v.barcode}`.toLowerCase().includes(q)) {
              list.push({
                key: v.id, productId: p.id, variantId: v.id, unitId: '',
                name: label, sku: v.sku, imei: '', unitPrice: v.sellingPrice,
                cost: v.purchasePrice, taxRate: p.taxRate, maxQty: totalQty, serialized: false,
              });
            }
          }
        }
      });
    });
    return list;
  }, [state.products, search]);

  const addToCart = (item) => {
    if (item.serialized && cart.some((c) => c.key === item.key)) {
      toast('This IMEI unit is already in the cart.', 'warning');
      return;
    }
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.key === item.key);
      if (idx >= 0) {
        if (prev[idx].qty >= item.maxQty) {
          toast(`Only ${item.maxQty} available in stock.`, 'warning');
          return prev;
        }
        return prev.map((c, i) => (i === idx ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const subtotal = cart.reduce((s, c) => s + c.unitPrice * c.qty, 0);
  const taxAmt = applyTax ? Math.round(cart.reduce((s, c) => s + (c.unitPrice * c.qty * (c.taxRate || 0)) / 100, 0)) : 0;
  const grandTotal = Math.max(0, subtotal - Number(discount || 0) - Number(exchangeCredit || 0) + taxAmt);

  const handleCheckout = () => {
    if (!cart.length) return toast('Add items to the bill first.', 'error');
    const cust = state.customers.find((c) => c.id === customerId);
    // FIXED: Blank split payment amount resolves to REMAINING balance (not full grandTotal!)
    const explicitSum = payments.reduce((s, p) => s + (p.amount === '' ? 0 : Number(p.amount) || 0), 0);
    let remaining = Math.max(0, grandTotal - explicitSum);
    const cleanedPayments = payments
      .map((p) => {
        if (p.amount === '') {
          const take = remaining;
          remaining = 0;
          return { mode: p.mode, amount: take };
        }
        return { mode: p.mode, amount: Number(p.amount) || 0 };
      })
      .filter((p) => p.amount > 0);
    const totalEntered = cleanedPayments.filter((p) => p.mode !== 'Credit').reduce((s, p) => s + p.amount, 0);
    if (totalEntered < grandTotal && !cust && billType === 'Sale') {
      toast('Select a customer to record Udhari / partial payment.', 'error');
      return;
    }
    const res = completeSale({
      customerId: cust?.id || '',
      customerName: cust?.name || 'Walk-in Customer',
      branchId: state.activeBranchId === 'all' ? state.branches[0]?.id || 'b1' : state.activeBranchId,
      cart,
      discount: Number(discount || 0),
      exchangeCredit: Number(exchangeCredit || 0),
      applyTax,
      payments: cleanedPayments,
      type: billType,
    });
    if (res.ok) {
      setPrintInv(res.invoice);
      setCart([]);
      setDiscount(0);
      setExchangeCredit(0);
      setPayments([{ mode: 'UPI', amount: '' }]);
    }
  };

  return (
    <div>
      <PageHeader
        title="POS & Retail Billing"
        subtitle="Fast counter checkout with IMEI tracking, split payments, exchange credit, GST toggle & printable invoices."
      />

      <Tabs
        className="mb-4"
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'pos', label: 'New Counter Bill', icon: ShoppingCart },
          { id: 'history', label: 'Invoices & Returns', count: state.invoices.length, icon: Receipt },
        ]}
      />

      {tab === 'pos' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Product & IMEI Picker */}
          <div className="lg:col-span-7 space-y-3">
            <SearchInput value={search} onChange={setSearch} placeholder="Scan barcode, search IMEI or product name..." />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {catalogItems.slice(0, 14).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => addToCart(item)}
                  className="card-base p-3 text-left hover:border-[#1458DD] hover:bg-[#EFF5FF]/40 transition flex flex-col justify-between"
                >
                  <div>
                    <div className="text-xs font-bold text-[#172033]">{item.name}</div>
                    <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                      {item.imei ? (
                        <Badge tone="blue"><span className="font-mono">{item.imei.slice(-6)}</span></Badge>
                      ) : (
                        <Badge tone="slate">Qty: {item.maxQty}</Badge>
                      )}
                      <span className="text-[10px] text-[#94A3B8] font-mono">{item.sku}</span>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between">
                    <span className="text-sm font-bold text-[#103FA3] tabular">{formatINR(item.unitPrice)}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1458DD]"><Plus className="h-3.5 w-3.5" /> Add</span>
                  </div>
                </button>
              ))}
              {catalogItems.length === 0 && (
                <div className="sm:col-span-2"><EmptyState title="No available items found" description="Try another IMEI or product keyword." /></div>
              )}
            </div>
          </div>

          {/* Right: Cart & Payment */}
          <div className="lg:col-span-5">
            <Card title="Current Bill" action={
              <select className="rounded-md border border-[#E2E8F0] px-2 py-1 text-xs font-semibold" value={billType} onChange={(e) => setBillType(e.target.value)}>
                <option value="Sale">Sales Invoice</option>
                <option value="Quotation">Quotation</option>
              </select>
            }>
              <div className="space-y-3">
                <div>
                  <label className="label-base">Customer</label>
                  <select className="input-base" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                    <option value="">Walk-in Customer</option>
                    {state.customers.map((c) => (
                      <option key={c.id} value={c.id}>{c.name} ({c.phone}){c.udhari > 0 ? ` — Due ${formatINR(c.udhari)}` : ''}</option>
                    ))}
                  </select>
                </div>

                {/* Cart lines */}
                <div className="divide-y divide-slate-100 rounded-xl border border-[#E2E8F0] max-h-56 overflow-y-auto">
                  {cart.length === 0 ? (
                    <div className="py-6 text-center text-xs text-[#94A3B8]">Tap products or scan IMEI to add items.</div>
                  ) : (
                    cart.map((c) => (
                      <div key={c.key} className="p-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-[#172033] truncate">{c.name}</div>
                          {c.imei && <div className="font-mono text-[10px] text-[#64748B]">IMEI: {c.imei}</div>}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {!c.serialized && (
                            <input
                              type="number" min="1" max={c.maxQty} value={c.qty}
                              onChange={(e) => setCart((p) => p.map((x) => (x.key === c.key ? { ...x, qty: Math.min(c.maxQty, Math.max(1, Number(e.target.value) || 1)) } : x)))}
                              className="w-12 rounded border border-[#E2E8F0] px-1.5 py-0.5 text-center text-xs tabular"
                            />
                          )}
                          <span className="font-bold text-[#172033] tabular w-16 text-right">{formatINR(c.unitPrice * c.qty)}</span>
                          <button type="button" onClick={() => setCart((p) => p.filter((x) => x.key !== c.key))} className="text-[#C93636] hover:bg-[#FEF2F2] p-1 rounded">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Totals */}
                <div className="grid grid-cols-2 gap-2">
                  <div><label className="label-base">Discount (₹)</label><input className="input-base tabular" type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} /></div>
                  <div><label className="label-base">Exchange Credit (₹)</label><input className="input-base tabular" type="number" min="0" value={exchangeCredit} onChange={(e) => setExchangeCredit(e.target.value)} /></div>
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-[#475569]">
                  <input type="checkbox" checked={applyTax} onChange={(e) => setApplyTax(e.target.checked)} />
                  Add GST on top of item price (configurable tax rules)
                </label>

                {/* Split Payments */}
                <div className="space-y-2 rounded-xl bg-slate-50 p-3 border border-[#E2E8F0]">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#172033]">
                    <span className="inline-flex items-center gap-1.5"><CreditCard className="h-3.5 w-3.5 text-[#1458DD]" /> Payment Mode(s)</span>
                    <button type="button" className="text-[11px] font-bold text-[#1458DD]" onClick={() => setPayments((p) => [...p, { mode: 'Cash', amount: '' }])}>+ Split</button>
                  </div>
                  {payments.map((pm, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <select className="input-base w-36 py-1.5 text-xs" value={pm.mode} onChange={(e) => setPayments((p) => p.map((x, i) => (i === idx ? { ...x, mode: e.target.value } : x)))}>
                        {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
                      </select>
                      <input className="input-base py-1.5 text-xs tabular flex-1" type="number" placeholder={`Full (${grandTotal})`} value={pm.amount} onChange={(e) => setPayments((p) => p.map((x, i) => (i === idx ? { ...x, amount: e.target.value } : x)))} />
                      {payments.length > 1 && (
                        <button type="button" onClick={() => setPayments((p) => p.filter((_, i) => i !== idx))} className="text-[#C93636]"><Trash2 className="h-3.5 w-3.5" /></button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="space-y-1 border-t border-[#E2E8F0] pt-3 text-xs">
                  <div className="flex justify-between text-[#64748B]"><span>Subtotal</span><span className="tabular">{formatINR(subtotal)}</span></div>
                  {Number(discount) > 0 && <div className="flex justify-between text-[#16865B]"><span>Discount</span><span className="tabular">-{formatINR(discount)}</span></div>}
                  {Number(exchangeCredit) > 0 && <div className="flex justify-between text-[#16865B]"><span>Exchange Credit</span><span className="tabular">-{formatINR(exchangeCredit)}</span></div>}
                  {applyTax && <div className="flex justify-between text-[#64748B]"><span>GST (configured)</span><span className="tabular">+{formatINR(taxAmt)}</span></div>}
                  <div className="flex justify-between text-base font-extrabold text-[#172033] pt-1">
                    <span>Grand Total</span>
                    <span className="tabular text-[#103FA3]">{formatINR(grandTotal)}</span>
                  </div>
                </div>

                <Button className="w-full" size="lg" icon={CheckCircle2} disabled={!can('pos', 'create') || !cart.length} onClick={handleCheckout}>
                  {billType === 'Quotation' ? 'Save Quotation' : `Complete Sale · ${formatINR(grandTotal)}`}
                </Button>
              </div>
            </Card>
          </div>
        </div>
      ) : (
        <Card title="Sales Invoices, Quotations & Returns" bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold">Invoice #</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Date &amp; Customer</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Items</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Total</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Due</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Status</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-[#EFF5FF]/40">
                    <td className="px-4 py-2.5 font-bold text-[#103FA3]">{inv.id}<div className="text-[10px] font-normal text-[#64748B]">{inv.type}</div></td>
                    <td className="px-4 py-2.5"><div className="font-semibold text-[#172033]">{inv.customerName}</div><div className="text-[11px] text-[#64748B] tabular">{inv.date} {inv.time}</div></td>
                    <td className="px-4 py-2.5 text-[#475569]">{inv.items.length} item(s)</td>
                    <td className="px-4 py-2.5 text-right font-bold tabular">{formatINR(inv.total)}</td>
                    <td className="px-4 py-2.5 text-right tabular text-[#B7791F] font-semibold">{inv.udhariAmount > 0 ? formatINR(inv.udhariAmount) : '—'}</td>
                    <td className="px-4 py-2.5"><StatusPill status={inv.status} />{inv.creditNoteId && <div className="text-[10px] text-[#C93636] mt-0.5">{inv.creditNoteId}</div>}</td>
                    <td className="px-4 py-2.5 text-right space-x-1 whitespace-nowrap">
                      <Button variant="ghost" size="xs" icon={Printer} onClick={() => setPrintInv(inv)}>Print</Button>
                      {can('pos', 'cancel') && inv.status === 'Completed' && (
                        <Button variant="danger" size="xs" icon={RotateCcw} onClick={() => reverseInvoice(inv.id, 'Sales return at counter')}>
                          Return
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Printable Invoice Modal (A4 + Thermal 80mm) */}
      <PrintPreviewModal
        open={!!printInv}
        onClose={() => setPrintInv(null)}
        title={printInv ? `Invoice ${printInv.id}` : ''}
        thermal={thermal}
        onToggleThermal={() => setThermal((v) => !v)}
      >
        {printInv && (
          <div className="space-y-4 text-[#172033]">
            <div className="flex items-start justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <BrandLogo size="sm" className="mb-1.5" />
                <div className="text-lg font-extrabold text-[#1458DD]">{state.businessProfile.name}</div>
                <div className="text-xs text-[#64748B]">{state.businessProfile.address}</div>
                <div className="text-xs text-[#64748B]">{state.businessProfile.phone} · {state.businessProfile.gstStatus}</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold">{printInv.type.toUpperCase()}</div>
                <div className="font-mono text-xs">{printInv.id}</div>
                <div className="text-xs text-[#64748B]">{printInv.date} {printInv.time}</div>
              </div>
            </div>
            <div className="text-xs">
              <strong>Billed To:</strong> {printInv.customerName}
            </div>
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-y border-[#E2E8F0] bg-slate-50">
                  <th className="py-2 text-left">Item</th>
                  <th className="py-2 text-center">Qty</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {printInv.items.map((it, i) => (
                  <tr key={i}>
                    <td className="py-2">
                      <div className="font-semibold">{it.name}</div>
                      {it.imei && <div className="font-mono text-[10px] text-[#64748B]">IMEI: {it.imei}</div>}
                    </td>
                    <td className="py-2 text-center tabular">{it.qty}</td>
                    <td className="py-2 text-right tabular">{formatINR(it.unitPrice * it.qty)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-t border-[#E2E8F0] pt-2 space-y-1 text-xs text-right tabular">
              <div>Subtotal: {formatINR(printInv.subtotal)}</div>
              {printInv.discount > 0 && <div>Discount: -{formatINR(printInv.discount)}</div>}
              {printInv.exchangeCredit > 0 && <div>Exchange Credit: -{formatINR(printInv.exchangeCredit)}</div>}
              {printInv.taxAmount > 0 && <div>GST: +{formatINR(printInv.taxAmount)}</div>}
              <div className="text-base font-extrabold">Total: {formatINR(printInv.total)}</div>
              <div>Paid: {formatINR(printInv.paidAmount)} · Balance Due: {formatINR(printInv.udhariAmount)}</div>
            </div>
            <div className="pt-3 border-t border-dashed border-[#CBD5E1] text-[10px] text-[#64748B] text-center">
              Demo Invoice — Generated by Cellio Business. Tax compliance must be verified by your accountant.
            </div>
          </div>
        )}
      </PrintPreviewModal>
    </div>
  );
}
