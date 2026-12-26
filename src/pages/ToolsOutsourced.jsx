import React, { useState } from 'react';
import { Plus, Hammer, ArrowUpRight, ShieldAlert } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, Badge, StatusPill, Tabs, Modal, formatINR } from '../components/UI';

export function ToolsOutsourced() {
  const { state, updateState, can, toast, genId, nowDate } = useBusiness();
  const [tab, setTab] = useState('tools'); // tools | outsourced
  const [showTool, setShowTool] = useState(false);
  const [showOut, setShowOut] = useState(false);
  const [toolForm, setToolForm] = useState({ name: '', category: 'Soldering Station', cost: '', assignedTo: '', condition: 'Good', maintenanceDue: '' });
  const [outForm, setOutForm] = useState({ jobId: '', deviceLabel: '', partnerName: '', workRequested: '', partnerCharge: '', transportCost: 0, customerCharge: '', expectedReturn: '' });

  const addTool = (e) => {
    e.preventDefault();
    updateState((prev) => ({
      ...prev,
      tools: [{ id: genId('t'), ...toolForm, cost: Number(toolForm.cost) || 0, purchaseDate: nowDate(), calibration: 'Pending check', branchId: 'b1' }, ...prev.tools],
    }));
    setShowTool(false);
    setToolForm({ name: '', category: 'Soldering Station', cost: '', assignedTo: '', condition: 'Good', maintenanceDue: '' });
    toast('Workshop tool logged separately from saleable spare parts.', 'success');
  };

  const addOutsourced = (e) => {
    e.preventDefault();
    updateState((prev) => ({
      ...prev,
      outsourcedRepairs: [{
        id: genId('OUT'), ...outForm, handoverDate: nowDate(),
        partnerCharge: Number(outForm.partnerCharge) || 0,
        transportCost: Number(outForm.transportCost) || 0,
        customerCharge: Number(outForm.customerCharge) || 0,
        status: 'With Partner', returnCondition: 'Pending', paymentStatus: 'Unpaid',
      }, ...prev.outsourcedRepairs],
    }));
    setShowOut(false);
    toast('Outsourced repair logged (customer personal details kept private).', 'success');
  };

  return (
    <div>
      <PageHeader
        title="Tools, Equipment & Outsourced Repairs"
        subtitle="Manage workshop assets separately from spare parts inventory, and track external partner repair custody."
        actions={
          can('tools', 'create') && (
            tab === 'tools'
              ? <Button size="sm" icon={Plus} onClick={() => setShowTool(true)}>Add Tool / Asset</Button>
              : <Button size="sm" icon={Plus} onClick={() => setShowOut(true)}>Log Outsourced Job</Button>
          )
        }
      />

      <Tabs
        className="mb-4"
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'tools', label: 'Workshop Tools & Assets', count: state.tools.length, icon: Hammer },
          { id: 'outsourced', label: 'Outsourced Repairs', count: state.outsourcedRepairs.length, icon: ArrowUpRight },
        ]}
      />

      {tab === 'tools' ? (
        <Card bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold">Tool / Equipment</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Assigned Technician</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Calibration / Maint.</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Asset Cost</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Condition</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.tools.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-3"><div className="font-bold text-[#172033]">{t.name}</div><Badge tone="slate">{t.category}</Badge></td>
                    <td className="px-4 py-3 text-[#475569]">{t.assignedTo || 'Workshop Shared'}</td>
                    <td className="px-4 py-3 text-[#475569]"><div>{t.calibration}</div><div className="text-[10px] text-[#64748B]">Due: {t.maintenanceDue || '—'}</div></td>
                    <td className="px-4 py-3 text-right font-semibold tabular">{formatINR(t.cost)}</td>
                    <td className="px-4 py-3"><StatusPill status={t.condition} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          <div className="rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-2.5 text-xs text-[#103FA3] flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span><strong>Customer Privacy:</strong> External repair partners receive only the internal job reference &amp; device issue — never customer phone numbers or addresses.</span>
          </div>
          <div className="grid md:grid-cols-2 gap-3.5">
            {state.outsourcedRepairs.map((o) => (
              <Card key={o.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#172033]">{o.deviceLabel}</div>
                    <div className="text-xs text-[#64748B] mt-0.5">{o.id} · Partner: <strong>{o.partnerName}</strong></div>
                  </div>
                  <StatusPill status={o.status} />
                </div>
                <p className="mt-2 text-xs text-[#475569]">{o.workRequested}</p>
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs bg-slate-50 p-2.5 rounded-lg border border-[#E2E8F0] tabular">
                  <div><span className="text-[#64748B] block text-[10px]">Partner + Ship</span><strong>{formatINR(o.partnerCharge + o.transportCost)}</strong></div>
                  <div><span className="text-[#64748B] block text-[10px]">Customer Charge</span><strong className="text-[#103FA3]">{formatINR(o.customerCharge)}</strong></div>
                  <div><span className="text-[#64748B] block text-[10px]">Payment</span><StatusPill status={o.paymentStatus} /></div>
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px] text-[#64748B]">
                  <span>Out: {o.handoverDate} · Return: {o.expectedReturn}</span>
                  {o.status === 'With Partner' && (
                    <Button size="xs" variant="soft" onClick={() => {
                      updateState((prev) => ({
                        ...prev,
                        outsourcedRepairs: prev.outsourcedRepairs.map((x) => (x.id === o.id ? { ...x, status: 'Returned & Tested', returnCondition: 'Inspected OK' } : x)),
                      }));
                      toast(`${o.id} marked Returned & Tested.`, 'success');
                    }}>Mark Returned</Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      <Modal open={showTool} onClose={() => setShowTool(false)} title="Add Workshop Tool / Equipment" size="sm">
        <form onSubmit={addTool} className="space-y-3">
          <div><label className="label-base">Tool Name *</label><input className="input-base" required value={toolForm.name} onChange={(e) => setToolForm({ ...toolForm, name: e.target.value })} /></div>
          <div><label className="label-base">Category</label><select className="input-base" value={toolForm.category} onChange={(e) => setToolForm({ ...toolForm, category: e.target.value })}><option>Soldering Station</option><option>Hot Air Station</option><option>Microscope</option><option>Multimeter</option><option>Power Supply</option><option>Testing Equipment</option><option>Repair Tools</option></select></div>
          <div><label className="label-base">Purchase Cost (₹)</label><input className="input-base tabular" type="number" value={toolForm.cost} onChange={(e) => setToolForm({ ...toolForm, cost: e.target.value })} /></div>
          <div><label className="label-base">Assigned Technician</label><input className="input-base" value={toolForm.assignedTo} onChange={(e) => setToolForm({ ...toolForm, assignedTo: e.target.value })} /></div>
          <div><label className="label-base">Next Maintenance Due</label><input className="input-base" type="date" value={toolForm.maintenanceDue} onChange={(e) => setToolForm({ ...toolForm, maintenanceDue: e.target.value })} /></div>
          <div className="flex justify-end gap-2"><Button variant="secondary" type="button" onClick={() => setShowTool(false)}>Cancel</Button><Button type="submit">Save Asset</Button></div>
        </form>
      </Modal>

      <Modal open={showOut} onClose={() => setShowOut(false)} title="Send Repair to External Partner" size="md">
        <form onSubmit={addOutsourced} className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div><label className="label-base">Internal Ref (no customer PII) *</label><input className="input-base" required value={outForm.deviceLabel} onChange={(e) => setOutForm({ ...outForm, deviceLabel: e.target.value })} placeholder="e.g. iPhone 13 Pro (Ref #1049)" /></div>
            <div><label className="label-base">External Partner *</label><input className="input-base" required value={outForm.partnerName} onChange={(e) => setOutForm({ ...outForm, partnerName: e.target.value })} placeholder="e.g. MicroBoard Lab Surat" /></div>
          </div>
          <div><label className="label-base">Work Requested *</label><input className="input-base" required value={outForm.workRequested} onChange={(e) => setOutForm({ ...outForm, workRequested: e.target.value })} /></div>
          <div className="grid grid-cols-3 gap-3">
            <div><label className="label-base">Partner Charge (₹)</label><input className="input-base tabular" type="number" value={outForm.partnerCharge} onChange={(e) => setOutForm({ ...outForm, partnerCharge: e.target.value })} /></div>
            <div><label className="label-base">Transport (₹)</label><input className="input-base tabular" type="number" value={outForm.transportCost} onChange={(e) => setOutForm({ ...outForm, transportCost: e.target.value })} /></div>
            <div><label className="label-base">Customer Charge (₹)</label><input className="input-base tabular" type="number" value={outForm.customerCharge} onChange={(e) => setOutForm({ ...outForm, customerCharge: e.target.value })} /></div>
          </div>
          <div><label className="label-base">Expected Return Date</label><input className="input-base" type="date" value={outForm.expectedReturn} onChange={(e) => setOutForm({ ...outForm, expectedReturn: e.target.value })} /></div>
          <div className="flex justify-end gap-2"><Button variant="secondary" type="button" onClick={() => setShowOut(false)}>Cancel</Button><Button type="submit">Log Handover</Button></div>
        </form>
      </Modal>
    </div>
  );
}
