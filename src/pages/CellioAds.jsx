import React, { useState } from 'react';
import { Plus, Megaphone, Eye, Pause, Play, Monitor, Smartphone, MousePointerClick, Upload, Trash2, History } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, Badge, StatusPill, Modal, formatINR } from '../components/UI';
import { AD_PLACEMENTS, CELLIO_AREAS, CELLIO_AD_CATEGORIES, CATEGORY_PLACEMENT_IDS } from '../constants/config';

const RETAIL_TYPES = ['Homepage Banner', 'New Phone Launch', 'Sponsored Product', 'RePick Promotion', 'Exchange Offer', 'EMI Promotion', 'Accessories Bundle', 'Festive Campaign'];
const REPAIR_TYPES = ['Sponsored Repair Service', 'Local Technician Promotion', 'Screen Replacement Campaign', 'Battery Replacement Campaign', 'Workshop Promotion', 'Seasonal Service Offer', 'Doorstep Repair Promotion'];
const THEME_CLASSES = {
  royal: 'bg-gradient-to-br from-[#103FA3] via-[#1458DD] to-[#15243B] text-white',
  festive: 'bg-gradient-to-br from-[#451A03] via-[#9A3412] to-[#15243B] text-white',
  amber: 'bg-gradient-to-br from-[#FFF3D1] via-[#FFE8A3] to-[#FFF9E6] text-[#172033] border border-[#F3DCA0]',
  'soft-blue': 'bg-gradient-to-br from-[#EFF5FF] via-[#DCE8FF] to-white text-[#172033] border border-[#DCE8FF]',
  navy: 'bg-gradient-to-br from-[#15243B] via-[#1E3A5F] to-[#103FA3] text-white',
  emerald: 'bg-gradient-to-br from-[#064E3B] via-[#16865B] to-[#15243B] text-white',
};

