import React, { useState } from 'react';
import { ShieldCheck, Plus, Edit3, CheckCircle2, FileText, Search, AlertTriangle } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { Card, Button, Badge, Modal, Tabs } from './UI';
import {
  POLICY_TYPES,
  POLICY_CATEGORIES,
  DEFAULT_POLICY_TEMPLATES,
  maskImei,
  buildDigitalPolicyDocHtml,
} from '../utils/policyEngine';

const BLANK_POLICY = {
  id: '',
  type: 'seller_warranty',
  name: '',
  brand: '',
  categories: ['Smartphone'],
  durationMonths: 6,
  partsMonths: 0,
  labourMonths: 0,
  provider: 'Selling Merchant',
  windowDays: 7,
  covered: '',
  excluded: '',
  claimProcess: '',
  serviceLocation: 'Selling Shop Counter',
  packagingReq: '',
  refundMethod: '',
  processingDays: 5,
  nonReturnable: '',
  valuationNotes: '',
  handoverNotes: '',
  terms: '',
  active: true,
  effectiveDate: new Date().toISOString().slice(0, 10),
};

export function PoliciesManager() {
  const { state, savePolicy, togglePolicyActive, logWarrantyClaim, toast } = useBusiness();
  const [subTab, setSubTab] = useState('templates'); // templates | snapshots | verify
  const [typeFilter, setTypeFilter] = useState('all');
  const [editModal, setEditModal] = useState(null);
  const [snapshotPreview, setSnapshotPreview] = useState(null);
  const [verifyImei, setVerifyImei] = useState('');
  const [claimNote, setClaimNote] = useState('');

  const policies = Array.isArray(state.policies) && state.policies.length ? state.policies : DEFAULT_POLICY_TEMPLATES;
  const snapshots = state.policySnapshots || [];
  const warranties = state.warranties || [];

  const filteredPolicies = policies.filter((p) => typeFilter === 'all' || p.type === typeFilter);

  const verifyResults = verifyImei.trim()
    ? warranties.filter((w) => {
        const q = verifyImei.trim().toLowerCase();
        return `${w.imei || ''} ${w.invoiceId || ''} ${w.customerName || ''} ${w.device || ''}`.toLowerCase().includes(q);
      })
    : warranties;

  const handleSave = (e) => {
    e.preventDefault();
    if (!editModal?.name?.trim()) return toast('Policy name is required.', 'error');
    if (!editModal.categories?.length) return toast('Assign at least one product category.', 'error');
    savePolicy(editModal);
    setEditModal(null);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-3 text-xs text-[#103FA3] flex items-start gap-2.5">
        <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
        <span>
          <strong>Immutable Policy Guarantee:</strong> Editing or deactivating a policy creates a new version for future sales only. Every previously issued invoice retains its exact frozen <strong>Policy Snapshot</strong>.
        </span>
      </div>

      <Tabs
        active={subTab}
        onChange={setSubTab}
        tabs={[
          { id: 'templates', label: 'Policy Templates', count: policies.length, icon: ShieldCheck },
          { id: 'snapshots', label: 'Invoice Snapshots', count: snapshots.length, icon: FileText },
          { id: 'verify', label: 'Warranty Lookup (IMEI)', count: warranties.length, icon: Search },
        ]}
      />

      {subTab === 'templates' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              className="h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="all">All 8 Policy Types</option>
              {POLICY_TYPES.map((pt) => <option key={pt.id} value={pt.id}>{pt.label}</option>)}
            </select>
            <Button size="sm" icon={Plus} onClick={() => setEditModal({ ...BLANK_POLICY })}>
              Create Policy Template
            </Button>
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            {filteredPolicies.map((pol) => {
              const meta = POLICY_TYPES.find((pt) => pt.id === pol.type);
              return (
                <Card key={pol.id} bodyClass="p-4 space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge tone="blue">{meta?.shortLabel || pol.type}</Badge>
                        <Badge tone={pol.active ? 'green' : 'slate'}>{pol.active ? 'Active' : 'Paused'}</Badge>
                        <span className="text-[10px] font-mono text-[#64748B]">{pol.id} · v{pol.version || 1}</span>
                      </div>
                      <h3 className="text-sm font-bold text-[#172033] mt-1">{pol.name}</h3>
                    </div>
                    <Button size="xs" variant="ghost" icon={Edit3} onClick={() => setEditModal({ ...pol, categories: [...(pol.categories || [])] })}>
                      Edit
                    </Button>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {(pol.categories || []).map((c) => (
                      <span key={c} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-[#475569]">{c}</span>
                    ))}
                  </div>

                  <div className="text-[#475569] leading-relaxed">{pol.terms}</div>

                  <div className="pt-2 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                    <span>
                      Provider: <strong>{pol.provider || '—'}</strong>
                      {pol.durationMonths > 0 ? ` · ${pol.durationMonths} mo` : ''}
                      {pol.windowDays > 0 ? ` · ${pol.windowDays} days` : ''}
                      {pol.type === 'repair_warranty' ? ` (Parts ${pol.partsMonths}m / Labour ${pol.labourMonths}m)` : ''}
                    </span>
                    <button type="button" onClick={() => togglePolicyActive(pol.id)} className="font-bold text-[#1458DD] hover:underline cursor-pointer">
                      {pol.active ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'snapshots' && (
        <Card title="Immutable Invoice Policy Snapshots" subtitle="Frozen terms locked at invoice issuance — never altered when you edit templates." bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 text-left">Policy Ref</th>
                  <th className="px-4 py-2.5 text-left">Invoice #</th>
                  <th className="px-4 py-2.5 text-left">Issued Date</th>
                  <th className="px-4 py-2.5 text-left">Items Covered</th>
                  <th className="px-4 py-2.5 text-right">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {snapshots.map((s) => (
                  <tr key={s.refCode}>
                    <td className="px-4 py-3 font-mono font-bold text-[#103FA3]">{s.refCode}</td>
                    <td className="px-4 py-3 font-mono">{s.invoiceRef}</td>
                    <td className="px-4 py-3 tabular text-[#64748B]">{s.issuedDate}</td>
                    <td className="px-4 py-3">{s.items?.length || 0} item(s)</td>
                    <td className="px-4 py-3 text-right">
                      <Button size="xs" variant="soft" icon={FileText} onClick={() => setSnapshotPreview(s)}>Open Snapshot</Button>
                    </td>
                  </tr>
                ))}
                {snapshots.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-[#94A3B8]">Issue an invoice from Sales &amp; Billing to capture your first immutable policy snapshot.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {subTab === 'verify' && (
        <div className="space-y-3">
          <Card bodyClass="p-3.5">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={verifyImei}
                onChange={(e) => setVerifyImei(e.target.value)}
                placeholder="Scan or enter IMEI / Invoice # / Customer name to verify warranty..."
                className="input-base flex-1 font-mono"
              />
              <Button size="sm" variant="secondary" onClick={() => setVerifyImei('')}>Clear</Button>
            </div>
          </Card>

          <div className="grid md:grid-cols-2 gap-3">
            {verifyResults.map((w) => (
              <Card key={w.id} bodyClass="p-4 space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm text-[#172033]">{w.device}</div>
                    <div className="text-[11px] text-[#64748B]">
                      {w.customerName} · Inv: <span className="font-mono">{w.invoiceId || '—'}</span>
                    </div>
                  </div>
                  <Badge tone={w.status === 'Active' ? 'green' : 'amber'}>{w.status}</Badge>
                </div>
                <div className="rounded-lg bg-[#F8FAFD] border border-[#E2E8F0] p-2.5 space-y-1">
                  <div><strong>IMEI (Masked for Customer View):</strong> <span className="font-mono">{w.imeiMasked || maskImei(w.imei) || 'N/A'}</span></div>
                  <div><strong>Provider:</strong> {w.warrantyProvider || 'Merchant / Brand'}</div>
                  <div><strong>Validity:</strong> {w.startDate} → {w.endDate || 'See invoice'}</div>
                  {w.policyRef && <div><strong>Policy Ref:</strong> <span className="font-mono text-[#1458DD]">{w.policyRef}</span></div>}
                </div>
                <div className="flex gap-2 pt-1">
                  <input
                    className="input-base flex-1 text-xs py-1"
                    placeholder="Log service / claim note..."
                    value={claimNote}
                    onChange={(e) => setClaimNote(e.target.value)}
                  />
                  <Button size="xs" variant="secondary" onClick={() => { logWarrantyClaim(w.id, claimNote); setClaimNote(''); }}>Log Claim</Button>
                </div>
                {w.claimHistory?.length > 0 && (
                  <div className="text-[10px] text-[#475569] border-t border-slate-100 pt-1.5 space-y-0.5">
                    {w.claimHistory.map((ch, i) => <div key={i}><strong>[{ch.at}]</strong> {ch.note}</div>)}
                  </div>
                )}
              </Card>
            ))}
            {verifyResults.length === 0 && (
              <div className="md:col-span-2 rounded-xl border border-dashed border-[#CBD5E1] p-8 text-center text-xs text-[#64748B]">
                No matching warranty record found.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create / Edit Policy Modal */}
      <Modal open={Boolean(editModal)} onClose={() => setEditModal(null)} title={editModal?.id ? `Edit Policy (${editModal.id})` : 'Create Policy Template'} size="lg">
        {editModal && (
          <form onSubmit={handleSave} className="space-y-3.5 text-xs">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="label-base">Policy Type</label>
                <select className="input-base" value={editModal.type} onChange={(e) => setEditModal({ ...editModal, type: e.target.value })}>
                  {POLICY_TYPES.map((pt) => <option key={pt.id} value={pt.id}>{pt.label} ({pt.owner})</option>)}
                </select>
              </div>
              <div>
                <label className="label-base">Policy Name *</label>
                <input className="input-base" required value={editModal.name} onChange={(e) => setEditModal({ ...editModal, name: e.target.value })} placeholder="e.g. 6-Month Counter Warranty" />
              </div>
              <div>
                <label className="label-base">Provider</label>
                <input className="input-base" value={editModal.provider || ''} onChange={(e) => setEditModal({ ...editModal, provider: e.target.value })} />
              </div>
              <div>
                <label className="label-base">Effective Date</label>
                <input className="input-base" type="date" value={editModal.effectiveDate || ''} onChange={(e) => setEditModal({ ...editModal, effectiveDate: e.target.value })} />
              </div>
              <div>
                <label className="label-base">Warranty Duration (months)</label>
                <input className="input-base tabular" type="number" min="0" value={editModal.durationMonths || 0} onChange={(e) => setEditModal({ ...editModal, durationMonths: Number(e.target.value) })} />
              </div>
              <div>
                <label className="label-base">Return / Replace Window (days)</label>
                <input className="input-base tabular" type="number" min="0" value={editModal.windowDays || 0} onChange={(e) => setEditModal({ ...editModal, windowDays: Number(e.target.value) })} />
              </div>
            </div>

            {editModal.type === 'repair_warranty' && (
              <div className="grid sm:grid-cols-2 gap-3 rounded-lg bg-[#EFF5FF] p-3">
                <div><label className="label-base">Parts Warranty (months)</label><input className="input-base" type="number" min="0" value={editModal.partsMonths || 0} onChange={(e) => setEditModal({ ...editModal, partsMonths: Number(e.target.value) })} /></div>
                <div><label className="label-base">Labour Warranty (months)</label><input className="input-base" type="number" min="0" value={editModal.labourMonths || 0} onChange={(e) => setEditModal({ ...editModal, labourMonths: Number(e.target.value) })} /></div>
              </div>
            )}

            <div>
              <label className="label-base">Applicable Categories (strictly validated during assignment)</label>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {POLICY_CATEGORIES.map((cat) => {
                  const on = (editModal.categories || []).includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setEditModal((m) => ({
                        ...m,
                        categories: on ? m.categories.filter((c) => c !== cat) : [...(m.categories || []), cat],
                      }))}
                      className={`px-2.5 py-1 rounded-full border text-[11px] font-bold cursor-pointer ${on ? 'bg-[#1458DD] text-white border-[#1458DD]' : 'bg-white text-[#475569] border-[#E2E8F0]'}`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div><label className="label-base">Covered Cases</label><textarea className="input-base h-16" value={editModal.covered || ''} onChange={(e) => setEditModal({ ...editModal, covered: e.target.value })} /></div>
              <div><label className="label-base">Exclusions</label><textarea className="input-base h-16" value={editModal.excluded || ''} onChange={(e) => setEditModal({ ...editModal, excluded: e.target.value })} /></div>
            </div>
            <div><label className="label-base">Claim Process / Conditions</label><textarea className="input-base h-16" value={editModal.claimProcess || ''} onChange={(e) => setEditModal({ ...editModal, claimProcess: e.target.value })} /></div>
            <div><label className="label-base">Short Terms Summary (shown on Cellio Shop &amp; Policy Snapshot)</label><textarea className="input-base h-16" value={editModal.terms || ''} onChange={(e) => setEditModal({ ...editModal, terms: e.target.value })} /></div>

            <div className="rounded-lg bg-[#FFF3D1] border border-[#F6DF98] px-3 py-2 text-[11px] text-[#8A5A00] flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Saving increments this policy&apos;s version number. Past invoices remain locked to their original snapshot.</span>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setEditModal(null)}>Cancel</Button>
              <Button type="submit" icon={CheckCircle2}>Save Policy</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Immutable Digital Policy Snapshot Viewer */}
      <Modal open={Boolean(snapshotPreview)} onClose={() => setSnapshotPreview(null)} title={snapshotPreview ? `Digital Policy Snapshot — ${snapshotPreview.refCode}` : ''} size="lg">
        {snapshotPreview && (
          <iframe
            title={`Policy Snapshot ${snapshotPreview.refCode}`}
            srcDoc={buildDigitalPolicyDocHtml(snapshotPreview, state.businessProfile)}
            className="w-full h-[65vh] min-h-[420px] rounded-xl border border-[#CBD5E1] bg-white"
          />
        )}
      </Modal>
    </div>
  );
}
