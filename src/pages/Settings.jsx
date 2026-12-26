import React, { useState } from 'react';
import {
  Shield, Layers, Building2, Globe, Database, RotateCcw, Download, Upload, Plus,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, Badge, Tabs } from '../components/UI';
import { ALL_MODULES, BUSINESS_MODES, ROLES, DEFAULT_PERMISSION_MATRIX } from '../constants/config';
import { LANGUAGES } from '../i18n/translations';

export function Settings() {
  const {
    state, updateState, toggleModule, setActiveRole, setLanguage,
    switchDemoPreset, exportBackupJSON, importBackupJSON, resetDemoData, toast, genId,
  } = useBusiness();

  const [tab, setTab] = useState('modules'); // profile | modules | rbac | branches | data
  const [newBranch, setNewBranch] = useState({ name: '', city: 'Vapi', type: 'Retail + Repair' });

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => importBackupJSON(String(reader.result || ''));
    reader.readAsText(file);
  };

  const addBranch = (e) => {
    e.preventDefault();
    if (!newBranch.name.trim()) return;
    updateState((prev) => ({
      ...prev,
      branches: [...prev.branches, { id: genId('b'), ...newBranch, address: newBranch.city }],
    }));
    setNewBranch({ name: '', city: 'Vapi', type: 'Retail + Repair' });
    toast('New branch added.', 'success');
  };

  return (
    <div>
      <PageHeader
        title="Settings, Modules & Role Access"
        subtitle="Enable additional business modules anytime without losing data, test RBAC roles & manage local backups."
      />

      <Tabs
        className="mb-5"
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'modules', label: 'Business Mode & Modules', icon: Layers },
          { id: 'rbac', label: 'Roles & Permissions (RBAC)', icon: Shield },
          { id: 'branches', label: 'Branches & Tax', icon: Building2 },
          { id: 'data', label: 'Language & Backup', icon: Database },
        ]}
      />

      {tab === 'modules' && (
        <div className="space-y-4">
          <Card title="Switch Business Mode Preset" subtitle="Changes active dashboard & recommended modules (resets demo preset if clicked)">
            <div className="flex flex-wrap gap-2">
              <Button variant={state.businessProfile.mode === 'retail' ? 'primary' : 'secondary'} size="sm" onClick={() => switchDemoPreset('retail')}>Mode A: Retail Shop</Button>
              <Button variant={state.businessProfile.mode === 'repair' && state.businessProfile.size !== 'solo' ? 'primary' : 'secondary'} size="sm" onClick={() => switchDemoPreset('repair')}>Mode B: Repair Workshop</Button>
              <Button variant={state.businessProfile.size === 'solo' ? 'primary' : 'secondary'} size="sm" onClick={() => switchDemoPreset('solo_repair')}>Mode B: Solo Technician</Button>
              <Button variant={state.businessProfile.mode === 'both' ? 'primary' : 'secondary'} size="sm" onClick={() => switchDemoPreset('both')}>Mode C: Retail + Repair</Button>
            </div>
          </Card>

          <Card title="Enable / Disable Individual Modules" subtitle="Turning a module off hides its menu without deleting any stored data.">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {ALL_MODULES.map((m) => {
                const on = state.enabledModules.includes(m.id);
                return (
                  <label key={m.id} className={`flex items-center justify-between gap-2 rounded-xl border p-3 cursor-pointer transition ${on ? 'border-[#1458DD] bg-[#EFF5FF]/60' : 'border-[#E2E8F0] hover:bg-slate-50'}`}>
                    <div>
                      <div className="text-xs font-bold text-[#172033]">{m.label}</div>
                      <div className="text-[10px] uppercase text-[#64748B]">{m.group}</div>
                    </div>
                    <input type="checkbox" checked={on} onChange={() => toggleModule(m.id)} className="h-4 w-4 accent-[#1458DD]" />
                  </label>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {tab === 'rbac' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#F6DF98] bg-[#FFF3D1] px-4 py-3 text-xs text-[#8A5A00]">
            <strong>Security Notice:</strong> Business Type and User Role are separate concepts. Hiding menus in the frontend is <em>only UX preview</em> — real production authorization must be enforced on every backend API endpoint.
          </div>

          <Card title="Test Role Access Live" subtitle="Switch role to see how confidential purchase costs, margins, finance & payroll hide automatically.">
            <div className="flex flex-wrap gap-2">
              {ROLES.map((r) => (
                <Button key={r.id} size="xs" variant={state.activeRole === r.id ? 'primary' : 'secondary'} onClick={() => setActiveRole(r.id)}>
                  {r.label}
                </Button>
              ))}
            </div>
          </Card>

          <Card title="Role Permission Matrix (Defaults)" bodyClass="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-semibold">Role</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Scope</th>
                    <th className="px-4 py-2.5 text-center font-semibold">Purchase Cost</th>
                    <th className="px-4 py-2.5 text-center font-semibold">Margins</th>
                    <th className="px-4 py-2.5 text-center font-semibold">Finance</th>
                    <th className="px-4 py-2.5 text-center font-semibold">Payroll</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ROLES.map((r) => {
                    const p = DEFAULT_PERMISSION_MATRIX[r.id] || {};
                    return (
                      <tr key={r.id} className={state.activeRole === r.id ? 'bg-[#EFF5FF]/60' : ''}>
                        <td className="px-4 py-2.5 font-bold text-[#172033]">{r.label}</td>
                        <td className="px-4 py-2.5 text-[#64748B]">{r.scope}</td>
                        <td className="px-4 py-2.5 text-center"><Badge tone={p.viewPurchasePrice ? 'green' : 'slate'}>{p.viewPurchasePrice ? 'Yes' : 'No'}</Badge></td>
                        <td className="px-4 py-2.5 text-center"><Badge tone={p.viewMargins ? 'green' : 'slate'}>{p.viewMargins ? 'Yes' : 'No'}</Badge></td>
                        <td className="px-4 py-2.5 text-center"><Badge tone={p.viewFinancials ? 'green' : 'slate'}>{p.viewFinancials ? 'Yes' : 'No'}</Badge></td>
                        <td className="px-4 py-2.5 text-center"><Badge tone={p.viewPayroll ? 'green' : 'slate'}>{p.viewPayroll ? 'Yes' : 'No'}</Badge></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === 'branches' && (
        <div className="space-y-4">
          <Card title="Branches / Showrooms / Workshops">
            <div className="grid sm:grid-cols-2 gap-3 mb-4">
              {state.branches.map((b) => (
                <div key={b.id} className="rounded-xl border border-[#E2E8F0] p-3 text-xs">
                  <div className="font-bold text-[#172033]">{b.name}</div>
                  <div className="text-[#64748B]">{b.city} · {b.type}</div>
                </div>
              ))}
            </div>
            <form onSubmit={addBranch} className="flex flex-col sm:flex-row gap-2">
              <input className="input-base flex-1" placeholder="New branch name (e.g. Daman Showroom)" value={newBranch.name} onChange={(e) => setNewBranch({ ...newBranch, name: e.target.value })} />
              <input className="input-base sm:w-36" placeholder="City" value={newBranch.city} onChange={(e) => setNewBranch({ ...newBranch, city: e.target.value })} />
              <Button type="submit" size="sm" icon={Plus}>Add Branch</Button>
            </form>
          </Card>

          <Card title="Configurable Tax / GST Rules" subtitle="Tax rates are configurable — verify compliance with your accountant.">
            <div className="space-y-2 text-xs">
              {state.taxRules.map((tr) => (
                <label key={tr.id} className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3 py-2">
                  <span className="font-medium text-[#172033]">{tr.label}</span>
                  <input
                    type="checkbox"
                    checked={tr.enabled}
                    onChange={() => updateState((prev) => ({
                      ...prev,
                      taxRules: prev.taxRules.map((x) => (x.id === tr.id ? { ...x, enabled: !x.enabled } : x)),
                    }))}
                  />
                </label>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'data' && (
        <div className="grid md:grid-cols-2 gap-4">
          <Card title="Display Language" subtitle="Switch between English, Hindi and Gujarati">
            <div className="flex flex-wrap gap-2">
              {LANGUAGES.map((l) => (
                <Button key={l.code} size="sm" icon={Globe} variant={state.language === l.code ? 'primary' : 'secondary'} onClick={() => setLanguage(l.code)}>
                  {l.native} ({l.label})
                </Button>
              ))}
            </div>
          </Card>

          <Card title="Local Backup & Demo Reset" subtitle="Prototype stores data strictly in browser localStorage">
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="soft" icon={Download} onClick={exportBackupJSON}>Export JSON Backup</Button>
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#172033] hover:bg-[#EFF5FF] cursor-pointer">
                <Upload className="h-4 w-4" /> Import Backup
                <input type="file" accept="application/json" className="hidden" onChange={handleImportFile} />
              </label>
              <Button size="sm" variant="danger" icon={RotateCcw} onClick={resetDemoData}>Reset Demo Data</Button>
            </div>
            <p className="mt-3 text-[11px] text-[#64748B]">
              Current Mode: <strong>{BUSINESS_MODES[state.businessProfile.mode]?.label}</strong> · Active Role: <strong>{state.activeRole}</strong>
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}
