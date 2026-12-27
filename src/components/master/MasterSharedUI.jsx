import React, { useState } from 'react';
import {
  ExternalLink, ImageOff, Bookmark, Plus, Wrench, ShieldAlert, AlertTriangle,
  CheckCircle2, Layers, Cpu, BatteryCharging, Camera, Smartphone, Volume2, Box,
  Zap, Link2, Sparkles,
} from 'lucide-react';
import { Badge, Button, Modal, formatINR } from '../UI';
import {
  VERIFICATION_STATES,
  MATCH_CLASSIFICATIONS,
  CATALOG_REQUEST_TYPES,
  computeSharedStockForPart,
  isDirectImageUrl,
  canPublishMasterRecord,
} from '../../utils/masterCatalog';
import { PART_QUALITY_CATEGORIES } from '../../constants/config';

export function VerificationBadge({ stateId }) {
  const cfg = VERIFICATION_STATES[stateId] || VERIFICATION_STATES.verification_pending;
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
}

export function MatchBadge({ matchType }) {
  const cfg = MATCH_CLASSIFICATIONS[matchType] || MATCH_CLASSIFICATIONS.possible_alternative;
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
}

export function CategoryPlaceholderIcon({ category, className = 'h-7 w-7 text-[#64748B]' }) {
  const c = String(category || '').toLowerCase();
  if (c.includes('camera')) return <Camera className={className} />;
  if (c.includes('power') || c.includes('battery') || c.includes('charg')) return <BatteryCharging className={className} />;
  if (c.includes('display')) return <Smartphone className={className} />;
  if (c.includes('audio')) return <Volume2 className={className} />;
  if (c.includes('housing')) return <Box className={className} />;
  if (c.includes('cable') || c.includes('wireless') || c.includes('adapter')) return <Zap className={className} />;
  return <Cpu className={className} />;
}

