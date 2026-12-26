import React, { useState } from 'react';
import { Plus, UserCheck, CalendarCheck, Wallet, Printer, ShieldAlert } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import {
  PageHeader, Card, Button, Badge, StatusPill, Tabs, Modal, PrintPreviewModal, formatINR,
} from '../components/UI';
import { ROLES } from '../constants/config';

const todayStr = () => new Date().toISOString().slice(0, 10);

export function StaffAttendance() {
  const { state, updateState, can, canViewPayroll, toast, genId } = useBusiness();
  const [tab, setTab] = useState('employees'); // employees | attendance | payroll
  const [showAdd, setShowAdd] = useState(false);
  const [slipEmp, setSlipEmp] = useState(null);
  const [form, setForm] = useState({ name: '', designation: 'Sales Executive', department: 'Retail', role: 'sales_exec', salary: 16000, phone: '', external: false, assignedBrand: '' });

  const markAttendance = (empId, status) => {
    const today = todayStr();
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    updateState((prev) => {
      const existing = prev.attendance.find((a) => a.empId === empId && a.date === today);
      if (existing) {
        return {
          ...prev,
          attendance: prev.attendance.map((a) => (a === existing ? { ...a, status, checkOut: status === 'Checked Out' ? nowTime : a.checkOut } : a)),
        };
      }
      return {
        ...prev,
        attendance: [{ id: genId('att'), empId, date: today, status, checkIn: status === 'Present' ? nowTime : '', checkOut: '', overtimeHrs: 0, note: '' }, ...prev.attendance],
      };
    });
    toast(`Attendance updated: ${status} (no GPS/biometric tracking required).`, 'success');
  };

  const handleAddEmployee = (e) => {
    e.preventDefault();
    updateState((prev) => ({
      ...prev,
      employees: [
        {
          id: genId('e'), ...form, salary: Number(form.salary) || 0,
          branchId: prev.branches[0]?.id || 'b1', status: 'Active', joiningDate: todayStr(),
          salesTarget: 0, repairTarget: 0, incentiveEarned: 0, advance: 0,
        },
        ...prev.employees,
      ],
    }));
    setShowAdd(false);
    toast('Employee added.', 'success');
  };

  const calcNetSalary = (e) => Math.max(0, (Number(e.salary) || 0) + (Number(e.incentiveEarned) || 0) - (Number(e.advance) || 0));

  return (
    <div>
      <PageHeader
        title="Staff, Attendance & Payroll"
        subtitle="Manage retail, repair, admin staff & external brand promoters. No continuous GPS or biometric collection."
        actions={can('staff', 'create') && <Button size="sm" icon={Plus} onClick={() => setShowAdd(true)}>Add Staff Member</Button>}
      />

      <Tabs
        className="mb-4"
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'employees', label: 'Team Directory', count: state.employees.length, icon: UserCheck },
          { id: 'attendance', label: "Today's Attendance", icon: CalendarCheck },
          ...(canViewPayroll ? [{ id: 'payroll', label: 'Payroll & Salary Slips', icon: Wallet }] : []),
        ]}
      />

      {tab === 'employees' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {state.employees.map((e) => (
            <Card key={e.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-[#172033]">{e.name}</div>
                  <div className="text-xs text-[#64748B]">{e.designation} · {e.department}</div>
                </div>
                <Badge tone={e.external ? 'amber' : 'blue'}>{e.external ? 'External Promoter' : e.role.replace(/_/g, ' ')}</Badge>
              </div>
              <div className="mt-3 text-xs space-y-1 text-[#475569]">
                <div>Phone: {e.phone}</div>
                {e.assignedBrand && <div>Scoped Brand: <strong>{e.assignedBrand} only</strong></div>}
                {canViewPayroll && !e.external && e.salary > 0 && (
                  <div className="tabular">Base Salary: <strong>{formatINR(e.salary)}</strong> · Incentive: <strong className="text-[#16865B]">+{formatINR(e.incentiveEarned)}</strong></div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'attendance' && (
        <Card title={`Attendance Register — ${todayStr()}`} subtitle="Simple privacy-respecting check-in / check-out" bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold">Employee</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Check-In</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Status</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Mark</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.employees.filter((e) => !e.external).map((e) => {
                  const rec = state.attendance.find((a) => a.empId === e.id && a.date === todayStr());
                  return (
                    <tr key={e.id}>
                      <td className="px-4 py-3"><div className="font-bold text-[#172033]">{e.name}</div><div className="text-[11px] text-[#64748B]">{e.designation}</div></td>
                      <td className="px-4 py-3 tabular text-[#475569]">{rec?.checkIn || '—'}{rec?.checkOut ? ` → ${rec.checkOut}` : ''}</td>
                      <td className="px-4 py-3"><StatusPill status={rec?.status || 'Not Marked'} /></td>
                      <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                        <Button size="xs" variant="success" onClick={() => markAttendance(e.id, 'Present')}>Present</Button>
                        <Button size="xs" variant="secondary" onClick={() => markAttendance(e.id, 'Half Day')}>Half</Button>
                        <Button size="xs" variant="soft" onClick={() => markAttendance(e.id, 'Leave')}>Leave</Button>
                        <Button size="xs" variant="danger" onClick={() => markAttendance(e.id, 'Absent')}>Absent</Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'payroll' && canViewPayroll && (
        <div className="space-y-3">
          <div className="rounded-xl border border-[#F6DF98] bg-[#FFF3D1] px-4 py-2.5 text-xs text-[#8A5A00] flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>Statutory compliance (PF/ESI/PT/TDS) must be configured &amp; validated independently with your accountant.</span>
          </div>
          <Card bodyClass="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-semibold">Employee</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Base</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Incentives</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Advance Ded.</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Net Payable</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Slip</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.employees.filter((e) => !e.external && e.salary > 0).map((e) => (
                    <tr key={e.id}>
                      <td className="px-4 py-3 font-bold text-[#172033]">{e.name}<div className="text-[11px] font-normal text-[#64748B]">{e.designation}</div></td>
                      <td className="px-4 py-3 text-right tabular">{formatINR(e.salary)}</td>
                      <td className="px-4 py-3 text-right tabular text-[#16865B]">+{formatINR(e.incentiveEarned)}</td>
                      <td className="px-4 py-3 text-right tabular text-[#C93636]">−{formatINR(e.advance)}</td>
                      <td className="px-4 py-3 text-right tabular font-extrabold text-[#103FA3]">{formatINR(calcNetSalary(e))}</td>
                      <td className="px-4 py-3 text-right"><Button size="xs" variant="secondary" icon={Printer} onClick={() => setSlipEmp(e)}>Salary Slip</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Employee / Promoter" size="sm">
        <form onSubmit={handleAddEmployee} className="space-y-3">
          <div><label className="label-base">Name *</label><input className="input-base" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label-base">Designation</label><input className="input-base" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} /></div>
          <div>
            <label className="label-base">Access Role</label>
            <select className="input-base" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value, external: e.target.value === 'brand_promoter' })}>
              {ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            </select>
          </div>
          {form.role === 'brand_promoter' ? (
            <div><label className="label-base">Assigned Brand (Restricted Scope)</label><input className="input-base" placeholder="e.g. Vivo" value={form.assignedBrand} onChange={(e) => setForm({ ...form, assignedBrand: e.target.value })} /></div>
          ) : (
            <div><label className="label-base">Monthly Salary (₹)</label><input className="input-base tabular" type="number" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} /></div>
          )}
          <div><label className="label-base">Phone</label><input className="input-base" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div className="flex justify-end gap-2"><Button variant="secondary" type="button" onClick={() => setShowAdd(false)}>Cancel</Button><Button type="submit">Save Staff</Button></div>
        </form>
      </Modal>

      <PrintPreviewModal open={!!slipEmp} onClose={() => setSlipEmp(null)} title={slipEmp ? `Salary Statement — ${slipEmp.name}` : ''}>
        {slipEmp && (
          <div className="space-y-3 text-xs">
            <div className="border-b border-[#E2E8F0] pb-2">
              <div className="text-lg font-extrabold text-[#1458DD]">{state.businessProfile.name}</div>
              <div>Salary Statement · {slipEmp.name} ({slipEmp.designation})</div>
            </div>
            <div className="space-y-1.5 tabular">
              <div className="flex justify-between"><span>Base Salary</span><span>{formatINR(slipEmp.salary)}</span></div>
              <div className="flex justify-between text-[#16865B]"><span>Incentives / Commission</span><span>+{formatINR(slipEmp.incentiveEarned)}</span></div>
              <div className="flex justify-between text-[#C93636]"><span>Salary Advance Deduction</span><span>−{formatINR(slipEmp.advance)}</span></div>
              <div className="flex justify-between text-base font-extrabold border-t border-[#E2E8F0] pt-2"><span>Net Payable</span><span>{formatINR(calcNetSalary(slipEmp))}</span></div>
            </div>
            <p className="text-[10px] text-[#64748B] pt-2">Demo statement — verify statutory deductions with your payroll advisor.</p>
          </div>
        )}
      </PrintPreviewModal>
    </div>
  );
}