export function CellioAds() {
  const { state, updateState, can, toast, genId, nowDate } = useBusiness();
  const [showWizard, setShowWizard] = useState(false);
  const [previewMode, setPreviewMode] = useState('desktop');
  const [wizardStep, setWizardStep] = useState(1);
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedHistory, setExpandedHistory] = useState({});

  const defaultAudience = state.businessProfile.mode === 'repair' ? 'repair' : 'retail';
  const [form, setForm] = useState({
    audience: defaultAudience,
    type: defaultAudience === 'repair' ? REPAIR_TYPES[0] : RETAIL_TYPES[0],
    placement: 'hero',
    title: '',
    sub: '',
    cta: 'Explore Offer',
    area: 'gunjan',
    category: defaultAudience === 'repair' ? 'repair' : 'new',
    theme: 'royal',
    img: '',
    mobileImg: '',
    startDate: nowDate(),
    endDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    budget: 2500,
  });

  const handleImageUpload = (field) => (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 450 * 1024) {
      toast('Keep demo artwork under 450 KB so local storage stays fast.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => setForm((prev) => ({ ...prev, [field]: String(ev.target?.result || '') }));
    reader.readAsDataURL(file);
  };

  const submitCampaign = (asStatus) => {
    if (!form.title.trim()) {
      toast('Enter a campaign headline first.', 'error');
      return;
    }
    const placementObj = AD_PLACEMENTS.find((p) => p.id === form.placement) || AD_PLACEMENTS[0];
    const resolvedPlacementId = form.placement === 'cat' ? (CATEGORY_PLACEMENT_IDS[form.category] || 'CAT-HEADER-01') : placementObj.placementId;
    const camp = {
      id: genId('CMP-B'),
      placementId: resolvedPlacementId,
      shop: state.businessProfile.name,
      ...form,
      img: form.img || '', img2: '', mobileImg: form.mobileImg || '', freqCap: 3,
      budget: Number(form.budget) || 0,
      spend: null, // commercial rate TBD in pilot
      impressions: 0,
      clicks: 0,
      targetTab: form.category,
      status: asStatus.toLowerCase(), // EXACT lowercase match for consumer ads-engine.js!
      history: [{ at: nowDate(), status: asStatus.toLowerCase(), note: asStatus === 'draft' ? 'Saved as draft' : 'Submitted for platform review' }],
    };
    updateState((prev) => ({ ...prev, adsCampaigns: [camp, ...prev.adsCampaigns] }));
    setShowWizard(false);
    setWizardStep(1);
    setForm((prev) => ({ ...prev, title: '', sub: '', img: '', mobileImg: '' }));
    toast(`Campaign ${asStatus === 'draft' ? 'saved as Draft' : 'submitted for admin review'} (lowercase contract).`, 'success');
  };

  const deleteDraftCampaign = (id) => {
    updateState((prev) => ({
      ...prev,
      adsCampaigns: prev.adsCampaigns.filter((c) => c.id !== id),
    }));
    toast('Draft campaign removed.', 'info');
  };

  const setStatus = (id, status) => {
    const st = status.toLowerCase();
    updateState((prev) => ({
      ...prev,
      adsCampaigns: prev.adsCampaigns.map((c) =>
        c.id === id ? { ...c, status: st, history: [...(c.history || []), { at: nowDate(), status: st, note: `Status → ${st}` }] } : c
      ),
    }));
    toast(`Campaign status changed to ${st}.`, 'info');
  };

  const totalSpend = state.adsCampaigns.reduce((s, c) => s + (Number(c.spend) || 0), 0);
  const totalImpr = state.adsCampaigns.reduce((s, c) => s + (c.impressions || 0), 0);
  const totalClicks = state.adsCampaigns.reduce((s, c) => s + (c.clicks || 0), 0);
  const ctr = totalImpr > 0 ? ((totalClicks / totalImpr) * 100).toFixed(1) : '0.0';

  const adTypes = form.audience === 'repair' ? REPAIR_TYPES : RETAIL_TYPES;

  return (
    <div>
      <PageHeader
        title="Cellio Ads — Growth & Promotions"
        subtitle="Create retail & repair campaigns synced locally with the shared customer-facing Cellio ad engine key."
        actions={can('ads', 'create') && <Button size="sm" icon={Plus} onClick={() => { setShowWizard(true); setWizardStep(1); }}>Create Campaign</Button>}
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 mb-5">
        <div className="card-base p-4"><div className="text-xs text-[#64748B]">Active Campaigns</div><div className="text-xl font-bold tabular text-[#1458DD] mt-1">{state.adsCampaigns.filter((c) => c.status === 'active').length}</div></div>
        <div className="card-base p-4"><div className="text-xs text-[#64748B]">Total Demo Spend</div><div className="text-xl font-bold tabular text-[#172033] mt-1">{totalSpend > 0 ? formatINR(totalSpend) : 'Rate TBD'}</div></div>
        <div className="card-base p-4"><div className="text-xs text-[#64748B]">Impressions (Demo)</div><div className="text-xl font-bold tabular text-[#172033] mt-1">{totalImpr.toLocaleString('en-IN')}</div></div>
        <div className="card-base p-4"><div className="text-xs text-[#64748B]">Clicks / CTR</div><div className="text-xl font-bold tabular text-[#16865B] mt-1 inline-flex items-center gap-1.5"><MousePointerClick className="h-4 w-4" />{totalClicks} ({ctr}%)</div></div>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-4">
        {['all', 'active', 'pending', 'draft', 'paused', 'rejected', 'expired'].map((st) => {
          const cnt = st === 'all' ? state.adsCampaigns.length : state.adsCampaigns.filter((c) => c.status === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`min-h-[32px] px-3 rounded-full border text-xs font-bold capitalize transition-colors ${statusFilter === st ? 'bg-[#1458DD] text-white border-[#1458DD]' : 'bg-white text-[#475569] border-[#E2E8F0] hover:border-[#1458DD]'}`}
            >
              {st} ({cnt})
            </button>
          );
        })}
      </div>

      <div className="space-y-3">
        {(statusFilter === 'all' ? state.adsCampaigns : state.adsCampaigns.filter((c) => c.status === statusFilter)).map((c) => (
          <Card key={c.id}>
            <div className="flex flex-col lg:flex-row lg:items-center gap-4">
              <div className={`rounded-xl p-4 lg:w-72 shrink-0 flex items-center justify-between gap-2 ${THEME_CLASSES[c.theme] || THEME_CLASSES.royal}`}>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider opacity-80">{c.placementId} · Sponsored</div>
                  <div className="text-sm font-extrabold mt-1 truncate">{c.title}</div>
                  <div className="text-[11px] opacity-85 mt-1 line-clamp-2">{c.sub}</div>
                </div>
                {c.img && (
                  <div className="w-14 h-14 rounded-lg bg-white p-1 shrink-0 flex items-center justify-center">
                    <img src={c.img} alt="" className="max-h-full max-w-full object-contain" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-[#103FA3]">{c.id}</span>
                  <Badge tone="blue">{c.type}</Badge>
                  <Badge tone="slate">{c.area.toUpperCase()}</Badge>
                  <StatusPill status={c.status} />
                </div>
                <div className="text-xs text-[#64748B] tabular">
                  Dates: {c.startDate} → {c.endDate} · Budget: <strong>{formatINR(c.budget)}</strong> · Spend: <strong>{c.spend == null ? 'Rate TBD' : formatINR(c.spend)}</strong>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569] tabular">
                  <span>{c.impressions.toLocaleString('en-IN')} impressions · {c.clicks} clicks</span>
                  {Array.isArray(c.history) && c.history.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setExpandedHistory((prev) => ({ ...prev, [c.id]: !prev[c.id] }))}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1458DD] hover:underline"
                    >
                      <History className="h-3 w-3" /> {expandedHistory[c.id] ? 'Hide history' : `History (${c.history.length})`}
                    </button>
                  )}
                </div>
                {expandedHistory[c.id] && (
                  <div className="mt-2 rounded-lg bg-[#F8FAFD] border border-[#E2E8F0] p-2.5 space-y-1 text-[11px] text-[#475569]">
                    {c.history.map((h, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#172033] capitalize">{h.status} — {h.note}</span>
                        <span className="tabular text-[#64748B]">{h.at}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                {c.status === 'draft' && (
                  <>
                    <Button size="xs" onClick={() => setStatus(c.id, 'pending')}>Submit for Review</Button>
                    <Button size="xs" variant="danger" icon={Trash2} onClick={() => deleteDraftCampaign(c.id)}>Delete</Button>
                  </>
                )}
                {c.status === 'pending' && state.adminSimMode && (
                  <>
                    <Button size="xs" variant="success" onClick={() => setStatus(c.id, 'active')}>Admin: Approve</Button>
                    <Button size="xs" variant="danger" onClick={() => setStatus(c.id, 'rejected')}>Admin: Reject</Button>
                  </>
                )}
                {c.status === 'pending' && !state.adminSimMode && <Badge tone="amber">Awaiting Cellio Admin Review</Badge>}
                {c.status === 'active' && (
                  <>
                    <Button size="xs" variant="secondary" icon={Pause} onClick={() => setStatus(c.id, 'paused')}>Pause</Button>
                    {state.adminSimMode && <Button size="xs" variant="secondary" onClick={() => setStatus(c.id, 'expired')}>Admin: Expire</Button>}
                  </>
                )}
                {c.status === 'paused' && <Button size="xs" variant="soft" icon={Play} onClick={() => setStatus(c.id, 'active')}>Resume</Button>}
              </div>
            </div>
          </Card>
        ))}
        {(statusFilter === 'all' ? state.adsCampaigns : state.adsCampaigns.filter((c) => c.status === statusFilter)).length === 0 && (
          <Card>
            <div className="text-center py-6 text-xs text-[#64748B]">No campaigns with status <strong className="capitalize">{statusFilter}</strong>.</div>
          </Card>
        )}
      </div>

      {/* Campaign Creation Wizard */}
      <Modal
        open={showWizard}
        onClose={() => setShowWizard(false)}
        title={`Create Cellio Ad Campaign — Step ${wizardStep} of 3`}
        size="lg"
        footer={
          <>
            {wizardStep > 1 && <Button variant="secondary" size="sm" onClick={() => setWizardStep((s) => s - 1)}>Back</Button>}
            {wizardStep < 3 ? (
              <Button size="sm" onClick={() => setWizardStep((s) => s + 1)}>Next Step</Button>
            ) : (
              <>
                <Button variant="secondary" size="sm" onClick={() => submitCampaign('draft')}>Save Draft</Button>
                <Button size="sm" icon={Megaphone} onClick={() => submitCampaign('pending')}>Submit for Approval</Button>
              </>
            )}
          </>
        }
      >
        <div className="space-y-4">
          {wizardStep === 1 && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" variant={form.audience === 'retail' ? 'primary' : 'secondary'} size="sm" onClick={() => setForm({ ...form, audience: 'retail', type: RETAIL_TYPES[0], category: 'new' })}>Retail Campaign</Button>
                <Button type="button" variant={form.audience === 'repair' ? 'primary' : 'secondary'} size="sm" onClick={() => setForm({ ...form, audience: 'repair', type: REPAIR_TYPES[0], category: 'repair' })}>Technician / Repair Campaign</Button>
              </div>
              <div>
                <label className="label-base">Campaign Type</label>
                <select className="input-base" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  {adTypes.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="label-base">Ad Placement Slot</label>
                <select className="input-base" value={form.placement} onChange={(e) => setForm({ ...form, placement: e.target.value })}>
                  {AD_PLACEMENTS.map((p) => <option key={p.id} value={p.id}>{p.label} ({p.placementId}) — {p.slot}</option>)}
                </select>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div><label className="label-base">Target Area</label><select className="input-base" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })}>{CELLIO_AREAS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}</select></div>
                <div><label className="label-base">Category</label><select className="input-base" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{CELLIO_AD_CATEGORIES.map((cat) => <option key={cat.id} value={cat.id}>{cat.label}</option>)}</select></div>
              </div>
            </div>
          )}

          {wizardStep === 2 && (
            <div className="space-y-3 text-xs">
              <div><label className="label-base">Headline *</label><input className="input-base" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Same-Day iPhone 13 Display Fix" /></div>
              <div><label className="label-base">Supporting Copy</label><input className="input-base" value={form.sub} onChange={(e) => setForm({ ...form, sub: e.target.value })} placeholder="Transparent pricing & warranty terms at counter." /></div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div><label className="label-base">Button Text (CTA)</label><input className="input-base" value={form.cta} onChange={(e) => setForm({ ...form, cta: e.target.value })} /></div>
                <div>
                  <label className="label-base">Creative Theme</label>
                  <select className="input-base" value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })}>
                    <option value="royal">Royal Blue</option><option value="festive">Festive</option><option value="amber">Soft Amber</option><option value="soft-blue">Soft Blue</option><option value="navy">Dark Navy</option><option value="emerald">Emerald</option>
                  </select>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFD] p-3 space-y-1.5">
                  <div className="font-bold text-[#172033] inline-flex items-center gap-1.5"><Upload className="h-3.5 w-3.5 text-[#1458DD]" /> Desktop Artwork (2:1)</div>
                  <input type="file" accept="image/*" onChange={handleImageUpload('img')} className="block w-full text-[11px]" />
                  {form.img && <button type="button" onClick={() => setForm((p) => ({ ...p, img: '' }))} className="text-[11px] font-semibold text-[#C93636] hover:underline">Remove image</button>}
                </div>
                <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFD] p-3 space-y-1.5">
                  <div className="font-bold text-[#172033] inline-flex items-center gap-1.5"><Upload className="h-3.5 w-3.5 text-[#1458DD]" /> Mobile Artwork (Optional, 16:9)</div>
                  <input type="file" accept="image/*" onChange={handleImageUpload('mobileImg')} className="block w-full text-[11px]" />
                  {form.mobileImg && <button type="button" onClick={() => setForm((p) => ({ ...p, mobileImg: '' }))} className="text-[11px] font-semibold text-[#C93636] hover:underline">Remove image</button>}
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="font-bold text-[#172033] inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> Live Creative Preview</span>
                <div className="inline-flex rounded-lg border border-[#E2E8F0] p-0.5">
                  <button type="button" onClick={() => setPreviewMode('desktop')} className={`px-2 py-1 rounded text-[11px] font-semibold inline-flex items-center gap-1 ${previewMode === 'desktop' ? 'bg-[#1458DD] text-white' : ''}`}><Monitor className="h-3 w-3" /> Desktop</button>
                  <button type="button" onClick={() => setPreviewMode('mobile')} className={`px-2 py-1 rounded text-[11px] font-semibold inline-flex items-center gap-1 ${previewMode === 'mobile' ? 'bg-[#1458DD] text-white' : ''}`}><Smartphone className="h-3 w-3" /> Mobile</button>
                </div>
              </div>
              <div className={`mx-auto rounded-2xl p-5 transition-all flex items-center justify-between gap-4 ${previewMode === 'mobile' ? 'max-w-[300px]' : 'w-full'} ${THEME_CLASSES[form.theme]}`}>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider opacity-80">Sponsored · {state.businessProfile.name}</div>
                  <div className="text-lg font-extrabold mt-1">{form.title || 'Your headline appears here'}</div>
                  <div className="text-xs opacity-90 mt-1">{form.sub || 'Short honest description of your offer or service.'}</div>
                  <span className="inline-block mt-3 rounded-lg bg-[#FFB800] px-3 py-1.5 text-xs font-bold text-[#172033]">{form.cta || 'Explore'}</span>
                </div>
                {(previewMode === 'mobile' ? (form.mobileImg || form.img) : form.img) && (
                  <div className={`${previewMode === 'mobile' ? 'w-16 h-16' : 'w-28 h-28'} rounded-xl bg-white p-1.5 shrink-0 flex items-center justify-center shadow`}>
                    <img src={previewMode === 'mobile' ? (form.mobileImg || form.img) : form.img} alt="Creative preview" className="max-h-full max-w-full object-contain" />
                  </div>
                )}
              </div>
            </div>
          )}

          {wizardStep === 3 && (
            <div className="space-y-3 text-xs">
              <div className="grid sm:grid-cols-3 gap-3">
                <div><label className="label-base">Start Date</label><input className="input-base" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></div>
                <div><label className="label-base">End Date</label><input className="input-base" type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></div>
                <div><label className="label-base">Campaign Budget (₹)</label><input className="input-base tabular" type="number" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} /></div>
              </div>
              <div className="rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] p-3 text-[#103FA3]">
                <strong>Summary:</strong> {form.type} targeting <strong>{form.area.toUpperCase()}</strong> ({form.category}). Status flow supports: <em>Draft → Pending Approval → Active → Paused / Completed / Rejected / Expired</em>. Commercial billing is TBD (no live charges).
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
