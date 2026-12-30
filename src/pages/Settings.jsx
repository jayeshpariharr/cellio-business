import React, { useState } from 'react';
import {
  Shield, Layers, Building2, Globe, Database, RotateCcw, Download, Upload, Plus, Store, CheckCircle2, Server, LogOut, ShieldCheck,
} from 'lucide-react';
import { PoliciesManager } from '../components/PoliciesManager';
import {
  cellioApi, ENV_DEFAULTS, getEnvironment, setEnvironment, getApiBase, setApiBase, getStoredToken, setStoredToken,
} from '../utils/cellioBackendClient';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, Badge, Tabs } from '../components/UI';
import { ALL_MODULES, BUSINESS_CAPABILITIES, BUSINESS_MODES, ROLES, DEFAULT_PERMISSION_MATRIX } from '../constants/config';
import { LANGUAGES } from '../i18n/translations';

export function Settings() {
  const {
    state, updateState, toggleCapability, toggleModule, setActiveRole, setLanguage,
    switchDemoPreset, exportBackupJSON, importBackupJSON, resetDemoData, toast, genId,
  } = useBusiness();

  const [tab, setTab] = useState('profile'); // profile | capabilities | rbac | branches | data | env
  const [envMode, setEnvMode] = useState(getEnvironment());
  const [apiUrl, setApiUrl] = useState(getApiBase() || ENV_DEFAULTS.development);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [envStatus, setEnvStatus] = useState({ state: 'idle', msg: '', user: null });
  const [newBranch, setNewBranch] = useState({ name: '', city: 'Vapi', type: 'Retail + Repair' });
  const [prof, setProf] = useState({
    name: state.businessProfile.name,
    ownerName: state.businessProfile.ownerName,
    phone: state.businessProfile.phone,
    email: state.businessProfile.email,
    address: state.businessProfile.address,
    serviceArea: state.businessProfile.serviceArea,
    hours: state.businessProfile.hours,
    gstStatus: state.businessProfile.gstStatus,
  });

  const saveProfile = (e) => {
    e.preventDefault();
    updateState((prev) => ({
      ...prev,
      businessProfile: { ...prev.businessProfile, ...prof },
    }));
    toast('Business profile saved.', 'success');
  };

  const handlePresetSwitch = (preset) => {
    if (window.confirm('Switching demo preset replaces your current workspace data with that preset’s sample data. Continue?')) {
      switchDemoPreset(preset);
    }
  };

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
        title="Settings, Capabilities & Access"
        subtitle="Manage business profile, composable capabilities, enabled modules, RBAC roles & local backups."
      />

      <Tabs
        className="mb-5"
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'profile', label: 'Business Profile', icon: Store },
          { id: 'capabilities', label: 'Capabilities & Modules', icon: Layers },
          { id: 'rbac', label: 'Roles & Admin Sim', icon: Shield },
          { id: 'branches', label: 'Branches & Tax', icon: Building2 },
          { id: 'policies', label: 'Policies & Warranty', icon: ShieldCheck },
          { id: 'data', label: 'Language & Backup', icon: Database },
          { id: 'env', label: 'Environment & API', icon: Server },
        ]}
      />

      {tab === 'profile' && (
        <Card title="Edit Business Profile" subtitle="Used on printed invoices, intake receipts, public listings & Cellio Ads">
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div><label className="label-base">Business Name</label><input className="input-base" value={prof.name} onChange={(e) => setProf({ ...prof, name: e.target.value })} /></div>
              <div><label className="label-base">Owner / Lead Name</label><input className="input-base" value={prof.ownerName} onChange={(e) => setProf({ ...prof, ownerName: e.target.value })} /></div>
              <div><label className="label-base">Contact Phone</label><input className="input-base" value={prof.phone} onChange={(e) => setProf({ ...prof, phone: e.target.value })} /></div>
              <div><label className="label-base">Email</label><input className="input-base" value={prof.email} onChange={(e) => setProf({ ...prof, email: e.target.value })} /></div>
              <div className="sm:col-span-2"><label className="label-base">Shop / Workshop Address</label><input className="input-base" value={prof.address} onChange={(e) => setProf({ ...prof, address: e.target.value })} /></div>
              <div><label className="label-base">Service Area</label><input className="input-base" value={prof.serviceArea} onChange={(e) => setProf({ ...prof, serviceArea: e.target.value })} /></div>
              <div><label className="label-base">Operating Hours</label><input className="input-base" value={prof.hours} onChange={(e) => setProf({ ...prof, hours: e.target.value })} /></div>
              <div className="sm:col-span-2"><label className="label-base">GST Registration Status</label><input className="input-base" value={prof.gstStatus} onChange={(e) => setProf({ ...prof, gstStatus: e.target.value })} /></div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" icon={CheckCircle2}>Save Profile</Button>
            </div>
          </form>
        </Card>
      )}

      {tab === 'capabilities' && (
        <div className="space-y-4">
          <Card title="13 Composable Business Capabilities" subtitle="Add or adjust capabilities anytime without creating a new account or losing records.">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {BUSINESS_CAPABILITIES.map((cap) => {
                const on = (state.capabilities || []).includes(cap.id);
                return (
                  <label key={cap.id} className={`flex items-start justify-between gap-2 rounded-xl border p-3 cursor-pointer transition ${on ? 'border-[#1458DD] bg-[#EFF5FF]/60' : 'border-[#E2E8F0] hover:bg-slate-50'}`}>
                    <div>
                      <div className="text-xs font-bold text-[#172033]">{cap.label}</div>
                      <div className="text-[11px] text-[#64748B] mt-0.5">{cap.desc}</div>
                    </div>
                    <input type="checkbox" checked={on} onChange={() => toggleCapability(cap.id)} className="h-4 w-4 mt-0.5 accent-[#1458DD]" />
                  </label>
                );
              })}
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

          <Card title="Demo Workspace Presets (Replaces Current Data)" subtitle="Confirmation required before switching presets">
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => handlePresetSwitch('retail')}>Load Retail Demo</Button>
              <Button variant="secondary" size="sm" onClick={() => handlePresetSwitch('repair')}>Load Repair Demo</Button>
              <Button variant="secondary" size="sm" onClick={() => handlePresetSwitch('solo_repair')}>Load Solo Tech Demo</Button>
              <Button variant="secondary" size="sm" onClick={() => handlePresetSwitch('both')}>Load Combined Demo</Button>
            </div>
          </Card>
        </div>
      )}

      {tab === 'rbac' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#F6DF98] bg-[#FFF3D1] px-4 py-3 text-xs text-[#8A5A00]">
            <strong>Security Notice:</strong> Business Capabilities, Commercial Entitlements, Verification Tier, and Staff RBAC Roles are four strictly separate controls. Real production authorization must be enforced server-side on every API route.
          </div>

          <Card title="Platform Admin Review Simulator (Prototype Only)" subtitle="Separates merchant ad creation from platform moderation approval.">
            <label className="flex items-center justify-between gap-3 text-xs cursor-pointer">
              <span>Enable Admin Approve/Reject buttons inside <strong>Cellio Ads</strong> (never visible to merchants in production)</span>
              <input
                type="checkbox"
                checked={!!state.adminSimMode}
                onChange={() => updateState((p) => ({ ...p, adminSimMode: !p.adminSimMode }))}
                className="h-4 w-4 accent-[#1458DD]"
              />
            </label>
          </Card>

          <Card title="Test Role Access Live">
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

          <Card title="Configurable Tax / GST Rules (Wired to POS & Repair Billing)">
            <div className="space-y-2 text-xs">
              {state.taxRules.map((tr) => (
                <label key={tr.id} className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3 py-2 cursor-pointer">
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

      {tab === 'policies' && <PoliciesManager />}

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
              <Button size="sm" variant="danger" icon={RotateCcw} onClick={() => { if (window.confirm('Reset all local data to demo defaults?')) resetDemoData(); }}>Reset Demo Data</Button>
            </div>
            <p className="mt-3 text-[11px] text-[#64748B]">
              Mode Template: <strong>{BUSINESS_MODES[state.businessProfile.mode]?.label}</strong> · Active Role: <strong>{state.activeRole}</strong> · Capabilities: <strong>{(state.capabilities || []).length}</strong>
            </p>
          </Card>
        </div>
      )}
      {tab === 'env' && (
        <Card title="Environment & Developer API Settings" subtitle="Explicitly select Demo, Development, Staging, or Production. Live modes never silently fall back to demo data.">
          <div className="space-y-4 text-xs">
            <div className="grid sm:grid-cols-4 gap-2">
              {Object.keys(ENV_DEFAULTS).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setEnvMode(m);
                    setEnvironment(m);
                    const nextUrl = ENV_DEFAULTS[m] || '';
                    if (nextUrl) {
                      setApiUrl(nextUrl);
                      setApiBase(nextUrl);
                    } else {
                      setApiBase('');
                    }
                    setEnvStatus({ state: 'idle', msg: `Environment switched to ${m.toUpperCase()}.`, user: null });
                  }}
                  className={`rounded-xl border px-3 py-2.5 text-left font-bold capitalize cursor-pointer transition ${envMode === m ? 'border-[#1458DD] bg-[#EFF5FF] text-[#103FA3]' : 'border-[#E2E8F0] bg-white text-[#475569]'}`}
                >
                  {m}
                  <div className="text-[10px] font-normal text-[#64748B] truncate mt-0.5">{m === 'demo' ? 'Isolated browser demo' : ENV_DEFAULTS[m]}</div>
                </button>
              ))}
            </div>

            {envMode !== 'demo' && (
              <>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={apiUrl}
                    onChange={(e) => setApiUrl(e.target.value)}
                    placeholder="https://api.example.com/api/v1"
                    className="input-base flex-1 font-mono text-[11px]"
                  />
                  <Button
                    size="sm"
                    onClick={async () => {
                      setApiBase(apiUrl);
                      setEnvStatus({ state: 'checking', msg: 'Checking server health...', user: null });
                      try {
                        const h = await cellioApi.health(apiUrl);
                        setEnvStatus({ state: 'ok', msg: `Online • v${h.version} • env=${h.environment} • ${h.businesses} businesses • postgresConfigured=${h.postgresConfigured}`, user: null });
                      } catch (err) {
                        setEnvStatus({ state: 'error', msg: `Connection failed: ${err.message}. Live mode stays disconnected (no silent demo fallback).`, user: null });
                      }
                    }}
                  >
                    Test Health
                  </Button>
                </div>

                <form
                  className="grid sm:grid-cols-3 gap-2 pt-2 border-t border-[#E2E8F0]"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setApiBase(apiUrl);
                    try {
                      const auth = await cellioApi.login(loginEmail.trim(), loginPass, apiUrl);
                      setStoredToken(auth.token);
                      setEnvStatus({ state: 'ok', msg: `Signed in as ${auth.user.fullName} (${auth.user.role})`, user: auth.user });
                      toast('Backend session authenticated.', 'success');
                    } catch (err) {
                      setEnvStatus({ state: 'error', msg: `Sign-in failed: ${err.message}`, user: null });
                    }
                  }}
                >
                  <input type="email" required value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="Business account email" className="input-base" />
                  <input type="password" required value={loginPass} onChange={(e) => setLoginPass(e.target.value)} placeholder="Password" className="input-base" />
                  <div className="flex gap-2">
                    <Button type="submit" size="sm" className="flex-1">Sign In to API</Button>
                    {getStoredToken() && (
                      <Button type="button" size="sm" variant="danger" icon={LogOut} onClick={() => { setStoredToken(null); setEnvStatus({ state: 'idle', msg: 'API token cleared.', user: null }); }}>Clear</Button>
                    )}
                  </div>
                </form>
              </>
            )}

            {envStatus.msg && (
              <div className={`rounded-xl px-3 py-2 font-semibold ${envStatus.state === 'error' ? 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]' : envStatus.state === 'ok' ? 'bg-[#ECFDF5] text-[#16865B] border border-[#A7F3D0]' : 'bg-[#EFF5FF] text-[#103FA3] border border-[#DCE8FF]'}`}>
                {envStatus.msg}
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
