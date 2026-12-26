import React, { useState } from 'react';
import { Plus, Eye, Store, Pause, Play, ShieldCheck } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, Badge, StatusPill, Modal, formatINR } from '../components/UI';
import { SERVICE_CATEGORIES } from '../constants/config';

export function ServiceCatalogue() {
  const { state, updateState, can, toast, genId } = useBusiness();
  const [showAdd, setShowAdd] = useState(false);
  const [previewSvc, setPreviewSvc] = useState(null);
  const [form, setForm] = useState({
    name: '', category: SERVICE_CATEGORIES[0], brands: '', models: '', startingPrice: '',
    duration: '2–3 hours', warranty: '90 days limited warranty', modes: ['Walk-in'],
    area: state.businessProfile.serviceArea || 'Vapi', description: '',
  });

  const handleAdd = (e) => {
    e.preventDefault();
    updateState((prev) => ({
      ...prev,
      services: [
        {
          id: genId('svc'), ...form, startingPrice: Number(form.startingPrice) || 0,
          hours: prev.businessProfile.hours, published: false, status: 'Draft', enquiries: 0,
        },
        ...prev.services,
      ],
    }));
    setShowAdd(false);
    toast('Service saved to catalogue.', 'success');
  };

  const setStatus = (id, status, published) => {
    updateState((prev) => ({
      ...prev,
      services: prev.services.map((s) => (s.id === id ? { ...s, status, published } : s)),
    }));
    toast(published ? 'Service published on Cellio (public fields only).' : `Service marked ${status}.`, 'success');
  };

  return (
    <div>
      <PageHeader
        title="Service Catalogue & Cellio Listings"
        subtitle="Publish selected repair services to the customer-facing Cellio platform without exposing internal costs or margins."
        actions={can('services', 'create') && <Button size="sm" icon={Plus} onClick={() => setShowAdd(true)}>Add Service</Button>}
      />

      <div className="mb-4 rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-2.5 text-xs text-[#103FA3] flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span><strong>Strict Separation:</strong> Internal labour cost, part purchase prices &amp; profit margins are <em>never</em> published in Cellio service listings.</span>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {state.services.map((svc) => (
          <Card key={svc.id}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-[#172033]">{svc.name}</div>
                <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                  <Badge tone="blue">{svc.category}</Badge>
                  {svc.modes.map((m) => <Badge key={m} tone="slate">{m}</Badge>)}
                </div>
              </div>
              <StatusPill status={svc.status} />
            </div>
            <p className="mt-2.5 text-xs text-[#475569]">{svc.description}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-lg p-3 border border-[#E2E8F0]">
              <div><span className="text-[#64748B] block text-[10px]">Starting Price</span><strong className="text-[#103FA3] tabular">From {formatINR(svc.startingPrice)}</strong></div>
              <div><span className="text-[#64748B] block text-[10px]">Est. Duration</span><strong>{svc.duration}</strong></div>
              <div><span className="text-[#64748B] block text-[10px]">Supported</span><span className="truncate block">{svc.brands}</span></div>
              <div><span className="text-[#64748B] block text-[10px]">Enquiries (Demo)</span><strong className="tabular">{svc.enquiries}</strong></div>
            </div>
            <div className="mt-3 pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
              <Button variant="ghost" size="xs" icon={Eye} onClick={() => setPreviewSvc(svc)}>Preview Public Listing</Button>
              <div className="flex gap-2">
                {svc.published ? (
                  <Button variant="secondary" size="xs" icon={Pause} onClick={() => setStatus(svc.id, 'Paused', false)}>Pause</Button>
                ) : (
                  <Button variant="soft" size="xs" icon={svc.status === 'Paused' ? Play : Store} onClick={() => setStatus(svc.id, 'Published', true)}>
                    Publish on Cellio
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Create Repair Service Listing" size="md">
        <form onSubmit={handleAdd} className="space-y-3">
          <div><label className="label-base">Service Name *</label><input className="input-base" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Android Screen Replacement" /></div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="label-base">Category</label>
              <select className="input-base" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {SERVICE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div><label className="label-base">Starting Price (₹) *</label><input className="input-base tabular" type="number" required value={form.startingPrice} onChange={(e) => setForm({ ...form, startingPrice: e.target.value })} /></div>
            <div><label className="label-base">Supported Brands</label><input className="input-base" value={form.brands} onChange={(e) => setForm({ ...form, brands: e.target.value })} placeholder="Samsung, Vivo, Redmi" /></div>
            <div><label className="label-base">Estimated Duration</label><input className="input-base" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} /></div>
          </div>
          <div><label className="label-base">Warranty Terms (if offered)</label><input className="input-base" value={form.warranty} onChange={(e) => setForm({ ...form, warranty: e.target.value })} /></div>
          <div><label className="label-base">Public Description</label><textarea className="input-base h-20" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div className="flex justify-end gap-2"><Button variant="secondary" type="button" onClick={() => setShowAdd(false)}>Cancel</Button><Button type="submit">Save Service</Button></div>
        </form>
      </Modal>

      <Modal open={!!previewSvc} onClose={() => setPreviewSvc(null)} title="Public Listing Preview (Customer View)" size="md">
        {previewSvc && (
          <div className="rounded-xl border border-[#DCE8FF] bg-[#F8FAFD] p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between"><Badge tone="blue">{previewSvc.category}</Badge><span className="text-[11px] font-semibold text-[#16865B]">{state.businessProfile.technicianAvailability}</span></div>
            <h3 className="text-base font-bold text-[#172033]">{previewSvc.name}</h3>
            <p className="text-[#475569]">{previewSvc.description}</p>
            <div className="text-lg font-extrabold text-[#1458DD] tabular">Starts at {formatINR(previewSvc.startingPrice)}</div>
            <div className="pt-2 border-t border-[#E2E8F0] space-y-1 text-[#475569]">
              <div><strong>Workshop:</strong> {state.businessProfile.name}</div>
              <div><strong>Area:</strong> {previewSvc.area} · <strong>Duration:</strong> {previewSvc.duration}</div>
              <div><strong>Modes:</strong> {previewSvc.modes.join(', ')}</div>
              <div><strong>Warranty:</strong> {previewSvc.warranty}</div>
            </div>
            <div className="pt-2 text-[10px] text-[#16865B] font-semibold">✓ Zero confidential labour cost, part cost, or margin exposed.</div>
          </div>
        )}
      </Modal>
    </div>
  );
}
