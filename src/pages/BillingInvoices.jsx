import React, { useState, useMemo } from 'react';
import {
  Receipt, FileText, Smartphone, Share2, Plus, Radio, CheckCircle2, XCircle, Clock, ShieldCheck,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, Badge, Tabs, formatINR, downloadCSV } from '../components/UI';
import { POSBilling } from './POSBilling';
import {
  TRANSACTION_SOURCES,
  DEFAULT_RADIUS_KM,
  createDispatchRequest,
  acceptDispatchRequest,
  declineDispatchRequest,
  advanceDispatchClock,
  finalizeDispatchPayment,
  getDispatchStage,
  isCommissionEligibleSource,
} from '../utils/dispatchEngine';
import { computeLandedCost } from '../utils/economicsEngine';

const DOC_TYPES = [
  'All', 'Sales Invoice', 'Walk-in Bill', 'Cellio Marketplace Invoice', 'Purchase Invoice',
  'Used Device Purchase Voucher', 'Repair Service Invoice', 'B2B Wholesale Invoice',
  'Quotation', 'Proforma Invoice', 'Payment Receipt', 'Sales Return', 'Credit Note',
];

const SIM_MERCHANTS_10 = [
  { id: 'm1', name: 'Gunjan Mobile Hub', distanceKm: 1.2, price: 17200, stockQty: 4, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 6, reliability: 0.96 },
  { id: 'm2', name: 'Char Rasta Digital', distanceKm: 2.1, price: 17200, stockQty: 3, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 1, reliability: 0.94 },
  { id: 'm3', name: 'Heena Telecom Plaza', distanceKm: 1.8, price: 17200, stockQty: 2, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 3, reliability: 0.95 },
  { id: 'm4', name: 'Chala Smart Point', distanceKm: 4.5, price: 17200, stockQty: 5, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 2, reliability: 0.92 },
  { id: 'm5', name: 'GIDC Gadget House', distanceKm: 5.8, price: 17200, stockQty: 2, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 4, reliability: 0.91 },
  { id: 'm6', name: 'Daman Express Hub', distanceKm: 11.4, price: 17200, stockQty: 3, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 0, reliability: 0.93 },
  { id: 'm7', name: 'Silvassa Mobile Mart', distanceKm: 14.2, price: 17200, stockQty: 2, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 1, reliability: 0.90 },
  { id: 'm8', name: 'Pardi Phone Corner', distanceKm: 16.5, price: 17200, stockQty: 1, variant: '8/128GB', homeDeliveryServiceable: false, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 0, reliability: 0.89 },
  { id: 'm9', name: 'Valsad Flagship Desk', distanceKm: 23.0, price: 17200, stockQty: 4, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 2, reliability: 0.94 },
  { id: 'm10', name: 'Surat Outer Depot', distanceKm: 32.0, price: 17150, stockQty: 6, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 0, reliability: 0.95 },
  { id: 'm11', name: 'Umbergaon Cell Hub', distanceKm: 19.8, price: 17200, stockQty: 2, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 3, reliability: 0.91 },
  { id: 'm12', name: 'Vapi Station Hub', distanceKm: 3.1, price: 17200, stockQty: 2, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 5, reliability: 0.92 },
];

