import React, { useMemo } from 'react';
import { Download, Printer, BarChart3 } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, formatINR, downloadCSV } from '../components/UI';
import { BarChart, HorizontalBarList } from '../components/Charts';

export function Reports() {
  const { state, canViewFinancials, canViewMargins } = useBusiness();

  const summary = useMemo(() => {
    const completedSales = state.invoices.filter((i) => i.status === 'Completed');
    const retailRev = completedSales.reduce((s, i) => s + i.total, 0);
    const retailProfit = completedSales.reduce((s, i) => s + (i.grossProfit || 0), 0);
    const repairIncome = state.financeEntries.filter((f) => f.type === 'Income' && f.category === 'Repair Income').reduce((s, f) => s + f.amount, 0);
    const totalExpenses = state.financeEntries.filter((f) => f.type === 'Expense').reduce((s, f) => s + f.amount, 0);
    const leadConverted = state.repairLeads.filter((l) => l.status === 'Converted to Job').length;
    const convRate = state.repairLeads.length ? Math.round((leadConverted / state.repairLeads.length) * 100) : 0;
    const udhariDue = state.customers.reduce((s, c) => s + (Number(c.udhari) || 0), 0);
    const supplierDue = state.suppliers.reduce((s, sp) => s + (Number(sp.balance) || 0), 0);
    const warrantyClaims = state.warranties.filter((w) => w.status.includes('Claim')).length;
    return { retailRev, retailProfit, repairIncome, totalExpenses, leadConverted, convRate, udhariDue, supplierDue, warrantyClaims };
  }, [state]);

  const exportFullSummary = () => {
    downloadCSV('cellio-business-report-summary.csv', [
      { Metric: 'Retail Revenue', Value: summary.retailRev },
      { Metric: 'Retail Gross Profit', Value: canViewMargins ? summary.retailProfit : 'Restricted' },
      { Metric: 'Repair Income Collected', Value: summary.repairIncome },
      { Metric: 'Operational Expenses', Value: canViewFinancials ? summary.totalExpenses : 'Restricted' },
      { Metric: 'Customer Udhari Receivable', Value: summary.udhariDue },
      { Metric: 'Supplier Payable', Value: summary.supplierDue },
      { Metric: 'Lead Conversion Rate (%)', Value: summary.convRate },
      { Metric: 'Active Warranty Claims', Value: summary.warrantyClaims },
    ]);
  };

  return (
    <div>
      <PageHeader
        title="Reports & Business Analytics"
        subtitle="Cross-department performance summaries, conversion tracking, receivables & accountant CSV exports."
        actions={
          <>
            <Button variant="secondary" size="sm" icon={Printer} onClick={() => window.print()}>Print Report</Button>
            <Button size="sm" icon={Download} onClick={exportFullSummary}>Export Summary CSV</Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        <div className="card-base p-4"><div className="text-xs text-[#64748B]">Retail Sales</div><div className="text-xl font-bold tabular text-[#103FA3] mt-1">{formatINR(summary.retailRev)}</div></div>
        <div className="card-base p-4"><div className="text-xs text-[#64748B]">Repair Income</div><div className="text-xl font-bold tabular text-[#16865B] mt-1">{formatINR(summary.repairIncome)}</div></div>
        <div className="card-base p-4"><div className="text-xs text-[#64748B]">Lead → Job Conversion</div><div className="text-xl font-bold tabular text-[#172033] mt-1">{summary.convRate}%</div><div className="text-[11px] text-[#64748B]">{summary.leadConverted} of {state.repairLeads.length} leads</div></div>
        <div className="card-base p-4"><div className="text-xs text-[#64748B]">Warranty Claims</div><div className="text-xl font-bold tabular text-[#B7791F] mt-1">{summary.warrantyClaims}</div></div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <Card title="Department Comparison" subtitle="Revenue vs Expenses (operational snapshot)">
          <BarChart
            data={[
              { label: 'Retail Sales', value: summary.retailRev },
              { label: 'Repair Income', value: summary.repairIncome },
              ...(canViewFinancials ? [{ label: 'Expenses', value: summary.totalExpenses }] : []),
              { label: 'Udhari Due', value: summary.udhariDue },
            ]}
            primaryKey="value"
            primaryLabel="Amount"
          />
        </Card>
        <Card title="Receivables vs Payables">
          <HorizontalBarList
            items={[
              { label: 'Customer Udhari Due', value: summary.udhariDue, color: '#FFB800' },
              { label: 'Supplier Payables', value: summary.supplierDue, color: '#C93636' },
              { label: 'Brand Scheme Claims', value: state.brandSchemes.filter((s) => s.status !== 'In Progress').reduce((a, b) => a + b.slabReward, 0), color: '#16865B' },
            ]}
            formatValue={formatINR}
          />
        </Card>
      </div>

      <Card title="Audit Activity Log (Recent Actions)" subtitle="Supports accountability across roles & reversals" bodyClass="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold">Timestamp</th>
                <th className="px-4 py-2.5 text-left font-semibold">Actor</th>
                <th className="px-4 py-2.5 text-left font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.auditLog.slice(0, 12).map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-2 tabular text-[#64748B]">{a.at}</td>
                  <td className="px-4 py-2 font-semibold text-[#103FA3]">{a.actor}</td>
                  <td className="px-4 py-2 text-[#172033]">{a.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
