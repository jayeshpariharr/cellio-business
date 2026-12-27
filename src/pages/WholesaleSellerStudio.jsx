import React, { useMemo, useState } from 'react';
import {
  Plus, Eye, Package, Pause, Play, Trash2, Upload, Download,
  CheckCircle2, AlertTriangle, ShieldAlert,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, Badge, Modal, formatINR } from '../components/UI';
import { validateSlabs, computePoolAllocation } from '../utils/pricing';
import { EXTENSIBLE_TAXONOMY } from '../data/canonicalCatalog';
import { generateWholesaleCSVTemplate, parseWholesaleCSV, getVariantLabel } from '../utils/compatibility';

const PILLARS = EXTENSIBLE_TAXONOMY.filter((t) => t.id !== 'all' && t.id !== 'b2b_services');

const blankForm = () => ({
  id: '', canonicalPartId: '', mpn: '', merchantSku: '', pillar: 'spare_parts',
  subCategory: 'Displays & Touch Assemblies', category: 'Displays & Touch Assemblies',
  title: '', spec: '', qualityGrade: 'Compatible replacement', condition: 'New',
  img: '', totalStock: 50, publishedQty: 30, offlineReserved: 20, moq: 1, qtyIncrement: 1,
  packSize: '1 pc ESD tray', uom: 'unit', baseUnitPrice: 1200, mrp: 2400, gstRate: 18, taxInclusive: false,
  deliveryCoverage: 'Vapi, Daman, Silvassa, Valsad', leadTime: 'Same day / 24 hrs', warranty: '90 days testing warranty',
  replacementTerms: 'Unused with seal intact',
  compatibleVariantIds: [], evidenceNote: '', compatibilityLimitations: '',
  slabs: [
    { minQty: 1, maxQty: 4, unitPrice: 1150 },
    { minQty: 5, maxQty: 19, unitPrice: 1050 },
    { minQty: 20, maxQty: '', unitPrice: 950 },
  ],
});

