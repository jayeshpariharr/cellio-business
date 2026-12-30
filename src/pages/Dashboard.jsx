import React, { useState, useMemo } from 'react';
import {
  IndianRupee, Package, AlertTriangle, Users, ShoppingBag, Receipt, Plus,
  Wrench, Cpu, Clock, CheckCircle2, Inbox, ShieldAlert, Store, Wallet,
  HandCoins, MessageSquareQuote, FileText, ArrowRight, Layers, Sparkles, X,
} from 'lucide-react';
import { useBusiness, isDateInRange } from '../context/BusinessContext';
import { KpiCard, Card, Button, Badge, StatusPill, formatINR } from '../components/UI';
import { BarChart, DonutChart, HorizontalBarList } from '../components/Charts';

const todayStr = () => new Date().toISOString().slice(0, 10);

function calcMetrics(state) {
  const today = todayStr();
  const branchMatch = (b) => state.activeBranchId === 'all' || !b || b === state.activeBranchId;
  const dateMatch = (d) => isDateInRange(d, state.dateFilter);

  const periodInvoices = state.invoices.filter((i) => i.status === 'Completed' && branchMatch(i.branchId) && dateMatch(i.date));
  const retailSales = periodInvoices.reduce((s, i) => s + i.total, 0);
  const retailGrossProfit = periodInvoices.reduce((s, i) => s + (i.grossProfit || 0), 0);

  const payTotals = { Cash: 0, UPI: 0, Card: 0, EMI: 0, 'Bank Transfer': 0 };
  periodInvoices.forEach((inv) => {
    (inv.payments || []).forEach((pm) => {
      if (payTotals[pm.mode] !== undefined) payTotals[pm.mode] += Number(pm.amount || 0);
    });
  });

  // Real derived chart grouped by date (NO hardcoded fake Mon–Sat numbers!)
  const salesByDate = {};
  periodInvoices.forEach((inv) => {
    const key = inv.date.slice(5);
    if (!salesByDate[key]) salesByDate[key] = { label: key, sales: 0, profit: 0 };
    salesByDate[key].sales += inv.total;
    salesByDate[key].profit += inv.grossProfit || 0;
  });
  const realSalesSeries = Object.values(salesByDate).sort((a, b) => a.label.localeCompare(b.label));

  let availableStock = 0;
  let stockValuation = 0;
  let lowStockCount = 0;
  let deadStockCount = 0;
  const brandCounts = {};
  state.products.forEach((p) => {
    let modelAvail = 0;
    p.variants.forEach((v) => {
      if (p.serialized) {
        (v.units || []).forEach((u) => {
          if (!branchMatch(u.branchId) || u.status !== 'Available') return;
          availableStock += 1; modelAvail += 1;
          stockValuation += Number(u.cost || v.purchasePrice || 0);
          const ageDays = Math.max(0, Math.round((Date.now() - new Date(u.purchaseDate || today).getTime()) / 86400000));
          if (ageDays > 60) deadStockCount += 1;
        });
      } else {
        const qty = state.activeBranchId === 'all' ? Object.values(v.qtyByBranch || {}).reduce((a, b) => a + Number(b), 0) : Number(v.qtyByBranch?.[state.activeBranchId] || 0);
        availableStock += qty; modelAvail += qty;
        stockValuation += qty * Number(v.purchasePrice || 0);
      }
    });
    if (modelAvail <= (p.reorderLevel || 2)) lowStockCount += 1;
    brandCounts[p.brand] = (brandCounts[p.brand] || 0) + modelAvail;
  });

  const periodRepairCollected = state.financeEntries
    .filter((f) => f.type === 'Income' && f.category === 'Repair Income' && branchMatch(f.branchId) && dateMatch(f.date))
    .reduce((s, f) => s + f.amount, 0);
  const periodExpenses = state.financeEntries
    .filter((f) => f.type === 'Expense' && branchMatch(f.branchId) && dateMatch(f.date))
    .reduce((s, f) => s + f.amount, 0);

  const jobs = state.repairJobs.filter((j) => branchMatch(j.branchId));
  const overdueJobs = jobs.filter((j) => j.promisedDate < today && !['Delivered', 'Cancelled', 'Unrepairable'].includes(j.status));
  const readyJobs = jobs.filter((j) => j.status === 'Ready for Pickup');
  const awaitingApprovalJobs = jobs.filter((j) => j.status === 'Awaiting Customer Approval');
  const activeJobs = jobs.filter((j) => ['Under Repair', 'Approved', 'Quality Check'].includes(j.status));
  const lowParts = state.spareParts.filter((sp) => sp.qty <= sp.reorderLevel);
  const partsValuation = state.spareParts.reduce((s, sp) => s + sp.qty * sp.purchaseCost, 0);

  const pendingHolds = state.reservations.filter((r) => r.status === 'Pending');
  const needsQuote = (state.productInquiries || []).filter((q) => q.status === 'Needs Quote');
  const c2bNeedsBid = (state.c2bRequests || []).filter((r) => r.status === 'Needs Bid');
  const c2bAccepted = (state.c2bRequests || []).filter((r) => r.status === 'Offer Accepted');
  const newLeads = state.repairLeads.filter((l) => l.status === 'New');
  const rfqQuotesReady = (state.wholesaleRfqs || []).filter((r) => r.status === 'Quotes Received');
  const overdueUdhari = state.customers.filter((c) => c.udhari > 0 && c.dueDate && c.dueDate < today);
  const totalUdhari = state.customers.reduce((s, c) => s + (Number(c.udhari) || 0), 0);
  const warrantyClaims = state.warranties.filter((w) => w.status.includes('Claim'));

  return {
    periodInvoices, retailSales, retailGrossProfit, payTotals, realSalesSeries,
    availableStock, stockValuation, lowStockCount, deadStockCount, brandCounts,
    periodRepairCollected, periodExpenses, jobs, overdueJobs, readyJobs,
    awaitingApprovalJobs, activeJobs, lowParts, partsValuation,
    pendingHolds, needsQuote, c2bNeedsBid, c2bAccepted, newLeads,
    rfqQuotesReady, overdueUdhari, totalUdhari, warrantyClaims,
  };
}

