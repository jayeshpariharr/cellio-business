import React, { useMemo, useState } from 'react';
import { Truck, CheckCircle2, PackageCheck, FileText, CreditCard, XCircle, Wrench, Send, ShoppingBag, Printer, RotateCcw } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, Badge, Tabs, formatINR } from '../components/UI';
import { openA4InvoicePrintWindow } from '../utils/invoiceTemplates';
import { resolveExactInventoryAllocation } from '../utils/exactInventoryAllocation.js';

const BUY_NOW_ORDERS_KEY = 'cellio_buy_now_orders_v1';
const FULFILMENT_STEPS = [
  ['accepted', 'Accept Order'],
  ['stockConfirmed', 'Confirm Stock'],
  ['devicePrepared', 'Prepare Device'],
  ['giftsAdded', 'Add Selected Gifts'],
  ['invoiced', 'Generate Invoice'],
  ['packed', 'Pack Order'],
  ['handedOver', 'Handover to Delivery Partner'],
  ['completed', 'Complete Fulfilment'],
];

const STATUS_BADGE = {
  placed: 'amber',
  confirmed: 'blue',
  dispatched: 'blue',
  received: 'green',
  cancelled: 'red',
  returned: 'red',
  requested: 'amber',
  quoted: 'blue',
  approved: 'green',
  handed_over: 'blue',
  in_progress: 'blue',
  completed: 'green',
  invoiced: 'green',
};

