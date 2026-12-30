import React, { useState, useMemo } from 'react';
import {
  Calculator, IndianRupee, ShieldCheck, RefreshCw, Download, Scale, FileText, Lock, CheckCircle2, XCircle,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, Badge, Tabs, formatINR, downloadCSV } from '../components/UI';
import {
  DEFAULT_COMMISSION_RULES,
  CALCULATOR_CATEGORIES,
  computeLandedCost,
  computeCellioCommission,
  computeMarketBenchmark,
  allocateFairOrder,
} from '../utils/economicsEngine';

const DEMO_MARKET_MERCHANTS = [
  { id: 'sh-a', name: 'Gunjan Mobile Hub', price: 17200, stockQty: 4, available: true, recentOrders: 7, acceptanceRate: 0.96, serviceZones: ['gunjan', 'chala', 'gidc'] },
  { id: 'sh-b', name: 'Char Rasta Digital', price: 17250, stockQty: 3, available: true, recentOrders: 2, acceptanceRate: 0.94, serviceZones: ['gunjan', 'chala', 'gidc'] },
  { id: 'sh-c', name: 'Heena Telecom Plaza', price: 17299, stockQty: 2, available: true, recentOrders: 4, acceptanceRate: 0.95, serviceZones: ['gunjan', 'chala'] },
  { id: 'sh-d', name: 'GIDC Gadget House', price: 17190, stockQty: 0, available: true, recentOrders: 0, acceptanceRate: 0.90, serviceZones: ['gidc'] },
];

