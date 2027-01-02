import React, { useEffect, useMemo, useState } from 'react';
import {
  X, ChevronLeft, ChevronRight, Check, Lock, Smartphone, RotateCcw, Sparkles, Headphones,
  Save, Eye, Send, ShieldCheck, Monitor, Phone, AlertTriangle,
} from 'lucide-react';
import { Button, formatINR } from './UI';
import { StudioMediaManager } from './StudioMediaManager';
import {
  STUDIO_CATEGORIES,
  STUDIO_DRAFT_KEY,
  MIN_REQUIRED_PHOTOS,
  countActiveActualPhotos,
  requiresFourPhotosForCategory,
  validateStudioStep,
  validateForHqSubmission,
  projectCustomerPreview,
  categoryLabel,
} from '../utils/listingStudio';

const WIZARD_STEPS = [
  { num: 1, title: 'Category' },
  { num: 2, title: 'Select Product' },
  { num: 3, title: 'Inventory Map' },
  { num: 4, title: 'Details' },
  { num: 5, title: 'Media Manager' },
  { num: 6, title: 'Pricing & Stock' },
  { num: 7, title: 'Policies' },
  { num: 8, title: 'Preview' },
  { num: 9, title: 'Submit' },
];

const CAT_ICONS = {
  NEW_PHONES: Smartphone,
  REPICK: RotateCcw,
  EXCLUSIVES: Sparkles,
  ACCESSORIES: Headphones,
};

function makeEmptyForm(defaultBranchId = 'b1') {
  return {
    category: 'NEW_PHONES',
    masterProductId: '',
    masterVariantId: '',
    brand: '',
    modelName: '',
    productName: '',
    accessoryCategory: 'Accessories',
    compatibility: 'Universal',
    ram: '',
    storage: '',
    color: '',
    skuCode: '',
    barcode: '',
    deviceCode: '',
    imei1Internal: '',
    imei2Internal: '',
    batteryHealthPct: 88,
    conditionGrade: 'Excellent',
    screenCondition: 'Clean · no deep scratches',
    bodyCondition: 'Light frame marks',
    defectsNotes: '',
    repairHistoryNotes: 'No board repair reported',
    boxAvailable: true,
    offerDetails: { giftName: '', offerNotes: '', offerValidity: '' },
    branchId: defaultBranchId,
    availableQty: 1,
    purchaseCost: '',
    sellingPrice: '',
    wholesalePrice: '',
    photos: [],
    videoClip: null,
    specsCard: {},
    supplementalSpecs: {},
    inTheBox: ['Phone handset', 'Charging cable', 'SIM ejector', 'Original box', 'Documentation'],
    otherBoxNote: '',
    uploadsInProgress: false,
    description: '',
    warrantySummary: '1 Year Official Brand Warranty',
    policySummary: 'Cellio Standard Platform Policy (Non-overridable)',
  };
}