export function WholesaleSellerStudio() {
  const {
    state, saveWholesaleListing, toggleWholesalePublished,
    bulkImportWholesaleListings, navigate, toast,
  } = useBusiness();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blankForm);
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvText, setCsvText] = useState('');

  const brands = state.deviceBrands || [];
  const models = state.deviceModels || [];
  const variants = state.deviceVariants || [];
  const canonicalParts = state.canonicalParts || [];

  const ownListings = (state.wholesaleCatalog || []).filter((w) => w.sellerOwned);
  const slabCheck = validateSlabs(form.slabs);
  const poolCheck = computePoolAllocation({ totalStock: form.totalStock, reservedOffline: form.offlineReserved, wholesaleQty: form.publishedQty });
  const pillarObj = PILLARS.find((p) => p.id === form.pillar) || PILLARS[0];

  const csvPreview = useMemo(
    () => (csvText.trim() ? parseWholesaleCSV(csvText, state.wholesaleCatalog || [], variants) : null),
    [csvText, state.wholesaleCatalog, variants]
  );

  const openCreate = () => { setForm(blankForm()); setOpen(true); };

  const openEdit = (w) => {
    const existingMapped = w.canonicalPartId
      ? (state.partCompatibilities || []).filter((pc) => pc.partId === w.canonicalPartId && pc.status !== 'incompatible').map((pc) => pc.deviceVariantId)
      : [];
    setForm({
      ...blankForm(),
      ...w,
      pillar: w.pillar || 'accessories',
      subCategory: w.subCategory || w.category || 'Accessories',
      compatibleVariantIds: existingMapped,
      slabs: (w.slabs || []).map((s) => ({ ...s, maxQty: s.maxQty ?? '' })),
    });
    setOpen(true);
  };

  const toggleVariant = (vid) => setForm((p) => ({
    ...p,
    compatibleVariantIds: p.compatibleVariantIds.includes(vid)
      ? p.compatibleVariantIds.filter((x) => x !== vid)
      : [...p.compatibleVariantIds, vid],
  }));

  const updateSlab = (i, k, v) => setForm((prev) => ({
    ...prev,
    slabs: prev.slabs.map((s, idx) => (idx === i ? { ...s, [k]: v } : s)),
  }));

  const handleSave = (e) => {
    e.preventDefault();
    if (saveWholesaleListing({ ...form, category: form.subCategory })) setOpen(false);
  };

  const downloadTemplate = () => {
    const blob = new Blob([generateWholesaleCSVTemplate()], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cellio-wholesale-import-template.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast('Downloaded CSV import template.', 'info');
  };

  const handleCsvFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result || ''));
    reader.readAsText(f);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Wholesale Catalogue Manager"
        subtitle="Publish products to the B2B Marketplace, map multiple exact device variants, manage stock pools, slabs, and bulk CSV imports."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" icon={Upload} onClick={() => { setCsvText(''); setCsvOpen(true); }}>Bulk CSV Import</Button>
            <Button size="sm" variant="secondary" icon={Eye} onClick={() => navigate('wholesale')}>Preview Marketplace</Button>
            <Button size="sm" icon={Plus} onClick={openCreate}>New Wholesale Listing</Button>
          </div>
        }
      />

      <div className="rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-2.5 text-xs text-[#103FA3] flex items-start gap-2">
        <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
        <span>
          <strong>Compatibility Governance Rule:</strong> Supplier-declared compatibility mappings are always labeled <em>Supplier Declared</em> (or <em>Unverified</em> when no evidence is attached) — they NEVER automatically become Cellio Verified claims.
        </span>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {ownListings.map((w) => {
          const compatCount = w.canonicalPartId
            ? (state.partCompatibilities || []).filter((pc) => pc.partId === w.canonicalPartId && pc.status !== 'incompatible').length
            : (w.compatibility || []).length;
          return (
            <Card key={w.id}>
              <div className="flex items-start gap-3">
                <div className="w-16 h-16 rounded-xl bg-[#F8FAFD] border border-[#E2E8F0] p-1.5 flex items-center justify-center shrink-0">
                  {w.img ? <img referrerpolicy="no-referrer" src={w.img} alt={w.title} className="max-h-full max-w-full object-contain" /> : <Package className="h-6 w-6 text-[#94A3B8]" />}
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={w.published !== false ? 'green' : 'slate'}>{w.published !== false ? 'Live in Marketplace' : 'Draft / Paused'}</Badge>
                    <Badge tone="blue">{w.subCategory || w.category}</Badge>
                    <Badge tone="amber">{compatCount} compat</Badge>
                  </div>
                  <h3 className="text-sm font-extrabold text-[#172033] truncate">{w.title}</h3>
                  <div className="text-[11px] text-[#475569] tabular">
                    SKU: <strong>{w.merchantSku || '—'}</strong> · Total: <strong>{w.totalStock}</strong> · Published B2B: <strong className="text-[#1458DD]">{w.publishedQty}</strong> · Offline: <strong>{w.offlineReserved}</strong>
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {(w.slabs || []).map((s, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-[#EFF5FF] text-[#103FA3] text-[10px] font-bold tabular">
                        {s.minQty}{s.maxQty == null ? '+' : `–${s.maxQty}`}: {formatINR(s.unitPrice)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#64748B]">MOQ {w.moq} · {w.packSize}</span>
                <div className="flex gap-1.5">
                  <Button size="xs" variant="secondary" onClick={() => openEdit(w)}>Edit &amp; Compat</Button>
                  <Button size="xs" variant={w.published !== false ? 'secondary' : 'success'} icon={w.published !== false ? Pause : Play} onClick={() => toggleWholesalePublished(w.id)}>
                    {w.published !== false ? 'Pause' : 'Publish'}
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* CREATE / EDIT WHOLESALE LISTING WITH MULTI-DEVICE COMPATIBILITY */}
      <Modal open={open} onClose={() => setOpen(false)} title={form.id ? 'Edit Wholesale Listing & Compatibility' : 'Create Wholesale Listing'} size="xl">
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <label className="space-y-1 sm:col-span-2">
              <span className="label-base">Product Title *</span>
              <input className="input-base" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. iPhone 13 Soft OLED Assembly" />
            </label>
            <label className="space-y-1">
              <span className="label-base">Merchant SKU</span>
              <input className="input-base" value={form.merchantSku} onChange={(e) => setForm({ ...form, merchantSku: e.target.value })} placeholder="e.g. APX-IP13-OLED-B" />
            </label>
            <label className="space-y-1">
              <span className="label-base">Category Pillar</span>
              <select className="input-base" value={form.pillar} onChange={(e) => {
                const nextP = PILLARS.find((x) => x.id === e.target.value) || PILLARS[0];
                setForm({ ...form, pillar: nextP.id, subCategory: nextP.subcategories[0] || nextP.label });
              }}>
                {PILLARS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </label>
            <label className="space-y-1">
              <span className="label-base">Subcategory</span>
              <select className="input-base" value={form.subCategory} onChange={(e) => setForm({ ...form, subCategory: e.target.value })}>
                {(pillarObj?.subcategories || []).map((sc) => <option key={sc}>{sc}</option>)}
              </select>
            </label>
            <label className="space-y-1">
              <span className="label-base">Link Canonical Part (optional)</span>
              <select className="input-base" value={form.canonicalPartId} onChange={(e) => {
                const cp = canonicalParts.find((x) => x.id === e.target.value);
                setForm({ ...form, canonicalPartId: e.target.value, mpn: cp?.mpn || form.mpn });
              }}>
                <option value="">Create new canonical entry</option>
                {canonicalParts.map((cp) => <option key={cp.id} value={cp.id}>{cp.mpn} — {cp.name}</option>)}
              </select>
            </label>
            <label className="space-y-1"><span className="label-base">MPN (Part Number)</span><input className="input-base" value={form.mpn} onChange={(e) => setForm({ ...form, mpn: e.target.value })} /></label>
            <label className="space-y-1"><span className="label-base">Quality Grade</span><input className="input-base" value={form.qualityGrade} onChange={(e) => setForm({ ...form, qualityGrade: e.target.value })} /></label>
            <label className="space-y-1"><span className="label-base">Condition</span><input className="input-base" value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })} /></label>
            <label className="space-y-1 sm:col-span-2"><span className="label-base">Specs / Description</span><input className="input-base" value={form.spec} onChange={(e) => setForm({ ...form, spec: e.target.value })} placeholder="Key specs, connector type, test status…" /></label>
            <label className="space-y-1"><span className="label-base">Image URL (optional)</span><input className="input-base" value={form.img} onChange={(e) => setForm({ ...form, img: e.target.value })} placeholder="https://…" /></label>
          </div>

          {/* Multi-Device Exact Variant Compatibility Mapper */}
          <div className="rounded-xl border border-[#DCE8FF] bg-[#F8FAFD] p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-extrabold text-[#103FA3]">Compatible Device Variants (Saved as Supplier Declared — Not Auto-Verified)</span>
              <Badge tone="blue">{form.compatibleVariantIds.length} selected</Badge>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-40 overflow-y-auto">
              {variants.map((v) => {
                const checked = form.compatibleVariantIds.includes(v.id);
                return (
                  <label key={v.id} className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 cursor-pointer text-[11px] ${checked ? 'border-[#1458DD] bg-[#EFF5FF] font-bold text-[#103FA3]' : 'border-[#E2E8F0] bg-white text-[#475569]'}`}>
                    <input type="checkbox" checked={checked} onChange={() => toggleVariant(v.id)} />
                    <span className="truncate">{getVariantLabel(v, models, brands)}</span>
                  </label>
                );
              })}
            </div>
            <div className="grid sm:grid-cols-2 gap-2 pt-1">
              <input className="input-base bg-white" placeholder="Evidence source note (e.g. Supplier spec sheet ref)" value={form.evidenceNote} onChange={(e) => setForm({ ...form, evidenceNote: e.target.value })} />
              <input className="input-base bg-white" placeholder="Limitations (e.g. True Tone transfer needed)" value={form.compatibilityLimitations} onChange={(e) => setForm({ ...form, compatibilityLimitations: e.target.value })} />
            </div>
          </div>

          <div className="rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] p-3 space-y-2">
            <div className="font-extrabold text-[#103FA3]">Unified Stock Pool Allocation (No Double Selling)</div>
            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1"><span className="font-bold">Total Stock</span><input type="number" className="input-base bg-white tabular" value={form.totalStock} onChange={(e) => setForm({ ...form, totalStock: e.target.value })} /></label>
              <label className="space-y-1"><span className="font-bold">Publish B2B</span><input type="number" className="input-base bg-white tabular" value={form.publishedQty} onChange={(e) => setForm({ ...form, publishedQty: e.target.value })} /></label>
              <label className="space-y-1"><span className="font-bold">Keep Offline</span><input type="number" className="input-base bg-white tabular" value={form.offlineReserved} onChange={(e) => setForm({ ...form, offlineReserved: e.target.value })} /></label>
            </div>
            {!poolCheck.valid && <div className="text-[#C93636] font-bold">Allocated ({Number(form.publishedQty) + Number(form.offlineReserved)}) exceeds total stock ({form.totalStock})!</div>}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <label className="space-y-1"><span className="label-base">MOQ (1 ok!)</span><input type="number" className="input-base tabular" value={form.moq} onChange={(e) => setForm({ ...form, moq: e.target.value })} /></label>
            <label className="space-y-1"><span className="label-base">Qty Step</span><input type="number" className="input-base tabular" value={form.qtyIncrement} onChange={(e) => setForm({ ...form, qtyIncrement: e.target.value })} /></label>
            <label className="space-y-1"><span className="label-base">Base Rate (₹)</span><input type="number" className="input-base tabular" value={form.baseUnitPrice} onChange={(e) => setForm({ ...form, baseUnitPrice: e.target.value })} /></label>
            <label className="space-y-1"><span className="label-base">GST %</span><input type="number" className="input-base tabular" value={form.gstRate} onChange={(e) => setForm({ ...form, gstRate: e.target.value })} /></label>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-[#172033]">Quantity Pricing Slabs</span>
              <button type="button" onClick={() => setForm((p) => ({ ...p, slabs: [...p.slabs, { minQty: '', maxQty: '', unitPrice: '' }] }))} className="text-[#1458DD] font-bold">+ Add Slab</button>
            </div>
            {form.slabs.map((s, idx) => (
              <div key={idx} className="grid grid-cols-7 gap-1.5 items-center">
                <input type="number" placeholder="Min" className="input-base col-span-2 tabular" value={s.minQty} onChange={(e) => updateSlab(idx, 'minQty', e.target.value)} />
                <input type="number" placeholder="Max (∞)" className="input-base col-span-2 tabular" value={s.maxQty} onChange={(e) => updateSlab(idx, 'maxQty', e.target.value)} />
                <input type="number" placeholder="₹/unit" className="input-base col-span-2 tabular" value={s.unitPrice} onChange={(e) => updateSlab(idx, 'unitPrice', e.target.value)} />
                <button type="button" onClick={() => setForm((p) => ({ ...p, slabs: p.slabs.filter((_, j) => j !== idx) }))} className="text-[#C93636] flex justify-center"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
            {!slabCheck.valid && <div className="text-[#C93636] font-bold">{slabCheck.error}</div>}
          </div>

          <div className="grid sm:grid-cols-2 gap-2">
            <label className="space-y-1"><span className="label-base">Delivery Coverage</span><input className="input-base" value={form.deliveryCoverage} onChange={(e) => setForm({ ...form, deliveryCoverage: e.target.value })} /></label>
            <label className="space-y-1"><span className="label-base">Warranty Terms</span><input className="input-base" value={form.warranty} onChange={(e) => setForm({ ...form, warranty: e.target.value })} /></label>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={!slabCheck.valid || !poolCheck.valid}>Save &amp; Publish to Marketplace</Button>
          </div>
        </form>
      </Modal>

      {/* BULK CSV CATALOGUE IMPORT MODAL */}
      <Modal
        open={csvOpen}
        onClose={() => setCsvOpen(false)}
        title="Bulk Wholesale Catalogue Import (CSV)"
        size="xl"
        footer={csvPreview && csvPreview.summary.valid > 0 && (
          <Button size="sm" icon={CheckCircle2} onClick={() => {
            const count = bulkImportWholesaleListings(csvPreview.rows);
            if (count > 0) { setCsvOpen(false); setCsvText(''); }
          }}>
            Confirm Import ({csvPreview.summary.valid} Valid Row{csvPreview.summary.valid === 1 ? '' : 's'})
          </Button>
        )}
      >
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#EFF5FF] border border-[#DCE8FF] p-3">
            <div className="text-[#103FA3]">
              <strong>Safe Import:</strong> Detects duplicate SKUs, validates stock pools &amp; model numbers, and never auto-verifies compatibility claims.
            </div>
            <div className="flex gap-2">
              <Button size="xs" variant="secondary" icon={Download} onClick={downloadTemplate}>Download Template</Button>
              <Button size="xs" onClick={() => setCsvText(generateWholesaleCSVTemplate())}>Load Sample CSV</Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input type="file" accept=".csv,text/csv" onChange={handleCsvFile} className="text-xs" />
          </div>

          <textarea
            className="input-base font-mono text-[11px] min-h-[120px]"
            placeholder="Or paste CSV rows here…"
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
          />

          {csvPreview && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                <Badge tone="blue">{csvPreview.summary.total} Total Rows</Badge>
                <Badge tone="green">{csvPreview.summary.valid} Valid</Badge>
                {csvPreview.summary.invalid > 0 && <Badge tone="red">{csvPreview.summary.invalid} Errors</Badge>}
                {csvPreview.summary.duplicates > 0 && <Badge tone="amber">{csvPreview.summary.duplicates} Duplicate SKUs</Badge>}
              </div>
              <div className="rounded-xl border border-[#E2E8F0] overflow-x-auto">
                <table className="w-full text-[11px]">
                  <thead className="bg-[#F8FAFD] border-b border-[#E2E8F0] text-[#64748B]">
                    <tr>
                      <th className="px-2.5 py-2 text-left">Row</th>
                      <th className="px-2.5 py-2 text-left">SKU</th>
                      <th className="px-2.5 py-2 text-left">Title</th>
                      <th className="px-2.5 py-2 text-left">Compat Status</th>
                      <th className="px-2.5 py-2 text-left">Status / Errors</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {csvPreview.rows.map((r) => (
                      <tr key={r.rowNum}>
                        <td className="px-2.5 py-2">{r.rowNum}</td>
                        <td className="px-2.5 py-2 font-bold">{r.data.merchantSku}</td>
                        <td className="px-2.5 py-2">{r.data.title}</td>
                        <td className="px-2.5 py-2"><Badge tone="blue">{r.compatibilityStatus}</Badge></td>
                        <td className="px-2.5 py-2">
                          {r.valid ? (
                            <span className="text-[#16865B] font-bold">{r.autoPublish ? 'Ready (Publish)' : 'Valid (Draft — no evidence)'}</span>
                          ) : (
                            <span className="text-[#C93636] font-bold inline-flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> {r.errors.join('; ')}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