export function OrdersHub() {
  const {
    state, transitionB2BOrder, receiveB2BOrderGRN,
    recordB2BOrderInvoice, recordB2BOrderPayment, updateReservationStatus,
    transitionServiceOrder, acceptCellioOrderAndAutoInvoice, cancelOrReturnCellioOrder, toast,
  } = useBusiness();
  const [tab, setTab] = useState('buy_now'); // default to Cellio Orders so accepted auto-invoices show immediately!
  const [buyNowOrders, setBuyNowOrders] = useState(() => {
    try { return JSON.parse(localStorage.getItem(BUY_NOW_ORDERS_KEY) || '[]'); } catch { return []; }
  });
  const autoCellioOrders = state.cellioOrders || [];

  const advanceBuyNowStep = (orderId, stepKey) => {
    const next = buyNowOrders.map((o) => {
      if (o.id !== orderId) return o;
      const steps = { ...(o.steps || {}), [stepKey]: true };
      const allDone = FULFILMENT_STEPS.every(([k]) => steps[k]);
      return {
        ...o,
        steps,
        status: allDone ? 'completed' : (stepKey === 'handedOver' ? 'dispatched' : 'in_progress'),
      };
    });
    setBuyNowOrders(next);
    try { localStorage.setItem(BUY_NOW_ORDERS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  };

  const orders = state.b2bOrders || [];
  const holds = state.reservations || [];
  const serviceOrders = state.serviceOrders || [];
  const partRequests = state.partRequests || [];

  const filteredB2B = useMemo(() => {
    if (tab === 'purchases') return orders.filter((o) => o.direction === 'purchase');
    if (tab === 'sales') return orders.filter((o) => o.direction === 'sale');
    return orders;
  }, [orders, tab]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Unified Orders Hub"
        subtitle="Manage wholesale purchases, incoming sales, B2B outsourced service orders, missing part requests & consumer reservations."
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'buy_now', label: 'Cellio Orders (Auto-Invoice)', count: autoCellioOrders.length + buyNowOrders.length, icon: ShoppingBag },
          { id: 'all', label: 'All B2B Orders', count: orders.length },
          { id: 'purchases', label: 'Wholesale Purchases', count: orders.filter((o) => o.direction === 'purchase').length },
          { id: 'sales', label: 'Incoming Sales', count: orders.filter((o) => o.direction === 'sale').length },
          { id: 'services', label: 'B2B Service Orders', count: serviceOrders.length, icon: Wrench },
          { id: 'part_requests', label: 'Part Requests', count: partRequests.length, icon: Send },
          { id: 'holds', label: 'Consumer Holds', count: holds.length },
        ]}
      />

      {tab === 'buy_now' ? (
        <div className="space-y-3">
          {autoCellioOrders.map((ord) => {
            const linkedInv = (state.invoices || []).find((i) => i.id === ord.invoiceId);
            const isCancelled = ord.status === 'cancelled_credit_note';
            return (
              <Card key={ord.id}>
                <div className="space-y-3 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-[#103FA3] font-mono">{ord.id}</span>
                        <Badge tone={isCancelled ? 'red' : 'green'}>
                          {isCancelled ? `Credit Note ${ord.creditNoteId || ''}` : `Auto-Invoice ${ord.invoiceId} Ready`}
                        </Badge>
                        <Badge tone="blue">Template B (Marketplace)</Badge>
                      </div>
                      <div className="text-sm font-bold text-[#172033]">{ord.productName} {ord.variant ? `(${ord.variant})` : ''}</div>
                      <div className="text-[#475569]">
                        Customer: <strong>{ord.customerName}</strong> · Delivery: {ord.deliveryMode}
                        {ord.imeiMasked ? ` · Unit: ${ord.imeiMasked}` : ''}
                      </div>
                      <div className="text-[11px] text-[#16865B] font-semibold">
                        Policy Snapshot Locked: {ord.policyRef} · No manual invoice creation needed — just print &amp; pack.
                      </div>
                    </div>
                    <div className="text-right tabular">
                      <div className="text-lg font-extrabold text-[#172033]">{formatINR(ord.finalPrice)}</div>
                      <div className="text-[11px] text-[#64748B]">{ord.paymentMode}</div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#F1F5F9]">
                    {linkedInv && (
                      <Button
                        size="xs"
                        icon={Printer}
                        onClick={() => {
                          const ok = openA4InvoicePrintWindow(linkedInv, state.businessProfile, { autoPrint: true });
                          if (!ok) toast('Allow pop-ups to print or save A4 PDF.', 'warning');
                        }}
                      >
                        Print A4 Invoice ({ord.invoiceId})
                      </Button>
                    )}
                    {!isCancelled && (
                      <Button size="xs" variant="danger" icon={RotateCcw} onClick={() => cancelOrReturnCellioOrder(ord.id, 'Cancelled before dispatch')}>
                        Cancel / Credit Note
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}

          {autoCellioOrders.length === 0 && buyNowOrders.length === 0 && (
            <Card>
              <div className="py-6 text-center text-xs text-[#64748B] space-y-2">
                <div>No accepted Cellio Marketplace orders yet.</div>
                <div>Click <strong>&ldquo;Order Alert&rdquo;</strong> in the top bar and hit <strong>Accept Order</strong> — the system automatically reserves stock, issues Seller Invoice (`INVM-...`), locks the Policy Snapshot &amp; readies the A4 PDF for printing.</div>
              </div>
            </Card>
          )}

          {buyNowOrders.map((ord) => {
            const existingAuto = autoCellioOrders.find((x) => x.id === ord.id);
            const allocationCheck = resolveExactInventoryAllocation(state.products || [], ord, ord.id);
            const canAcceptExactOrder = !ord.demoOnly && ord.fulfilmentEligible !== false && allocationCheck.ok;
            const allocationBlockReason = ord.demoOnly
              ? 'This is a simulated local offer, not a verified merchant stock allocation.'
              : (allocationCheck.error || 'Exact stock allocation is not ready.');
            const doneCount = FULFILMENT_STEPS.filter(([k]) => ord.steps?.[k]).length;
            return (
              <Card key={ord.id}>
                <div className="space-y-3 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-[#103FA3]">{ord.id}</span>
                        <Badge tone={ord.status === 'completed' ? 'green' : ord.status === 'dispatched' ? 'blue' : 'amber'}>{ord.status}</Badge>
                        {ord.demoOnly && <Badge tone="amber">Demo only</Badge>}
                        <Badge tone="slate">{doneCount}/8 steps</Badge>
                      </div>
                      <div className="text-sm font-bold text-[#172033]">{ord.productName} ({ord.variant})</div>
                      <div className="text-[#475569]">Merchant: <strong>{ord.merchantName}</strong> ({ord.merchantArea}) · Buyer: {ord.customerName}</div>
                      <div className="text-[#64748B]">{ord.deliveryMode} · Payment: {ord.paymentMode} · Gifts: {(ord.gifts || []).length ? ord.gifts.join(', ') : 'None'}</div>
                    </div>
                    <div className="text-right tabular">
                      <div className="text-lg font-extrabold text-[#172033]">{formatINR(ord.finalPrice)}</div>
                      {!existingAuto && (
                        <>
                          <Button size="xs" className="mt-1" disabled={!canAcceptExactOrder} onClick={() => acceptCellioOrderAndAutoInvoice(ord)}>
                            {canAcceptExactOrder ? 'Accept & Auto-Invoice' : 'Awaiting exact stock allocation'}
                          </Button>
                          {!canAcceptExactOrder && <div className="mt-1 max-w-xs text-[10px] leading-relaxed text-amber-700">{allocationBlockReason}</div>}
                        </>
                      )}
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-[#F1F5F9]">
                    {FULFILMENT_STEPS.map(([key, label], idx) => {
                      const done = Boolean(ord.steps?.[key]);
                      return (
                        <button
                          key={key}
                          type="button"
                          disabled={done}
                          onClick={() => advanceBuyNowStep(ord.id, key)}
                          className={`rounded-xl border px-3 py-2 text-left font-bold transition ${done ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#16865B]' : 'bg-white border-[#CBD5E1] text-[#172033] hover:border-[#1458DD] hover:bg-[#EFF5FF] cursor-pointer'}`}
                        >
                          {done ? '✓ ' : `${idx + 1}. `}{label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : tab === 'services' ? (
        <div className="space-y-3">
          {serviceOrders.length === 0 ? (
            <Card><div className="py-6 text-center text-xs text-[#64748B]">No B2B service orders yet. Request one from Marketplace → B2B Services.</div></Card>
          ) : serviceOrders.map((s) => (
            <Card key={s.id}>
              <div className="space-y-3 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-[#103FA3]">{s.id}</span>
                      <Badge tone={STATUS_BADGE[s.status] || 'slate'}>{s.status.replace(/_/g, ' ')}</Badge>
                      <Badge tone="blue">{s.category}</Badge>
                      {s.linkedRepairJobId && <Badge tone="amber">For {s.linkedRepairJobId}</Badge>}
                    </div>
                    <div className="text-sm font-bold text-[#172033]">{s.serviceTitle}</div>
                    <div className="text-[#475569]">{s.deviceLabel} · {s.providerName}</div>
                    <div className="text-[#64748B]">{s.issueSummary}</div>
                  </div>
                  <div className="text-right tabular">
                    <div className="text-lg font-extrabold text-[#172033]">{formatINR(s.quoteAmount || 0)}</div>
                    <div className="text-[11px] text-[#64748B]">{s.invoiced ? 'Invoiced & Recorded' : `Est. SLA: ${s.turnaround}`}</div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-[#F1F5F9]">
                  {s.status === 'requested' && (
                    <Button size="xs" variant="secondary" onClick={() => transitionServiceOrder(s.id, 'quoted', `Provider quoted ${formatINR(s.quoteAmount || 2500)} (demo).`, s.quoteAmount || 2500)}>Record Provider Quote</Button>
                  )}
                  {s.status === 'quoted' && (
                    <Button size="xs" variant="success" icon={CheckCircle2} onClick={() => transitionServiceOrder(s.id, 'approved', 'Quotation approved by business.')}>Approve Quotation</Button>
                  )}
                  {s.status === 'approved' && (
                    <Button size="xs" onClick={() => transitionServiceOrder(s.id, 'handed_over', 'Device handed over in sealed bag (masked customer ref).')}>Record Handover</Button>
                  )}
                  {s.status === 'handed_over' && (
                    <Button size="xs" onClick={() => transitionServiceOrder(s.id, 'in_progress', 'Partner started bench work.')}>Start Progress</Button>
                  )}
                  {s.status === 'in_progress' && (
                    <Button size="xs" variant="success" onClick={() => transitionServiceOrder(s.id, 'completed', 'Device returned & QC passed.')}>Mark Returned &amp; Completed</Button>
                  )}
                  {s.status === 'completed' && !s.invoiced && (
                    <Button size="xs" variant="soft" icon={FileText} onClick={() => transitionServiceOrder(s.id, 'invoiced', `Booked ${formatINR(s.quoteAmount)} to job cost & cashbook.`)}>Book Invoice &amp; Payment</Button>
                  )}
                </div>

                <div className="rounded-xl bg-[#F8FAFD] border border-[#E2E8F0] p-2.5 space-y-1 text-[11px] text-[#475569]">
                  {(s.history || []).map((h, i) => (
                    <div key={i} className="flex flex-wrap justify-between gap-2">
                      <span><strong className="uppercase text-[#172033]">{h.status.replace(/_/g, ' ')}</strong> — {h.note}</span>
                      <span className="tabular text-[#64748B]">{h.at}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : tab === 'part_requests' ? (
        <div className="space-y-3">
          {partRequests.length === 0 ? (
            <Card><div className="py-6 text-center text-xs text-[#64748B]">No missing part requests logged.</div></Card>
          ) : partRequests.map((pr) => (
            <Card key={pr.id}>
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-[#103FA3]">{pr.id}</span>
                    <Badge tone="amber">{pr.status}</Badge>
                    {pr.linkedRepairJobId && <Badge tone="blue">For {pr.linkedRepairJobId}</Badge>}
                  </div>
                  <div className="font-bold text-sm text-[#172033]">{pr.variantLabel} — {pr.partCategory}</div>
                  <div className="text-[#64748B]">{pr.notes || 'Sourcing requested'} · {pr.date}</div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : tab === 'holds' ? (
        <div className="space-y-3">
          {holds.length === 0 ? (
            <Card><div className="py-6 text-center text-xs text-[#64748B]">No consumer reservations yet.</div></Card>
          ) : holds.map((h) => (
            <Card key={h.id}>
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-2"><span className="font-extrabold text-[#103FA3]">{h.id}</span><Badge tone={h.status === 'Confirmed' ? 'green' : h.status === 'Cancelled' ? 'red' : 'amber'}>{h.status}</Badge></div>
                  <div className="font-bold text-sm text-[#172033] mt-1">{h.itemLabel || h.item}</div>
                  <div className="text-[#64748B]">{h.customerAlias} · Listed {formatINR(h.listedPrice || h.price)}</div>
                </div>
                <div className="flex gap-1.5">
                  {h.status === 'Pending' && <Button size="xs" variant="success" onClick={() => updateReservationStatus(h.id, 'Confirmed')}>Confirm Hold</Button>}
                  {h.status !== 'Cancelled' && h.status !== 'Completed' && <Button size="xs" variant="secondary" onClick={() => updateReservationStatus(h.id, 'Cancelled')}>Cancel</Button>}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredB2B.length === 0 ? (
            <Card><div className="py-6 text-center text-xs text-[#64748B]">No B2B orders here yet. Browse Marketplace to place a wholesale order.</div></Card>
          ) : filteredB2B.map((ord) => {
            const due = Math.max(0, ord.grandTotal - (ord.paidAmount || 0));
            return (
              <Card key={ord.id}>
                <div className="space-y-3 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-[#103FA3]">{ord.id}</span>
                        <Badge tone={ord.direction === 'sale' ? 'blue' : 'slate'}>{ord.direction === 'sale' ? 'Wholesale Sale' : 'Wholesale Purchase'}</Badge>
                        <Badge tone={STATUS_BADGE[ord.status] || 'slate'}>{ord.status}</Badge>
                        {ord.grnReceived && <Badge tone="green">GRN Done</Badge>}
                        {ord.invoiced && <Badge tone="blue">Invoiced</Badge>}
                        {ord.linkedRepairJobId && <Badge tone="amber">For {ord.linkedRepairJobId}</Badge>}
                      </div>
                      <div className="text-sm font-bold text-[#172033]">
                        {ord.items.map((it) => `${it.qty}× ${it.title}`).join(', ')}
                      </div>
                      <div className="text-[#64748B]">
                        {ord.direction === 'sale' ? `Buyer: ${ord.buyerName}` : `Supplier: ${ord.supplierName}`} · {ord.date}
                      </div>
                    </div>
                    <div className="text-right tabular">
                      <div className="text-lg font-extrabold text-[#172033]">{formatINR(ord.grandTotal)}</div>
                      <div className="text-[11px] text-[#64748B]">Paid: {formatINR(ord.paidAmount || 0)} · Due: <strong>{formatINR(due)}</strong></div>
                    </div>
                  </div>

                  {/* Lifecycle Action Buttons (Strictly Separated Accounting Steps) */}
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#F1F5F9]">
                    {ord.status === 'placed' && (
                      <>
                        <Button size="xs" variant="success" icon={CheckCircle2} onClick={() => transitionB2BOrder(ord.id, 'confirmed', 'Supplier accepted & locked snapshot.')}>Supplier Accept</Button>
                        <Button size="xs" variant="danger" icon={XCircle} onClick={() => transitionB2BOrder(ord.id, 'cancelled', 'Cancelled before confirmation.')}>Cancel</Button>
                      </>
                    )}
                    {ord.status === 'confirmed' && (
                      <Button size="xs" icon={Truck} onClick={() => transitionB2BOrder(ord.id, 'dispatched', 'Order dispatched (manual confirmation).')}>Mark Dispatched</Button>
                    )}
                    {(ord.status === 'dispatched' || ord.status === 'confirmed') && !ord.grnReceived && ord.direction === 'purchase' && (
                      <Button size="xs" variant="success" icon={PackageCheck} onClick={() => receiveB2BOrderGRN(ord.id)}>Receive GRN (+Stock Once)</Button>
                    )}
                    {ord.grnReceived && !ord.invoiced && (
                      <Button size="xs" variant="secondary" icon={FileText} onClick={() => recordB2BOrderInvoice(ord.id)}>Book Invoice</Button>
                    )}
                    {ord.invoiced && due > 0 && (
                      <Button size="xs" variant="soft" icon={CreditCard} onClick={() => recordB2BOrderPayment(ord.id, due, 'Bank Transfer')}>Record Payment ({formatINR(due)})</Button>
                    )}
                  </div>

                  {/* Status History Timeline */}
                  <div className="rounded-xl bg-[#F8FAFD] border border-[#E2E8F0] p-2.5 space-y-1 text-[11px] text-[#475569]">
                    {(ord.history || []).map((h, i) => (
                      <div key={i} className="flex flex-wrap justify-between gap-2">
                        <span><strong className="uppercase text-[#172033]">{h.status}</strong> — {h.note}</span>
                        <span className="tabular text-[#64748B]">{h.at}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