export function CustomerAnonymousPreview({ listing, masterCatalogue = [], mode = 'desktop' }) {
  const pv = projectCustomerPreview(listing, masterCatalogue);
  const [galleryTab, setGalleryTab] = useState('photos'); // photos | video | specs | box
  const [selectedIdx, setSelectedIdx] = useState(0);
  const activePhoto = pv.photos?.[selectedIdx]?.url || pv.photos?.[0]?.url || '';
  const specEntries = Object.entries(pv.specsCard || {});
  return (
    <div className={`mx-auto rounded-2xl border border-[#E2E8F0] bg-[#F8FAFD] p-3 sm:p-4 ${mode === 'mobile' ? 'max-w-[340px]' : 'max-w-2xl'}`}>
      <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
        <span>Customer Marketplace Gallery · Seller-Anonymous</span>
        <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[#16865B]">{pv.sellerLabel}</span>
      </div>
      <div className="rounded-xl bg-white border border-[#E2E8F0] p-4 space-y-3">
        {/* 4-Tab Gallery Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[#E2E8F0] pb-2">
          {[
            { id: 'photos', label: `Photos (${pv.photos?.length || 0})` },
            { id: 'video', label: `Video Clip (${pv.videoClip?.url ? 1 : 0})` },
            { id: 'specs', label: `Specs Card (${specEntries.length})` },
            { id: 'box', label: `In the Box (${pv.inTheBox?.length || 0})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setGalleryTab(t.id)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition ${
                galleryTab === t.id ? 'bg-[#1458DD] text-white' : 'bg-[#F8FAFD] text-[#475569] hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className={`grid gap-4 ${mode === 'mobile' ? 'grid-cols-1' : 'sm:grid-cols-[220px_1fr]'}`}>
          <div className="space-y-2">
            {galleryTab === 'photos' && (
              <>
                <div className="aspect-square rounded-xl bg-[#F8FAFD] border border-[#E2E8F0] flex items-center justify-center overflow-hidden">
                  {activePhoto ? (
                    <img src={activePhoto} alt={pv.title} className="h-full w-full object-contain p-2" />
                  ) : (
                    <div className="text-xs text-[#94A3B8] text-center px-3">Approved photo gallery</div>
                  )}
                </div>
                {pv.photos?.length > 1 && (
                  <div className="flex gap-1.5 overflow-x-auto">
                    {pv.photos.slice(0, 6).map((p, i) => (
                      <button key={i} type="button" onClick={() => setSelectedIdx(i)} className={`h-11 w-11 rounded-lg border overflow-hidden bg-[#F8FAFD] shrink-0 ${selectedIdx === i ? 'border-[#1458DD] ring-1 ring-[#1458DD]' : 'border-[#E2E8F0]'}`}>
                        <img src={p.url} alt="" className="h-full w-full object-contain" />
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
            {galleryTab === 'video' && (
              pv.videoClip?.url ? (
                <video src={pv.videoClip.url} controls className="w-full aspect-video rounded-xl bg-black" />
              ) : (
                <div className="aspect-square rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFD] flex items-center justify-center text-xs text-[#94A3B8] text-center p-4">
                  No approved video clip attached.
                </div>
              )
            )}
            {galleryTab === 'specs' && (
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFD] p-3 space-y-1.5 text-[11px]">
                {specEntries.length ? specEntries.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2 border-b border-[#E2E8F0]/60 pb-1 last:border-0 last:pb-0">
                    <span className="text-[#64748B]">{k}</span>
                    <span className="font-semibold text-[#172033] text-right">{String(v)}</span>
                  </div>
                )) : <div className="text-[#94A3B8]">Specifications coming from HQ catalogue.</div>}
              </div>
            )}
            {galleryTab === 'box' && (
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFD] p-3 space-y-1.5 text-[11px]">
                {pv.inTheBox?.length ? pv.inTheBox.map((item) => (
                  <div key={item} className="font-semibold text-[#16865B]">✓ {item}</div>
                )) : <div className="text-[#94A3B8]">No box items confirmed yet.</div>}
                {pv.otherBoxNote && <div className="pt-1 text-[#475569]">Note: {pv.otherBoxNote}</div>}
              </div>
            )}
          </div>

          <div className="space-y-2.5 min-w-0">
            <div className="flex flex-wrap gap-1.5">
              <span className="rounded-full bg-[#EFF5FF] px-2.5 py-0.5 text-[10px] font-bold text-[#1458DD]">{pv.category}</span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-[#334155]">{pv.condition}</span>
              {pv.batteryHealthPct && (
                <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[10px] font-bold text-[#16865B]">Battery {pv.batteryHealthPct}%</span>
              )}
            </div>
            <h3 className="text-base font-extrabold text-[#172033] leading-snug">{pv.title || 'Untitled Product'}</h3>
            {pv.variantLabel && <div className="text-xs text-[#64748B]">{pv.variantLabel}</div>}
            <div className="text-2xl font-extrabold text-[#172033] tabular-nums">{formatINR(pv.sellingPrice)}</div>
            <div className={`text-xs font-semibold ${pv.inStock ? 'text-[#16865B]' : 'text-[#C93636]'}`}>
              {pv.inStock ? 'In stock · Ready for dispatch' : 'Currently sold out'}
            </div>
            {pv.offerDetails?.giftName && (
              <div className="rounded-lg border border-[#F6DF98] bg-[#FFF3D1] px-3 py-2 text-xs text-[#8A5A00]">
                <strong>Included Offer:</strong> {pv.offerDetails.giftName}
                {pv.offerDetails.offerNotes ? ` — ${pv.offerDetails.offerNotes}` : ''}
              </div>
            )}
            <div className="text-[11px] text-[#475569]"><strong>Delivery:</strong> {pv.deliveryText}</div>
            <div className="text-[11px] text-[#475569]"><strong>Warranty:</strong> {pv.warrantySummary}</div>
            <div className="pt-2 flex flex-wrap gap-2">
              <span className="inline-flex flex-1 justify-center rounded-xl bg-[#1458DD] px-4 py-2 text-xs font-bold text-white">Buy Now</span>
              <span className="inline-flex flex-1 justify-center rounded-xl border border-[#1458DD] px-4 py-2 text-xs font-bold text-[#1458DD]">Add to Cart</span>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-2.5 flex items-center gap-1.5 text-[10px] text-[#64748B]">
        <ShieldCheck className="h-3.5 w-3.5 text-[#16865B] shrink-0" />
        <span>Privacy verified: shop name, address, distance, phone, merchant ID, purchase cost, wholesale price &amp; IMEI are stripped from customer views.</span>
      </div>
    </div>
  );
}

export function ListingStudioWizard({
  open,
  onClose,
  masterCatalogue = [],
  branches = [],
  existingListing = null,
  existingAccessories = [],
  onSaveListing,
  toast,
}) {
  const isEditing = Boolean(existingListing);
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [previewMode, setPreviewMode] = useState('desktop');
  const [catQuery, setCatQuery] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [form, setForm] = useState(() => makeEmptyForm(branches[0]?.id || 'b1'));

  useEffect(() => {
    if (!open) return;
    setError('');
    setStep(existingListing ? 2 : 1);
    setCatQuery('');
    setBrandFilter('');
    if (existingListing) {
      setForm({
        ...makeEmptyForm(branches[0]?.id || 'b1'),
        ...existingListing,
        offerDetails: existingListing.offerDetails || { giftName: '', offerNotes: '', offerValidity: '' },
        photos: existingListing.photos || [],
        inTheBox: existingListing.inTheBox || [],
        specsCard: existingListing.specsCard || {},
      });
      return;
    }
    try {
      const saved = JSON.parse(localStorage.getItem(STUDIO_DRAFT_KEY) || 'null');
      if (saved?.form) {
        setForm({ ...makeEmptyForm(branches[0]?.id || 'b1'), ...saved.form });
        setStep(saved.step || 1);
        return;
      }
    } catch { /* ignore */ }
    setForm(makeEmptyForm(branches[0]?.id || 'b1'));
  }, [open, existingListing, branches]);

  const setField = (k, v) => {
    setForm((prev) => ({ ...prev, [k]: v }));
    setError('');
  };

  const selectedMaster = useMemo(
    () => masterCatalogue.find((m) => m.id === form.masterProductId) || null,
    [masterCatalogue, form.masterProductId]
  );

  const selectedVariant = useMemo(
    () => selectedMaster?.variants?.find((v) => v.id === form.masterVariantId) || null,
    [selectedMaster, form.masterVariantId]
  );

  const allBrands = useMemo(
    () => Array.from(new Set(masterCatalogue.map((m) => m.brand))).sort(),
    [masterCatalogue]
  );

  const filteredModels = useMemo(() => {
    const q = catQuery.trim().toLowerCase();
    return masterCatalogue.filter((m) => {
      if (brandFilter && m.brand !== brandFilter) return false;
      if (q && !`${m.brand} ${m.modelName} ${m.officialTitle}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [masterCatalogue, brandFilter, catQuery]);

  const storageOptions = useMemo(
    () => Array.from(new Set((selectedMaster?.variants || []).map((v) => v.storage))),
    [selectedMaster]
  );

  const colorOptions = useMemo(
    () => Array.from(new Set((selectedMaster?.variants || []).filter((v) => !form.storage || v.storage === form.storage).map((v) => v.color))),
    [selectedMaster, form.storage]
  );

  const saveDraftLocal = () => {
    try {
      localStorage.setItem(STUDIO_DRAFT_KEY, JSON.stringify({ step, form, savedAt: new Date().toISOString() }));
      toast?.('Listing Studio draft saved — persists after refresh.', 'success');
    } catch {
      toast?.('Could not save draft in browser storage.', 'warning');
    }
  };

  const goNext = () => {
    const check = validateStudioStep(step, form, masterCatalogue, existingListing);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setStep((s) => Math.min(9, s + 1));
  };

  const handleSave = (submitForReview) => {
    if (submitForReview) {
      const check = validateForHqSubmission(form, masterCatalogue, existingListing);
      if (!check.ok) {
        setError(check.error);
        if (check.step) setStep(check.step);
        return;
      }
    } else if (form.category !== 'ACCESSORIES' && !form.masterProductId) {
      setError('Select a product from the HQ Master Catalogue before saving.');
      setStep(2);
      return;
    }
    const payload = {
      ...form,
      productName: form.category === 'ACCESSORIES'
        ? String(form.productName || '').trim()
        : (selectedMaster?.officialTitle || form.productName),
      brand: selectedMaster?.brand || form.brand,
      modelName: selectedMaster?.modelName || form.modelName,
      ram: selectedVariant?.ram || form.ram,
      storage: selectedVariant?.storage || form.storage,
      color: selectedVariant?.color || form.color,
      skuCode: form.skuCode || selectedVariant?.officialSku || `ACC-${Date.now().toString(36).toUpperCase().slice(-5)}`,
      deviceCode: form.category === 'REPICK' ? (form.deviceCode || `RP-${Date.now().toString().slice(-4)}`) : undefined,
      availableQty: form.category === 'REPICK' ? (Number(form.availableQty) === 0 ? 0 : 1) : Math.max(0, Number(form.availableQty || 0)),
      photos: form.category === 'NEW_PHONES' ? (selectedMaster?.officialMedia || []) : form.photos,
      specsCard: form.category === 'ACCESSORIES' ? form.specsCard : (selectedMaster?.specsCard || {}),
    };
    const res = onSaveListing?.(payload, submitForReview, existingListing);
    if (res && res.ok === false) {
      setError(res.error);
      return;
    }
    if (!isEditing) localStorage.removeItem(STUDIO_DRAFT_KEY);
    onClose();
  };

  if (!open) return null;

  const isPhone = form.category !== 'ACCESSORIES';
  const isRepick = form.category === 'REPICK';
  const pct = Math.round((step / 9) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#15243B]/60 p-2 sm:p-5" role="dialog" aria-modal="true" aria-label={isEditing ? 'Edit Listing' : 'Add / Map Product'}>
      <div className="w-full max-w-4xl max-h-[94vh] rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#172033] truncate">
              {isEditing ? `Edit Listing · ${existingListing.listingRef}` : 'Listing Studio · Add / Map Product'}
            </h2>
            <p className="text-xs text-[#64748B]">Step {step} of 9 · {WIZARD_STEPS[step - 1].title} · {categoryLabel(form.category)}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!isEditing && (
              <Button size="xs" variant="secondary" icon={Save} onClick={saveDraftLocal}>Save Draft</Button>
            )}
            <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* 99acres-inspired Progress Bar */}
        <div className="px-5 pt-3 pb-2 bg-[#F8FAFD] border-b border-[#E2E8F0]">
          <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
            <div className="h-full bg-[#1458DD] transition-all duration-200" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-2 flex items-center gap-1.5 overflow-x-auto pb-1">
            {WIZARD_STEPS.map((st) => (
              <button
                key={st.num}
                type="button"
                onClick={() => setStep(st.num)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition ${
                  step === st.num
                    ? 'bg-[#1458DD] text-white'
                    : step > st.num
                      ? 'bg-[#ECFDF5] text-[#16865B]'
                      : 'bg-white border border-[#E2E8F0] text-[#64748B]'
                }`}
              >
                {step > st.num ? <Check className="h-3 w-3" /> : st.num}
                <span>{st.title}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-semibold text-[#C93636]">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: CATEGORY */}
          {step === 1 && (
            <div>
              <h3 className="text-sm font-bold text-[#172033]">Choose Listing Category</h3>
              <p className="text-xs text-[#64748B] mb-4">Each category follows Cellio’s approved catalogue ownership and HQ review rules.</p>
              <div className="grid sm:grid-cols-2 gap-3">
                {STUDIO_CATEGORIES.map((cat) => {
                  const Icon = CAT_ICONS[cat.id] || Smartphone;
                  const active = form.category === cat.id;
                  const badgeCls =
                    cat.badgeTone === 'blue' ? 'bg-[#EFF5FF] text-[#1458DD]'
                      : cat.badgeTone === 'green' ? 'bg-[#ECFDF5] text-[#16865B]'
                        : cat.badgeTone === 'amber' ? 'bg-[#FFF3D1] text-[#8A5A00]'
                          : 'bg-slate-100 text-[#334155]';
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      disabled={isEditing}
                      onClick={() => {
                        setForm((prev) => ({
                          ...makeEmptyForm(prev.branchId),
                          category: cat.id,
                          warrantySummary: cat.id === 'REPICK' ? '3 Months Seller Testing Warranty' : cat.id === 'ACCESSORIES' ? '6 Months Warranty' : '1 Year Official Brand Warranty',
                          inTheBox: cat.id === 'REPICK' ? ['Handset'] : cat.id === 'ACCESSORIES' ? ['Additional accessories'] : ['Handset', 'Charging cable', 'SIM ejector', 'Original box', 'Documentation'],
                        }));
                        setError('');
                      }}
                      className={`text-left rounded-2xl border p-4 transition ${
                        active ? 'border-[#1458DD] bg-[#EFF5FF] ring-2 ring-[#1458DD]/15' : 'border-[#E2E8F0] bg-white hover:border-[#5487ED]'
                      } ${isEditing ? 'opacity-70 cursor-not-allowed' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2.5">
                        <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${active ? 'bg-[#1458DD] text-white' : 'bg-slate-100 text-[#475569]'}`}>
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badgeCls}`}>{cat.badge}</span>
                      </div>
                      <div className="text-sm font-bold text-[#172033]">{cat.label}</div>
                      <div className="text-xs text-[#64748B] mt-1">{cat.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2: SELECT PRODUCT */}
          {step === 2 && (
            isPhone ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-3.5 py-2.5 text-xs text-[#103FA3]">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Lock className="h-3.5 w-3.5" /> Cellio HQ Master Catalogue Required — Free-form phone listings are disabled.
                  </span>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="text-xs font-semibold text-[#475569]">Brand
                    <select value={brandFilter} onChange={(e) => setBrandFilter(e.target.value)} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">
                      <option value="">All Brands</option>
                      {allBrands.map((b) => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-[#475569]">Search Model
                    <input value={catQuery} onChange={(e) => setCatQuery(e.target.value)} placeholder="Search iPhone 16, Galaxy S24…" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                  </label>
                </div>
                <div className="grid sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                  {filteredModels.map((m) => {
                    const active = form.masterProductId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          const firstVar = m.variants?.[0];
                          setForm((prev) => ({
                            ...prev,
                            masterProductId: m.id,
                            masterVariantId: firstVar?.id || '',
                            brand: m.brand,
                            modelName: m.modelName,
                            productName: m.officialTitle,
                            ram: firstVar?.ram || '',
                            storage: firstVar?.storage || '',
                            color: firstVar?.color || '',
                            skuCode: prev.skuCode || firstVar?.officialSku || '',
                            specsCard: m.specsCard || {},
                          }));
                          setError('');
                        }}
                        className={`rounded-xl border px-3 py-2.5 text-left transition ${active ? 'border-[#1458DD] bg-[#EFF5FF] ring-1 ring-[#1458DD]/30' : 'border-[#E2E8F0] hover:border-[#5487ED]'}`}
                      >
                        <div className="text-xs font-bold text-[#172033]">{m.officialTitle}</div>
                        <div className="text-[11px] text-[#64748B]">{m.variants?.length || 0} HQ variant(s) · {m.brand}</div>
                      </button>
                    );
                  })}
                </div>
                {selectedMaster && (
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFD] p-3.5 grid sm:grid-cols-2 gap-3">
                    <label className="text-xs font-semibold text-[#475569]">Storage *
                      <select
                        value={form.storage}
                        onChange={(e) => {
                          const st = e.target.value;
                          const v = selectedMaster.variants.find((x) => x.storage === st) || selectedMaster.variants[0];
                          setForm((prev) => ({ ...prev, storage: st, color: v.color, ram: v.ram, masterVariantId: v.id, skuCode: v.officialSku }));
                        }}
                        className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                      >
                        {storageOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </label>
                    <label className="text-xs font-semibold text-[#475569]">Colour *
                      <select
                        value={form.color}
                        onChange={(e) => {
                          const col = e.target.value;
                          const v = selectedMaster.variants.find((x) => x.storage === form.storage && x.color === col) || selectedMaster.variants.find((x) => x.color === col) || selectedMaster.variants[0];
                          setForm((prev) => ({ ...prev, color: col, ram: v.ram, masterVariantId: v.id, skuCode: v.officialSku }));
                        }}
                        className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                      >
                        {colorOptions.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </label>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-[#64748B]">Accessories are merchant-managed. Select an existing accessory SKU or create a brand new one below (no IMEI required).</p>
                {existingAccessories.length > 0 && (
                  <div className="grid sm:grid-cols-2 gap-2">
                    {existingAccessories.slice(0, 4).map((acc) => (
                      <button
                        key={acc.skuCode}
                        type="button"
                        onClick={() => setForm((prev) => ({
                          ...prev,
                          productName: acc.productName,
                          brand: acc.brand,
                          skuCode: acc.skuCode,
                          compatibility: acc.compatibility || 'Universal',
                          color: acc.color || 'Standard',
                        }))}
                        className="rounded-xl border border-[#E2E8F0] px-3 py-2 text-left hover:border-[#1458DD] hover:bg-[#EFF5FF]"
                      >
                        <div className="text-xs font-bold text-[#172033]">{acc.productName}</div>
                        <div className="text-[11px] text-[#64748B]">SKU: {acc.skuCode}</div>
                      </button>
                    ))}
                  </div>
                )}
                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="text-xs font-semibold text-[#475569]">Accessory Product Name *
                    <input value={form.productName} onChange={(e) => setField('productName', e.target.value)} placeholder="e.g. 65W GaN Fast Charger" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                  </label>
                  <label className="text-xs font-semibold text-[#475569]">Brand *
                    <input value={form.brand} onChange={(e) => setField('brand', e.target.value)} placeholder="e.g. Anker, Spigen, Cellio Select" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                  </label>
                  <label className="text-xs font-semibold text-[#475569]">SKU Code *
                    <input value={form.skuCode} onChange={(e) => setField('skuCode', e.target.value)} placeholder="e.g. ACC-GAN65-BLK" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono" />
                  </label>
                  <label className="text-xs font-semibold text-[#475569]">Barcode (Optional)
                    <input value={form.barcode} onChange={(e) => setField('barcode', e.target.value)} placeholder="8901234567890" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono" />
                  </label>
                </div>
              </div>
            )
          )}

          {/* STEP 3: INVENTORY MAPPING */}
          {step === 3 && (
            <div className="grid sm:grid-cols-2 gap-3.5">
              <label className="text-xs font-semibold text-[#475569]">Branch *
                <select value={form.branchId} onChange={(e) => setField('branchId', e.target.value)} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">
                  {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </label>
              {isRepick ? (
                <label className="text-xs font-semibold text-[#475569]">Unique Physical Device ID (auto if blank)
                  <input value={form.deviceCode} onChange={(e) => setField('deviceCode', e.target.value)} placeholder="e.g. RP004" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono" />
                </label>
              ) : (
                <label className="text-xs font-semibold text-[#475569]">Available Quantity *
                  <input type="number" min="0" value={form.availableQty} onChange={(e) => setField('availableQty', e.target.value)} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                </label>
              )}
              <label className="text-xs font-semibold text-[#475569]">Internal SKU / Mapping Reference
                <input value={form.skuCode} onChange={(e) => setField('skuCode', e.target.value)} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono" />
              </label>
              <label className="text-xs font-semibold text-[#475569]">Purchase Cost (₹ · private)
                <input type="number" min="0" value={form.purchaseCost} onChange={(e) => setField('purchaseCost', e.target.value)} placeholder="0" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
              </label>
              <div className="sm:col-span-2 rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-3.5 py-2.5 text-xs text-[#103FA3]">
                {isRepick
                  ? 'Each RePick submission maps strictly 1 unique physical device. Never merge two used phones.'
                  : form.category === 'ACCESSORIES'
                    ? 'Accessories use quantity-based stock tracking — no IMEI numbers required.'
                    : 'Multiple shops can map stock to this same Cellio HQ Master Catalogue variant without duplicating base listings.'}
              </div>
            </div>
          )}

          {/* STEP 4: CATEGORY-SPECIFIC DETAILS */}
          {step === 4 && (
            isRepick ? (
              <div className="grid sm:grid-cols-2 gap-3.5">
                <label className="text-xs font-semibold text-[#475569]">IMEI 1 (internal only · never shown to buyers)
                  <input value={form.imei1Internal} onChange={(e) => setField('imei1Internal', e.target.value)} placeholder="356938000000101" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono" />
                </label>
                <label className="text-xs font-semibold text-[#475569]">IMEI 2 (internal only)
                  <input value={form.imei2Internal} onChange={(e) => setField('imei2Internal', e.target.value)} placeholder="Optional" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono" />
                </label>
                <label className="text-xs font-semibold text-[#475569]">Condition Grade *
                  <select value={form.conditionGrade} onChange={(e) => setField('conditionGrade', e.target.value)} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">
                    {['Pristine', 'Excellent', 'Good', 'Everyday', 'Fair'].map((g) => <option key={g}>{g}</option>)}
                  </select>
                </label>
                <label className="text-xs font-semibold text-[#475569]">Battery Health (%) *
                  <input type="number" min="1" max="100" value={form.batteryHealthPct} onChange={(e) => setField('batteryHealthPct', e.target.value)} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                </label>
                <label className="text-xs font-semibold text-[#475569]">Screen Condition
                  <input value={form.screenCondition} onChange={(e) => setField('screenCondition', e.target.value)} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                </label>
                <label className="text-xs font-semibold text-[#475569]">Body Condition
                  <input value={form.bodyCondition} onChange={(e) => setField('bodyCondition', e.target.value)} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                </label>
                <label className="sm:col-span-2 text-xs font-semibold text-[#475569]">Defects / Scratches Disclosed
                  <textarea value={form.defectsNotes} onChange={(e) => setField('defectsNotes', e.target.value)} rows={2} placeholder="List every visible dent, mark, or wear honestly." className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                </label>
                <label className="text-xs font-semibold text-[#475569]">Repair History
                  <input value={form.repairHistoryNotes} onChange={(e) => setField('repairHistoryNotes', e.target.value)} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-[#475569] pt-5">
                  <input type="checkbox" checked={Boolean(form.boxAvailable)} onChange={(e) => setField('boxAvailable', e.target.checked)} className="rounded border-[#CBD5E1]" />
                  Original Box Available
                </label>
              </div>
            ) : form.category === 'EXCLUSIVES' ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-[#F6DF98] bg-[#FFF3D1] px-3.5 py-2.5 text-xs text-[#8A5A00]">
                  Exclusive offer terms must match Cellio HQ-approved rules and undergo HQ verification before going live.
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="text-xs font-semibold text-[#475569]">Included Gift / Bundle Item
                    <input value={form.offerDetails?.giftName || ''} onChange={(e) => setField('offerDetails', { ...form.offerDetails, giftName: e.target.value })} placeholder="e.g. Wireless Earbuds / Tempered Glass" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                  </label>
                  <label className="text-xs font-semibold text-[#475569]">Offer Validity Note
                    <input value={form.offerDetails?.offerValidity || ''} onChange={(e) => setField('offerDetails', { ...form.offerDetails, offerValidity: e.target.value })} placeholder="e.g. While stocks last" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                  </label>
                  <label className="sm:col-span-2 text-xs font-semibold text-[#475569]">Merchant Offer Conditions
                    <textarea value={form.offerDetails?.offerNotes || ''} onChange={(e) => setField('offerDetails', { ...form.offerDetails, offerNotes: e.target.value })} rows={2} placeholder="Specify exact gift model/colour. No substitutions without buyer consent." className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                  </label>
                </div>
              </div>
            ) : form.category === 'ACCESSORIES' ? (
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="text-xs font-semibold text-[#475569]">Accessory Category
                  <select value={form.accessoryCategory} onChange={(e) => setField('accessoryCategory', e.target.value)} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">
                    {['Chargers', 'Cables', 'Covers & Cases', 'Tempered Glass', 'Power Banks', 'Audio & Earbuds', 'Accessories'].map((c) => <option key={c}>{c}</option>)}
                  </select>
                </label>
                <label className="text-xs font-semibold text-[#475569]">Device Compatibility
                  <input value={form.compatibility} onChange={(e) => setField('compatibility', e.target.value)} placeholder="Universal USB-C or iPhone 16" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                </label>
                <label className="text-xs font-semibold text-[#475569]">Colour / Variant
                  <input value={form.color} onChange={(e) => setField('color', e.target.value)} placeholder="Black / White / Clear" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                </label>
              </div>
            ) : (
              <div className="rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] p-4 text-xs text-[#103FA3] space-y-2">
                <div className="font-bold flex items-center gap-1.5"><Lock className="h-3.5 w-3.5" /> Official Specifications Inherited from Cellio HQ</div>
                <p>No duplicate spec entry needed for <strong>{selectedMaster?.officialTitle || 'selected phone'}</strong>. Official specs, warranty &amp; imagery stay consistent across every store.</p>
              </div>
            )
          )}

          {/* STEP 5: PRODUCT MEDIA MANAGER */}
          {step === 5 && (
            <StudioMediaManager
              category={form.category}
              photos={form.photos}
              videoClip={form.videoClip}
              specsCard={form.specsCard}
              supplementalSpecs={form.supplementalSpecs || {}}
              inTheBox={form.inTheBox}
              otherBoxNote={form.otherBoxNote || ''}
              masterProduct={selectedMaster}
              onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
              onUploadingChange={(flag) => setForm((prev) => ({ ...prev, uploadsInProgress: flag }))}
              onNotify={(msg, tone) => toast?.(msg, tone)}
            />
          )}

          {/* STEP 6: PRICING & AVAILABILITY */}
          {step === 6 && (
            <div className="grid sm:grid-cols-2 gap-3.5">
              <label className="text-xs font-semibold text-[#475569]">Selling Price (₹) *
                <input type="number" min="1" value={form.sellingPrice} onChange={(e) => setField('sellingPrice', e.target.value)} placeholder="54999" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
              </label>
              <label className="text-xs font-semibold text-[#475569]">Purchase Cost (₹ · private)
                <input type="number" min="0" value={form.purchaseCost} onChange={(e) => setField('purchaseCost', e.target.value)} placeholder="49000" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
              </label>
              {!isRepick && (
                <label className="text-xs font-semibold text-[#475569]">Wholesale Price (₹ · authorized roles only)
                  <input type="number" min="0" value={form.wholesalePrice} onChange={(e) => setField('wholesalePrice', e.target.value)} placeholder="51000" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                </label>
              )}
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFD] px-3.5 py-2.5 text-xs text-[#475569]">
                <strong>Stock:</strong> {isRepick ? '1 exact physical device' : `${form.availableQty || 0} unit(s)`} · Purchase costs &amp; wholesale prices never appear to customers.
              </div>
            </div>
          )}

          {/* STEP 7: DESCRIPTION & POLICIES */}
          {step === 7 && (
            <div className="space-y-3.5">
              <label className="block text-xs font-semibold text-[#475569]">Listing Description
                <textarea value={form.description} onChange={(e) => setField('description', e.target.value)} rows={3} placeholder="Clear product notes for reviewers and buyers (no phone numbers or WhatsApp links)." className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
              </label>
              <label className="block text-xs font-semibold text-[#475569]">Warranty Summary
                <input value={form.warrantySummary} onChange={(e) => setField('warrantySummary', e.target.value)} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
              </label>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFD] px-3.5 py-2.5 text-xs text-[#475569] flex items-center gap-2">
                <Lock className="h-4 w-4 text-[#1458DD] shrink-0" />
                <span><strong>Mandatory Platform Policy (Locked):</strong> {form.policySummary}</span>
              </div>
            </div>
          )}

          {/* STEP 8: CUSTOMER PREVIEW */}
          {step === 8 && (
            <div className="space-y-3">
              <div className="flex items-center justify-end gap-1.5">
                <button type="button" onClick={() => setPreviewMode('desktop')} className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold border ${previewMode === 'desktop' ? 'border-[#1458DD] bg-[#EFF5FF] text-[#1458DD]' : 'border-[#E2E8F0] text-[#475569]'}`}>
                  <Monitor className="h-3.5 w-3.5" /> Desktop
                </button>
                <button type="button" onClick={() => setPreviewMode('mobile')} className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold border ${previewMode === 'mobile' ? 'border-[#1458DD] bg-[#EFF5FF] text-[#1458DD]' : 'border-[#E2E8F0] text-[#475569]'}`}>
                  <Phone className="h-3.5 w-3.5" /> Mobile
                </button>
              </div>
              <CustomerAnonymousPreview listing={form} masterCatalogue={masterCatalogue} mode={previewMode} />
            </div>
          )}

          {/* STEP 9: SAVE & SUBMIT */}
          {step === 9 && (
            <div className="space-y-3.5">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFD] p-4 grid sm:grid-cols-2 gap-2.5 text-xs">
                <div><span className="text-[#64748B]">Category:</span> <strong>{categoryLabel(form.category)}</strong></div>
                <div><span className="text-[#64748B]">Product:</span> <strong>{selectedMaster?.officialTitle || form.productName || '—'}</strong></div>
                <div><span className="text-[#64748B]">Variant / Device:</span> <strong>{isRepick ? (form.deviceCode || 'Auto RP ID') : [form.storage, form.color].filter(Boolean).join(' · ') || form.skuCode}</strong></div>
                <div><span className="text-[#64748B]">Selling Price:</span> <strong>{formatINR(form.sellingPrice || 0)}</strong></div>
                <div>
                  <span className="text-[#64748B]">Photos:</span>{' '}
                  <strong>{!requiresFourPhotosForCategory(form.category, form) ? 'HQ Catalogue Managed' : `${countActiveActualPhotos(form.photos)}/${MIN_REQUIRED_PHOTOS} Photos Uploaded`}</strong>
                </div>
                <div><span className="text-[#64748B]">Video Clip:</span> <strong>{form.videoClip?.url ? '1 attached (separate)' : 'None'}</strong></div>
              </div>
              <div className="rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-3.5 py-2.5 text-xs text-[#103FA3]">
                Submitting sends this listing to <strong>Cellio HQ Moderation</strong>. It will <strong>not</strong> appear on the Customer Marketplace until HQ approves it.
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F8FAFD] flex flex-wrap items-center justify-between gap-2">
          <Button size="sm" variant="secondary" icon={ChevronLeft} disabled={step === 1} onClick={() => setStep((s) => Math.max(1, s - 1))}>
            Back
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            {step < 9 ? (
              <Button size="sm" onClick={goNext}>
                Next <ChevronRight className="h-4 w-4 ml-0.5" />
              </Button>
            ) : (
              <>
                <Button size="sm" variant="secondary" icon={Save} onClick={() => handleSave(false)}>Save Draft</Button>
                <Button size="sm" variant="secondary" icon={Eye} onClick={() => setStep(8)}>Preview Listing</Button>
                <Button size="sm" className="!bg-[#EA580C] hover:!bg-[#C2410C] !text-white" icon={Send} onClick={() => handleSave(true)}>
                  Submit for HQ Review
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
