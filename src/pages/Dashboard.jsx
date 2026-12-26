import React, { useState, useMemo } from 'react';
import {
  IndianRupee, TrendingUp, Package, AlertTriangle, Users, ShoppingBag,
  Receipt, Plus, Search, Wrench, Cpu, Clock, CheckCircle2, Inbox,
  ShieldAlert, Megaphone, Award, UserCheck, Store, Wallet, Calendar,
  FileText, ArrowRight, BarChart3, Layers,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { KpiCard, Card, Button, Badge, StatusPill, formatINR } from '../components/UI';
import { BarChart, DonutChart, HorizontalBarList } from '../components/Charts';

const todayStr = () => new Date().toISOString().slice(0, 10);

function calcRetailStats(state) {
  const today = todayStr();
  const branchMatch = (b) => state.activeBranchId === 'all' || !b || b === state.activeBranchId;
  const activeInvoices = state.invoices.filter((i) => i.status === 'Completed' && branchMatch(i.branchId));
  const todaysSales = activeInvoices.filter((i) => i.date === today).reduce((s, i) => s + i.total, 0);
  const monthlySales = activeInvoices.reduce((s, i) => s + i.total, 0);
  const grossProfit = activeInvoices.reduce((s, i) => s + (i.grossProfit || 0), 0);

  let availableStock = 0;
  let stockValuation = 0;
  let lowStockCount = 0;
  let deadStockCount = 0;
  const brandCounts = {};
  const aging = { '0–30d': 0, '31–60d': 0, '60d+': 0 };

  state.products.forEach((p) => {
    let modelAvail = 0;
    p.variants.forEach((v) => {
      if (p.serialized) {
        (v.units || []).forEach((u) => {
          if (!branchMatch(u.branchId)) return;
          if (u.status === 'Available') {
            availableStock += 1;
            modelAvail += 1;
            stockValuation += Number(u.cost || v.purchasePrice || 0);
            const ageDays = Math.max(0, Math.round((Date.now() - new Date(u.purchaseDate || today).getTime()) / 86400000));
            if (ageDays > 60) { deadStockCount += 1; aging['60d+'] += 1; }
            else if (ageDays > 30) aging['31–60d'] += 1;
            else aging['0–30d'] += 1;
          }
        });
      } else {
        const qty = state.activeBranchId === 'all'
          ? Object.values(v.qtyByBranch || {}).reduce((a, b) => a + Number(b), 0)
          : Number(v.qtyByBranch?.[state.activeBranchId] || 0);
        availableStock += qty;
        modelAvail += qty;
        stockValuation += qty * Number(v.purchasePrice || 0);
        aging['0–30d'] += qty;
      }
    });
    if (modelAvail <= (p.reorderLevel || 2)) lowStockCount += 1;
    brandCounts[p.brand] = (brandCounts[p.brand] || 0) + modelAvail;
  });

  const payTotals = { Cash: 0, UPI: 0, Card: 0, EMI: 0 };
  activeInvoices.forEach((inv) => {
    (inv.payments || []).forEach((pm) => {
      if (payTotals[pm.mode] !== undefined) payTotals[pm.mode] += Number(pm.amount || 0);
    });
  });

  const customerOutstanding = state.customers.reduce((s, c) => s + (Number(c.udhari) || 0), 0);
  const supplierOutstanding = state.suppliers.reduce((s, sp) => s + (Number(sp.balance) || 0), 0);
  const pendingReservations = state.reservations.filter((r) => r.status === 'Pending' || r.status === 'Confirmed').length;
  const activeAds = state.adsCampaigns.filter((a) => a.status === 'Active').length;
  const schemeReceivables = state.brandSchemes
    .filter((sc) => sc.status === 'Claim Pending' || sc.status === 'Approved')
    .reduce((s, sc) => s + Number(sc.slabReward || 0), 0);
  const expenses = state.financeEntries.filter((f) => f.type === 'Expense' && branchMatch(f.branchId)).reduce((s, f) => s + f.amount, 0);
  const presentStaff = state.attendance.filter((a) => a.date === today && a.status === 'Present').length;
  const totalStaff = state.employees.filter((e) => !e.external).length;

  return {
    todaysSales, monthlySales, grossProfit, netProfit: grossProfit - expenses,
    availableStock, stockValuation, lowStockCount, deadStockCount,
    payTotals, customerOutstanding, supplierOutstanding, pendingReservations,
    activeAds, schemeReceivables, expenses, presentStaff, totalStaff,
    aging, brandCounts, activeInvoices,
  };
}

function calcRepairStats(state) {
  const today = todayStr();
  const branchMatch = (b) => state.activeBranchId === 'all' || !b || b === state.activeBranchId;
  const jobs = state.repairJobs.filter((j) => branchMatch(j.branchId));

  const todaysJobs = jobs.filter((j) => j.createdAt === today).length;
  const pendingDiagnosis = jobs.filter((j) => j.status === 'Diagnosis' || j.status === 'Received').length;
  const awaitingApproval = jobs.filter((j) => j.status === 'Awaiting Customer Approval' || j.estimate?.status === 'Pending').length;
  const activeRepairs = jobs.filter((j) => ['Under Repair', 'Approved', 'Quality Check'].includes(j.status)).length;
  const awaitingParts = jobs.filter((j) => j.status === 'Awaiting Parts').length;
  const overdueRepairs = jobs.filter((j) => j.promisedDate < today && !['Delivered', 'Cancelled', 'Unrepairable'].includes(j.status)).length;
  const readyPickup = jobs.filter((j) => j.status === 'Ready for Pickup').length;
  const completedJobs = jobs.filter((j) => j.status === 'Delivered').length;
  const newLeads = state.repairLeads.filter((l) => l.status === 'New').length;
  const warrantyReturns = state.warranties.filter((w) => w.status.includes('Claim')).length;
  const serviceRevToday = state.financeEntries
    .filter((f) => f.type === 'Income' && f.category === 'Repair Income' && branchMatch(f.branchId))
    .reduce((s, f) => s + f.amount, 0);
  const partsValuation = state.spareParts.reduce((s, sp) => s + sp.qty * sp.purchaseCost, 0);
  const lowParts = state.spareParts.filter((sp) => sp.qty <= sp.reorderLevel).length;
  const outstandingRepair = jobs.reduce((s, j) => s + Math.max(0, (j.totalBilled || 0) - (j.paidAmount || 0)), 0);

  const techWorkload = {};
  jobs.filter((j) => !['Delivered', 'Cancelled', 'Unrepairable'].includes(j.status)).forEach((j) => {
    const emp = state.employees.find((e) => e.id === j.assignedTechId);
    const name = emp ? emp.name : 'Unassigned';
    techWorkload[name] = (techWorkload[name] || 0) + 1;
  });

  return {
    jobs, todaysJobs, pendingDiagnosis, awaitingApproval, activeRepairs, awaitingParts,
    overdueRepairs, readyPickup, completedJobs, newLeads, warrantyReturns,
    serviceRevToday, partsValuation, lowParts, outstandingRepair, techWorkload,
  };
}

function RetailDashboard() {
  const { state, navigate, t, canViewFinancials, canViewMargins, canViewPurchasePrice, isModuleEnabled } = useBusiness();
  const s = useMemo(() => calcRetailStats(state), [state]);

  const quickActions = [
    { label: t('new_bill'), icon: Receipt, route: 'pos', show: isModuleEnabled('pos'), tone: 'primary' },
    { label: t('qa_add_stock'), icon: Plus, route: 'inventory', intent: { openAdd: true }, show: isModuleEnabled('inventory') },
    { label: t('purchase'), icon: ShoppingBag, route: 'purchases', show: isModuleEnabled('purchases') },
    { label: t('qa_list_cellio'), icon: Store, route: 'marketplace', show: isModuleEnabled('marketplace') },
    { label: t('qa_check_imei'), icon: Search, route: 'inventory', show: isModuleEnabled('inventory') },
    { label: t('qa_receive_payment'), icon: Wallet, route: 'customers', show: isModuleEnabled('customers') },
    { label: t('qa_add_customer'), icon: Users, route: 'customers', show: isModuleEnabled('customers') },
    { label: t('qa_record_expense'), icon: IndianRupee, route: 'finance', show: isModuleEnabled('finance') && canViewFinancials },
    { label: t('qa_create_ad'), icon: Megaphone, route: 'ads', show: isModuleEnabled('ads') },
    { label: t('qa_mark_attendance'), icon: UserCheck, route: 'staff', show: isModuleEnabled('staff') },
  ].filter((q) => q.show);

  const salesChartData = [
    { label: 'Mon', sales: 24500, profit: 3200 },
    { label: 'Tue', sales: 38200, profit: 4900 },
    { label: 'Wed', sales: 19800, profit: 2600 },
    { label: 'Thu', sales: 74000, profit: 5500 },
    { label: 'Fri', sales: 41200, profit: 4800 },
    { label: 'Sat', sales: 56900, profit: 7200 },
    { label: 'Today', sales: s.todaysSales || 45200, profit: s.grossProfit || 4575 },
  ];

  const brandItems = Object.entries(s.brandCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([label, value]) => ({ label, value }));

  return (
    <div className="space-y-5">
      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
        <KpiCard label={t('todays_sales')} value={formatINR(s.todaysSales)} icon={IndianRupee} tone="blue" sub="Completed POS bills" onClick={() => navigate('pos')} />
        <KpiCard label={t('monthly_sales')} value={formatINR(s.monthlySales)} icon={TrendingUp} tone="navy" sub="Selected branch" onClick={() => navigate('reports')} />
        {canViewMargins && <KpiCard label={t('gross_profit')} value={formatINR(s.grossProfit)} icon={BarChart3} tone="green" sub="After bill discounts" />}
        {canViewFinancials && <KpiCard label={t('net_profit')} value={formatINR(s.netProfit)} icon={Wallet} tone={s.netProfit >= 0 ? 'green' : 'red'} sub="Operational est." onClick={() => navigate('finance')} />}
        <KpiCard label={t('available_stock')} value={`${s.availableStock} units`} icon={Package} tone="blue" sub={canViewPurchasePrice ? `Val: ${formatINR(s.stockValuation)}` : 'Qty available'} onClick={() => navigate('inventory')} />
        <KpiCard label={t('customer_outstanding')} value={formatINR(s.customerOutstanding)} icon={Users} tone="amber" sub="Udhari receivable" onClick={() => navigate('customers')} />
        {canViewFinancials && <KpiCard label={t('supplier_outstanding')} value={formatINR(s.supplierOutstanding)} icon={ShoppingBag} tone="amber" sub="Payable ledger" onClick={() => navigate('purchases')} />}
        <KpiCard label={t('low_stock')} value={s.lowStockCount} icon={AlertTriangle} tone="red" sub={`${s.deadStockCount} dead stock (60d+)`} onClick={() => navigate('inventory')} />
        <KpiCard label={t('pending_reservations')} value={s.pendingReservations} icon={Store} tone="blue" sub="Cellio holds/offers" onClick={() => navigate('marketplace')} />
        <KpiCard label={t('brand_incentives')} value={formatINR(s.schemeReceivables)} icon={Award} tone="amber" sub={`${s.activeAds} active ad(s)`} onClick={() => navigate('schemes')} />
      </div>

      {/* Quick Actions */}
      <Card title={t('quick_actions')} bodyClass="p-3.5 sm:p-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
          {quickActions.map((qa) => (
            <Button
              key={qa.label}
              variant={qa.tone === 'primary' ? 'primary' : 'soft'}
              size="sm"
              icon={qa.icon}
              className="justify-start"
              onClick={() => navigate(qa.route, qa.intent || null)}
            >
              {qa.label}
            </Button>
          ))}
        </div>
      </Card>

      {/* Payment Breakdown + Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2" title="Sales & Profit Trend (Demo Week)" subtitle="Hover bars for exact bill amounts">
          <BarChart
            data={salesChartData}
            primaryKey="sales"
            secondaryKey={canViewMargins ? 'profit' : undefined}
            primaryLabel="Sales"
            secondaryLabel="Gross Profit"
          />
        </Card>
        <Card title="Collection Breakdown" subtitle="Cash, UPI, Card & EMI mix">
          <DonutChart
            centerLabel="Collected"
            centerValue={formatINR(s.payTotals.Cash + s.payTotals.UPI + s.payTotals.Card + s.payTotals.EMI)}
            segments={[
              { label: 'UPI', value: s.payTotals.UPI, color: '#1458DD', displayValue: formatINR(s.payTotals.UPI) },
              { label: 'EMI', value: s.payTotals.EMI, color: '#FFB800', displayValue: formatINR(s.payTotals.EMI) },
              { label: 'Cash', value: s.payTotals.Cash, color: '#16865B', displayValue: formatINR(s.payTotals.Cash) },
              { label: 'Card', value: s.payTotals.Card, color: '#15243B', displayValue: formatINR(s.payTotals.Card) },
            ]}
          />
        </Card>
      </div>

      {/* Stock Ageing, Brands & Alerts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card title="Stock Ageing" subtitle="Available units by age since purchase">
          <HorizontalBarList
            items={[
              { label: 'Fresh (0–30 days)', value: s.aging['0–30d'], color: '#16865B' },
              { label: 'Mid (31–60 days)', value: s.aging['31–60d'], color: '#FFB800' },
              { label: 'Dead Stock (60+ days)', value: s.aging['60d+'], color: '#C93636' },
            ]}
            formatValue={(v) => `${v} units`}
          />
        </Card>
        <Card title="Units by Brand" subtitle="Current available inventory">
          <HorizontalBarList items={brandItems} formatValue={(v) => `${v} units`} />
        </Card>
        <Card title="Actionable Business Alerts">
          <div className="space-y-2.5 text-xs">
            {s.deadStockCount > 0 && (
              <div className="flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-2.5 text-[#991B1B]">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div><strong>{s.deadStockCount} unit(s) aged 60+ days.</strong> Consider bundle offer or Cellio Ad promotion.</div>
              </div>
            )}
            {s.pendingReservations > 0 && (
              <div className="flex items-start gap-2.5 rounded-lg border border-[#DCE8FF] bg-[#EFF5FF] p-2.5 text-[#103FA3]">
                <Store className="h-4 w-4 shrink-0 mt-0.5" />
                <div><strong>{s.pendingReservations} Cellio hold(s) / offer(s)</strong> waiting for counter confirmation.</div>
              </div>
            )}
            {isModuleEnabled('staff') && (
              <div className="flex items-start gap-2.5 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-2.5 text-[#166534]">
                <UserCheck className="h-4 w-4 shrink-0 mt-0.5" />
                <div><strong>Staff present today: {s.presentStaff} / {s.totalStaff}</strong> active team members.</div>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function TechnicianDashboard() {
  const { state, navigate, t, canViewFinancials, canViewPurchasePrice, isModuleEnabled } = useBusiness();
  const s = useMemo(() => calcRepairStats(state), [state]);
  const isSolo = state.businessProfile.size === 'solo';

  const quickActions = [
    { label: t('new_repair'), icon: Wrench, route: 'repair_jobs', intent: { openNewJob: true }, show: true, tone: 'primary' },
    { label: t('qa_scan_device'), icon: Search, route: 'repair_jobs', show: true },
    { label: t('qa_create_estimate'), icon: FileText, route: 'repair_jobs', show: true },
    { label: t('qa_add_part'), icon: Cpu, route: 'spare_parts', show: isModuleEnabled('spare_parts') },
    { label: 'Accept Request', icon: Inbox, route: 'leads', show: isModuleEnabled('leads') },
    { label: t('qa_repair_bill'), icon: Receipt, route: 'repair_jobs', show: true },
    { label: t('qa_record_expense'), icon: IndianRupee, route: 'finance', show: isModuleEnabled('finance') && canViewFinancials },
    { label: t('qa_schedule_appt'), icon: Calendar, route: 'leads', show: isModuleEnabled('leads') },
    { label: 'Service Ad', icon: Megaphone, route: 'ads', show: isModuleEnabled('ads') },
  ].filter((q) => q.show);

  const stageCounts = [
    { label: 'Received / Diagnosis', count: s.pendingDiagnosis, tone: 'blue' },
    { label: 'Awaiting Approval', count: s.awaitingApproval, tone: 'amber' },
    { label: 'Awaiting Parts', count: s.awaitingParts, tone: 'amber' },
    { label: 'Under Repair / QC', count: s.activeRepairs, tone: 'blue' },
    { label: 'Ready for Pickup', count: s.readyPickup, tone: 'green' },
  ];

  const workloadItems = Object.entries(s.techWorkload).map(([label, value]) => ({ label, value }));

  return (
    <div className="space-y-5">
      {/* Technician-specific KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
        <KpiCard label={t('todays_jobs')} value={s.todaysJobs} icon={Wrench} tone="blue" sub={`${s.activeRepairs} active on bench`} onClick={() => navigate('repair_jobs')} />
        <KpiCard label={t('new_requests')} value={s.newLeads} icon={Inbox} tone="amber" sub="Cellio repair leads" onClick={() => navigate('leads')} />
        <KpiCard label={t('overdue_repairs')} value={s.overdueRepairs} icon={Clock} tone={s.overdueRepairs > 0 ? 'red' : 'green'} sub="Past promised date" onClick={() => navigate('repair_jobs')} />
        <KpiCard label={t('ready_pickup')} value={s.readyPickup} icon={CheckCircle2} tone="green" sub={`${s.completedJobs} delivered`} onClick={() => navigate('repair_jobs')} />
        <KpiCard label={t('service_revenue')} value={formatINR(s.serviceRevToday)} icon={IndianRupee} tone="navy" sub="Collected repair income" onClick={() => navigate('finance')} />
        <KpiCard label={t('pending_diagnosis')} value={s.pendingDiagnosis} icon={Search} tone="blue" sub="Initial inspection" onClick={() => navigate('repair_jobs')} />
        <KpiCard label={t('awaiting_approval')} value={s.awaitingApproval} icon={FileText} tone="amber" sub="Estimates pending" onClick={() => navigate('repair_jobs')} />
        <KpiCard label={t('awaiting_parts')} value={s.awaitingParts} icon={Cpu} tone="amber" sub={`${s.lowParts} low-stock parts`} onClick={() => navigate('spare_parts')} />
        {canViewPurchasePrice && <KpiCard label={t('parts_valuation')} value={formatINR(s.partsValuation)} icon={Package} tone="slate" sub="Spare parts stock" onClick={() => navigate('spare_parts')} />}
        <KpiCard label={t('warranty_returns')} value={s.warrantyReturns} icon={ShieldAlert} tone={s.warrantyReturns > 0 ? 'red' : 'green'} sub="Claims under review" onClick={() => navigate('repair_jobs')} />
      </div>

      {/* Quick Actions */}
      <Card title={t('quick_actions')} bodyClass="p-3.5 sm:p-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
          {quickActions.map((qa) => (
            <Button key={qa.label} variant={qa.tone === 'primary' ? 'primary' : 'soft'} size="sm" icon={qa.icon} className="justify-start" onClick={() => navigate(qa.route, qa.intent || null)}>
              {qa.label}
            </Button>
          ))}
        </div>
      </Card>

      {/* Repair Status Board Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {stageCounts.map((st) => (
          <button
            key={st.label}
            type="button"
            onClick={() => navigate('repair_jobs')}
            className="card-base p-3.5 text-left hover:border-[#5487ED] transition"
          >
            <div className="text-2xl font-bold text-[#172033] tabular">{st.count}</div>
            <div className="mt-1"><Badge tone={st.tone}>{st.label}</Badge></div>
          </button>
        ))}
      </div>

      {/* Work Queue + Appointments & Workload */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2" title="Technician Work Queue" subtitle="Active devices prioritized by due date" action={<Button variant="ghost" size="xs" onClick={() => navigate('repair_jobs')}>Open Board <ArrowRight className="h-3 w-3" /></Button>} bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold">Job</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Device &amp; Issue</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Promised</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {s.jobs.filter((j) => j.status !== 'Delivered').slice(0, 6).map((j) => {
                  const overdue = j.promisedDate < todayStr();
                  return (
                    <tr key={j.id} className="hover:bg-[#EFF5FF]/40 cursor-pointer" onClick={() => navigate('repair_jobs')}>
                      <td className="px-4 py-2.5 font-bold text-[#103FA3] whitespace-nowrap">{j.id}</td>
                      <td className="px-4 py-2.5">
                        <div className="font-semibold text-[#172033]">{j.brand} {j.model}</div>
                        <div className="text-[11px] text-[#64748B] truncate max-w-[260px]">{j.issue}</div>
                      </td>
                      <td className={`px-4 py-2.5 font-semibold tabular ${overdue ? 'text-[#C93636]' : 'text-[#475569]'}`}>
                        {j.promisedDate} {overdue && '(Overdue)'}
                      </td>
                      <td className="px-4 py-2.5"><StatusPill status={j.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="space-y-4">
          <Card title="Upcoming Appointments" subtitle="From Cellio leads & calls">
            <div className="space-y-2.5">
              {state.repairLeads.filter((l) => l.status !== 'Converted to Job').slice(0, 3).map((l) => (
                <div key={l.id} className="rounded-lg border border-[#E2E8F0] p-2.5 text-xs hover:border-[#5487ED] cursor-pointer" onClick={() => navigate('leads')}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#172033]">{l.device}</span>
                    <StatusPill status={l.status} />
                  </div>
                  <div className="text-[11px] text-[#64748B] mt-0.5">{l.serviceType} · {l.approxArea}</div>
                  <div className="text-[11px] font-semibold text-[#1458DD] mt-1">{l.preferredAppt}</div>
                </div>
              ))}
            </div>
          </Card>

          {!isSolo && workloadItems.length > 0 && (
            <Card title="Technician Workload" subtitle="Active jobs assigned">
              <HorizontalBarList items={workloadItems} color="#1458DD" formatValue={(v) => `${v} jobs`} />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function CombinedDashboard() {
  const { state, navigate, t, canViewFinancials, canViewPurchasePrice } = useBusiness();
  const [scope, setScope] = useState('all'); // 'all' | 'retail' | 'repair'
  const r = useMemo(() => calcRetailStats(state), [state]);
  const p = useMemo(() => calcRepairStats(state), [state]);

  const combinedRevenue = r.monthlySales + p.serviceRevToday;
  const combinedExpenses = r.expenses;
  const retailProfit = r.grossProfit;
  const repairProfit = p.jobs
    .filter((j) => j.status === 'Delivered')
    .reduce((s, j) => {
      const partCost = j.allocatedParts.filter((ap) => ap.consumed).reduce((a, b) => a + b.unitCost * b.qty, 0);
      return s + Math.max(0, (j.totalBilled || 0) - partCost - (j.outsourcedCost || 0) - (j.techIncentive || 0));
    }, 0);

  return (
    <div className="space-y-5">
      {/* Scope Switcher */}
      <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-white p-1 gap-1 shadow-sm">
        {[
          { id: 'all', label: t('all_business'), icon: Layers },
          { id: 'retail', label: t('retail_view'), icon: Store },
          { id: 'repair', label: t('repair_view'), icon: Wrench },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = scope === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScope(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${active ? 'bg-[#1458DD] text-white' : 'text-[#475569] hover:bg-[#EFF5FF]'}`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {scope === 'retail' ? (
        <RetailDashboard />
      ) : scope === 'repair' ? (
        <TechnicianDashboard />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
            <KpiCard label={t('combined_revenue')} value={formatINR(combinedRevenue)} icon={IndianRupee} tone="blue" sub="Retail + Repair collected" />
            <KpiCard label="Retail Sales" value={formatINR(r.monthlySales)} icon={Store} tone="navy" sub={`${r.availableStock} units in stock`} onClick={() => setScope('retail')} />
            <KpiCard label="Repair Revenue" value={formatINR(p.serviceRevToday)} icon={Wrench} tone="amber" sub={`${p.activeRepairs} active jobs`} onClick={() => setScope('repair')} />
            {canViewFinancials && <KpiCard label={t('combined_expenses')} value={formatINR(combinedExpenses)} icon={Wallet} tone="red" sub="Operational expenses" onClick={() => navigate('finance')} />}
            {canViewPurchasePrice && <KpiCard label="Inventory Value" value={formatINR(r.stockValuation + p.partsValuation)} icon={Package} tone="green" sub={`Retail ${formatINR(r.stockValuation)} + Parts`} onClick={() => navigate('inventory')} />}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-2" title={t('department_profit')} subtitle="Single source of truth across sales & repair transactions">
              <BarChart
                data={[
                  { label: 'Retail Dept.', revenue: r.monthlySales, profit: retailProfit },
                  { label: 'Repair Dept.', revenue: p.serviceRevToday, profit: repairProfit },
                  { label: 'Combined', revenue: combinedRevenue, profit: retailProfit + repairProfit },
                ]}
                primaryKey="revenue"
                secondaryKey={canViewFinancials ? 'profit' : undefined}
                primaryLabel="Revenue"
                secondaryLabel="Est. Gross Profit"
              />
            </Card>
            <Card title="Marketplace & Enquiries">
              <div className="space-y-3 text-xs">
                <button type="button" onClick={() => navigate('marketplace')} className="w-full flex items-center justify-between rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] p-3 text-left hover:border-[#1458DD]">
                  <div>
                    <div className="font-bold text-[#103FA3]">Retail Holds &amp; Offers</div>
                    <div className="text-[11px] text-[#475569]">From Cellio product listings</div>
                  </div>
                  <span className="text-xl font-bold text-[#1458DD] tabular">{r.pendingReservations}</span>
                </button>
                <button type="button" onClick={() => navigate('leads')} className="w-full flex items-center justify-between rounded-xl border border-[#F6DF98] bg-[#FFF3D1] p-3 text-left hover:border-[#B7791F]">
                  <div>
                    <div className="font-bold text-[#8A5A00]">Cellio Repair Leads</div>
                    <div className="text-[11px] text-[#8A5A00]">New enquiries awaiting reply</div>
                  </div>
                  <span className="text-xl font-bold text-[#8A5A00] tabular">{p.newLeads}</span>
                </button>
                {canViewFinancials && (
                  <button type="button" onClick={() => navigate('finance')} className="w-full flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-white p-3 text-left hover:border-[#1458DD]">
                    <div>
                      <div className="font-bold text-[#172033]">Consolidated Cashbook</div>
                      <div className="text-[11px] text-[#64748B]">Daily cash closing status</div>
                    </div>
                    <Badge tone={state.cashClosedToday ? 'green' : 'amber'}>{state.cashClosedToday ? 'Closed' : 'Open'}</Badge>
                  </button>
                )}
              </div>
            </Card>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Button variant="primary" icon={Receipt} onClick={() => navigate('pos')}>New Retail Bill</Button>
            <Button variant="amber" icon={Wrench} onClick={() => navigate('repair_jobs')}>New Repair Job</Button>
            <Button variant="secondary" icon={Package} onClick={() => navigate('inventory')}>Manage Retail Stock</Button>
            <Button variant="secondary" icon={Cpu} onClick={() => navigate('spare_parts')}>Manage Spare Parts</Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Dashboard() {
  const { state } = useBusiness();
  const mode = state.businessProfile.mode;
  const heading =
    mode === 'retail'
      ? `${state.businessProfile.name} — Retail Dashboard`
      : mode === 'repair'
      ? `${state.businessProfile.name} — Technician Dashboard`
      : `${state.businessProfile.name} — Combined Dashboard`;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#172033]">{heading}</h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
            {state.businessProfile.address} · {state.businessProfile.hours}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="blue">{state.activeBranchId === 'all' ? 'All Branches' : state.branches.find((b) => b.id === state.activeBranchId)?.name}</Badge>
          <Badge tone="amber">Demo Data</Badge>
        </div>
      </div>

      {mode === 'retail' && <RetailDashboard />}
      {mode === 'repair' && <TechnicianDashboard />}
      {mode === 'both' && <CombinedDashboard />}
    </div>
  );
}