export function ProfitCommission() {
  const { state, canViewFinancials, toast } = useBusiness();
  const [tab, setTab] = useState('landed'); // landed | calculator | commission | allocation | invoice_rule

  // Tab 1: Landed Cost State (IMEI-level + GST ITC handling + audit history)
  const [lcForm, setLcForm] = useState({
    imei: '356938035643801',
    model: 'iPhone 13 128GB (RePick)',
    purchasePrice: 24200,
    gstPct: 18,
    gstIncludedInPurchase: true,
    gstRecoverable: true,
    freight: 180,
    handling: 70,
    otherDirectCosts: 0,
    displayCost: 0,
    batteryCost: 1100,
    sparePartsCost: 0,
    refurbLabour: 350,
    testingCost: 150,
    discounts: 400,
    creditNotes: 0,
    earnedIncentives: 0,
    invoiceRef: 'PUR-2026-0142',
    costVerified: true,
  });
  const [lcHistory, setLcHistory] = useState([
    { at: new Date().toISOString().slice(0, 16).replace('T', ' '), note: 'Initial purchase & battery cost logged', landed: 21586 },
  ]);

  // Tab 2: 9-Category Profit & Margin Calculator
  const [calcCat, setCalcCat] = useState('new_smartphone');
  const [calc, setCalc] = useState({
    sellingPrice: 17274,
    discount: 0,
    taxRatePct: 18,
    taxIncluded: true,
    landedCost: 12900,
    costVerified: true,
    giftCost: 350,
    bundleCost: 0,
    directSellingExpenses: 100,
    deliveryExpense: 80,
    channel: 'cellio_marketplace',
    orderStatus: 'completed',
  });

  // Tab 3: Configurable Commission Rules (Admin demo config)
  const [rules, setRules] = useState({ ...DEFAULT_COMMISSION_RULES });
  const [txLog, setTxLog] = useState([
    { id: 'ORD-48210', channel: 'cellio_marketplace', category: 'new_smartphone', sellingPrice: 42999, landedCost: 33800, costVerified: true, orderStatus: 'completed', giftCost: 350 },
    { id: 'WALK-1091', channel: 'offline_walk_in', category: 'new_smartphone', sellingPrice: 17274, landedCost: 13200, costVerified: true, orderStatus: 'completed', giftCost: 0 },
    { id: 'ORD-48105', channel: 'cellio_marketplace', category: 'used_smartphone', sellingPrice: 27500, landedCost: 22100, costVerified: true, orderStatus: 'completed', giftCost: 200 },
    { id: 'ORD-48088', channel: 'cellio_marketplace', category: 'used_smartphone', sellingPrice: 19000, landedCost: 0, costVerified: false, orderStatus: 'completed', giftCost: 0 },
  ]);

  // Tab 4: Fair Allocation & Market Price Benchmark
  const [merchants, setMerchants] = useState(DEMO_MARKET_MERCHANTS);
  const [rejectedIds, setRejectedIds] = useState([]);
  const [allocLog, setAllocLog] = useState([]);

  const landedRes = useMemo(() => computeLandedCost(lcForm), [lcForm]);
  const calcRes = useMemo(() => computeCellioCommission({ ...calc, category: calcCat, rules }), [calc, calcCat, rules]);
  const benchmark = useMemo(() => computeMarketBenchmark(merchants.map((m) => ({ price: m.price, inStock: m.stockQty > 0 }))), [merchants]);
  const allocation = useMemo(() => allocateFairOrder(merchants, { maxPrice: 17500, requiredZone: 'gunjan', rejectedIds }), [merchants, rejectedIds]);

  const commissionRows = useMemo(() => {
    const seen = [];
    return txLog.map((t) => {
      const res = computeCellioCommission({ ...t, orderId: t.id, rules, deductedOrderIds: seen });
      if (res.isEligible && !res.duplicateBlocked) seen.push(t.id);
      return { ...t, res };
    });
  }, [txLog, rules]);

  if (!canViewFinancials) {
    return (
      <Card title="Confidential Profit & Cost Records Restricted">
        <div className="flex items-center gap-2 text-sm text-[#64748B]">
          <Lock className="h-4 w-4 text-[#C93636] shrink-0" />
          <span>Your current role (<strong>{state.activeRole.replace(/_/g, ' ')}</strong>) cannot view confidential purchase costs, landed costs, margins, or Cellio commission breakdowns.</span>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Landed Cost, Margins & Commission"
        badge={<Badge tone="amber">Owner / Confidential</Badge>}
        subtitle="IMEI-level landed cost (proper GST ITC), 9-category profit calculator, transparent Cellio commission & fair order allocation."
        actions={
          <Button
            size="sm"
            variant="secondary"
            icon={Download}
            onClick={() => downloadCSV('cellio-commission-statement.csv', commissionRows.map((r) => ({
              orderId: r.id,
              channel: r.channel,
              status: r.orderStatus,
              selling: r.res.grossSellingPrice,
              tax: r.res.applicableTax,
              landedCost: r.res.landedCost,
              grossMargin: r.res.grossMargin,
              commission: r.res.cellioCommission,
              contribution: r.res.estimatedContribution,
            })))}
          >
            Export Statement CSV
          </Button>
        }
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'landed', label: 'Landed Cost (IMEI)', icon: Scale },
          { id: 'calculator', label: 'Profit Calculator', icon: Calculator },
          { id: 'commission', label: 'Cellio Commission', icon: IndianRupee },
          { id: 'allocation', label: 'Fair Allocation', icon: RefreshCw },
          { id: 'invoice_rule', label: 'GST Supplier Rule', icon: FileText },
        ]}
      />

      {/* TAB 1: LANDED COST */}
      {tab === 'landed' && (
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-4">
            <Card title="IMEI-Level Landed Cost Builder" subtitle="Purchase costs remain strictly confidential inside your business account.">
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <label className="space-y-1"><span className="label-base">IMEI / Serial</span><input className="input-base font-mono" value={lcForm.imei} onChange={(e) => setLcForm({ ...lcForm, imei: e.target.value })} /></label>
                <label className="space-y-1"><span className="label-base">Device / Batch</span><input className="input-base" value={lcForm.model} onChange={(e) => setLcForm({ ...lcForm, model: e.target.value })} /></label>
                <label className="space-y-1"><span className="label-base">Invoice Ref</span><input className="input-base" value={lcForm.invoiceRef} onChange={(e) => setLcForm({ ...lcForm, invoiceRef: e.target.value })} /></label>
                <label className="space-y-1"><span className="label-base">Purchase Price (₹)</span><input type="number" className="input-base tabular" value={lcForm.purchasePrice} onChange={(e) => setLcForm({ ...lcForm, purchasePrice: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="label-base">GST %</span><input type="number" className="input-base tabular" value={lcForm.gstPct} onChange={(e) => setLcForm({ ...lcForm, gstPct: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="label-base">Freight (₹)</span><input type="number" className="input-base tabular" value={lcForm.freight} onChange={(e) => setLcForm({ ...lcForm, freight: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="label-base">Handling (₹)</span><input type="number" className="input-base tabular" value={lcForm.handling} onChange={(e) => setLcForm({ ...lcForm, handling: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="label-base">Display Cost (₹)</span><input type="number" className="input-base tabular" value={lcForm.displayCost} onChange={(e) => setLcForm({ ...lcForm, displayCost: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="label-base">Battery Cost (₹)</span><input type="number" className="input-base tabular" value={lcForm.batteryCost} onChange={(e) => setLcForm({ ...lcForm, batteryCost: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="label-base">Spare Parts (₹)</span><input type="number" className="input-base tabular" value={lcForm.sparePartsCost} onChange={(e) => setLcForm({ ...lcForm, sparePartsCost: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="label-base">Refurb Labour (₹)</span><input type="number" className="input-base tabular" value={lcForm.refurbLabour} onChange={(e) => setLcForm({ ...lcForm, refurbLabour: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="label-base">Testing Expense (₹)</span><input type="number" className="input-base tabular" value={lcForm.testingCost} onChange={(e) => setLcForm({ ...lcForm, testingCost: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="label-base">Discounts (−₹)</span><input type="number" className="input-base tabular" value={lcForm.discounts} onChange={(e) => setLcForm({ ...lcForm, discounts: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="label-base">Credit Notes (−₹)</span><input type="number" className="input-base tabular" value={lcForm.creditNotes} onChange={(e) => setLcForm({ ...lcForm, creditNotes: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="label-base">Earned Incentives (−₹)</span><input type="number" className="input-base tabular" value={lcForm.earnedIncentives} onChange={(e) => setLcForm({ ...lcForm, earnedIncentives: Number(e.target.value) })} /></label>
              </div>
              <div className="flex flex-wrap gap-4 pt-3 mt-3 border-t border-[#E2E8F0] text-xs">
                <label className="flex items-center gap-2 cursor-pointer font-semibold">
                  <input type="checkbox" checked={lcForm.gstIncludedInPurchase} onChange={(e) => setLcForm({ ...lcForm, gstIncludedInPurchase: e.target.checked })} />
                  GST included in purchase price
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-semibold">
                  <input type="checkbox" checked={lcForm.gstRecoverable} onChange={(e) => setLcForm({ ...lcForm, gstRecoverable: e.target.checked })} />
                  Recoverable Input GST (ITC — exclude from cost)
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-semibold">
                  <input type="checkbox" checked={lcForm.costVerified} onChange={(e) => setLcForm({ ...lcForm, costVerified: e.target.checked })} />
                  Cost verified w/ invoice
                </label>
              </div>
              <div className="flex justify-end pt-3">
                <Button size="sm" onClick={() => {
                  setLcHistory((h) => [{ at: new Date().toISOString().slice(0, 16).replace('T', ' '), note: `Updated ${lcForm.model} (${lcForm.gstRecoverable ? 'ITC excluded' : 'GST included'})`, landed: landedRes.landedCost }, ...h]);
                  setCalc((c) => ({ ...c, landedCost: landedRes.landedCost, costVerified: lcForm.costVerified }));
                  toast('Landed cost saved & synced to calculator.', 'success');
                }}>Save Cost Revision</Button>
              </div>
            </Card>
          </div>

          <div className="space-y-4">
            <Card title="Final Landed Cost Summary">
              <div className="space-y-2 text-xs tabular">
                <div className="flex justify-between"><span>Base Ex-Tax Cost</span><strong>{formatINR(landedRes.baseExTax)}</strong></div>
                <div className="flex justify-between"><span>Input GST ({lcForm.gstPct}%)</span><span className="text-[#64748B]">{formatINR(landedRes.inputGstAmount)} {lcForm.gstRecoverable ? '(ITC excluded)' : '(added)'}</span></div>
                <div className="flex justify-between"><span>Freight &amp; Handling</span><strong>{formatINR(landedRes.freight + landedRes.handling + landedRes.otherDirectCosts)}</strong></div>
                <div className="flex justify-between"><span>Refurb / Parts / Labour</span><strong>{formatINR(landedRes.refurbTotal)}</strong></div>
                <div className="flex justify-between text-[#16865B]"><span>Discounts / Credits / Incentives</span><strong>−{formatINR(landedRes.totalDeductions)}</strong></div>
                <div className="border-t border-[#E2E8F0] pt-2.5 flex justify-between items-baseline">
                  <span className="font-extrabold text-sm">Final Landed Cost</span>
                  <strong className="text-2xl text-[#1458DD]">{formatINR(landedRes.landedCost)}</strong>
                </div>
                <Badge tone={lcForm.costVerified ? 'green' : 'amber'}>{landedRes.costStatus}</Badge>
              </div>
            </Card>
            <Card title="Cost Modification History">
              <div className="space-y-2 text-[11px]">
                {lcHistory.map((h, i) => (
                  <div key={i} className="rounded-lg bg-[#F8FAFD] border border-[#E2E8F0] p-2">
                    <div className="font-bold text-[#172033]">{formatINR(h.landed)} — {h.note}</div>
                    <div className="text-[#64748B]">{h.at}</div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: 9-CATEGORY PROFIT CALCULATOR */}
      {tab === 'calculator' && (
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-4">
            <Card title="9-Category Profit & Margin Calculator" subtitle="Clearly distinguishes Gross Margin from Estimated Contribution (excludes shop rent & salaries).">
              <div className="flex flex-wrap gap-1.5 mb-4">
                {CALCULATOR_CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCalcCat(c.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${calcCat === c.id ? 'bg-[#1458DD] text-white border-[#1458DD]' : 'bg-white border-[#E2E8F0] text-[#475569]'}`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <label className="space-y-1"><span className="label-base">Selling Price (₹)</span><input type="number" className="input-base tabular" value={calc.sellingPrice} onChange={(e) => setCalc({ ...calc, sellingPrice: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="label-base">Discount Given (₹)</span><input type="number" className="input-base tabular" value={calc.discount} onChange={(e) => setCalc({ ...calc, discount: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="label-base">Tax / GST %</span><input type="number" className="input-base tabular" value={calc.taxRatePct} onChange={(e) => setCalc({ ...calc, taxRatePct: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="label-base">Verified Landed Cost (₹)</span><input type="number" className="input-base tabular" value={calc.landedCost} onChange={(e) => setCalc({ ...calc, landedCost: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="label-base">Gift Cost (₹)</span><input type="number" className="input-base tabular" value={calc.giftCost} onChange={(e) => setCalc({ ...calc, giftCost: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="label-base">Bundle Cost (₹)</span><input type="number" className="input-base tabular" value={calc.bundleCost} onChange={(e) => setCalc({ ...calc, bundleCost: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="label-base">Direct Selling Cost (₹)</span><input type="number" className="input-base tabular" value={calc.directSellingExpenses} onChange={(e) => setCalc({ ...calc, directSellingExpenses: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="label-base">Delivery Cost (₹)</span><input type="number" className="input-base tabular" value={calc.deliveryExpense} onChange={(e) => setCalc({ ...calc, deliveryExpense: Number(e.target.value) })} /></label>
                <label className="space-y-1">
                  <span className="label-base">Sale Channel</span>
                  <select className="input-base" value={calc.channel} onChange={(e) => setCalc({ ...calc, channel: e.target.value })}>
                    <option value="cellio_marketplace">Cellio Marketplace</option>
                    <option value="offline_walk_in">Offline Walk-in (₹0 Fee)</option>
                  </select>
                </label>
              </div>
              <div className="flex flex-wrap gap-4 pt-3 mt-3 border-t border-[#E2E8F0] text-xs">
                <label className="flex items-center gap-2 font-semibold cursor-pointer"><input type="checkbox" checked={calc.costVerified} onChange={(e) => setCalc({ ...calc, costVerified: e.target.checked })} /> Cost Verified</label>
                <label className="flex items-center gap-2 font-semibold cursor-pointer"><input type="checkbox" checked={calc.taxIncluded} onChange={(e) => setCalc({ ...calc, taxIncluded: e.target.checked })} /> GST Included in Selling Price</label>
              </div>
            </Card>
          </div>

          <Card title="Transparent Breakdown">
            <div className="space-y-2 text-xs tabular">
              <div className="flex justify-between"><span>Selling Price (after disc.)</span><strong>{formatINR(calcRes.grossSellingPrice)}</strong></div>
              <div className="flex justify-between text-[#64748B]"><span>− Applicable Tax</span><span>−{formatINR(calcRes.applicableTax)}</span></div>
              <div className="flex justify-between text-[#64748B]"><span>− Verified Landed Cost</span><span>−{formatINR(calcRes.landedCost)}</span></div>
              <div className="border-t border-[#E2E8F0] pt-2 flex justify-between">
                <span className="font-bold">Gross Margin ({calcRes.grossMarginPct}%)</span>
                <strong className="text-[#103FA3]">{formatINR(calcRes.grossMargin)}</strong>
              </div>
              <div className="flex justify-between text-[#B7791F]">
                <span>− Cellio Commission ({calcRes.commissionPct}%)</span>
                <strong>−{formatINR(calcRes.cellioCommission)}</strong>
              </div>
              <div className="flex justify-between text-[#64748B]"><span>− Gift / Bundle / Delivery</span><span>−{formatINR(calcRes.otherDirectSellingCosts)}</span></div>
              <div className="border-t border-[#E2E8F0] pt-2 flex justify-between items-baseline">
                <span className="font-extrabold">Est. Contribution</span>
                <strong className={`text-xl ${calcRes.estimatedContribution >= 0 ? 'text-[#16865B]' : 'text-[#C93636]'}`}>{formatINR(calcRes.estimatedContribution)}</strong>
              </div>
              <div className="rounded-lg bg-[#EFF5FF] text-[#103FA3] p-2 text-[11px]">{calcRes.reason}</div>
              <div className="text-[10px] text-[#64748B]">{calcRes.note}</div>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 3: AUTOMATIC CELLIO COMMISSION ENGINE */}
      {tab === 'commission' && (
        <div className="space-y-4">
          <Card title="Configurable Commission Rules (Admin Demo Config)" subtitle="No final commercial rates are hardcoded. Applies only to completed Cellio Marketplace transactions.">
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <label className="space-y-1"><span className="label-base">New Device Margin %</span><input type="number" step="0.5" className="input-base tabular" value={rules.newDeviceMarginPct} onChange={(e) => setRules({ ...rules, newDeviceMarginPct: Number(e.target.value) })} /></label>
              <label className="space-y-1"><span className="label-base">Used Margin % (Verified)</span><input type="number" step="0.5" className="input-base tabular" value={rules.usedDeviceMarginPct} onChange={(e) => setRules({ ...rules, usedDeviceMarginPct: Number(e.target.value) })} /></label>
              <label className="space-y-1"><span className="label-base">Used Fallback Price %</span><input type="number" step="0.5" className="input-base tabular" value={rules.usedDeviceFallbackPricePct} onChange={(e) => setRules({ ...rules, usedDeviceFallbackPricePct: Number(e.target.value) })} /></label>
              <label className="space-y-1"><span className="label-base">Accessory Margin %</span><input type="number" step="0.5" className="input-base tabular" value={rules.accessoryMarginPct} onChange={(e) => setRules({ ...rules, accessoryMarginPct: Number(e.target.value) })} /></label>
              <label className="space-y-1"><span className="label-base">Spare Part Margin %</span><input type="number" step="0.5" className="input-base tabular" value={rules.sparePartMarginPct} onChange={(e) => setRules({ ...rules, sparePartMarginPct: Number(e.target.value) })} /></label>
            </div>
          </Card>

          <Card title="Order-Level Commission Statement" bodyClass="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-xs min-w-[760px]">
                <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                  <tr>
                    <th className="px-4 py-2.5 text-left">Order / Channel</th>
                    <th className="px-4 py-2.5 text-right">Ex-Tax Sale</th>
                    <th className="px-4 py-2.5 text-right">Landed Cost</th>
                    <th className="px-4 py-2.5 text-right">Margin</th>
                    <th className="px-4 py-2.5 text-right">Cellio Fee</th>
                    <th className="px-4 py-2.5 text-right">Contribution</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular">
                  {commissionRows.map((row) => (
                    <tr key={row.id}>
                      <td className="px-4 py-3">
                        <div className="font-bold">{row.id} <Badge tone={row.channel === 'offline_walk_in' ? 'slate' : 'blue'}>{row.channel === 'offline_walk_in' ? 'Offline ₹0' : 'Marketplace'}</Badge></div>
                        <div className="text-[11px] text-[#64748B]">{row.res.reason}</div>
                      </td>
                      <td className="px-4 py-3 text-right">{formatINR(row.res.netRevenueExTax)}</td>
                      <td className="px-4 py-3 text-right">{row.costVerified ? formatINR(row.res.landedCost) : <Badge tone="amber">Unverified</Badge>}</td>
                      <td className="px-4 py-3 text-right font-semibold">{formatINR(row.res.grossMargin)}</td>
                      <td className="px-4 py-3 text-right font-extrabold text-[#B7791F]">{formatINR(row.res.cellioCommission)}</td>
                      <td className="px-4 py-3 text-right font-extrabold text-[#16865B]">{formatINR(row.res.estimatedContribution)}</td>
                      <td className="px-4 py-3 text-right">
                        {row.orderStatus === 'completed' ? (
                          <Button size="xs" variant="danger" onClick={() => setTxLog((prev) => prev.map((x) => (x.id === row.id ? { ...x, orderStatus: 'refunded' } : x)))}>Refund (Reverse)</Button>
                        ) : (
                          <Button size="xs" variant="soft" onClick={() => setTxLog((prev) => prev.map((x) => (x.id === row.id ? { ...x, orderStatus: 'completed' } : x)))}>Restore</Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 4: MARKET PRICE BENCHMARK & FAIR ROTATION */}
      {tab === 'allocation' && (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-4 gap-3 text-xs tabular">
            <div className="card-base p-4"><div className="text-[#64748B]">Avg Market Price</div><div className="text-xl font-extrabold text-[#1458DD]">{formatINR(benchmark.average)}</div></div>
            <div className="card-base p-4"><div className="text-[#64748B]">Lowest Offer</div><div className="text-xl font-extrabold text-[#16865B]">{formatINR(benchmark.lowest)}</div></div>
            <div className="card-base p-4"><div className="text-[#64748B]">Highest Offer</div><div className="text-xl font-extrabold text-[#172033]">{formatINR(benchmark.highest)}</div></div>
            <div className="card-base p-4"><div className="text-[#64748B]">Eligible In-Stock</div><div className="text-xl font-extrabold text-[#172033]">{allocation.eligibleCount}</div></div>
          </div>

          <Card title="Fair Rotational Allocation Simulator" subtitle="Next eligible shop with fewer recent Cellio orders gets priority while respecting stock, price & zone.">
            {allocation.assigned ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#EFF5FF] border-2 border-[#1458DD] p-4 text-xs">
                <div>
                  <div className="text-[10px] font-extrabold uppercase text-[#1458DD]">Currently Allocated Shop</div>
                  <div className="text-lg font-extrabold text-[#172033]">{allocation.assigned.name}</div>
                  <div className="text-[#475569]">{allocation.reason}</div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="success" icon={CheckCircle2} onClick={() => {
                    const chosen = allocation.assigned;
                    setMerchants((prev) => prev.map((m) => (m.id === chosen.id ? { ...m, recentOrders: m.recentOrders + 1 } : m)));
                    setAllocLog((l) => [{ at: new Date().toLocaleTimeString(), action: 'ACCEPTED', shop: chosen.name }, ...l]);
                    setRejectedIds([]);
                    toast(`${chosen.name} accepted order! Rotation count updated.`, 'success');
                  }}>Accept Order</Button>
                  <Button size="sm" variant="danger" icon={XCircle} onClick={() => {
                    const chosen = allocation.assigned;
                    setRejectedIds((r) => [...r, chosen.id]);
                    setAllocLog((l) => [{ at: new Date().toLocaleTimeString(), action: 'REJECTED → REASSIGNED', shop: chosen.name }, ...l]);
                    toast(`${chosen.name} rejected — offered to next eligible shop!`, 'warning');
                  }}>Reject / Timeout</Button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-[#FEF2F2] text-[#991B1B] p-4 text-xs flex justify-between items-center">
                <span>{allocation.reason}</span>
                <Button size="xs" variant="secondary" onClick={() => setRejectedIds([])}>Reset Simulation</Button>
              </div>
            )}

            {allocLog.length > 0 && (
              <div className="mt-3 space-y-1 text-[11px] text-[#475569]">
                {allocLog.map((e, i) => <div key={i}><strong>{e.at}</strong> — {e.action}: {e.shop}</div>)}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 5: LEGAL SUPPLIER-OF-RECORD GST RULE */}
      {tab === 'invoice_rule' && (
        <Card title="Legal GST Supplier-of-Record Invoicing" subtitle="Ensures compliant Indian marketplace tax invoicing on every Cellio Shop order.">
          <div className="grid sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 font-extrabold text-[#16865B] text-sm"><ShieldCheck className="h-4 w-4" /> Actual Shop Tax Invoice</div>
              <p className="text-[#166534]">Generated using <strong>{state.businessProfile.name}</strong> legal name, address &amp; GSTIN ({state.businessProfile.gstStatus}). The shop remains the sole tax supplier of the product.</p>
            </div>
            <div className="rounded-2xl bg-[#EFF5FF] border border-[#DCE8FF] p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 font-extrabold text-[#103FA3] text-sm"><FileText className="h-4 w-4" /> Cellio Marketplace Confirmation</div>
              <p className="text-[#103FA3]">Issued separately as a branded order confirmation &amp; reservation receipt. Cellio is <strong>never</strong> falsely shown as the tax supplier unless legally acting as a reseller.</p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