// Honest media block: renders <img> ONLY when a verified direct image URL exists (e.g. SP-0001).
// Never treats source webpage URLs as direct image URLs.
export function MasterMediaPreview({ directPhotoUrl, sourceUrl, category, title, size = 'md' }) {
  const [imgErr, setImgErr] = useState(false);
  const hasDirect = isDirectImageUrl(directPhotoUrl) && !imgErr;
  const hClass = size === 'sm' ? 'h-14 w-14' : size === 'lg' ? 'h-52 w-full' : 'h-32 w-full';

  if (hasDirect) {
    return (
      <div className={`relative ${hClass} rounded-xl border border-[#E2E8F0] bg-white overflow-hidden flex items-center justify-center`}>
        <img
          src={directPhotoUrl}
          alt={title || category || 'Master product reference'}
          loading="lazy"
          onError={() => setImgErr(true)}
          className="h-full w-full object-contain p-1.5"
        />
        {size === 'lg' && (
          <span className="absolute bottom-2 left-2 rounded-md bg-[#15243B]/85 px-2 py-0.5 text-[10px] font-semibold text-white">
            Direct supplier reference photo (not actual merchant stock)
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={`${hClass} rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFD] flex flex-col items-center justify-center text-center p-2 gap-1`}>
      <CategoryPlaceholderIcon category={category} className={size === 'sm' ? 'h-5 w-5 text-[#64748B]' : 'h-7 w-7 text-[#64748B]'} />
      {size !== 'sm' && (
        <>
          <span className="text-[11px] font-semibold text-[#475569]">No direct image embedded</span>
          <span className="text-[10px] text-[#94A3B8] flex items-center gap-1">
            <ImageOff className="h-3 w-3" /> Placeholder only · Do not scrape
          </span>
          {sourceUrl && (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-[#1458DD] hover:underline"
            >
              View source page <ExternalLink className="h-2.5 w-2.5" />
            </a>
          )}
        </>
      )}
    </div>
  );
}

export function AddToInventoryModal({ open, onClose, item, kind = 'exact_part', compatRows = [], suppliers = [], branches = [], onSave }) {
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || '');
  const [qty, setQty] = useState(10);
  const [purchaseCost, setPurchaseCost] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [quality, setQuality] = useState(
    item?.qualityClaim && /original|oem/i.test(item.qualityClaim)
      ? PART_QUALITY_CATEGORIES[1] // Keep honest default until merchant verifies documentation
      : PART_QUALITY_CATEGORIES[1]
  );
  const [batch, setBatch] = useState('LOT-001');
  const [revision, setRevision] = useState('');
  const [warranty, setWarranty] = useState('90 days replacement warranty');
  const [location, setLocation] = useState('Bin M1');
  const [branchId, setBranchId] = useState(branches[0]?.id || 'b1');
  const [notes, setNotes] = useState('');

  if (!item) return null;
  const distinctModels = Array.from(
    new Set(
      compatRows.length
        ? compatRows.map((c) => `${c.brand} ${c.model}`)
        : item.modelsNamed || (item.brand && item.model ? [`${item.brand} ${item.model}`] : [])
    )
  );
  const distinctCodes = Array.from(new Set(compatRows.map((c) => c.modelCode).filter(Boolean)));

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      kind,
      supplierId,
      qty: Number(qty) || 1,
      purchaseCost: Number(purchaseCost) || 0,
      sellingPrice: Number(sellingPrice) || 0,
      quality,
      batch,
      revision,
      warranty,
      location,
      branchId,
      notes,
      compatible: distinctModels,
      compatibleCodes: distinctCodes,
    });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={`Add to My Inventory — ${item.id}`} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] p-3">
          <div className="font-bold text-[#103FA3] text-sm">{item.name || `${item.brand} ${item.model} ${item.partType}`}</div>
          <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] text-[#334155]">
            <span>ID: <strong className="font-mono">{item.id}</strong></span>
            {(item.supplierSku || item.manufacturerSku) && <span>· SKU: <strong className="font-mono">{item.supplierSku || item.manufacturerSku}</strong></span>}
            {item.mpnMarkingsRaw && <span>· Markings: <strong className="font-mono">{item.mpnMarkingsRaw}</strong></span>}
          </div>
          {distinctModels.length > 1 && kind !== 'named_accessory' && (
            <div className="mt-2 rounded-lg bg-white border border-[#DCE8FF] px-2.5 py-1.5 text-[11px] text-[#103FA3] flex items-start gap-1.5">
              <Layers className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#1458DD]" />
              <span>
                <strong>Shared Inventory Pool:</strong> Adding <strong>{qty}</strong> unit(s) creates <strong>ONE physical lot</strong> shared across {distinctModels.length} compatible models ({distinctModels.join(', ')}). Consuming 1 leaves {Math.max(0, (Number(qty) || 0) - 1)} across all of them.
              </span>
            </div>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="label-base">Supplier</label>
            <select className="input-base" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label-base">Quantity (Physical Units) *</label>
            <input className="input-base tabular" type="number" min="1" required value={qty} onChange={(e) => setQty(e.target.value)} />
          </div>
          <div>
            <label className="label-base">Private Purchase Cost / unit (₹)</label>
            <input className="input-base tabular" type="number" min="0" placeholder="Never shown publicly" value={purchaseCost} onChange={(e) => setPurchaseCost(e.target.value)} />
          </div>
          <div>
            <label className="label-base">Selling / Install Price / unit (₹)</label>
            <input className="input-base tabular" type="number" min="0" placeholder="Merchant retail/install price" value={sellingPrice} onChange={(e) => setSellingPrice(e.target.value)} />
          </div>
          <div>
            <label className="label-base">Quality Grade (Honest Label)</label>
            <select className="input-base" value={quality} onChange={(e) => setQuality(e.target.value)}>
              {PART_QUALITY_CATEGORIES.map((q) => <option key={q} value={q}>{q}</option>)}
            </select>
          </div>
          <div>
            <label className="label-base">Batch / Lot Number</label>
            <input className="input-base" value={batch} onChange={(e) => setBatch(e.target.value)} />
          </div>
          <div>
            <label className="label-base">Hardware Revision (optional)</label>
            <input className="input-base" placeholder="e.g. Rev B / Indian variant" value={revision} onChange={(e) => setRevision(e.target.value)} />
          </div>
          <div>
            <label className="label-base">Storage Bin / Location</label>
            <input className="input-base" value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          <div>
            <label className="label-base">Warranty Terms</label>
            <input className="input-base" value={warranty} onChange={(e) => setWarranty(e.target.value)} />
          </div>
          <div>
            <label className="label-base">Branch</label>
            <select className="input-base" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label-base">Private Merchant Notes (never edits global master)</label>
            <input className="input-base" placeholder="e.g. Supplier invoice ref, check flex orientation before sealing" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
          <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
          <Button type="submit" icon={Plus}>Save to My Inventory</Button>
        </div>
      </form>
    </Modal>
  );
}

export function CatalogRequestModal({ open, onClose, initial = {}, onSubmit }) {
  const [type, setType] = useState(initial.type || CATALOG_REQUEST_TYPES[0]);
  const [brand, setBrand] = useState(initial.brand || '');
  const [model, setModel] = useState(initial.model || '');
  const [partName, setPartName] = useState(initial.partName || '');
  const [sourceUrl, setSourceUrl] = useState(initial.sourceUrl || '');
  const [notes, setNotes] = useState(initial.notes || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ type, targetId: initial.targetId || '', brand, model, partName, sourceUrl, notes });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={initial.title || 'Request Missing Product / Report Issue'} size="md">
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <div className="rounded-lg border border-[#F6DF98] bg-[#FFF3D1] px-3 py-2 text-[#8A5A00]">
          Workflow: <strong>Requested → Researching → Evidence Added → Under Review → Verified/Rejected → Published</strong>. Source evidence is required for compatibility additions.
        </div>
        <div>
          <label className="label-base">Request Type</label>
          <select className="input-base" value={type} onChange={(e) => setType(e.target.value)}>
            {CATALOG_REQUEST_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label-base">Brand</label><input className="input-base" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="e.g. Samsung" /></div>
          <div><label className="label-base">Model / Code</label><input className="input-base" value={model} onChange={(e) => setModel(e.target.value)} placeholder="e.g. Galaxy A55" /></div>
        </div>
        <div><label className="label-base">Part / Accessory Name</label><input className="input-base" value={partName} onChange={(e) => setPartName(e.target.value)} placeholder="Exact name or MPN/SKU if known" /></div>
        <div><label className="label-base">Source / Evidence URL (recommended)</label><input className="input-base" type="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://..." /></div>
        <div><label className="label-base">Details / Fitment Notes *</label><textarea className="input-base min-h-[80px]" required value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Describe missing item, revision mismatch, or incorrect compatibility..." /></div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
          <Button type="submit">Submit to Verification Queue</Button>
        </div>
      </form>
    </Modal>
  );
}

