import React, { useState, useMemo } from 'react';
import {
  Plus, Repeat, Store, ShieldCheck, BatteryCharging, Camera, Video,
  FileText, CheckCircle2, AlertTriangle, Printer, ClipboardCheck,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import {
  PageHeader, Card, Button, Badge, StatusPill, Modal, formatINR,
} from '../components/UI';
import { REPICK_GRADES } from '../constants/config';
import {
  DEVICE_CATEGORIES,
  INSPECTION_STATES,
  PART_ORIGIN_TYPES,
  REPAIR_HISTORY_MODES,
  getCategorySchema,
  summarizeInspection,
  buildPublicDevicePassport,
} from '../data/pdpSchemas';

export function RepickExchange() {
  const { state, updateState, checkDuplicateIMEI, can, canViewPurchasePrice, canViewMargins, toast, genId, nowDate } = useBusiness();
  const [showAdd, setShowAdd] = useState(false);
  const [inspectDev, setInspectDev] = useState(null);
  const [passportDev, setPassportDev] = useState(null);
  const [newRepair, setNewRepair] = useState({ component: 'Battery', date: '', partOrigin: PART_ORIGIN_TYPES[1], provider: '', note: '' });

  const [form, setForm] = useState({
    category: 'smartphone',
    source: 'Customer Exchange',
    brand: '', model: '', modelNumber: '', storage: '128GB', ram: '', color: '',
    imei: '', batteryStatus: 'measured', batteryHealth: 85, batteryCycles: '', batterySource: 'OS Settings screenshot', batteryReplaced: 'Unknown',
    cosmeticGrade: 'Excellent', functionalStatus: 'Inspection pending',
    repairHistoryMode: 'Repair history unknown', repairHistory: 'Repair history unknown',
    knownDefects: '', includedAccessories: 'Device only (confirm charger/box)',
    ownershipDoc: 'Signed declaration + bill check pending',
    purchaseCost: '', refurbCost: 0, expectedResale: '', warranty: '7 days counter testing warranty',
    actualPhotos: [],
    hasVideo: false,
    videoName: '',
  });

  const activeSchema = useMemo(() => getCategorySchema(form.category), [form.category]);

  const handlePhotoUpload = (e) => {
    const files = Array.from(e.target.files || []).slice(0, 8);
    if (!files.length) return;
    files.forEach((f, idx) => {
      const reader = new FileReader();
      reader.onload = () => {
        setForm((prev) => ({
          ...prev,
          actualPhotos: [
            ...prev.actualPhotos,
            { label: activeSchema.mediaAngles[prev.actualPhotos.length + idx] || `Actual Photo ${prev.actualPhotos.length + 1}`, url: reader.result },
          ].slice(0, 10),
        }));
      };
      reader.readAsDataURL(f);
    });
    e.target.value = '';
  };

  const handleVideoSelect = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setForm((prev) => ({ ...prev, hasVideo: true, videoName: f.name }));
    toast(`Attached working video reference: ${f.name} (local preview).`, 'info');
  };

  const handleAdd = (e) => {
    e.preventDefault();
    if (!form.brand || !form.model || !form.expectedResale) {
      toast('Brand, model & expected resale price are required.', 'error');
      return;
    }
    if (form.imei) {
      const dup = checkDuplicateIMEI(form.imei);
      if (dup) {
        toast(`Duplicate IMEI/Serial blocked: already in ${dup.where}`, 'error');
        return;
      }
    }
    const schema = getCategorySchema(form.category);
    const defaultChecks = Object.fromEntries(schema.repickChecks.map((k) => [k, 'Not Tested']));
    updateState((prev) => ({
      ...prev,
      repickDevices: [
        {
          id: genId('RP'),
          ...form,
          batteryHealth: schema.hasBattery && form.batteryStatus === 'measured' ? (Number(form.batteryHealth) || 0) : null,
          batteryStatusLabel: schema.hasBattery ? (form.batteryStatus === 'measured' ? 'Measured' : form.batteryStatus) : 'Not applicable',
          purchaseCost: Number(form.purchaseCost) || 0,
          refurbCost: Number(form.refurbCost) || 0,
          expectedResale: Number(form.expectedResale) || 0,
          status: 'Under Inspection',
          published: false,
          photos: form.actualPhotos.length,
          inspectionChecks: defaultChecks,
          inspectionDate: nowDate(),
          inspectorName: prev.businessProfile.ownerName || 'Merchant Staff',
          repairItems: [],
          isSampleVideo: false,
          branchId: prev.activeBranchId === 'all' ? 'b1' : prev.activeBranchId,
          intakeDate: nowDate(),
        },
        ...prev.repickDevices,
      ],
    }));
    setShowAdd(false);
    setForm({ ...form, brand: '', model: '', modelNumber: '', imei: '', knownDefects: '', purchaseCost: '', expectedResale: '', actualPhotos: [], hasVideo: false, videoName: '' });
    toast('RePick device logged! Open Checklist to complete tests & mark Ready for Sale.', 'success');
  };

  const updateCheck = (devId, checkName, status) => {
    updateState((prev) => ({
      ...prev,
      repickDevices: prev.repickDevices.map((d) => {
        if (d.id !== devId) return d;
        const nextChecks = { ...(d.inspectionChecks || {}), [checkName]: status };
        const sch = getCategorySchema(d.category || 'smartphone');
        const sum = summarizeInspection(nextChecks, sch.repickChecks);
        return { ...d, inspectionChecks: nextChecks, inspectionDate: nowDate(), functionalStatus: sum.summaryLabel };
      }),
    }));
    setInspectDev((prev) => {
      if (!prev || prev.id !== devId) return prev;
      const nextChecks = { ...(prev.inspectionChecks || {}), [checkName]: status };
      const sch = getCategorySchema(prev.category || 'smartphone');
      return { ...prev, inspectionChecks: nextChecks, inspectionDate: nowDate(), functionalStatus: summarizeInspection(nextChecks, sch.repickChecks).summaryLabel };
    });
  };

  const addUnitPhotos = (devId, e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    files.forEach((f) => {
      const reader = new FileReader();
      reader.onload = () => {
        updateState((prev) => ({
          ...prev,
          repickDevices: prev.repickDevices.map((d) => {
            if (d.id !== devId) return d;
            const list = [...(d.actualPhotos || []), { label: `Actual Photo ${(d.actualPhotos?.length || 0) + 1}`, url: reader.result }].slice(0, 10);
            return { ...d, actualPhotos: list, photos: list.length };
          }),
        }));
      };
      reader.readAsDataURL(f);
    });
    toast(`Added ${files.length} actual device photo(s) to unit ${devId}.`, 'success');
  };

  const addRepairHistoryItem = () => {
    if (!inspectDev || !newRepair.component) return;
    updateState((prev) => ({
      ...prev,
      repickDevices: prev.repickDevices.map((d) =>
        d.id === inspectDev.id
          ? {
              ...d,
              repairHistoryMode: 'Documented repair history',
              repairItems: [...(d.repairItems || []), { ...newRepair, id: `RH-${Date.now().toString(36)}` }],
            }
          : d
      ),
    }));
    setInspectDev((prev) => prev ? {
      ...prev,
      repairHistoryMode: 'Documented repair history',
      repairItems: [...(prev.repairItems || []), { ...newRepair, id: `RH-${Date.now().toString(36)}` }],
    } : prev);
    setNewRepair({ component: 'Battery', date: '', partOrigin: PART_ORIGIN_TYPES[1], provider: '', note: '' });
    toast('Repair history entry saved.', 'success');
  };

  const markReadyForSale = (id) => {
    const dev = state.repickDevices.find((d) => d.id === id);
    if (!dev) return;
    if ((dev.photos || 0) < 1) {
      return toast('Upload at least 1 actual device photograph before marking Ready for Sale.', 'error');
    }
    updateState((prev) => ({
      ...prev,
      repickDevices: prev.repickDevices.map((d) => (d.id === id ? { ...d, status: 'Ready for Sale' } : d)),
    }));
    toast(`${id} marked Ready for Sale — you can now Publish on Cellio.`, 'success');
  };

  const togglePublish = (id) => {
    const dev = state.repickDevices.find((d) => d.id === id);
    if (!dev) return;
    if (!dev.published) {
      if (state.verificationTier === 'unverified') return toast('Verify business before publishing publicly.', 'warning');
      if ((dev.photos || 0) < 1 || dev.status !== 'Ready for Sale') {
        return toast('Publish blocked: attach ≥1 actual photo and mark Ready for Sale first.', 'error');
      }
    }
    updateState((prev) => ({
      ...prev,
      repickDevices: prev.repickDevices.map((d) => (d.id === id ? { ...d, published: !d.published } : d)),
    }));
    toast(!dev.published ? 'RePick published (zero purchase cost / full IMEI / PII exposed).' : 'RePick listing paused.', 'success');
  };

  const passportData = passportDev ? buildPublicDevicePassport(passportDev) : null;

  return (
    <div>
      <PageHeader
        title="RePick & Exchange Management"
        subtitle="Universal 12-category intake, multi-angle actual photos/video, inspection checklist, Device Passport & Cellio publishing."
        actions={can('repick', 'create') && <Button size="sm" icon={Plus} onClick={() => setShowAdd(true)}>Add Buyback / Exchange</Button>}
      />

      {/* Grade Legend */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
        {REPICK_GRADES.map((g) => (
          <div key={g.id} className="card-base p-3.5 text-xs">
            <Badge tone={g.id === 'Pristine' ? 'green' : g.id === 'Excellent' ? 'blue' : 'amber'}>{g.label}</Badge>
            <p className="mt-1.5 text-[#64748B] leading-snug">{g.desc}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 rounded-xl border border-[#F6DF98] bg-[#FFF3D1] px-4 py-2.5 text-xs text-[#8A5A00] flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span><strong>Transparency Rule:</strong> Cosmetic grade, battery health, repair history &amp; functional tests stay <em>independent</em>. Device Passport strips full IMEI, purchase cost &amp; owner PII before sharing.</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {state.repickDevices.map((d) => {
          const schema = getCategorySchema(d.category || 'smartphone');
          const insp = d.inspectionChecks ? summarizeInspection(d.inspectionChecks, schema.repickChecks) : null;
          const totalCost = (d.purchaseCost || 0) + (d.refurbCost || 0);
          const estMargin = (d.expectedResale || 0) - totalCost;
          return (
            <Card key={d.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-bold text-[#172033]">{d.brand} {d.model}{d.storage ? ` · ${d.storage}` : ''}</span>
                    <Badge tone="slate">{schema.label}</Badge>
                    <Badge tone={d.cosmeticGrade === 'Pristine' ? 'green' : d.cosmeticGrade === 'Excellent' ? 'blue' : 'amber'}>
                      Cosmetic: {d.cosmeticGrade}
                    </Badge>
                  </div>
                  <div className="text-[11px] text-[#64748B] mt-1 font-mono">
                    {d.id} · {d.source} · {d.color || 'N/A'} {d.imei ? `· ••••${d.imei.slice(-4)}` : ''}
                  </div>
                </div>
                <StatusPill status={d.status} />
              </div>

              {d.actualPhotos?.length > 0 && (
                <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
                  {d.actualPhotos.slice(0, 4).map((ph, i) => (
                    <img key={i} src={ph.url} alt={ph.label} className="h-14 w-14 rounded-lg object-cover border border-[#E2E8F0] shrink-0" />
                  ))}
                </div>
              )}

              <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs bg-slate-50 rounded-lg p-3 border border-[#E2E8F0]">
                {schema.hasBattery ? (
                  <div>
                    <span className="text-[#64748B] block text-[10px]">Battery Health</span>
                    <span className="font-bold inline-flex items-center gap-1">
                      <BatteryCharging className="h-3.5 w-3.5 text-[#16865B]" />
                      {typeof d.batteryHealth === 'number' && d.batteryHealth > 0 ? `${d.batteryHealth}%` : (d.batteryStatusLabel || 'Not measured')}
                    </span>
                  </div>
                ) : (
                  <div><span className="text-[#64748B] block text-[10px]">Power</span><span className="font-semibold">No battery (Mains)</span></div>
                )}
                <div>
                  <span className="text-[#64748B] block text-[10px]">Functional Test</span>
                  <span className="font-semibold text-[#172033]">{insp ? insp.summaryLabel : d.functionalStatus}</span>
                </div>
                <div>
                  <span className="text-[#64748B] block text-[10px]">Actual Media</span>
                  <span className="font-semibold">{d.photos || 0} photo(s){d.hasVideo ? ' + Video' : ''}</span>
                </div>
              </div>

              <div className="mt-3 space-y-1 text-xs text-[#475569]">
                <div><strong>Ownership Doc:</strong> {d.ownershipDoc}</div>
                <div><strong>Repair History:</strong> {d.repairHistoryMode || d.repairHistory || 'Unknown (≠ never repaired)'}</div>
                {d.knownDefects && <div><strong>Know Before You Buy:</strong> {d.knownDefects}</div>}
              </div>

              <div className="mt-3 pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-3 text-xs tabular">
                  {canViewPurchasePrice && <span>Buy: <strong>{formatINR(d.purchaseCost)}</strong></span>}
                  <span>Resale: <strong className="text-[#103FA3]">{formatINR(d.expectedResale)}</strong></span>
                  {canViewMargins && <span className="text-[#16865B]">Margin: <strong>{formatINR(estMargin)}</strong></span>}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <label className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] font-bold text-[#172033] hover:border-[#1458DD] cursor-pointer">
                    <Camera className="h-3 w-3 text-[#1458DD]" /> + Photo
                    <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => addUnitPhotos(d.id, e)} />
                  </label>
                  <Button size="xs" variant="secondary" icon={ClipboardCheck} onClick={() => setInspectDev(d)}>Checklist</Button>
                  <Button size="xs" variant="ghost" icon={FileText} onClick={() => setPassportDev(d)}>Passport</Button>
                  {d.status !== 'Ready for Sale' && (
                    <Button size="xs" variant="amber" icon={CheckCircle2} onClick={() => markReadyForSale(d.id)}>Mark Ready</Button>
                  )}
                  <Button size="xs" variant={d.published ? 'ghost' : 'soft'} icon={Store} onClick={() => togglePublish(d.id)}>
                    {d.published ? 'Unpublish' : 'Publish'}
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Add Universal RePick Device Modal w/ Photo & Video Upload */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Exchange / Buyback Device (Universal 12 Categories)" size="lg">
        <form onSubmit={handleAdd} className="space-y-3 text-xs">
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="label-base">Device Category</label>
              <select className="input-base" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {DEVICE_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className="label-base">Source</label>
              <select className="input-base" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
                <option>Customer Exchange</option><option>Direct Buyback</option><option>Cellio Exchange Request</option>
              </select>
            </div>
            <div><label className="label-base">Brand *</label><input className="input-base" required value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} /></div>
            <div><label className="label-base">Model *</label><input className="input-base" required value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} /></div>
            <div><label className="label-base">Storage / Config</label><input className="input-base" value={form.storage} onChange={(e) => setForm({ ...form, storage: e.target.value })} placeholder="e.g. 128GB / 16GB+512GB" /></div>
            <div><label className="label-base">IMEI / Serial (kept masked)</label><input className="input-base font-mono" value={form.imei} onChange={(e) => setForm({ ...form, imei: e.target.value })} /></div>
            {activeSchema.hasBattery && (
              <>
                <div>
                  <label className="label-base">Battery Status</label>
                  <select className="input-base" value={form.batteryStatus} onChange={(e) => setForm({ ...form, batteryStatus: e.target.value })}>
                    <option value="measured">Measured %</option>
                    <option value="Not supported">Not supported</option>
                    <option value="Not measured">Not measured</option>
                    <option value="Not disclosed">Not disclosed</option>
                  </select>
                </div>
                {form.batteryStatus === 'measured' && (
                  <div><label className="label-base">Battery Health (%)</label><input className="input-base" type="number" max="100" min="1" value={form.batteryHealth} onChange={(e) => setForm({ ...form, batteryHealth: e.target.value })} /></div>
                )}
                <div><label className="label-base">Cycle Count (optional)</label><input className="input-base" value={form.batteryCycles} onChange={(e) => setForm({ ...form, batteryCycles: e.target.value })} placeholder="e.g. 312" /></div>
              </>
            )}
            <div>
              <label className="label-base">Cosmetic Grade (separate)</label>
              <select className="input-base" value={form.cosmeticGrade} onChange={(e) => setForm({ ...form, cosmeticGrade: e.target.value })}>
                {REPICK_GRADES.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
              </select>
            </div>
            <div>
              <label className="label-base">Repair History</label>
              <select className="input-base" value={form.repairHistoryMode} onChange={(e) => setForm({ ...form, repairHistoryMode: e.target.value })}>
                {REPAIR_HISTORY_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div><label className="label-base">Purchase Cost (₹ Private)</label><input className="input-base tabular" type="number" value={form.purchaseCost} onChange={(e) => setForm({ ...form, purchaseCost: e.target.value })} /></div>
            <div><label className="label-base">Refurb Cost (₹ Private)</label><input className="input-base tabular" type="number" value={form.refurbCost} onChange={(e) => setForm({ ...form, refurbCost: e.target.value })} /></div>
            <div><label className="label-base">Asking / Resale Price (₹) *</label><input className="input-base tabular" type="number" required value={form.expectedResale} onChange={(e) => setForm({ ...form, expectedResale: e.target.value })} /></div>
          </div>

          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFD] p-3 space-y-2">
            <div className="font-bold text-[#172033]">Actual Device Photos &amp; Working Video (Required before publishing)</div>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-lg bg-[#1458DD] text-white px-3 py-1.5 font-bold cursor-pointer">
                <Camera className="h-3.5 w-3.5" /> Upload Actual Photos ({form.actualPhotos.length})
                <input type="file" accept="image/*" multiple className="hidden" onChange={handlePhotoUpload} />
              </label>
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 font-bold cursor-pointer">
                <Video className="h-3.5 w-3.5 text-[#1458DD]" /> {form.hasVideo ? `Video: ${form.videoName}` : 'Attach Working Video'}
                <input type="file" accept="video/*" className="hidden" onChange={handleVideoSelect} />
              </label>
            </div>
            {form.actualPhotos.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pt-1">
                {form.actualPhotos.map((p, i) => (
                  <div key={i} className="shrink-0 text-center">
                    <img src={p.url} alt={p.label} className="h-14 w-14 rounded-lg object-cover border border-[#E2E8F0]" />
                    <div className="text-[9px] text-[#64748B] truncate w-14">{p.label}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div><label className="label-base">Know Before You Buy — Known Defects / Notes</label><input className="input-base" value={form.knownDefects} onChange={(e) => setForm({ ...form, knownDefects: e.target.value })} placeholder="Scratches, loose hinge, battery replaced, missing bill/charger..." /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button type="submit" icon={Repeat}>Save RePick Device</Button>
          </div>
        </form>
      </Modal>

      {/* Interactive Category-Specific Inspection Checklist + Repair History Editor */}
      <Modal open={!!inspectDev} onClose={() => setInspectDev(null)} title={inspectDev ? `Inspection & Repair History — ${inspectDev.id} (${inspectDev.brand} ${inspectDev.model})` : ''} size="xl">
        {inspectDev && (() => {
          const schema = getCategorySchema(inspectDev.category || 'smartphone');
          const checks = inspectDev.inspectionChecks || {};
          const sum = summarizeInspection(checks, schema.repickChecks);
          return (
            <div className="space-y-4 text-xs">
              <div className="rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong className="text-[#103FA3]">{schema.label} Inspection ({sum.total} checks)</strong>
                  <div className="text-[11px] text-[#334155]">
                    Applicable: <strong>{sum.applicable}</strong> · Passed: <strong>{sum.passed}</strong> · Failed: <strong>{sum.failed}</strong> · Partial: <strong>{sum.partiallyWorking}</strong> · Untested: <strong>{sum.notTested}</strong>
                  </div>
                </div>
                <Badge tone={sum.isComplete ? 'green' : 'amber'}>{sum.isComplete ? 'All Applicable Checked' : 'Incomplete — Do not claim 100% tested'}</Badge>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
                {schema.repickChecks.map((ck) => (
                  <div key={ck} className="rounded-lg border border-[#E2E8F0] p-2 flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#172033] text-[11px]">{ck}</span>
                    <select
                      className="rounded border border-[#CBD5E1] bg-[#F8FAFD] px-1.5 py-1 text-[10px] font-bold"
                      value={checks[ck] || 'Not Tested'}
                      onChange={(e) => updateCheck(inspectDev.id, ck, e.target.value)}
                    >
                      {INSPECTION_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#E2E8F0] pt-3 space-y-2">
                <div className="font-bold text-[#172033]">Documented Repair &amp; Parts History</div>
                {(inspectDev.repairItems || []).map((ri) => (
                  <div key={ri.id} className="rounded-lg bg-[#F8FAFD] border border-[#E2E8F0] px-3 py-1.5 flex flex-wrap justify-between gap-2">
                    <span><strong>{ri.component}</strong> · {ri.partOrigin} {ri.date ? `(${ri.date})` : ''}</span>
                    <span className="text-[#64748B]">{ri.note || ri.provider || '—'}</span>
                  </div>
                ))}
                <div className="grid sm:grid-cols-4 gap-2 pt-1">
                  <input className="input-base" placeholder="Component (e.g. Battery)" value={newRepair.component} onChange={(e) => setNewRepair({ ...newRepair, component: e.target.value })} />
                  <select className="input-base" value={newRepair.partOrigin} onChange={(e) => setNewRepair({ ...newRepair, partOrigin: e.target.value })}>
                    {PART_ORIGIN_TYPES.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                  <input className="input-base" placeholder="Note / Provider" value={newRepair.note} onChange={(e) => setNewRepair({ ...newRepair, note: e.target.value })} />
                  <Button size="sm" onClick={addRepairHistoryItem}>+ Add Repair Entry</Button>
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Printable PII-Safe Public Device Passport Modal */}
      <Modal open={!!passportDev} onClose={() => setPassportDev(null)} title={passportData ? `Device Passport — ${passportData.unitId}` : ''} size="lg">
        {passportData && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-[#F6DF98] bg-[#FFF3D1] px-3 py-2 text-[#8A5A00] flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{passportData.disclaimer}</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {[
                ['RePick Unit ID', passportData.unitId],
                ['Device & Category', `${passportData.brand} ${passportData.model} (${passportData.category})`],
                ['Configuration', passportData.configuration],
                ['Cosmetic Grade', passportData.cosmeticGrade],
                ['Masked Identifier', passportData.maskedIdentifier],
                ['Ownership Status', passportData.ownershipStatus],
                ['Inspection Date', passportData.inspectionDate],
                ['Inspected By', passportData.inspectedBy],
                ['Repair History', passportData.repairHistoryMode],
                ['Warranty', passportData.warranty],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFD] p-2.5">
                  <div className="text-[10px] font-bold uppercase text-[#64748B]">{k}</div>
                  <div className="font-bold text-[#172033] mt-0.5">{v}</div>
                </div>
              ))}
            </div>
            {passportData.hasBattery && passportData.battery && (
              <div className="rounded-lg border border-[#DCE8FF] bg-[#EFF5FF] p-3">
                <strong>Battery Info:</strong> Health {passportData.battery.healthPct} · Cycles: {passportData.battery.cycles} · Replaced: {passportData.battery.replaced} · Source: {passportData.battery.source}
              </div>
            )}
            <div className="rounded-lg border border-[#E2E8F0] p-3">
              <strong>Know Before You Buy:</strong> {passportData.knownDefects}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button size="sm" variant="secondary" icon={Printer} onClick={() => window.print()}>Print Public Passport</Button>
              <Button size="sm" onClick={() => setPassportDev(null)}>Done</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