export function BillingInvoices() {
  const { state, updateState, canViewFinancials, toast, genId, nowDate } = useBusiness();
  const [tab, setTab] = useState('pos'); // pos | documents | used_buy | dispatch
  const [docTypeFilter, setDocTypeFilter] = useState('All');
  const [selectedSource, setSelectedSource] = useState('walk_in');

  // Local document register (merged with existing POS invoices cleanly)
  const [extraDocs, setExtraDocs] = useState([
    { id: 'QTN-201', docType: 'Quotation', source: 'direct_customer', customer: 'Amit Desai', total: 17274, status: 'Draft', date: nowDate() },
    { id: 'CN-088', docType: 'Credit Note', source: 'cellio_marketplace', customer: 'Rohan P.', total: 1500, status: 'Issued', date: nowDate() },
    { id: 'PRN-114', docType: 'Proforma Invoice', source: 'b2b', customer: 'Chala Retail Hub', total: 69500, status: 'Outstanding', date: nowDate() },
  ]);

  // Walk-in Used Device Acquisition Form -> unique RePick unit + Landed Cost + ₹0 commission
  const [acqForm, setAcqForm] = useState({
    sellerAlias: 'Walk-in Seller (ID Checked)',
    ownershipDeclared: true,
    brand: 'Apple',
    model: 'iPhone 13',
    imei1: '359900112233999',
    acquisitionPrice: 22500,
    batteryHealth: 86,
    cosmeticGrade: 'Excellent',
    refurbExpense: 1200,
    testingExpense: 200,
    paymentMode: 'UPI',
  });
  const [vouchers, setVouchers] = useState([]);

  // Smart Dispatch 5-Minute Simulator State
  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS_KM);
  const [strategy, setStrategy] = useState('fair_batch');
  const [dispatchReq, setDispatchReq] = useState(() => createDispatchRequest({
    requestId: 'DSP-501',
    productName: 'Moto G86 Power',
    variant: '8/128GB',
    qty: 1,
    agreedPrice: 17200,
    requiredGifts: ['Cover', 'Glass'],
    fulfilmentMethod: 'home_delivery',
    strategy: 'fair_batch',
    merchants: SIM_MERCHANTS_10,
    radiusKm: 25,
  }));

  const combinedDocs = useMemo(() => {
    const posDocs = (state.invoices || []).map((inv) => ({
      id: inv.id,
      docType: inv.status === 'Reversed' ? 'Sales Return' : 'Sales Invoice',
      source: inv.source || 'walk_in',
      customer: inv.customerName || 'Walk-in Customer',
      total: inv.total || 0,
      status: inv.udhariAmount > 0 ? 'Outstanding' : (inv.status || 'Paid'),
      date: inv.date || nowDate(),
    }));
    const all = [...vouchers, ...extraDocs, ...posDocs];
    return all.filter((d) => docTypeFilter === 'All' || d.docType === docTypeFilter);
  }, [state.invoices, extraDocs, vouchers, docTypeFilter, nowDate]);

  const handleSaveUsedAcquisition = (e) => {
    e.preventDefault();
    if (!acqForm.ownershipDeclared) return toast('Seller ownership declaration is mandatory.', 'error');
    const landed = computeLandedCost({
      purchasePrice: acqForm.acquisitionPrice,
      gstPct: 0,
      refurbLabour: acqForm.refurbExpense,
      testingCost: acqForm.testingExpense,
      costVerified: true,
    });
    const voucherId = genId('UVCH');
    const unitId = genId('RPK');
    const newVoucher = {
      id: voucherId,
      docType: 'Used Device Purchase Voucher',
      source: 'walk_in',
      customer: acqForm.sellerAlias,
      total: acqForm.acquisitionPrice,
      status: 'Paid (₹0 Cellio Fee)',
      date: nowDate(),
      landedCost: landed.landedCost,
      grade: acqForm.cosmeticGrade,
      imei1: acqForm.imei1,
    };
    setVouchers((v) => [newVoucher, ...v]);

    // Add unique RePick inventory unit directly into shared state.products
    updateState((prev) => {
      const repickProd = {
        id: genId('p-rpk'),
        brand: acqForm.brand,
        model: `${acqForm.model} (RePick ${acqForm.cosmeticGrade})`,
        category: 'Used Phone',
        condition: acqForm.cosmeticGrade,
        serialized: true,
        taxRate: 0,
        reorderLevel: 0,
        variants: [{
          id: genId('v-rpk'),
          label: `RePick • Battery ${acqForm.batteryHealth}%`,
          sku: `RPK-${acqForm.imei1.slice(-6)}`,
          barcode: acqForm.imei1.slice(-6),
          purchasePrice: landed.landedCost,
          sellingPrice: Math.round(landed.landedCost * 1.15),
          units: [{
            id: unitId,
            imei1: acqForm.imei1,
            imei2: '',
            cost: landed.landedCost,
            branchId: prev.activeBranchId === 'all' ? 'b1' : prev.activeBranchId,
            status: 'Available',
            purchaseDate: nowDate(),
          }],
        }],
      };
      return { ...prev, products: [repickProd, ...prev.products] };
    });

    toast(`Voucher ${voucherId} generated & RePick unit added (Landed ${formatINR(landed.landedCost)}, ₹0 commission).`, 'success');
  };

  const shareWhatsApp = (doc) => {
    const text = `Tax Invoice / Document from ${state.businessProfile.name} (${state.businessProfile.gstStatus})\nDoc: ${doc.id} (${doc.docType})\nAmount: ${formatINR(doc.total)}\nSource: ${doc.source}\nNote: ${state.businessProfile.name} is the legal supplier of this item.`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const stageInfo = getDispatchStage(dispatchReq.elapsedSec);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Billing & Invoices"
        badge={<Badge tone="blue">Supplier-of-Record GST</Badge>}
        subtitle="Walk-in billing, Cellio invoices, used purchase vouchers, credit notes, drafts & Smart Dispatch simulator."
        actions={
          <Button size="sm" variant="secondary" icon={FileText} onClick={() => downloadCSV('cellio-all-documents.csv', combinedDocs)}>
            Export Register
          </Button>
        }
      />

      <div className="rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-2.5 text-xs text-[#103FA3] flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span><strong>Legal GST Supplier:</strong> Invoices always carry <strong>{state.businessProfile.name}</strong> ({state.businessProfile.gstStatus}). Cellio sends a separate order confirmation.</span>
        </span>
        <span className="font-bold">
          Selected Source: {TRANSACTION_SOURCES.find((s) => s.id === selectedSource)?.label} ({isCommissionEligibleSource(selectedSource) ? 'Commission Applies' : '₹0 Cellio Fee'})
        </span>
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'pos', label: 'Create Bill / POS', icon: Receipt },
          { id: 'documents', label: 'All Invoices & Drafts', count: combinedDocs.length, icon: FileText },
          { id: 'used_buy', label: 'Used Purchase Voucher', icon: Smartphone },
          { id: 'dispatch', label: 'Smart Dispatch (Sim)', icon: Radio },
        ]}
      />

      {tab === 'pos' && (
        <div className="space-y-3">
          <Card title="Mandatory Transaction Source Classification" subtitle="Prevents charging commission on offline walk-in, WhatsApp, or direct sales.">
            <div className="flex flex-wrap gap-1.5 text-xs">
              {TRANSACTION_SOURCES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSource(s.id)}
                  className={`px-3 py-1.5 rounded-full border font-bold cursor-pointer transition ${selectedSource === s.id ? (s.commissionEligible ? 'bg-[#FFB800] text-[#172033] border-[#FFB800]' : 'bg-[#16865B] text-white border-[#16865B]') : 'bg-white border-[#E2E8F0] text-[#475569]'}`}
                  title={s.note}
                >
                  {s.label} {s.commissionEligible ? '• Fee' : '• ₹0'}
                </button>
              ))}
            </div>
          </Card>
          <POSBilling />
        </div>
      )}

      {tab === 'documents' && (
        <Card title="Invoice History, Drafts & Returns" action={
          <select className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs font-semibold bg-white" value={docTypeFilter} onChange={(e) => setDocTypeFilter(e.target.value)}>
            {DOC_TYPES.map((dt) => <option key={dt} value={dt}>{dt}</option>)}
          </select>
        } bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs min-w-[720px]">
              <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 text-left">Doc ID / Date</th>
                  <th className="px-4 py-2.5 text-left">Type &amp; Source</th>
                  <th className="px-4 py-2.5 text-left">Customer / Party</th>
                  <th className="px-4 py-2.5 text-left">Status</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                  <th className="px-4 py-2.5 text-right">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular">
                {combinedDocs.map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-3"><div className="font-bold text-[#103FA3]">{d.id}</div><div className="text-[10px] text-[#64748B]">{d.date}</div></td>
                    <td className="px-4 py-3"><div className="font-semibold">{d.docType}</div><Badge tone={isCommissionEligibleSource(d.source) ? 'amber' : 'green'}>{d.source}</Badge></td>
                    <td className="px-4 py-3">{d.customer}</td>
                    <td className="px-4 py-3"><Badge tone={d.status === 'Outstanding' ? 'amber' : d.status === 'Draft' ? 'slate' : 'green'}>{d.status}</Badge></td>
                    <td className="px-4 py-3 text-right font-extrabold">{formatINR(d.total)}</td>
                    <td className="px-4 py-3 text-right">
                      <Button size="xs" variant="soft" icon={Share2} onClick={() => shareWhatsApp(d)}>WhatsApp</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'used_buy' && (
        <Card title="Walk-in Used Device Acquisition → RePick Inventory" subtitle="Direct offline acquisition carries ₹0 Cellio commission and automatically computes IMEI landed cost.">
          <form onSubmit={handleSaveUsedAcquisition} className="space-y-4 text-xs">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="space-y-1"><span className="label-base">Seller Alias (Privacy Safe)</span><input className="input-base" value={acqForm.sellerAlias} onChange={(e) => setAcqForm({ ...acqForm, sellerAlias: e.target.value })} /></label>
              <label className="space-y-1"><span className="label-base">Brand</span><input className="input-base" value={acqForm.brand} onChange={(e) => setAcqForm({ ...acqForm, brand: e.target.value })} /></label>
              <label className="space-y-1"><span className="label-base">Model</span><input className="input-base" value={acqForm.model} onChange={(e) => setAcqForm({ ...acqForm, model: e.target.value })} /></label>
              <label className="space-y-1"><span className="label-base">IMEI / Serial</span><input className="input-base font-mono" required value={acqForm.imei1} onChange={(e) => setAcqForm({ ...acqForm, imei1: e.target.value })} /></label>
              <label className="space-y-1"><span className="label-base">Acquisition Price (₹)</span><input type="number" className="input-base tabular" value={acqForm.acquisitionPrice} onChange={(e) => setAcqForm({ ...acqForm, acquisitionPrice: Number(e.target.value) })} /></label>
              <label className="space-y-1"><span className="label-base">Refurb / Parts Cost (₹)</span><input type="number" className="input-base tabular" value={acqForm.refurbExpense} onChange={(e) => setAcqForm({ ...acqForm, refurbExpense: Number(e.target.value) })} /></label>
              <label className="space-y-1"><span className="label-base">Battery Health (%)</span><input type="number" min="40" max="100" className="input-base tabular" value={acqForm.batteryHealth} onChange={(e) => setAcqForm({ ...acqForm, batteryHealth: Number(e.target.value) })} /></label>
              <label className="space-y-1">
                <span className="label-base">Cosmetic Grade</span>
                <select className="input-base" value={acqForm.cosmeticGrade} onChange={(e) => setAcqForm({ ...acqForm, cosmeticGrade: e.target.value })}>
                  <option>Pristine</option><option>Excellent</option><option>Everyday</option>
                </select>
              </label>
            </div>
            <label className="flex items-center gap-2 font-semibold cursor-pointer">
              <input type="checkbox" checked={acqForm.ownershipDeclared} onChange={(e) => setAcqForm({ ...acqForm, ownershipDeclared: e.target.checked })} />
              Seller signed ownership declaration (required — ID stored privately)
            </label>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
              <div className="font-bold text-[#16865B]">
                Est. RePick Landed Cost: {canViewFinancials ? formatINR(acqForm.acquisitionPrice + acqForm.refurbExpense + acqForm.testingExpense) : 'Hidden for role'} · Cellio Fee: ₹0
              </div>
              <Button type="submit" size="sm" icon={Plus}>Create Voucher &amp; Add RePick Unit</Button>
            </div>
          </form>
        </Card>
      )}

      {tab === 'dispatch' && (
        <div className="space-y-4">
          <Card
            title="5-Minute Smart Dispatch Simulator (Prototype Simulation)"
            subtitle="Demonstrates 25 km radius, delivery validation, Stage A (0–120s), Stage B (120–300s) rotation & Stage C timeout."
            action={<Badge tone="amber">Simulated</Badge>}
          >
            <div className="flex flex-wrap items-center gap-2 mb-3 text-xs">
              <label className="flex items-center gap-1.5 font-bold">Radius (km):
                <input type="number" min="5" max="50" value={radiusKm} onChange={(e) => setRadiusKm(Number(e.target.value) || 25)} className="w-16 h-8 px-2 rounded-lg border border-[#CBD5E1] tabular" />
              </label>
              <select value={strategy} onChange={(e) => setStrategy(e.target.value)} className="h-8 px-2.5 rounded-lg border border-[#CBD5E1] font-bold bg-white">
                <option value="fair_batch">Stage A: Fair Batch</option>
                <option value="open_broadcast">Stage A: Open Broadcast</option>
              </select>
              <Button size="xs" onClick={() => setDispatchReq(createDispatchRequest({
                requestId: `DSP-${Math.floor(500 + Math.random() * 499)}`,
                productName: 'Moto G86 Power', variant: '8/128GB', qty: 1, agreedPrice: 17200,
                requiredGifts: ['Cover', 'Glass'], fulfilmentMethod: 'home_delivery', strategy, merchants: SIM_MERCHANTS_10, radiusKm,
              }))}>Restart Request</Button>
              <Button size="xs" variant="soft" icon={Clock} onClick={() => setDispatchReq((r) => advanceDispatchClock(r, 125, SIM_MERCHANTS_10))}>+125s (Stage B)</Button>
              <Button size="xs" variant="danger" onClick={() => setDispatchReq((r) => advanceDispatchClock(r, 200, SIM_MERCHANTS_10))}>Trigger 5m Timeout</Button>
            </div>

            <div className="grid sm:grid-cols-4 gap-2.5 text-xs mb-3 tabular">
              <div className="rounded-xl bg-[#F8FAFD] border border-[#E2E8F0] p-3"><div className="text-[#64748B]">Status</div><div className="font-extrabold uppercase text-[#1458DD]">{dispatchReq.status}</div></div>
              <div className="rounded-xl bg-[#F8FAFD] border border-[#E2E8F0] p-3"><div className="text-[#64748B]">Stage</div><div className="font-extrabold">{stageInfo.stage} ({dispatchReq.elapsedSec}s)</div></div>
              <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-3"><div className="text-[#166534]">Eligible (≤{radiusKm} km + Delivery)</div><div className="text-lg font-extrabold text-[#16865B]">{dispatchReq.eligibleIds.length}</div></div>
              <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3"><div className="text-[#991B1B]">Excluded</div><div className="text-lg font-extrabold text-[#C93636]">{dispatchReq.excludedCount}</div></div>
            </div>

            {dispatchReq.status === 'accepted_locked' && (
              <div className="mb-3 rounded-xl bg-[#EFF5FF] border-2 border-[#1458DD] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span><strong>Locked by {dispatchReq.lockedMerchantName}</strong> — awaiting customer confirmation &amp; payment.</span>
                <div className="flex gap-2">
                  <Button size="xs" variant="success" icon={CheckCircle2} onClick={() => setDispatchReq((r) => finalizeDispatchPayment(r, { paymentSucceeded: true }).request)}>Payment OK → Confirm</Button>
                  <Button size="xs" variant="danger" icon={XCircle} onClick={() => setDispatchReq((r) => finalizeDispatchPayment(r, { paymentSucceeded: false }).request)}>Payment Failed (Release)</Button>
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs mb-3">
              {dispatchReq.notifiedIds.map((id) => {
                const m = SIM_MERCHANTS_10.find((x) => x.id === id);
                if (!m) return null;
                const locked = dispatchReq.lockedMerchantId === m.id;
                const declined = dispatchReq.declinedIds.includes(m.id);
                return (
                  <div key={m.id} className={`rounded-xl border p-2.5 space-y-1.5 ${locked ? 'border-2 border-[#16865B] bg-[#ECFDF5]' : declined ? 'bg-[#FEF2F2] border-[#FECACA] opacity-75' : 'bg-white border-[#E2E8F0]'}`}>
                    <div className="font-bold">{m.name}</div>
                    <div className="text-[11px] text-[#64748B]">{m.distanceKm} km · Recent opps: {m.recentOpportunities}</div>
                    {!locked && !declined && dispatchReq.status === 'matching' && (
                      <div className="flex gap-1.5">
                        <Button size="xs" variant="success" onClick={() => setDispatchReq((r) => acceptDispatchRequest(r, m.id, SIM_MERCHANTS_10).request)}>Accept</Button>
                        <Button size="xs" variant="danger" onClick={() => setDispatchReq((r) => declineDispatchRequest(r, m.id, 'Sold at counter', SIM_MERCHANTS_10))}>Decline</Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl bg-[#F8FAFD] border border-[#E2E8F0] p-3 text-[11px] space-y-1 text-[#475569]">
              {dispatchReq.history.map((h, i) => <div key={i}><strong>[{h.atSec}s] {h.event}:</strong> {h.detail}</div>)}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