export function SparePartDetailModal({
  open,
  onClose,
  part,
  compatRows = [],
  spareParts = [],
  saved = false,
  canViewPurchasePrice = false,
  onToggleSave,
  onAddToInventory,
  onLotMovement,
  onAllocateToRepair,
  onRequestVerification,
  onReportIncorrect,
  onPublishCheck,
}) {
  if (!part) return null;
  const stock = computeSharedStockForPart(part.id, spareParts);
  const pubCheck = canPublishMasterRecord(part, 'exact_part');
  const brands = Array.from(new Set(compatRows.map((c) => c.brand).filter(Boolean)));

  return (
    <Modal open={open} onClose={onClose} title={`${part.id} — ${part.name}`} size="xl">
      <div className="space-y-5 text-xs">
        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <MasterMediaPreview
              directPhotoUrl={part.directPhotoUrl}
              sourceUrl={part.sourceUrl}
              category={part.category}
              title={part.name}
              size="lg"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              <VerificationBadge stateId={part.verificationState} />
              <Badge tone={part.fitScope?.toLowerCase() === 'cross-brand' ? 'amber' : 'blue'}>
                {part.fitScope || 'Single model'}
              </Badge>
              <Badge tone="slate">{part.benchTested ? 'Bench tested' : 'Not bench tested'}</Badge>
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            <div className="grid sm:grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-[#E2E8F0] p-2.5 bg-[#F8FAFD]">
                <div className="text-[10px] uppercase font-bold text-[#64748B]">Cellio Part ID</div>
                <div className="font-mono font-bold text-[#172033]">{part.id}</div>
              </div>
              <div className="rounded-lg border border-[#E2E8F0] p-2.5 bg-[#F8FAFD]">
                <div className="text-[10px] uppercase font-bold text-[#64748B]">Supplier SKU</div>
                <div className="font-mono font-bold text-[#172033]">{part.supplierSku || 'Not listed in source'}</div>
              </div>
              <div className="rounded-lg border border-[#E2E8F0] p-2.5 bg-[#F8FAFD]">
                <div className="text-[10px] uppercase font-bold text-[#64748B]">Manufacturer Markings / MPN</div>
                <div className="font-mono font-bold text-[#172033]">{part.mpnMarkingsRaw || 'Not specified'}</div>
              </div>
              <div className="rounded-lg border border-[#E2E8F0] p-2.5 bg-[#F8FAFD]">
                <div className="text-[10px] uppercase font-bold text-[#64748B]">Quality Claim (Source)</div>
                <div className="font-semibold text-[#172033]">{part.qualityClaim || 'Not specified'}</div>
              </div>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] p-3">
              <div className="font-bold text-[#172033] mb-1">Published Specifications</div>
              <p className="text-[#475569]">{part.specs || 'No published specs in source workbook.'}</p>
              <div className="mt-2 pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="text-[#64748B]">Evidence: <strong className="text-[#172033]">{part.evidenceLevel}</strong></span>
                {part.sourceUrl && (
                  <a href={part.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-[#1458DD] hover:underline">
                    Source Reference <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-[#F6DF98] bg-[#FFF3D1]/70 px-3 py-2 text-[#8A5A00] flex items-start gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <strong>Fitment &amp; Calibration Caveat:</strong> {part.fitCaveat || 'Confirm exact device code, hardware revision, and calibration/pairing before fitting.'}
                <div className="mt-1 text-[11px]">
                  Public Marketplace status: <strong>{pubCheck.allowed ? 'Eligible' : pubCheck.reason}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Shared Merchant Inventory Pool */}
        <div className="rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 font-bold text-[#103FA3]">
              <Layers className="h-4 w-4" />
              My Shared Physical Inventory Pool ({stock.lots.length} lot{stock.lots.length === 1 ? '' : 's'})
            </div>
            <Badge tone={stock.availableQty > 0 ? 'green' : 'slate'}>
              {stock.availableQty} Available · {stock.physicalQty} Physical · {stock.reservedQty} Reserved · {stock.consumedQty} Consumed
            </Badge>
          </div>
          {stock.lots.length === 0 ? (
            <p className="text-[#475569] text-[11px]">
              You hold <strong>0 units</strong> of {part.id} in your shop inventory. Master catalogue existence never auto-creates merchant stock.
            </p>
          ) : (
            <div className="space-y-2">
              {stock.lots.map((lot) => {
                const avail = Math.max(0, (lot.qty || 0) - (lot.reservedQty || 0) - (lot.damagedQty || 0));
                return (
                  <div key={lot.id} className="rounded-lg bg-white border border-[#DCE8FF] p-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#172033]">
                        Lot {lot.batch} {lot.revision ? `· ${lot.revision}` : ''} · <span className="font-mono">{lot.location}</span>
                      </div>
                      <div className="text-[11px] text-[#64748B]">
                        {lot.quality} · Avail <strong>{avail}</strong> / Physical <strong>{lot.qty}</strong> · Rsv {lot.reservedQty || 0} · Dmg {lot.damagedQty || 0} · Ret {lot.returnedQty || 0} · Used {lot.consumedQty || 0}
                        {canViewPurchasePrice ? ` · Cost ${formatINR(lot.purchaseCost)} (Private)` : ''} · Install {formatINR(lot.installPrice)}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Button size="xs" variant="secondary" disabled={avail < 1} onClick={() => onLotMovement(lot.id, { type: 'reserve', qty: 1 })}>Reserve 1</Button>
                      <Button size="xs" variant="amber" disabled={lot.qty < 1} onClick={() => onLotMovement(lot.id, { type: 'consume', qty: 1 })}>Consume 1</Button>
                      {(lot.reservedQty || 0) > 0 && (
                        <Button size="xs" variant="ghost" onClick={() => onLotMovement(lot.id, { type: 'release', qty: 1 })}>Release 1</Button>
                      )}
                    </div>
                  </div>
                );
              })}
              <p className="text-[10px] text-[#475569]">
                Shared across {brands.length > 1 ? `ALL ${brands.length} brands (${brands.join(', ')})` : `${compatRows.length} listed variant(s)`}. Consuming 1 unit updates every compatible device automatically.
              </p>
            </div>
          )}
        </div>

        {/* Compatible Devices Matrix */}
        <div>
          <div className="font-bold text-[#172033] mb-2 flex items-center gap-1.5">
            <Link2 className="h-4 w-4 text-[#1458DD]" />
            Supplier-Listed Compatible Devices ({compatRows.length} variant mapping{compatRows.length === 1 ? '' : 's'})
          </div>
          {compatRows.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#CBD5E1] p-3 text-[#64748B]">No variant-level compatibility rows listed in source workbook.</div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold">Brand</th>
                    <th className="px-3 py-2 text-left font-semibold">Model</th>
                    <th className="px-3 py-2 text-left font-semibold">Model Code / Variant</th>
                    <th className="px-3 py-2 text-left font-semibold">Evidence &amp; Bench Test</th>
                    <th className="px-3 py-2 text-left font-semibold">Technician Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {compatRows.map((c) => (
                    <tr key={c.id}>
                      <td className="px-3 py-2 font-bold text-[#172033]">{c.brand}</td>
                      <td className="px-3 py-2 text-[#172033]">{c.model}</td>
                      <td className="px-3 py-2 font-mono text-[#103FA3]">{c.modelCode || '— (Confirm)'}</td>
                      <td className="px-3 py-2">
                        <Badge tone="blue">{c.evidenceLevel}</Badge>
                        <div className="text-[10px] text-[#64748B] mt-0.5">{c.benchTest}</div>
                      </td>
                      <td className="px-3 py-2 text-[#475569]">{c.technicianNote}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E2E8F0]">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" icon={Plus} onClick={onAddToInventory}>Add to My Inventory</Button>
            <Button size="sm" variant="soft" icon={Wrench} onClick={onAllocateToRepair}>Open Repair Jobs</Button>
            <Button size="sm" variant="secondary" icon={Bookmark} onClick={onToggleSave}>{saved ? 'Saved' : 'Save Part'}</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="xs" variant="ghost" icon={CheckCircle2} onClick={onPublishCheck}>Check Publish Eligibility</Button>
            <Button size="xs" variant="secondary" onClick={onRequestVerification}>Request Verification</Button>
            <Button size="xs" variant="danger" icon={AlertTriangle} onClick={onReportIncorrect}>Report Incorrect Compat</Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