export function Dashboard() {
  const { state, updateState, navigate, isModuleEnabled, canViewFinancials, canViewPurchasePrice, canViewMargins } = useBusiness();
  const [scope, setScope] = useState('all'); // all | retail | repair
  const m = useMemo(() => calcMetrics(state), [state]);

  const isCleanStart = state.products.length === 0 && state.repairJobs.length === 0 && state.invoices.length === 0;

  // Build Action-First "Needs Attention Today" Queue (strictly scoped by enabled modules!)
  const actionItems = useMemo(() => {
    const items = [];
    if (isModuleEnabled('repair_jobs') && m.overdueJobs.length > 0) {
      items.push({ id: 'ov_rep', title: `${m.overdueJobs.length} overdue repair job(s)`, sub: m.overdueJobs.map((j) => j.id).join(', '), route: 'repair_jobs', tone: 'red', cta: 'Open Repairs', icon: Clock });
    }
    if (isModuleEnabled('marketplace') && m.pendingHolds.length > 0) {
      items.push({ id: 'holds', title: `${m.pendingHolds.length} pending hold request(s)`, sub: m.pendingHolds.map((h) => h.id).join(', '), route: 'marketplace', tone: 'amber', cta: 'Confirm Stock', icon: Store });
    }
    if (isModuleEnabled('inquiries') && m.needsQuote.length > 0) {
      items.push({ id: 'req', title: `${m.needsQuote.length} price-on-request inquiry`, sub: m.needsQuote.map((q) => q.model).join(', '), route: 'inquiries', tone: 'blue', cta: 'Send Quote', icon: MessageSquareQuote });
    }
    if (isModuleEnabled('acquire') && m.c2bAccepted.length > 0) {
      items.push({ id: 'c2b_acc', title: `${m.c2bAccepted.length} accepted C2B offer(s) for handover`, sub: m.c2bAccepted.map((r) => `${r.brand} ${r.model}`).join(', '), route: 'acquire', tone: 'green', cta: 'Inspect & Buy', icon: CheckCircle2 });
    }
    if (isModuleEnabled('acquire') && m.c2bNeedsBid.length > 0) {
      items.push({ id: 'c2b_bid', title: `${m.c2bNeedsBid.length} sell request(s) needing bid`, sub: m.c2bNeedsBid.map((r) => `${r.brand} ${r.model}`).join(', '), route: 'acquire', tone: 'blue', cta: 'Submit Bid', icon: HandCoins });
    }
    if (isModuleEnabled('leads') && m.newLeads.length > 0) {
      items.push({ id: 'leads', title: `${m.newLeads.length} new Cellio repair lead(s)`, sub: m.newLeads.map((l) => l.device).join(', '), route: 'leads', tone: 'amber', cta: 'Reply Now', icon: Inbox });
    }
    if (isModuleEnabled('repair_jobs') && m.awaitingApprovalJobs.length > 0) {
      items.push({ id: 'est', title: `${m.awaitingApprovalJobs.length} repair estimate(s) awaiting approval`, sub: m.awaitingApprovalJobs.map((j) => j.id).join(', '), route: 'repair_jobs', tone: 'amber', cta: 'Follow Up', icon: Wrench });
    }
    if (isModuleEnabled('repair_jobs') && m.readyJobs.length > 0) {
      items.push({ id: 'rdy', title: `${m.readyJobs.length} repaired device(s) ready for pickup`, sub: m.readyJobs.map((j) => j.id).join(', '), route: 'repair_jobs', tone: 'green', cta: 'Bill / Deliver', icon: CheckCircle2 });
    }
    if (isModuleEnabled('wholesale') && m.rfqQuotesReady.length > 0) {
      items.push({ id: 'rfq', title: `${m.rfqQuotesReady.length} RFQ(s) with supplier quotes ready`, sub: m.rfqQuotesReady.map((r) => r.id).join(', '), route: 'wholesale', tone: 'blue', cta: 'Compare Quotes', icon: FileText });
    }
    if (isModuleEnabled('spare_parts') && m.lowParts.length > 0) {
      items.push({ id: 'lp', title: `${m.lowParts.length} low-stock spare part(s)`, sub: m.lowParts.slice(0, 2).map((p) => p.name).join(', '), route: 'spare_parts', tone: 'red', cta: 'Reorder Parts', icon: Cpu });
    }
    if (isModuleEnabled('customers') && m.overdueUdhari.length > 0) {
      items.push({ id: 'udh', title: `${m.overdueUdhari.length} overdue Udhari follow-up(s)`, sub: m.overdueUdhari.map((c) => c.name).join(', '), route: 'customers', tone: 'red', cta: 'Collect Due', icon: Users });
    }
    if (isModuleEnabled('inventory') && m.deadStockCount > 0) {
      items.push({ id: 'dead', title: `${m.deadStockCount} unit(s) aged 60+ days`, sub: 'Consider bundle offer or local promo', route: 'inventory', tone: 'amber', cta: 'View Ageing', icon: AlertTriangle });
    }
    return items;
  }, [m, isModuleEnabled]);

  const quickActions = [
    { label: 'Create Invoice', icon: Receipt, route: 'billing_invoices', show: isModuleEnabled('pos'), tone: 'primary' },
    { label: 'Add Stock', icon: Plus, route: 'inventory', intent: { openAdd: true }, show: isModuleEnabled('inventory') },
    { label: 'New Repair', icon: Wrench, route: 'repair_jobs', intent: { openNewJob: true }, show: isModuleEnabled('repair_jobs'), tone: 'amber' },
    { label: 'Udhar / Khata', icon: Wallet, route: 'customers', show: isModuleEnabled('customers') },
    { label: 'Buy Stock', icon: FileText, route: 'wholesale', show: isModuleEnabled('wholesale') },
    { label: 'Buy Parts', icon: Cpu, route: 'spare_parts', show: isModuleEnabled('spare_parts') },
    { label: 'Used Bids', icon: HandCoins, route: 'acquire', show: isModuleEnabled('acquire') },
    { label: 'Sell Used', icon: Store, route: 'repick', show: isModuleEnabled('repick') },
  ].filter((q) => q.show);

  const periodLabel = state.dateFilter === 'today' ? 'Today' : state.dateFilter === 'week' ? 'Last 7d' : state.dateFilter === 'month' ? 'This Month' : 'All Time';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#172033]">{state.businessProfile.name}</h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
            Action-oriented home · Showing <strong>{periodLabel}</strong>
            {state.activeBranchId !== 'all' ? ` · ${state.branches.find((b) => b.id === state.activeBranchId)?.name}` : ' · All Branches'}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {state.isDemoWorkspace && <Badge tone="amber">Demo Data</Badge>}
          <Badge tone={state.verificationTier === 'unverified' ? 'amber' : 'green'}>
            {state.verificationTier === 'unverified' ? 'Unverified Draft' : 'Verified (Demo)'}
          </Badge>
        </div>
      </div>

      {/* Progressive Setup Checklist (shown for clean/new workspaces) */}
      {!state.setupChecklistDismissed && (
        <Card
          title="Getting Started Checklist"
          subtitle="Complete these steps to activate your shop cleanly"
          action={<button type="button" onClick={() => updateState((p) => ({ ...p, setupChecklistDismissed: true }))} className="text-[#64748B] hover:text-[#172033]" aria-label="Dismiss checklist"><X className="h-4 w-4" /></button>}
        >
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            {[
              { done: state.products.length > 0 || state.spareParts.length > 0, label: 'Add first product or part', route: isModuleEnabled('inventory') ? 'inventory' : 'spare_parts' },
              { done: state.verificationTier !== 'unverified', label: 'Review verification tier', route: 'entitlements' },
              { done: state.businessProfile.address.length > 4, label: 'Confirm shop address & hours', route: 'settings' },
              { done: state.customers.length > 0, label: 'Add or import customers', route: 'customers' },
            ].map((step) => (
              <button key={step.label} type="button" onClick={() => navigate(step.route)} className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition ${step.done ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#166534]' : 'border-[#E2E8F0] hover:border-[#1458DD] text-[#172033]'}`}>
                {step.done ? <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16865B]" /> : <Sparkles className="h-4 w-4 shrink-0 text-[#FFB800]" />}
                <span className="font-semibold">{step.label}</span>
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* 1. ACTION-FIRST: Needs Attention Today */}
      <Card
        title={`Needs Attention Today (${actionItems.length})`}
        subtitle="Prioritized tasks across holds, quotes, C2B bids, repairs, parts & Udhari"
        bodyClass="p-3.5 sm:p-4"
      >
        {actionItems.length === 0 ? (
          <div className="rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] px-4 py-3 text-xs font-semibold text-[#166534]">
            {isCleanStart ? 'Clean workspace ready — use Quick Actions below to add your first product, part, or repair job.' : 'All caught up! Zero pending urgent tasks.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {actionItems.map((it) => {
              const Icon = it.icon;
              const border =
                it.tone === 'red' ? 'border-[#FECACA] bg-[#FEF2F2]/60'
                : it.tone === 'amber' ? 'border-[#F6DF98] bg-[#FFF3D1]/45'
                : it.tone === 'green' ? 'border-[#A7F3D0] bg-[#ECFDF5]/55'
                : 'border-[#DCE8FF] bg-[#EFF5FF]/55';
              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => navigate(it.route)}
                  className={`rounded-xl border p-3 text-left flex items-center justify-between gap-2.5 hover:shadow-card transition ${border}`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0 mt-0.5 text-[#172033]" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#172033] truncate">{it.title}</div>
                      <div className="text-[11px] text-[#475569] truncate">{it.sub}</div>
                    </div>
                  </div>
                  <span className="shrink-0 text-[11px] font-bold text-[#103FA3] inline-flex items-center gap-0.5">
                    {it.cta} <ArrowRight className="h-3 w-3" />
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </Card>

      {/* 2. Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {quickActions.map((qa) => (
          <Button key={qa.label} variant={qa.tone === 'primary' ? 'primary' : qa.tone === 'amber' ? 'amber' : 'secondary'} size="sm" icon={qa.icon} className="justify-center text-[11px] px-2.5 py-2.5" onClick={() => navigate(qa.route, qa.intent || null)}>
            {qa.label}
          </Button>
        ))}
      </div>

      {/* Scope Toggle for Combined Businesses */}
      {isModuleEnabled('inventory') && isModuleEnabled('repair_jobs') && (
        <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-white p-1 gap-1 shadow-sm">
          {[
            { id: 'all', label: 'All Business', icon: Layers },
            { id: 'retail', label: 'Retail', icon: Store },
            { id: 'repair', label: 'Repair', icon: Wrench },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button key={tab.id} type="button" onClick={() => setScope(tab.id)} className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${scope === tab.id ? 'bg-[#1458DD] text-white' : 'text-[#475569] hover:bg-[#EFF5FF]'}`}>
                <Icon className="h-3.5 w-3.5" />{tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* 3. Explainable KPI Row (honest accrual vs cash labels!) */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
        {(scope === 'all' || scope === 'retail') && isModuleEnabled('pos') && (
          <KpiCard label={`Retail Billed (${periodLabel})`} value={formatINR(m.retailSales)} icon={IndianRupee} tone="blue" sub={`${m.periodInvoices.length} completed bill(s) · accrual`} onClick={() => navigate('billing_invoices')} />
        )}
        {(scope === 'all' || scope === 'repair') && isModuleEnabled('repair_jobs') && (
          <KpiCard label={`Repair Collected (${periodLabel})`} value={formatINR(m.periodRepairCollected)} icon={Wrench} tone="green" sub={`${m.activeJobs.length} active · cash basis`} onClick={() => navigate('repair_jobs')} />
        )}
        {(scope === 'all' || scope === 'retail') && isModuleEnabled('inventory') && (
          <KpiCard label="Available Stock" value={`${m.availableStock} units`} icon={Package} tone="navy" sub={canViewPurchasePrice ? `Cost val: ${formatINR(m.stockValuation)}` : `${m.lowStockCount} low stock`} onClick={() => navigate('inventory')} />
        )}
        {canViewFinancials && (
          <KpiCard label={`Expenses (${periodLabel})`} value={formatINR(m.periodExpenses)} icon={Wallet} tone="red" sub="Operational cashbook" onClick={() => navigate('finance')} />
        )}
        {isModuleEnabled('customers') && (
          <KpiCard label="Customer Udhari" value={formatINR(m.totalUdhari)} icon={Users} tone="amber" sub={`${m.overdueUdhari.length} overdue follow-up`} onClick={() => navigate('customers')} />
        )}
      </div>

      {/* 4. Derived Charts (NO hardcoded dummy numbers!) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2" title={`Billed Retail Trend (${periodLabel})`} subtitle="Derived directly from completed invoices — zero hardcoded data">
          {m.realSalesSeries.length > 0 ? (
            <BarChart
              data={m.realSalesSeries}
              primaryKey="sales"
              secondaryKey={canViewMargins ? 'profit' : undefined}
              primaryLabel="Billed Sales"
              secondaryLabel="Gross Profit"
            />
          ) : (
            <div className="flex h-44 items-center justify-center text-xs text-[#64748B]">No completed bills in selected date range.</div>
          )}
        </Card>
        <Card title="Payment Mode Mix" subtitle="Includes Cash, UPI, Card, EMI & Bank Transfer">
          <DonutChart
            centerLabel="Collected"
            centerValue={formatINR(Object.values(m.payTotals).reduce((a, b) => a + b, 0))}
            segments={[
              { label: 'UPI', value: m.payTotals.UPI, color: '#1458DD', displayValue: formatINR(m.payTotals.UPI) },
              { label: 'EMI', value: m.payTotals.EMI, color: '#FFB800', displayValue: formatINR(m.payTotals.EMI) },
              { label: 'Cash', value: m.payTotals.Cash, color: '#16865B', displayValue: formatINR(m.payTotals.Cash) },
              { label: 'Card', value: m.payTotals.Card, color: '#15243B', displayValue: formatINR(m.payTotals.Card) },
              { label: 'Bank Transfer', value: m.payTotals['Bank Transfer'], color: '#5487ED', displayValue: formatINR(m.payTotals['Bank Transfer']) },
            ]}
          />
        </Card>
      </div>

      {/* 5. Operational Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {isModuleEnabled('repair_jobs') && (
          <Card title="Active Repair Queue" action={<Button variant="ghost" size="xs" onClick={() => navigate('repair_jobs')}>Open Board →</Button>} bodyClass="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                  <tr>
                    <th className="px-4 py-2 text-left font-semibold">Job</th>
                    <th className="px-4 py-2 text-left font-semibold">Device</th>
                    <th className="px-4 py-2 text-left font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {m.jobs.filter((j) => j.status !== 'Delivered').slice(0, 5).map((j) => (
                    <tr key={j.id} className="hover:bg-[#EFF5FF]/40 cursor-pointer" onClick={() => navigate('repair_jobs')}>
                      <td className="px-4 py-2 font-bold text-[#103FA3] whitespace-nowrap">{j.id}</td>
                      <td className="px-4 py-2"><div className="font-semibold text-[#172033]">{j.brand} {j.model}</div><div className="text-[11px] text-[#64748B] truncate max-w-[200px]">{j.issue}</div></td>
                      <td className="px-4 py-2"><StatusPill status={j.status} /></td>
                    </tr>
                  ))}
                  {m.jobs.length === 0 && <tr><td colSpan={3} className="px-4 py-6 text-center text-[#94A3B8]">No repair jobs yet</td></tr>}
                </tbody>
              </table>
            </div>
          </Card>
        )}
        <Card title="Ecosystem Snapshot">
          <HorizontalBarList
            items={[
              { label: 'Available Retail Units', value: m.availableStock, color: '#1458DD' },
              { label: 'Pending C2B Sell Requests', value: m.c2bNeedsBid.length + m.c2bAccepted.length, color: '#FFB800' },
              { label: 'Open Repair Leads (RPR)', value: m.newLeads.length, color: '#16865B' },
              { label: 'Low-Stock Spare Parts', value: m.lowParts.length, color: '#C93636' },
            ]}
            formatValue={(v) => `${v}`}
          />
          {m.warrantyClaims.length > 0 && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span><strong>{m.warrantyClaims.length} repair warranty claim(s)</strong> currently under review.</span>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
