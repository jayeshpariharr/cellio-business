import React, { useState } from 'react';
import { ShieldCheck, Phone, Wrench, Calendar, Check, X } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, Badge, StatusPill, Modal } from '../components/UI';

const AVAILABILITY_OPTIONS = ['Available', 'Busy', 'Closed', 'On Leave', 'Accepting Appointments Only'];

export function RepairLeads() {
  const { state, updateState, convertLeadToJob, navigate, toast } = useBusiness();
  const [estimateLead, setEstimateLead] = useState(null);
  const [estPrice, setEstPrice] = useState('');

  const updateLead = (id, patch, msg) => {
    updateState((prev) => ({
      ...prev,
      repairLeads: prev.repairLeads.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
    if (msg) toast(msg, 'success');
  };

  const handleSendEstimate = () => {
    if (!estimateLead || !estPrice.trim()) return;
    updateLead(estimateLead.id, { status: 'Estimate Sent', estimatedPrice: estPrice }, 'Estimated price sent via Cellio private chat (demo).');
    setEstimateLead(null);
    setEstPrice('');
  };

  return (
    <div>
      <PageHeader
        title="Cellio Repair Leads & Appointments"
        subtitle="Respond to customer repair requests with private calling, anti-bypass protection & one-click job conversion."
        actions={
          <div className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs">
            <span className="font-semibold text-[#64748B]">Availability:</span>
            <select
              value={state.businessProfile.technicianAvailability}
              onChange={(e) => {
                updateState((p) => ({ ...p, businessProfile: { ...p.businessProfile, technicianAvailability: e.target.value } }));
                toast(`Technician availability set to ${e.target.value}.`, 'info');
              }}
              className="font-bold text-[#103FA3] bg-transparent focus:outline-none"
            >
              {AVAILABILITY_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
        }
      />

      <div className="mb-4 rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-2.5 text-xs text-[#103FA3] flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span><strong>Contact Protection &amp; Anti-Bypass:</strong> Customer phone numbers stay masked until you accept the request and authorized contact conditions are met.</span>
      </div>

      <div className="space-y-3">
        {state.repairLeads.map((l) => (
          <Card key={l.id}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-[#103FA3]">{l.id}</span>
                  <span className="text-sm font-bold text-[#172033]">{l.device}</span>
                  <Badge tone="blue">{l.serviceType}</Badge>
                  <StatusPill status={l.status} />
                </div>
                <p className="text-xs text-[#475569]"><strong>Issue:</strong> {l.issue}</p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#64748B]">
                  <span>{l.approxArea}</span>
                  <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" /> Preferred: <strong>{l.preferredAppt}</strong></span>
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    <span className="font-mono">{l.maskedPhone}</span>
                    {!l.contactUnlocked && <Badge tone="amber">Protected</Badge>}
                  </span>
                  {l.estimatedPrice && <span>Est: <strong className="text-[#103FA3]">{l.estimatedPrice}</strong></span>}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                {l.status === 'New' && (
                  <>
                    <Button size="xs" variant="success" icon={Check} onClick={() => updateLead(l.id, { status: 'Accepted', contactUnlocked: true }, 'Lead accepted — authorized relay contact unlocked (demo).')}>Accept</Button>
                    <Button size="xs" variant="soft" onClick={() => { setEstimateLead(l); setEstPrice(''); }}>Send Estimate</Button>
                    <Button size="xs" variant="danger" icon={X} onClick={() => updateLead(l.id, { status: 'Rejected' }, 'Request rejected.')}>Reject</Button>
                  </>
                )}
                {l.status === 'Estimate Sent' && (
                  <Button size="xs" variant="success" onClick={() => updateLead(l.id, { status: 'Accepted', contactUnlocked: true }, 'Marked accepted.')}>Mark Accepted</Button>
                )}
                {l.status === 'Accepted' && !l.linkedJobId && (
                  <>
                    <Button size="xs" icon={Wrench} onClick={() => convertLeadToJob(l.id)}>Convert to Repair Job</Button>
                    <Button size="xs" variant="secondary" onClick={() => updateLead(l.id, { status: 'No-show' }, 'Marked no-show.')}>No-show</Button>
                  </>
                )}
                {l.linkedJobId && (
                  <Button size="xs" variant="soft" onClick={() => navigate('repair_jobs')}>Open {l.linkedJobId} →</Button>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={!!estimateLead} onClose={() => setEstimateLead(null)} title={estimateLead ? `Send Estimated Price — ${estimateLead.device}` : ''} size="sm">
        <div className="space-y-3 text-xs">
          <p className="text-[#64748B]">Issue: {estimateLead?.issue}</p>
          <div><label className="label-base">Estimated Price Range</label><input className="input-base" value={estPrice} onChange={(e) => setEstPrice(e.target.value)} placeholder="e.g. ₹1,200 – ₹1,600" /></div>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setEstimateLead(null)}>Cancel</Button><Button onClick={handleSendEstimate}>Send Estimate</Button></div>
        </div>
      </Modal>
    </div>
  );
}
