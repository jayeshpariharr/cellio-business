import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus, Wrench, LayoutGrid, List, ShieldCheck, Printer, CheckCircle2,
  Clock, Cpu, FileText, IndianRupee, AlertTriangle,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import {
  PageHeader, Card, Button, Badge, StatusPill, SearchInput, Tabs, Modal,
  PrintPreviewModal, formatINR,
} from '../components/UI';
import {
  REPAIR_WORKFLOW_STAGES, REPAIR_EXCEPTION_STATES, DEFAULT_DIAGNOSIS_CHECKS,
} from '../constants/config';

const todayStr = () => new Date().toISOString().slice(0, 10);

export function RepairJobs() {
  const {
    state, updateState, consumePartOnJob, reservePartOnJob, invoiceRepairJob,
    can, canViewMargins, canViewPurchasePrice, routeIntent, clearRouteIntent, navigate, toast, genId, nowDate, nowStamp,
  } = useBusiness();

  const [view, setView] = useState('kanban'); // kanban | table | warranties
  const [search, setSearch] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [jobTab, setJobTab] = useState('overview');
  const [receiptJob, setReceiptJob] = useState(null);
  const [selectedPartId, setSelectedPartId] = useState(state.spareParts[0]?.id || '');
  const [billForm, setBillForm] = useState({ paymentMode: 'UPI', paidNow: '', warrantyDays: 90, warrantyCovered: '' });

  const [newForm, setNewForm] = useState({
    customerId: '', customerName: '', customerPhone: '', brand: '', model: '', imei: '',
    source: 'Walk-in', issue: '', condition: '', accessories: 'Phone only',
    priority: 'Normal', promisedDate: todayStr(), assignedTechId: state.employees.find((e) => e.role === 'senior_tech' || e.role === 'technician')?.id || state.employees[0]?.id || '',
    advancePaid: 0,
  });

  useEffect(() => {
    if (routeIntent?.openNewJob) {
      setShowNew(true);
      clearRouteIntent();
    }
  }, [routeIntent, clearRouteIntent]);

  const selectedJob = useMemo(() => state.repairJobs.find((j) => j.id === selectedJobId) || null, [state.repairJobs, selectedJobId]);

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.repairJobs.filter((j) => {
      if (state.activeBranchId !== 'all' && j.branchId !== state.activeBranchId) return false;
      // FIXED: Technician role actually scopes to technician-assigned jobs
      if (state.activeRole === 'technician') {
        const techEmp = state.employees.find((e) => e.role === 'technician');
        if (techEmp && j.assignedTechId !== techEmp.id) return false;
      }
      if (!q) return true;
      return `${j.id} ${j.customerName} ${j.brand} ${j.model} ${j.imei} ${j.issue} ${j.status}`.toLowerCase().includes(q);
    });
  }, [state.repairJobs, state.activeBranchId, search, state.activeRole, state.employees]);

  const createJob = (e) => {
    e.preventDefault();
    if (!newForm.brand || !newForm.model || !newForm.issue || !newForm.customerName) {
      toast('Customer, brand, model & issue are required.', 'error');
      return;
    }
    const id = genId(state.businessProfile.repairPrefix || 'JOB');
    const job = {
      id,
      customerId: newForm.customerId,
      customerName: newForm.customerName,
      customerPhone: newForm.customerPhone || 'Not provided',
      brand: newForm.brand,
      model: newForm.model,
      imei: newForm.imei,
      source: newForm.source,
      issue: newForm.issue,
      condition: newForm.condition || 'Inspect at bench',
      accessories: newForm.accessories,
      priority: newForm.priority,
      status: 'Received',
      assignedTechId: newForm.assignedTechId,
      branchId: state.activeBranchId === 'all' ? state.branches[0]?.id || 'b1' : state.activeBranchId,
      createdAt: nowDate(),
      promisedDate: newForm.promisedDate,
      diagnosis: {},
      qcChecklist: {},
      estimate: { version: 0, status: 'Pending', diagnosisFee: 0, labour: 0, discount: 0, taxRate: state.businessProfile.taxEnabled ? state.businessProfile.defaultTaxRate : 0, duration: '1–2 days', warrantyTerms: '', notes: '' },
      allocatedParts: [],
      outsourcedCost: 0,
      techIncentive: 0,
      advancePaid: Number(newForm.advancePaid) || 0,
      totalBilled: 0,
      paidAmount: Number(newForm.advancePaid) || 0,
      invoiced: false,
      notes: '',
      timeline: [{ at: nowStamp(), text: `Device received (${newForm.source}). Intake receipt ${id} issued.` }],
    };
    updateState((prev) => ({
      ...prev,
      repairJobs: [job, ...prev.repairJobs],
      financeEntries: Number(newForm.advancePaid) > 0
        ? [{ id: genId('FIN'), date: nowDate(), type: 'Income', category: 'Repair Income', mode: 'Cash', amount: Number(newForm.advancePaid), branchId: job.branchId, ref: id, note: `Repair advance — ${job.customerName}` }, ...prev.financeEntries]
        : prev.financeEntries,
    }));
    setShowNew(false);
    setReceiptJob(job);
    setNewForm({ ...newForm, brand: '', model: '', imei: '', issue: '', condition: '', customerName: '', customerPhone: '', advancePaid: 0 });
    toast(`Repair job ${id} created.`, 'success');
  };

  const updateJobField = (jobId, patch, timelineNote) => {
    updateState((prev) => ({
      ...prev,
      repairJobs: prev.repairJobs.map((j) =>
        j.id === jobId
          ? {
              ...j,
              ...patch,
              timeline: timelineNote ? [...j.timeline, { at: nowStamp(), text: timelineNote }] : j.timeline,
            }
          : j
      ),
    }));
  };

  const updateDiagnosis = (jobId, field, value, isQC = false) => {
    updateState((prev) => ({
      ...prev,
      repairJobs: prev.repairJobs.map((j) => {
        if (j.id !== jobId) return j;
        const key = isQC ? 'qcChecklist' : 'diagnosis';
        return { ...j, [key]: { ...(j[key] || {}), [field]: value } };
      }),
    }));
  };

  // FIXED: Reconciles consumed parts separately from reserved-only parts so billing total matches!
  const computeEstimateTotal = (job, consumedOnly = false) => {
    const list = consumedOnly ? (job.allocatedParts || []).filter((p) => p.consumed) : (job.allocatedParts || []);
    const partsRev = list.reduce((s, p) => s + p.unitPrice * p.qty, 0);
    const sub = partsRev + (Number(job.estimate?.labour) || 0) + (Number(job.estimate?.diagnosisFee) || 0) - (Number(job.estimate?.discount) || 0);
    const enabledRates = new Set(state.taxRules.filter((tr) => tr.enabled).map((tr) => tr.rate));
    const tax = state.businessProfile.taxEnabled && enabledRates.has(job.estimate?.taxRate) ? Math.round((Math.max(0, sub) * (job.estimate?.taxRate || 0)) / 100) : 0;
    return { partsRev, sub: Math.max(0, sub), tax, total: Math.max(0, sub + tax) };
  };

  const handleBillSubmit = () => {
    if (!selectedJob) return;
    const isWaterDamage = selectedJob.diagnosis?.['Water damage'] === 'Fail';
    const est = computeEstimateTotal(selectedJob, true);
    const due = Math.max(0, est.total - (Number(selectedJob.paidAmount) || 0));
    invoiceRepairJob(selectedJob.id, {
      paymentMode: billForm.paymentMode,
      paidNow: billForm.paidNow === '' ? due : Number(billForm.paidNow),
      warrantyDays: isWaterDamage ? 0 : Number(billForm.warrantyDays) || 0,
      warrantyCovered: billForm.warrantyCovered,
    });
  };

  const getEmpName = (id) => state.employees.find((e) => e.id === id)?.name || 'Unassigned';

  // Kanban columns grouped cleanly for scannability
  const KANBAN_COLS = [
    { id: 'intake', title: 'Received & Diagnosis', stages: ['Received', 'Diagnosis'] },
    { id: 'approval', title: 'Estimate & Approval', stages: ['Estimate Created', 'Awaiting Customer Approval', 'Approved'] },
    { id: 'parts', title: 'Awaiting Parts / Hold', stages: ['Awaiting Parts', 'On Hold', 'Outsourced'] },
    { id: 'active', title: 'Under Repair & QC', stages: ['Under Repair', 'Quality Check'] },
    { id: 'done', title: 'Ready / Delivered', stages: ['Ready for Pickup', 'Delivered', 'Warranty Return'] },
  ];

  const renderWarrantyClaimAction = (w) => {
    updateState((prev) => ({
      ...prev,
      warranties: prev.warranties.map((x) =>
        x.id === w.id
          ? { ...x, status: 'Claim Under Review', claimHistory: [...(x.claimHistory || []), { date: nowDate(), issue: 'Repeat check requested', status: 'Received' }] }
          : x
      ),
    }));
    toast(`Warranty claim opened for ${w.id}.`, 'info');
  };

  return (
    <div>
      <PageHeader
        title="Repair Jobs, Diagnosis & Warranty"
        subtitle="Full intake-to-delivery lifecycle with checklists, estimate approvals, single-deduct spare parts & warranty claims."
        actions={
          can('repair_jobs', 'create') && (
            <Button size="sm" icon={Plus} onClick={() => setShowNew(true)}>
              New Repair Job
            </Button>
          )
        }
      />

      <div className="mb-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder="Search job #, customer, device, IMEI or issue..." className="flex-1 max-w-lg" />
        <div className="flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white p-1">
          <button type="button" onClick={() => setView('kanban')} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${view === 'kanban' ? 'bg-[#1458DD] text-white' : 'text-[#475569]'}`}><LayoutGrid className="h-3.5 w-3.5" /> Kanban</button>
          <button type="button" onClick={() => setView('table')} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${view === 'table' ? 'bg-[#1458DD] text-white' : 'text-[#475569]'}`}><List className="h-3.5 w-3.5" /> Table</button>
          <button type="button" onClick={() => setView('warranties')} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${view === 'warranties' ? 'bg-[#1458DD] text-white' : 'text-[#475569]'}`}><ShieldCheck className="h-3.5 w-3.5" /> Warranties ({state.warranties.length})</button>
        </div>
      </div>

      {view === 'kanban' && (
        <div className="flex gap-3.5 overflow-x-auto pb-3">
          {KANBAN_COLS.map((col) => {
            const colJobs = filteredJobs.filter((j) => col.stages.includes(j.status));
            return (
              <div key={col.id} className="min-w-[270px] w-[270px] shrink-0 rounded-xl bg-slate-100/80 border border-[#E2E8F0] p-2.5 flex flex-col">
                <div className="flex items-center justify-between px-1 mb-2.5">
                  <span className="text-xs font-bold text-[#172033]">{col.title}</span>
                  <span className="rounded-full bg-white border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-bold text-[#475569] tabular">{colJobs.length}</span>
                </div>
                <div className="space-y-2.5 flex-1">
                  {colJobs.map((j) => {
                    const overdue = j.promisedDate < todayStr() && !['Delivered', 'Cancelled', 'Unrepairable'].includes(j.status);
                    return (
                      <button
                        key={j.id}
                        type="button"
                        onClick={() => { setSelectedJobId(j.id); setJobTab('overview'); }}
                        className="w-full rounded-xl border border-[#E2E8F0] bg-white p-3 text-left shadow-sm hover:border-[#1458DD] hover:shadow-card transition"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#103FA3]">{j.id}</span>
                          {j.priority === 'High' && <Badge tone="red">High</Badge>}
                        </div>
                        <div className="text-xs font-bold text-[#172033] mt-1">{j.brand} {j.model}</div>
                        <div className="text-[11px] text-[#64748B] line-clamp-2 mt-0.5">{j.issue}</div>
                        <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px]">
                          <span className="font-semibold text-[#475569] truncate max-w-[115px]">{j.customerName}</span>
                          <span className={`font-bold tabular inline-flex items-center gap-0.5 ${overdue ? 'text-[#C93636]' : 'text-[#64748B]'}`}>
                            <Clock className="h-3 w-3" /> {j.promisedDate.slice(5)}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between">
                          <StatusPill status={j.status} />
                          <span className="text-[10px] text-[#94A3B8]">{j.source}</span>
                        </div>
                      </button>
                    );
                  })}
                  {colJobs.length === 0 && (
                    <div className="rounded-lg border border-dashed border-[#CBD5E1] py-6 text-center text-[11px] text-[#94A3B8]">No jobs</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view === 'table' && (
        <Card bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold">Job #</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Customer &amp; Device</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Technician</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Promised</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Status</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredJobs.map((j) => {
                  const overdue = j.promisedDate < todayStr() && !['Delivered', 'Cancelled'].includes(j.status);
                  return (
                    <tr key={j.id} className="hover:bg-[#EFF5FF]/40">
                      <td className="px-4 py-2.5 font-bold text-[#103FA3]">{j.id}<div className="text-[10px] font-normal text-[#64748B]">{j.source}</div></td>
                      <td className="px-4 py-2.5"><div className="font-semibold text-[#172033]">{j.brand} {j.model} — {j.customerName}</div><div className="text-[11px] text-[#64748B]">{j.issue}</div></td>
                      <td className="px-4 py-2.5 text-[#475569]">{getEmpName(j.assignedTechId)}</td>
                      <td className={`px-4 py-2.5 tabular font-semibold ${overdue ? 'text-[#C93636]' : 'text-[#475569]'}`}>{j.promisedDate}</td>
                      <td className="px-4 py-2.5"><StatusPill status={j.status} /></td>
                      <td className="px-4 py-2.5 text-right"><Button variant="soft" size="xs" onClick={() => { setSelectedJobId(j.id); setJobTab('overview'); }}>Open</Button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {view === 'warranties' && (
        <div className="grid sm:grid-cols-2 gap-3.5">
          {state.warranties.map((w) => (
            <Card key={w.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-[#172033]">{w.id} · {w.device}</div>
                  <div className="text-xs text-[#64748B] mt-0.5">{w.customerName} · Original Job: <strong>{w.jobId}</strong> · Inv: {w.invoiceId}</div>
                </div>
                <StatusPill status={w.status} />
              </div>
              <div className="mt-3 text-xs space-y-1 text-[#475569]">
                <div><strong>Covered:</strong> {w.covered}</div>
                <div><strong>Parts:</strong> {w.parts}</div>
                <div><strong>Validity:</strong> {w.startDate} to {w.endDate} ({w.durationDays} days)</div>
                <div><strong>Exclusions:</strong> {w.exclusions}</div>
              </div>
              <div className="mt-3 pt-3 border-t border-[#E2E8F0] flex justify-end">
                <Button variant="secondary" size="xs" onClick={() => renderWarrantyClaimAction(w)}>Log Warranty Claim</Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Repair Job Detail Modal */}
      <Modal
        open={!!selectedJob}
        onClose={() => setSelectedJobId(null)}
        title={selectedJob ? `${selectedJob.id} — ${selectedJob.brand} ${selectedJob.model}` : ''}
        subtitle={selectedJob ? `Customer: ${selectedJob.customerName} (${selectedJob.customerPhone}) · Source: ${selectedJob.source}` : ''}
        size="xl"
        footer={
          selectedJob && (
            <>
              <Button variant="secondary" size="sm" icon={Printer} onClick={() => setReceiptJob(selectedJob)}>Intake / Job Sheet</Button>
              <Button size="sm" onClick={() => setSelectedJobId(null)}>Done</Button>
            </>
          )
        }
      >
        {selectedJob && (
          <div>
            <Tabs
              className="mb-4"
              active={jobTab}
              onChange={setJobTab}
              tabs={[
                { id: 'overview', label: 'Overview & Timeline' },
                { id: 'diagnosis', label: 'Diagnosis & QC Checklist' },
                { id: 'estimate', label: 'Estimate & Approval', icon: FileText },
                { id: 'parts', label: 'Spare Parts', count: selectedJob.allocatedParts.length, icon: Cpu },
                { id: 'billing', label: 'Billing & Profit', icon: IndianRupee },
              ]}
            />

            {jobTab === 'overview' && (
              <div className="grid md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-3">
                  <div>
                    <label className="label-base">Job Status</label>
                    <select
                      className="input-base font-semibold"
                      value={selectedJob.status}
                      disabled={!can('repair_jobs', 'edit')}
                      onChange={(e) => updateJobField(selectedJob.id, { status: e.target.value }, `Status changed to ${e.target.value}`)}
                    >
                      {[...REPAIR_WORKFLOW_STAGES, ...REPAIR_EXCEPTION_STATES].map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label-base">Assigned Technician</label>
                    <select
                      className="input-base"
                      value={selectedJob.assignedTechId}
                      disabled={!can('repair_jobs', 'edit')}
                      onChange={(e) => updateJobField(selectedJob.id, { assignedTechId: e.target.value }, `Assigned technician: ${getEmpName(e.target.value)}`)}
                    >
                      {state.employees.filter((e) => !e.external).map((e) => <option key={e.id} value={e.id}>{e.name} ({e.designation})</option>)}
                    </select>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 border border-[#E2E8F0] space-y-1.5">
                    <div><strong>Reported Problem:</strong> {selectedJob.issue}</div>
                    <div><strong>Physical Condition:</strong> {selectedJob.condition}</div>
                    <div><strong>Accessories Received:</strong> {selectedJob.accessories}</div>
                    <div><strong>IMEI / Serial:</strong> <span className="font-mono">{selectedJob.imei || 'Not recorded'}</span></div>
                    <div><strong>Promised Date:</strong> {selectedJob.promisedDate}</div>
                  </div>
                </div>
                <div>
                  <div className="text-xs font-bold text-[#172033] mb-2">Repair Timeline</div>
                  <div className="space-y-2 max-h-64 overflow-y-auto border-l-2 border-[#DCE8FF] pl-3 ml-1">
                    {selectedJob.timeline.map((ev, i) => (
                      <div key={i} className="relative">
                        <span className="absolute -left-[17px] top-1 h-2.5 w-2.5 rounded-full bg-[#1458DD]" />
                        <div className="text-[10px] text-[#64748B] tabular">{ev.at}</div>
                        <div className="text-xs text-[#172033]">{ev.text}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {jobTab === 'diagnosis' && (
              <div className="space-y-4">
                {(() => {
                  const testedCount = DEFAULT_DIAGNOSIS_CHECKS.filter((c) => selectedJob.diagnosis?.[c] && selectedJob.diagnosis[c] !== 'Not Tested').length;
                  return testedCount < DEFAULT_DIAGNOSIS_CHECKS.length ? (
                    <div className="rounded-xl border border-[#F6DF98] bg-[#FFF3D1] px-3.5 py-2 text-xs text-[#8A5A00] flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span><strong>{testedCount} / {DEFAULT_DIAGNOSIS_CHECKS.length}</strong> checks recorded. Do not mark device “fully tested” while items remain <em>Not Tested</em>.</span>
                    </div>
                  ) : null;
                })()}
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {DEFAULT_DIAGNOSIS_CHECKS.map((chk) => {
                    const val = selectedJob.diagnosis?.[chk] || 'Not Tested';
                    return (
                      <div key={chk} className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs">
                        <span className="font-medium text-[#172033]">{chk}</span>
                        <select
                          className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold ${val === 'Pass' ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#16865B]' : val === 'Fail' ? 'bg-[#FEF2F2] border-[#FECACA] text-[#C93636]' : 'bg-white border-[#E2E8F0] text-[#475569]'}`}
                          value={val}
                          onChange={(e) => updateDiagnosis(selectedJob.id, chk, e.target.value)}
                        >
                          <option>Not Tested</option><option>Pass</option><option>Fail</option><option>Not Applicable</option>
                        </select>
                      </div>
                    );
                  })}
                </div>
                <div className="pt-3 border-t border-[#E2E8F0]">
                  <div className="text-xs font-bold text-[#172033] mb-2">Post-Repair Quality Check (QC)</div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {['Display', 'Touch', 'Battery', 'Charging', 'Speaker', 'Microphone', 'Cameras', 'Network'].map((qc) => {
                      const val = selectedJob.qcChecklist?.[qc] || 'Not Tested';
                      return (
                        <div key={qc} className="flex items-center justify-between gap-2 rounded-lg border border-[#DCE8FF] bg-[#EFF5FF]/40 px-3 py-1.5 text-xs">
                          <span className="font-medium text-[#172033]">{qc}</span>
                          <select className="rounded border border-[#E2E8F0] bg-white px-1 py-0.5 text-[11px] font-semibold" value={val} onChange={(e) => updateDiagnosis(selectedJob.id, qc, e.target.value, true)}>
                            <option>Not Tested</option><option>Pass</option><option>Fail</option><option>Not Applicable</option>
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {jobTab === 'estimate' && (() => {
              const est = computeEstimateTotal(selectedJob);
              return (
                <div className="space-y-4 text-xs">
                  <div className="flex items-center justify-between rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-2.5">
                    <span>Estimate <strong>v{selectedJob.estimate?.version || 1}</strong> · Status: <StatusPill status={selectedJob.estimate?.status || 'Pending'} /></span>
                    <div className="flex gap-2">
                      <Button size="xs" variant="success" onClick={() => updateJobField(selectedJob.id, { status: 'Approved', estimate: { ...selectedJob.estimate, version: (selectedJob.estimate?.version || 0) + 1, status: 'Approved' } }, 'Customer approved estimate (demo authorization).')}>Approve</Button>
                      <Button size="xs" variant="danger" onClick={() => updateJobField(selectedJob.id, { status: 'Rejected Estimate', estimate: { ...selectedJob.estimate, status: 'Rejected' } }, 'Estimate rejected by customer.')}>Reject</Button>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-4 gap-3">
                    <div><label className="label-base">Diagnosis Fee (₹)</label><input className="input-base tabular" type="number" value={selectedJob.estimate?.diagnosisFee || 0} onChange={(e) => updateJobField(selectedJob.id, { estimate: { ...selectedJob.estimate, diagnosisFee: Number(e.target.value) || 0 } })} /></div>
                    <div><label className="label-base">Labour Charges (₹)</label><input className="input-base tabular" type="number" value={selectedJob.estimate?.labour || 0} onChange={(e) => updateJobField(selectedJob.id, { estimate: { ...selectedJob.estimate, labour: Number(e.target.value) || 0 } })} /></div>
                    <div><label className="label-base">Discount (₹)</label><input className="input-base tabular" type="number" value={selectedJob.estimate?.discount || 0} onChange={(e) => updateJobField(selectedJob.id, { estimate: { ...selectedJob.estimate, discount: Number(e.target.value) || 0 } })} /></div>
                    <div><label className="label-base">Est. Duration</label><input className="input-base" value={selectedJob.estimate?.duration || ''} onChange={(e) => updateJobField(selectedJob.id, { estimate: { ...selectedJob.estimate, duration: e.target.value } })} /></div>
                  </div>
                  <div><label className="label-base">Warranty Terms (explicit, never auto-promised)</label><input className="input-base" value={selectedJob.estimate?.warrantyTerms || ''} onChange={(e) => updateJobField(selectedJob.id, { estimate: { ...selectedJob.estimate, warrantyTerms: e.target.value } })} placeholder="e.g. 90 days on display/touch; excludes crack/liquid" /></div>
                  <div className="rounded-xl bg-slate-50 border border-[#E2E8F0] p-3.5 text-right space-y-1 tabular">
                    <div>Parts: {formatINR(est.partsRev)} · Labour + Diag: {formatINR((selectedJob.estimate?.labour || 0) + (selectedJob.estimate?.diagnosisFee || 0))}</div>
                    {est.tax > 0 && <div>GST ({selectedJob.estimate?.taxRate}%): +{formatINR(est.tax)}</div>}
                    <div className="text-base font-extrabold text-[#103FA3]">Estimated Total: {formatINR(est.total)}</div>
                  </div>
                  <p className="text-[11px] text-[#64748B]">Note: WhatsApp / SMS estimate sharing is simulated in this frontend prototype.</p>
                </div>
              );
            })()}

            {jobTab === 'parts' && (
              <div className="space-y-4 text-xs">
                <div className="rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-3.5 py-2.5 text-[#103FA3]">
                  <strong>Single-Deduction Rule:</strong> <em>Consume</em> deducts spare part stock <strong>once</strong> immediately. Generating the repair invoice later will <strong>never</strong> deduct it a second time.
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <select className="input-base flex-1" value={selectedPartId} onChange={(e) => setSelectedPartId(e.target.value)}>
                    {state.spareParts.map((sp) => (
                      <option key={sp.id} value={sp.id}>{sp.name} — {sp.qty} left ({formatINR(sp.installPrice)})</option>
                    ))}
                  </select>
                  <Button variant="secondary" size="sm" onClick={() => reservePartOnJob(selectedJob.id, selectedPartId, 1)}>Reserve Only</Button>
                  <Button size="sm" onClick={() => consumePartOnJob(selectedJob.id, selectedPartId, 1)}>Consume &amp; Deduct Stock</Button>
                  <Button variant="soft" size="sm" onClick={() => navigate('master_catalog', {
                    deviceQuery: `${selectedJob.brand} ${selectedJob.model}`,
                  })}>
                    Master Catalogue
                  </Button>
                  <Button variant="soft" size="sm" onClick={() => navigate('wholesale', {
                    variantId: selectedJob.variantId || '',
                    compat: `${selectedJob.brand} ${selectedJob.model}`,
                    linkedRepairJobId: selectedJob.id,
                  })}>
                    Find Compatible Part
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => navigate('wholesale', {
                    openServices: true,
                    linkedRepairJobId: selectedJob.id,
                    deviceLabel: `${selectedJob.brand} ${selectedJob.model}${selectedJob.variantCode ? ` (${selectedJob.variantCode})` : ''} — Masked Ref #${selectedJob.id}`,
                  })}>
                    Outsource Service
                  </Button>
                </div>

                {(() => {
                  const linkedPOs = (state.b2bOrders || []).filter((o) => o.linkedRepairJobId === selectedJob.id);
                  const linkedSvcs = (state.serviceOrders || []).filter((s) => s.linkedRepairJobId === selectedJob.id);
                  if (!linkedPOs.length && !linkedSvcs.length) return null;
                  return (
                    <div className="rounded-xl border border-[#DCE8FF] bg-[#F8FAFD] p-3 space-y-1.5 text-[11px]">
                      <div className="font-extrabold text-[#103FA3]">Linked Marketplace Procurement &amp; Outsourced Services</div>
                      {linkedPOs.map((po) => (
                        <div key={po.id} className="flex flex-wrap items-center justify-between gap-2">
                          <span>Part Order <strong>{po.id}</strong> — {po.items.map((it) => `${it.qty}× ${it.title}`).join(', ')}</span>
                          <Badge tone={po.grnReceived ? 'green' : 'amber'}>{po.grnReceived ? 'GRN Received' : po.status}</Badge>
                        </div>
                      ))}
                      {linkedSvcs.map((sv) => (
                        <div key={sv.id} className="flex flex-wrap items-center justify-between gap-2">
                          <span>Outsourced Service <strong>{sv.id}</strong> — {sv.serviceTitle} ({formatINR(sv.quoteAmount || 0)})</span>
                          <Badge tone={sv.invoiced ? 'green' : 'blue'}>{sv.status.replace(/_/g, ' ')}</Badge>
                        </div>
                      ))}
                    </div>
                  );
                })()}

                <div className="rounded-xl border border-[#E2E8F0] overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                      <tr>
                        <th className="px-3 py-2 text-left">Part</th>
                        <th className="px-3 py-2 text-center">Qty</th>
                        {canViewPurchasePrice && <th className="px-3 py-2 text-right">Cost</th>}
                        <th className="px-3 py-2 text-right">Customer Price</th>
                        <th className="px-3 py-2 text-center">Inventory State</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedJob.allocatedParts.map((ap, i) => (
                        <tr key={i}>
                          <td className="px-3 py-2 font-semibold">{ap.name}</td>
                          <td className="px-3 py-2 text-center tabular">{ap.qty}</td>
                          {canViewPurchasePrice && <td className="px-3 py-2 text-right tabular">{formatINR(ap.unitCost * ap.qty)}</td>}
                          <td className="px-3 py-2 text-right tabular font-bold">{formatINR(ap.unitPrice * ap.qty)}</td>
                          <td className="px-3 py-2 text-center">
                            {ap.consumed ? (
                              <Badge tone="green"><CheckCircle2 className="h-3 w-3" /> Consumed {ap.billed ? '· Billed' : ''}</Badge>
                            ) : (
                              <Button size="xs" variant="soft" onClick={() => consumePartOnJob(selectedJob.id, ap.partId, ap.qty)}>Mark Consumed</Button>
                            )}
                          </td>
                        </tr>
                      ))}
                      {selectedJob.allocatedParts.length === 0 && (
                        <tr><td colSpan={5} className="px-3 py-6 text-center text-[#94A3B8]">No spare parts allocated to this job yet.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {jobTab === 'billing' && (() => {
              const est = computeEstimateTotal(selectedJob, true);
              const unconsumed = selectedJob.allocatedParts.filter((p) => !p.consumed).length;
              const isWater = selectedJob.diagnosis?.['Water damage'] === 'Fail';
              const partCost = selectedJob.allocatedParts.filter((p) => p.consumed).reduce((s, p) => s + p.unitCost * p.qty, 0);
              const grossMargin = est.sub - partCost - (selectedJob.outsourcedCost || 0) - (selectedJob.techIncentive || 0);
              const due = Math.max(0, (selectedJob.invoiced ? selectedJob.totalBilled : est.total) - (selectedJob.paidAmount || 0));
              return (
                <div className="space-y-4 text-xs">
                  {unconsumed > 0 && !selectedJob.invoiced && (
                    <div className="rounded-xl border border-[#F6DF98] bg-[#FFF3D1] px-3.5 py-2 text-[#8A5A00]">
                      <strong>{unconsumed} reserved part(s)</strong> are not yet consumed and are excluded from this bill. Consume them on the Spare Parts tab first if installed.
                    </div>
                  )}
                  {isWater && !selectedJob.invoiced && (
                    <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-[#991B1B]">
                      <strong>Water-damage policy:</strong> Warranty defaults to <strong>0 days</strong> unless explicitly overridden.
                    </div>
                  )}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-xl bg-slate-50 border border-[#E2E8F0] p-3"><div className="text-[#64748B]">Service Total</div><div className="text-lg font-bold tabular text-[#103FA3]">{formatINR(selectedJob.invoiced ? selectedJob.totalBilled : est.total)}</div></div>
                    <div className="rounded-xl bg-slate-50 border border-[#E2E8F0] p-3"><div className="text-[#64748B]">Already Paid</div><div className="text-lg font-bold tabular text-[#16865B]">{formatINR(selectedJob.paidAmount)}</div></div>
                    <div className="rounded-xl bg-slate-50 border border-[#E2E8F0] p-3"><div className="text-[#64748B]">Balance Due</div><div className="text-lg font-bold tabular text-[#C93636]">{formatINR(due)}</div></div>
                    {canViewMargins && <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-3"><div className="text-[#166534]">Est. Repair Margin</div><div className="text-lg font-bold tabular text-[#16865B]">{formatINR(grossMargin)}</div></div>}
                  </div>
                  {selectedJob.invoiced ? (
                    <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-[#166534] font-semibold">
                      Invoice <strong>{selectedJob.invoiceId}</strong> generated &amp; job marked Delivered. Consumed spare parts were billed without re-deducting inventory.
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[#E2E8F0] p-4 space-y-3">
                      <div className="grid sm:grid-cols-3 gap-3">
                        <div>
                          <label className="label-base">Payment Mode</label>
                          <select className="input-base" value={billForm.paymentMode} onChange={(e) => setBillForm({ ...billForm, paymentMode: e.target.value })}>
                            <option>UPI</option><option>Cash</option><option>Card</option><option>Bank Transfer</option><option>Credit</option>
                          </select>
                        </div>
                        <div><label className="label-base">Collect Now (₹)</label><input className="input-base tabular" type="number" placeholder={`Full (${due})`} value={billForm.paidNow} onChange={(e) => setBillForm({ ...billForm, paidNow: e.target.value })} /></div>
                        <div><label className="label-base">Warranty Days (0 = none)</label><input className="input-base tabular" type="number" min="0" value={billForm.warrantyDays} onChange={(e) => setBillForm({ ...billForm, warrantyDays: e.target.value })} /></div>
                      </div>
                      <Button icon={CheckCircle2} onClick={handleBillSubmit}>Generate Repair Invoice &amp; Mark Delivered</Button>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </Modal>

      {/* New Repair Job Intake Modal */}
      <Modal open={showNew} onClose={() => setShowNew(false)} title="New Repair Job Intake" size="lg">
        <form onSubmit={createJob} className="space-y-3">
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="label-base">Existing Customer</label>
              <select className="input-base" value={newForm.customerId} onChange={(e) => {
                const c = state.customers.find((x) => x.id === e.target.value);
                setNewForm({ ...newForm, customerId: e.target.value, customerName: c?.name || '', customerPhone: c?.phone || '' });
              }}>
                <option value="">— New / Walk-in —</option>
                {state.customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div><label className="label-base">Customer Name *</label><input className="input-base" required value={newForm.customerName} onChange={(e) => setNewForm({ ...newForm, customerName: e.target.value })} /></div>
            <div><label className="label-base">Phone</label><input className="input-base" value={newForm.customerPhone} onChange={(e) => setNewForm({ ...newForm, customerPhone: e.target.value })} /></div>
            <div><label className="label-base">Device Brand *</label><input className="input-base" required value={newForm.brand} onChange={(e) => setNewForm({ ...newForm, brand: e.target.value })} placeholder="e.g. Apple" /></div>
            <div><label className="label-base">Device Model *</label><input className="input-base" required value={newForm.model} onChange={(e) => setNewForm({ ...newForm, model: e.target.value })} placeholder="e.g. iPhone 15" /></div>
            <div><label className="label-base">IMEI / Serial (if applicable)</label><input className="input-base font-mono" value={newForm.imei} onChange={(e) => setNewForm({ ...newForm, imei: e.target.value })} /></div>
            <div>
              <label className="label-base">Service Source</label>
              <select className="input-base" value={newForm.source} onChange={(e) => setNewForm({ ...newForm, source: e.target.value })}>
                <option>Walk-in</option><option>Pickup</option><option>Doorstep</option><option>Cellio Lead</option>
              </select>
            </div>
            <div><label className="label-base">Expected Delivery</label><input className="input-base" type="date" value={newForm.promisedDate} onChange={(e) => setNewForm({ ...newForm, promisedDate: e.target.value })} /></div>
            <div>
              <label className="label-base">Priority</label>
              <select className="input-base" value={newForm.priority} onChange={(e) => setNewForm({ ...newForm, priority: e.target.value })}>
                <option>Normal</option><option>High</option><option>Low</option>
              </select>
            </div>
          </div>
          <div><label className="label-base">Reported Problem *</label><input className="input-base" required value={newForm.issue} onChange={(e) => setNewForm({ ...newForm, issue: e.target.value })} placeholder="Describe issue reported by customer" /></div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div><label className="label-base">Existing Scratches / Condition</label><input className="input-base" value={newForm.condition} onChange={(e) => setNewForm({ ...newForm, condition: e.target.value })} /></div>
            <div><label className="label-base">Accessories Received</label><input className="input-base" value={newForm.accessories} onChange={(e) => setNewForm({ ...newForm, accessories: e.target.value })} /></div>
            <div><label className="label-base">Advance Paid (₹)</label><input className="input-base tabular" type="number" min="0" value={newForm.advancePaid} onChange={(e) => setNewForm({ ...newForm, advancePaid: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setShowNew(false)}>Cancel</Button>
            <Button type="submit" icon={Wrench}>Create Job &amp; Print Intake Receipt</Button>
          </div>
        </form>
      </Modal>

      {/* Printable Intake / Job Sheet */}
      <PrintPreviewModal open={!!receiptJob} onClose={() => setReceiptJob(null)} title={receiptJob ? `Repair Intake Receipt — ${receiptJob.id}` : ''}>
        {receiptJob && (
          <div className="space-y-3 text-xs text-[#172033]">
            <div className="flex justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <div className="text-lg font-extrabold text-[#1458DD]">{state.businessProfile.name}</div>
                <div className="text-[#64748B]">{state.businessProfile.address} · {state.businessProfile.phone}</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-sm">{receiptJob.id}</div>
                <div className="text-[#64748B]">Intake: {receiptJob.createdAt}</div>
                <div className="font-semibold">Promised: {receiptJob.promisedDate}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-lg border border-[#E2E8F0]">
              <div><strong>Customer:</strong> {receiptJob.customerName}<br /><strong>Phone:</strong> {receiptJob.customerPhone}</div>
              <div><strong>Device:</strong> {receiptJob.brand} {receiptJob.model}<br /><strong>IMEI/Serial:</strong> {receiptJob.imei || 'N/A'}</div>
            </div>
            <div><strong>Reported Problem:</strong> {receiptJob.issue}</div>
            <div><strong>Physical Condition:</strong> {receiptJob.condition} · <strong>Accessories:</strong> {receiptJob.accessories}</div>
            <div><strong>Advance Received:</strong> {formatINR(receiptJob.advancePaid)}</div>
            <div className="pt-4 border-t border-dashed border-[#CBD5E1] text-[10px] text-[#64748B]">
              Demo Intake Receipt — Customers should back up personal data before repair authorization. Warranty applies only where explicitly documented on the final invoice.
            </div>
          </div>
        )}
      </PrintPreviewModal>
    </div>
  );
}
