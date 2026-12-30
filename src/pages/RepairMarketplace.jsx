import React, { useState, useEffect, useMemo } from 'react';
import {
  Wrench, Bell, CheckCircle2, XCircle, Clock, ShieldCheck, FileText,
  Printer, ShoppingBag, AlertTriangle, Award, DollarSign, ListChecks,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, Badge, Tabs, Modal, formatINR } from '../components/UI';
import {
  DEFAULT_REPAIR_RATE_CARDS,
  DEFAULT_TECHNICIANS,
  PART_QUALITY_GRADES,
  REPAIR_LIFECYCLE_STAGES,
  QC_CHECKLISTS_BY_REPAIR,
  sanitizeRepairOfferForTechnician,
  createRepairDispatchRequest,
  acceptRepairJobAtomically,
  advanceOrRotateRepairDispatch,
  createRevisedQuote,
  buildCellioCustomerRepairInvoiceHtml,
  buildTechnicianSubcontractInvoiceHtml,
} from '../utils/repairMarketplaceEngine';

const CONSUMER_REPAIR_BOOKINGS_KEY = 'cellio_repair_marketplace_bookings_v1';

export function RepairMarketplace() {
  const { state, navigate, toast, switchWorkspace } = useBusiness();
  const [tab, setTab] = useState('requests'); // requests | active | completed | ratecard | earnings | skills
  const [rateCards, setRateCards] = useState(DEFAULT_REPAIR_RATE_CARDS);
  const [activeTechId, setActiveTechId] = useState('TECH-01');
  const [jobs, setJobs] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CONSUMER_REPAIR_BOOKINGS_KEY) || '[]');
      if (Array.isArray(saved) && saved.length) return saved;
    } catch { /* ignore */ }
    return [
      {
        id: 'CLR-801',
        brand: 'Samsung',
        model: 'Galaxy S24',
        variant: '8GB / 256GB',
        repairType: 'Display replacement',
        partQuality: 'genuine_service_pack',
        rateCardId: 'RC-S24-DSP-GEN',
        serviceArea: 'Vapi',
        customerPrice: 4500,
        partCharge: 3600,
        labourCharge: 900,
        technicianPayout: 4000,
        eta: '2–3 days',
        partsWarrantyDays: 180,
        labourWarrantyDays: 90,
        customerName: 'Ananya Mehta',
        status: 'Request Received',
        assignedTechId: null,
        qcChecklist: {},
        timeline: [{ at: '2026-12-30 10:15', text: 'Booking received via Cellio Repair.' }],
      },
    ];
  });

  const [dispatch, setDispatch] = useState(() => createRepairDispatchRequest(
    {
      id: 'CLR-801',
      brand: 'Samsung',
      repairType: 'Display replacement',
      serviceArea: 'Vapi',
      partQuality: 'genuine_service_pack',
      rateCardId: 'RC-S24-DSP-GEN',
      partsWarrantyDays: 180,
    },
    DEFAULT_TECHNICIANS
  ));

  const [popupOpen, setPopupOpen] = useState(false);
  const [revisedModal, setRevisedModal] = useState(null);
  const [revAmt, setRevAmt] = useState('');
  const [revReason, setRevReason] = useState('');
  const [revEvidence, setRevEvidence] = useState('');
  const [invModal, setInvModal] = useState(null); // { job, kind: 'customer' | 'tech' }

  const activeTech = DEFAULT_TECHNICIANS.find((t) => t.id === activeTechId) || DEFAULT_TECHNICIANS[0];
  const isOwnerView = state.activeRole === 'owner' || state.activeRole === 'accountant';

  useEffect(() => {
    try { localStorage.setItem(CONSUMER_REPAIR_BOOKINGS_KEY, JSON.stringify(jobs)); } catch { /* ignore */ }
  }, [jobs]);

  const activeJobs = useMemo(() => jobs.filter((j) => j.assignedTechId === activeTechId && j.status !== 'Completed'), [jobs, activeTechId]);
  const completedJobs = useMemo(() => jobs.filter((j) => j.assignedTechId === activeTechId && j.status === 'Completed'), [jobs, activeTechId]);
  const totalEarnings = useMemo(() => completedJobs.reduce((s, j) => s + Number(j.technicianPayout || 0), 0), [completedJobs]);

  const handleAcceptRequest = (techId) => {
    const res = acceptRepairJobAtomically(dispatch, techId);
    if (!res.ok) {
      toast(res.error, 'error');
      return;
    }
    setDispatch(res.dispatch);
    setJobs((prev) => prev.map((j) => (j.id === dispatch.bookingId ? {
      ...j,
      assignedTechId: techId,
      status: 'Technician Assigned',
      timeline: [...(j.timeline || []), { at: new Date().toISOString().slice(0, 16).replace('T', ' '), text: `Atomically assigned to backend partner ${techId} (hidden from customer).` }],
    } : j)));
    setPopupOpen(false);
    setTab('active');
    toast(`Job ${dispatch.bookingId} assigned atomically! Fixed payout locked.`, 'success');
  };

  const handleDeclineRequest = (techId) => {
    setDispatch((d) => advanceOrRotateRepairDispatch(d, DEFAULT_TECHNICIANS, { declinedTechId: techId }));
    toast(`Declined by ${techId} — allocation updated.`, 'info');
  };

  const handleAdvanceStage = (jobId) => {
    setJobs((prev) => prev.map((j) => {
      if (j.id !== jobId) return j;
      if (j.pausedForApproval) {
        toast('Repair paused — awaiting customer approval for Revised Quote.', 'warning');
        return j;
      }
      const idx = REPAIR_LIFECYCLE_STAGES.indexOf(j.status);
      const nextStage = REPAIR_LIFECYCLE_STAGES[Math.min(REPAIR_LIFECYCLE_STAGES.length - 1, idx + 1)];
      return {
        ...j,
        status: nextStage,
        completedDate: nextStage === 'Completed' ? new Date().toISOString().slice(0, 10) : j.completedDate,
        timeline: [...(j.timeline || []), { at: new Date().toISOString().slice(0, 16).replace('T', ' '), text: `Stage moved to ${nextStage}` }],
      };
    }));
  };

  const handleToggleQc = (jobId, check) => {
    setJobs((prev) => prev.map((j) => (j.id === jobId ? {
      ...j,
      qcChecklist: { ...(j.qcChecklist || {}), [check]: !j.qcChecklist?.[check] },
    } : j)));
  };

  const handleSubmitRevisedQuote = () => {
    if (!revisedModal) return;
    const res = createRevisedQuote(revisedModal, { addedAmount: revAmt, reason: revReason, evidenceNote: revEvidence });
    if (!res.ok) return toast(res.error, 'error');
    setJobs((prev) => prev.map((j) => (j.id === revisedModal.id ? res.job : j)));
    setRevisedModal(null);
    setRevAmt('');
    setRevReason('');
    setRevEvidence('');
    toast('Repair paused — Revised Quote sent to customer through Cellio.', 'warning');
  };

  const handleSimulateCustomerApprove = (jobId, approved) => {
    setJobs((prev) => prev.map((j) => (j.id === jobId ? {
      ...j,
      pausedForApproval: false,
      revisedQuote: { ...j.revisedQuote, status: approved ? 'approved' : 'rejected' },
      timeline: [...(j.timeline || []), { at: new Date().toISOString().slice(0, 16).replace('T', ' '), text: `Customer ${approved ? 'APPROVED' : 'REJECTED'} Revised Quote via Cellio.` }],
    } : j)));
    toast(approved ? 'Customer approved additional work — resume repair.' : 'Revised quote rejected — follow return process.', approved ? 'success' : 'warning');
  };

  const sampleRc = rateCards.find((r) => r.id === 'RC-S24-DSP-GEN') || rateCards[0];
  const techOffer = sanitizeRepairOfferForTechnician(sampleRc);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Cellio Repair Marketplace (Partner Workspace)"
        badge={<Badge tone="blue">Cellio Principal Model</Badge>}
        subtitle="Backend technician fulfilment desk. Technicians see fixed payouts only — Cellio gross spread & customer contact stay strictly confidential."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={activeTechId}
              onChange={(e) => setActiveTechId(e.target.value)}
              className="h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs font-bold"
              title="Preview as partner technician"
            >
              {DEFAULT_TECHNICIANS.map((t) => <option key={t.id} value={t.id}>{t.id} · {t.internalName}</option>)}
            </select>
            <Button size="sm" icon={Bell} variant="amber" onClick={() => setPopupOpen(true)}>
              New Repair Opportunity
            </Button>
          </div>
        }
      />

      <div className="rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-2.5 text-xs text-[#103FA3] flex items-start gap-2">
        <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
        <span>
          <strong>Confidential Financial Separation:</strong> Partner technicians see <strong>Fixed Payout only</strong> (never customer price or Cellio spread). Customers see <strong>Cellio Repair</strong> only (zero technician name/phone/branding).
        </span>
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'requests', label: 'New Requests', count: dispatch.assignedTechId ? 0 : 1, icon: Bell },
          { id: 'active', label: 'Active Repairs', count: activeJobs.length, icon: Wrench },
          { id: 'completed', label: 'Completed & Invoices', count: completedJobs.length, icon: FileText },
          { id: 'ratecard', label: 'Rate Card', count: rateCards.length, icon: Award },
          { id: 'earnings', label: 'Earnings & Payouts', icon: DollarSign },
          { id: 'skills', label: 'Skills & Areas', icon: ListChecks },
        ]}
      />

      {tab === 'requests' && (
        <Card
          title={`Repair Allocation Queue — ${dispatch.bookingId}`}
          subtitle={`Stage: ${dispatch.stage} (${dispatch.elapsedSec}s elapsed) · Simultaneous 2-min broadcast → Fair rotation after 120s`}
          action={
            <div className="flex flex-wrap gap-1.5">
              <Button size="xs" variant="soft" icon={Clock} onClick={() => setDispatch((d) => advanceOrRotateRepairDispatch(d, DEFAULT_TECHNICIANS, { addSec: 125 }))}>
                +125s (Rotate)
              </Button>
              <Button size="xs" variant="secondary" onClick={() => setDispatch(createRepairDispatchRequest({
                id: 'CLR-801', brand: 'Samsung', repairType: 'Display replacement', serviceArea: 'Vapi',
                partQuality: 'genuine_service_pack', rateCardId: 'RC-S24-DSP-GEN', partsWarrantyDays: 180,
              }, DEFAULT_TECHNICIANS))}>
                Reset
              </Button>
            </div>
          }
        >
          <div className="space-y-3 text-xs">
            <div className="grid sm:grid-cols-3 gap-2.5">
              {DEFAULT_TECHNICIANS.map((t) => {
                const eligible = dispatch.eligibleIds.includes(t.id);
                const notified = dispatch.notifiedIds.includes(t.id);
                const assigned = dispatch.assignedTechId === t.id;
                const declined = dispatch.declinedIds.includes(t.id);
                return (
                  <div key={t.id} className={`rounded-xl border p-3 space-y-2 ${assigned ? 'border-2 border-[#16865B] bg-[#ECFDF5]' : notified ? 'border-[#1458DD] bg-[#EFF5FF]/50' : 'border-[#E2E8F0] bg-white opacity-75'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#172033]">{t.id}</span>
                      <Badge tone={assigned ? 'green' : declined ? 'red' : notified ? 'blue' : 'slate'}>
                        {assigned ? 'Assigned' : declined ? 'Declined' : notified ? 'Notified' : eligible ? 'Queued' : 'Ineligible'}
                      </Badge>
                    </div>
                    <div className="text-[11px] text-[#475569]">
                      Recent jobs: <strong>{t.recentJobsCount}</strong> · Load: {t.activeJobs}/{t.maxCapacity}<br/>
                      Fixed Payout: <strong className="text-[#103FA3]">{formatINR(techOffer.fixedPayout)}</strong>
                    </div>
                    {!dispatch.assignedTechId && notified && (
                      <div className="flex gap-1.5">
                        <Button size="xs" variant="success" icon={CheckCircle2} onClick={() => handleAcceptRequest(t.id)}>Accept</Button>
                        <Button size="xs" variant="danger" icon={XCircle} onClick={() => handleDeclineRequest(t.id)}>Reject</Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl bg-[#F8FAFD] border border-[#E2E8F0] p-3 space-y-1 text-[11px] text-[#475569]">
              {dispatch.history.map((h, i) => <div key={i}><strong>[{h.atSec}s] {h.event}:</strong> {h.detail}</div>)}
            </div>
          </div>
        </Card>
      )}

      {tab === 'active' && (
        <div className="space-y-3">
          {activeJobs.length === 0 ? (
            <Card><div className="py-6 text-center text-xs text-[#64748B]">No active jobs assigned to {activeTech.id}. Accept a request from <strong>New Requests</strong> first.</div></Card>
          ) : activeJobs.map((j) => {
            const qLabel = PART_QUALITY_GRADES.find((q) => q.id === j.partQuality)?.label || j.partQuality;
            const checks = QC_CHECKLISTS_BY_REPAIR[j.repairType] || ['Functional test', 'Visual finish check'];
            const nextIdx = REPAIR_LIFECYCLE_STAGES.indexOf(j.status) + 1;
            const nextStage = REPAIR_LIFECYCLE_STAGES[nextIdx];
            return (
              <Card key={j.id}>
                <div className="space-y-3 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-extrabold text-[#103FA3]">{j.id}</span>
                        <Badge tone="blue">{j.status}</Badge>
                        {j.pausedForApproval && <Badge tone="amber">Paused: Revised Quote</Badge>}
                      </div>
                      <h3 className="text-sm font-bold text-[#172033] mt-1">{j.brand} {j.model} — {j.repairType}</h3>
                      <div className="text-[#475569]">Part Grade: <strong>{qLabel}</strong> · ETA: {j.eta} · Warranty: Parts {j.partsWarrantyDays}d / Labour {j.labourWarrantyDays}d</div>
                    </div>
                    <div className="text-right tabular">
                      <div className="text-[10px] font-bold text-[#64748B] uppercase">Your Fixed Payout</div>
                      <div className="text-xl font-extrabold text-[#16865B]">{formatINR(j.technicianPayout)}</div>
                    </div>
                  </div>

                  {/* Additional Damage Revised Quote Alert */}
                  {j.revisedQuote && (
                    <div className="rounded-xl border border-[#F6DF98] bg-[#FFF3D1] p-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <strong>Revised Quote ({j.revisedQuote.status.replace(/_/g, ' ')}):</strong> +{formatINR(j.revisedQuote.addedAmount)} — {j.revisedQuote.reason}
                      </div>
                      {j.revisedQuote.status === 'pending_customer_approval' && (
                        <div className="flex gap-1.5">
                          <Button size="xs" variant="success" onClick={() => handleSimulateCustomerApprove(j.id, true)}>Sim: Customer Approve</Button>
                          <Button size="xs" variant="danger" onClick={() => handleSimulateCustomerApprove(j.id, false)}>Sim: Reject</Button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Repair-specific QC Checklist */}
                  <div className="rounded-xl bg-[#F8FAFD] border border-[#E2E8F0] p-3">
                    <div className="font-bold text-[#172033] mb-1.5">Quality Control Checklist ({j.repairType})</div>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                      {checks.map((ch) => (
                        <label key={ch} className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" checked={Boolean(j.qcChecklist?.[ch])} onChange={() => handleToggleQc(j.id, ch)} className="accent-[#16865B]" />
                          <span>{ch}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#F1F5F9]">
                    {nextStage && (
                      <Button size="xs" icon={CheckCircle2} disabled={j.pausedForApproval} onClick={() => handleAdvanceStage(j.id)}>
                        Move to: {nextStage}
                      </Button>
                    )}
                    <Button size="xs" variant="amber" icon={AlertTriangle} onClick={() => setRevisedModal(j)}>
                      Additional Damage / Revised Quote
                    </Button>
                    <Button size="xs" variant="secondary" icon={ShoppingBag} onClick={() => { switchWorkspace('marketplace'); navigate('wholesale'); }}>
                      Source Part on Cellio B2B
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {tab === 'completed' && (
        <div className="space-y-3">
          {completedJobs.length === 0 ? (
            <Card><div className="py-6 text-center text-xs text-[#64748B]">Complete an active job to auto-generate separate Cellio Customer &amp; Partner Subcontract invoices.</div></Card>
          ) : completedJobs.map((j) => (
            <Card key={j.id}>
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-extrabold text-[#103FA3] font-mono">{j.id} · Completed {j.completedDate}</div>
                  <div className="font-bold text-sm text-[#172033]">{j.brand} {j.model} — {j.repairType}</div>
                  <div className="text-[#16865B] font-semibold">Separate Parts ({j.partsWarrantyDays}d) &amp; Labour ({j.labourWarrantyDays}d) Warranty Active</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {isOwnerView && (
                    <Button size="xs" icon={Printer} onClick={() => setInvModal({ job: j, kind: 'customer' })}>
                      Cellio Customer A4 Invoice
                    </Button>
                  )}
                  <Button size="xs" variant="secondary" icon={FileText} onClick={() => setInvModal({ job: j, kind: 'tech' })}>
                    Partner Invoice ({formatINR(j.technicianPayout)})
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'ratecard' && (
        <Card title="Approved Repair Rate Cards" subtitle="Technicians must accept agreed fixed payouts before becoming eligible for dispatch." bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs min-w-[760px]">
              <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 text-left">Device &amp; Repair</th>
                  <th className="px-4 py-2.5 text-left">Part Quality</th>
                  <th className="px-4 py-2.5 text-right">Fixed Payout</th>
                  {isOwnerView && <th className="px-4 py-2.5 text-right">Admin Only: Cust Price</th>}
                  <th className="px-4 py-2.5 text-left">ETA / Warranty</th>
                  <th className="px-4 py-2.5 text-left">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular">
                {rateCards.map((rc) => {
                  const q = PART_QUALITY_GRADES.find((x) => x.id === rc.partQuality);
                  return (
                    <tr key={rc.id}>
                      <td className="px-4 py-3"><div className="font-bold">{rc.brand} {rc.model}</div><div className="text-[11px] text-[#64748B]">{rc.repairType}</div></td>
                      <td className="px-4 py-3"><Badge tone="slate">{q?.badge || rc.partQuality}</Badge></td>
                      <td className="px-4 py-3 text-right font-extrabold text-[#16865B]">{formatINR(rc.technicianPayout)}</td>
                      {isOwnerView && <td className="px-4 py-3 text-right text-[#64748B]">{formatINR(rc.customerPrice)}</td>}
                      <td className="px-4 py-3">{rc.eta} · P:{rc.partsWarrantyDays}d / L:{rc.labourWarrantyDays}d</td>
                      <td className="px-4 py-3"><Badge tone="green">{rc.status}</Badge></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'earnings' && (
        <div className="grid sm:grid-cols-3 gap-3 text-xs">
          <Card><div className="text-[#64748B]">Completed Repairs</div><div className="text-2xl font-extrabold">{completedJobs.length}</div></Card>
          <Card><div className="text-[#64748B]">Partner Fixed Payouts Earned</div><div className="text-2xl font-extrabold text-[#16865B] tabular">{formatINR(totalEarnings)}</div></Card>
          <Card><div className="text-[#64748B]">B2B Part Invoices</div><div className="text-sm font-semibold text-[#475569] mt-1">Tracked separately under Orders &amp; Purchases</div></Card>
        </div>
      )}

      {tab === 'skills' && (
        <Card title={`Skills & Service Areas — ${activeTech.internalName}`}>
          <div className="space-y-3 text-xs">
            <div><strong>Repair Skills:</strong> <div className="flex flex-wrap gap-1.5 mt-1">{activeTech.skills.map((s) => <Badge key={s} tone="blue">{s}</Badge>)}</div></div>
            <div><strong>Device Specializations:</strong> <div className="flex flex-wrap gap-1.5 mt-1">{activeTech.deviceSpecializations.map((s) => <Badge key={s} tone="slate">{s}</Badge>)}</div></div>
            <div><strong>Service Areas:</strong> <div className="flex flex-wrap gap-1.5 mt-1">{activeTech.serviceAreas.map((s) => <Badge key={s} tone="green">{s}</Badge>)}</div></div>
          </div>
        </Card>
      )}

      {/* New Repair Opportunity Popup (STRICT: Fixed Payout ONLY — Zero Customer Price / Spread!) */}
      <Modal open={popupOpen} onClose={() => setPopupOpen(false)} title="New Repair Opportunity (2-Min Window)" size="sm">
        <div className="space-y-3 text-xs">
          <div className="rounded-xl bg-[#15243B] text-white p-4 space-y-1">
            <div className="text-[10px] uppercase text-[#FFB800] font-bold">Simultaneous Broadcast</div>
            <div className="text-base font-extrabold">{techOffer.brand} {techOffer.model}</div>
            <div className="text-slate-200">{techOffer.repairType} · {techOffer.partQualityLabel}</div>
          </div>
          <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-3.5 text-center">
            <div className="text-[10px] uppercase font-bold text-[#166534]">Your Fixed Payout</div>
            <div className="text-2xl font-extrabold text-[#16865B] tabular">{formatINR(techOffer.fixedPayout)}</div>
          </div>
          <div className="space-y-1 text-[#475569]">
            <div>Estimated Completion: <strong>{techOffer.eta}</strong></div>
            <div>Part Availability: <strong>{techOffer.partAvailability}</strong></div>
            <div>Warranty Required: Parts {techOffer.partsWarrantyDays}d / Labour {techOffer.labourWarrantyDays}d</div>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <Button variant="danger" icon={XCircle} onClick={() => { handleDeclineRequest(activeTechId); setPopupOpen(false); }}>Reject Job</Button>
            <Button variant="success" icon={CheckCircle2} onClick={() => handleAcceptRequest(activeTechId)}>Accept Job</Button>
          </div>
        </div>
      </Modal>

      {/* Revised Quote Modal */}
      <Modal open={Boolean(revisedModal)} onClose={() => setRevisedModal(null)} title="Pause Repair & Send Revised Quote" size="sm">
        <div className="space-y-3 text-xs">
          <div><label className="label-base">Additional Cost (₹) *</label><input type="number" className="input-base tabular" value={revAmt} onChange={(e) => setRevAmt(e.target.value)} /></div>
          <div><label className="label-base">Reason (Additional Damage Found) *</label><textarea className="input-base h-16" value={revReason} onChange={(e) => setRevReason(e.target.value)} placeholder="e.g. Corroded charging sub-board discovered after opening" /></div>
          <div><label className="label-base">Evidence Photo / Note</label><input className="input-base" value={revEvidence} onChange={(e) => setRevEvidence(e.target.value)} placeholder="Uploaded internal bench photo ref" /></div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRevisedModal(null)}>Cancel</Button>
            <Button onClick={handleSubmitRevisedQuote}>Send for Customer Approval</Button>
          </div>
        </div>
      </Modal>

      {/* Invoice Viewer (Cellio Customer A4 vs Partner Subcontract A4) */}
      <Modal open={Boolean(invModal)} onClose={() => setInvModal(null)} title={invModal?.kind === 'customer' ? 'Cellio Customer Repair Invoice (A4)' : 'Technician Subcontract Invoice to Cellio'} size="lg">
        {invModal && (
          <iframe
            title="Repair Invoice"
            srcDoc={invModal.kind === 'customer'
              ? buildCellioCustomerRepairInvoiceHtml(invModal.job)
              : buildTechnicianSubcontractInvoiceHtml(invModal.job, activeTech)}
            className="w-full h-[65vh] min-h-[420px] rounded-xl border border-[#CBD5E1] bg-white"
          />
        )}
      </Modal>
    </div>
  );
}
