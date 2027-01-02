import React, { useEffect, useMemo, useState } from 'react';
import {
  X, ChevronLeft, ChevronRight, Smartphone, RotateCcw, Headphones, Check,
  Search, Upload, ShieldCheck, Save, Send,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { Button, Badge, formatINR } from './UI';
import { DEFAULT_POLICY_TEMPLATES, lookupCatalogueByBarcodeOrQuery } from '../utils/policyEngine';
import { validateProductWizardStep } from '../utils/productsDashboard';

const DRAFT_STORAGE_KEY = 'cellio_add_product_draft_v1';

const STEPS = [
  { num: 1, title: 'Category' },
  { num: 2, title: 'Catalogue' },
  { num: 3, title: 'Details' },
  { num: 4, title: 'Variants & SKU' },
  { num: 5, title: 'Pricing' },
  { num: 6, title: 'Stock & Branch' },
  { num: 7, title: 'Images & Docs' },
  { num: 8, title: 'Warranty & Policy' },
  { num: 9, title: 'Review' },
];

const EMPTY_FORM = {
  category: 'New Phone',
  brand: '',
  model: '',
  compatibility: '',
  deviceId: '',
  conditionGrade: 'Excellent',
  batteryHealth: '92%',
  defects: '',
  inspectionStatus: 'Passed',
  ram: '8GB',
  storage: '128GB',
  color: '',
  variantLabel: '',
  sku: '',
  barcode: '',
  mrp: '',
  purchasePrice: '',
  sellingPrice: '',
  wholesalePrice: '',
  branchId: 'b1',
  qty: 1,
  reorderLevel: 3,
  imeiList: '',
  imageUrl: '',
  supportingDoc: '',
  warranty: '1 Year Brand Manufacturer Warranty',
  returnPolicy: '48-hr sealed/DOA doorstep inspection policy',
  policyId: '',
};

export function AddProductWizard({ open, onClose, initialProduct = null, onSaved }) {
  const { state, updateState, toast } = useBusiness();
  const isEditing = Boolean(initialProduct);
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [catSearch, setCatSearch] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    if (!open) return;
    setError('');
    setStep(1);
    if (initialProduct) {
      const pv = initialProduct.variants?.[0] || {};
      setForm({
        ...EMPTY_FORM,
        category: initialProduct.category === 'RePick' ? 'RePick' : initialProduct.category === 'Accessories' ? 'Accessories' : 'New Phone',
        brand: initialProduct.brand || '',
        model: initialProduct.model || initialProduct.name || '',
        deviceId: initialProduct.deviceId || '',
        conditionGrade: initialProduct.conditionGrade || 'Excellent',
        batteryHealth: initialProduct.batteryHealth || '90%',
        defects: initialProduct.defects || '',
        inspectionStatus: initialProduct.inspectionStatus || 'Passed',
        ram: pv.specs?.ram || '',
        storage: pv.specs?.storage || initialProduct.raw?.storage || '',
        color: pv.specs?.color || initialProduct.raw?.color || '',
        variantLabel: pv.label || initialProduct.variantLabel || '',
        sku: initialProduct.sku || pv.sku || '',
        barcode: initialProduct.barcode || pv.barcode || '',
        mrp: initialProduct.mrp || pv.mrp || '',
        purchasePrice: initialProduct.purchasePrice || pv.purchasePrice || '',
        sellingPrice: initialProduct.retailPrice || pv.sellingPrice || '',
        wholesalePrice: initialProduct.wholesalePrice || pv.wholesalePrice || '',
        branchId: state.branches[0]?.id || 'b1',
        qty: initialProduct.allBranchesStock || 1,
        reorderLevel: initialProduct.reorderLevel ?? 3,
        imageUrl: initialProduct.image || '',
        warranty: initialProduct.warranty || EMPTY_FORM.warranty,
      });
      return;
    }
    try {
      const savedDraft = JSON.parse(localStorage.getItem(DRAFT_STORAGE_KEY) || 'null');
      if (savedDraft?.form) {
        setForm({ ...EMPTY_FORM, ...savedDraft.form });
        setStep(savedDraft.step || 1);
        return;
      }
    } catch { /* ignore */ }
    setForm({ ...EMPTY_FORM, branchId: state.branches[0]?.id || 'b1' });
  }, [open, initialProduct, state.branches]);

  const setField = (k, v) => {
    setForm((prev) => ({ ...prev, [k]: v }));
    setError('');
  };

  const catalogueHits = useMemo(() => {
    const q = catSearch.trim();
    const isAcc = form.category === 'Accessories';
    const isAccessoryCat = (cat) => /accessor|audio|charger|cable|case|guard/.test(String(cat || '').toLowerCase());
    const brandMap = Object.fromEntries((state.deviceBrands || []).map((b) => [b.id, b.name]));
    const formatBrand = (brandId) =>
      brandMap[brandId] ||
      String(brandId || '')
        .replace(/^br-/, '')
        .replace(/^\w/, (c) => c.toUpperCase());

    if (!q) {
      if (isAcc) {
        return (state.products || [])
          .filter((p) => isAccessoryCat(p.category) || p.serialized === false)
          .flatMap((p) =>
            (p.variants || []).slice(0, 1).map((v) => ({
              id: `${p.id}-${v.id}`,
              brand: p.brand || '',
              model: p.model || '',
              category: 'Accessories',
              variantLabel: v.label || '',
              sku: v.sku || '',
              barcode: v.barcode || '',
              compatibility: v.specs?.compatibility || '',
              source: 'merchant_inventory',
            }))
          )
          .slice(0, 6);
      }
      return (state.deviceModels || []).slice(0, 6).map((m) => ({
        id: m.id,
        brand: formatBrand(m.brandId),
        model: m.name || m.model || '',
        category: m.category || 'Smartphone',
        variantLabel: '',
        sku: '',
        barcode: '',
        source: 'master_catalogue',
      }));
    }
    const res = lookupCatalogueByBarcodeOrQuery(q, state.products, state.deviceModels || [], state.deviceVariants || []);
    return res.matches
      .filter((m) => (isAcc ? isAccessoryCat(m.category) : !isAccessoryCat(m.category)))
      .slice(0, 8);
  }, [catSearch, form.category, state.products, state.deviceBrands, state.deviceModels, state.deviceVariants]);

  const saveDraftLocal = () => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ step, form, savedAt: new Date().toISOString() }));
      toast?.('Product wizard draft saved locally — resume anytime.', 'success');
    } catch {
      toast?.('Could not save draft in browser storage.', 'warning');
    }
  };

  const goNext = () => {
    const check = validateProductWizardStep(step, form);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setStep((s) => Math.min(9, s + 1));
  };

  const handleImageFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      setError('Image must be under 1.5 MB for local demo storage.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setField('imageUrl', String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const commitProduct = (mode) => {
    // mode: 'draft' | 'save' | 'save_and_list'
    const c3 = validateProductWizardStep(3, form);
    const c4 = validateProductWizardStep(4, form);
    const c5 = validateProductWizardStep(5, form);
    const c6 = validateProductWizardStep(6, form);
    const firstErr = [c3, c4, c5, c6].find((r) => !r.ok);
    if (firstErr) {
      setError(firstErr.error);
      return;
    }

    const sellingPrice = Number(form.sellingPrice) || 0;
    const purchasePrice = Number(form.purchasePrice) || 0;
    const wholesalePrice = Number(form.wholesalePrice) || 0;
    const mrp = Number(form.mrp) || sellingPrice;
    const qty = Math.max(0, Math.floor(Number(form.qty) || 0));
    const listingStatus = mode === 'save_and_list' ? 'Submitted' : 'Draft';

    if (form.category === 'RePick') {
      const rpId = isEditing && initialProduct?.entityKind === 'repick'
        ? initialProduct.id
        : (form.deviceId.trim() || `RP-${Math.floor(100 + Math.random() * 899)}`);
      const rec = {
        id: rpId,
        brand: form.brand.trim(),
        model: form.model.trim(),
        storage: form.storage.trim(),
        color: form.color.trim(),
        grade: form.conditionGrade,
        batteryHealth: form.batteryHealth,
        defects: form.defects,
        inspectionStatus: form.inspectionStatus,
        imei1: form.imeiList.split(/[\s,]+/).filter(Boolean)[0] || '',
        purchaseCost: purchasePrice,
        sellingPrice,
        wholesalePrice,
        mrp,
        branchId: form.branchId,
        warranty: form.warranty,
        photos: form.imageUrl ? [form.imageUrl] : [],
        status: 'Available',
        published: false, // NEVER auto-publish to marketplace without HQ review!
        listingStatus,
        acquiredDate: new Date().toISOString().slice(0, 10),
      };
      updateState((prev) => {
        const exists = (prev.repickDevices || []).some((r) => r.id === rpId);
        const nextRepick = exists
          ? prev.repickDevices.map((r) => (r.id === rpId ? { ...r, ...rec } : r))
          : [rec, ...(prev.repickDevices || [])];
        return {
          ...prev,
          repickDevices: nextRepick,
          productListingMeta: {
            ...(prev.productListingMeta || {}),
            [rpId]: { listingStatus, updatedAt: new Date().toISOString() },
          },
        };
      });
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      toast?.(
        mode === 'save_and_list'
          ? `RePick unit ${rpId} saved & submitted for HQ review (not live until approved).`
          : `RePick unit ${rpId} saved as ${listingStatus}.`,
        'success'
      );
      onSaved?.({ id: rpId, entityKind: 'repick', listingStatus });
      onClose();
      return;
    }

    // New Phone or Accessories -> real state.products!
    const isAccessory = form.category === 'Accessories';
    const sku = form.sku.trim() || `${form.brand.slice(0, 3).toUpperCase()}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
    const productCat = isAccessory ? 'Electronics Accessory' : 'Smartphone';

    if (isEditing && initialProduct?.entityKind === 'product') {
      updateState((prev) => ({
        ...prev,
        products: prev.products.map((p) => {
          if (p.id !== initialProduct.id) return p;
          const nextVariants = (p.variants || []).map((v, idx) =>
            idx === 0
              ? {
                  ...v,
                  label: form.variantLabel.trim() || v.label,
                  sku,
                  barcode: form.barcode.trim() || v.barcode,
                  mrp,
                  purchasePrice,
                  sellingPrice,
                  wholesalePrice,
                  listingStatus,
                  published: false,
                  qtyByBranch: isAccessory ? { ...(v.qtyByBranch || {}), [form.branchId]: qty } : v.qtyByBranch,
                }
              : v
          );
          return {
            ...p,
            brand: form.brand.trim(),
            model: form.model.trim(),
            category: productCat,
            img: form.imageUrl || p.img,
            warranty: form.warranty,
            reorderLevel: Number(form.reorderLevel) || p.reorderLevel,
            createdAt: p.createdAt || new Date().toISOString().slice(0, 10),
            variants: nextVariants,
          };
        }),
        productListingMeta: {
          ...(prev.productListingMeta || {}),
          [initialProduct.id]: { listingStatus, updatedAt: new Date().toISOString() },
        },
      }));
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      toast?.(`Updated ${form.brand} ${form.model}.`, 'success');
      onSaved?.({ id: initialProduct.id, entityKind: 'product', listingStatus });
      onClose();
      return;
    }

    const imeiLines = form.imeiList.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean);
    const createdId = `p-${Date.now().toString(36)}`;
    const newProd = {
      id: createdId,
      brand: form.brand.trim(),
      model: form.model.trim(),
      category: productCat,
      serialized: !isAccessory,
      serialType: isAccessory ? 'none' : 'imei',
      taxRate: 18,
      hsn: isAccessory ? '8504' : '8517',
      reorderLevel: Number(form.reorderLevel) || 2,
      warranty: form.warranty,
      img: form.imageUrl || '',
      createdAt: new Date().toISOString().slice(0, 10),
      variants: [
        {
          id: `v-${Date.now().toString(36)}`,
          label: form.variantLabel.trim() || (isAccessory ? 'Standard' : `${form.ram}/${form.storage} · ${form.color || 'Black'}`),
          sku,
          barcode: form.barcode.trim(),
          specs: {
            ram: form.ram,
            storage: form.storage,
            color: form.color,
            compatibility: form.compatibility,
          },
          mrp,
          purchasePrice,
          sellingPrice,
          wholesalePrice,
          published: false,
          listingStatus,
          lastStockConfirmedAt: new Date().toISOString().slice(0, 10),
          qtyByBranch: isAccessory ? { [form.branchId]: qty } : {},
          units: !isAccessory
            ? imeiLines.map((im, i) => ({
                id: `u-${Date.now().toString(36)}-${i}`,
                imei1: im,
                imei2: '',
                serial: '',
                status: 'Available',
                branchId: form.branchId,
                location: 'Main Rack',
                condition: 'Sealed New',
                purchaseDate: new Date().toISOString().slice(0, 10),
                cost: purchasePrice,
              }))
            : [],
        },
      ],
    };

    updateState((prev) => ({
      ...prev,
      products: [newProd, ...(prev.products || [])],
      productListingMeta: {
        ...(prev.productListingMeta || {}),
        [createdId]: { listingStatus, updatedAt: new Date().toISOString() },
      },
    }));
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    toast?.(
      mode === 'save_and_list'
        ? `${form.brand} ${form.model} saved & submitted for HQ review (not live until approved).`
        : `${form.brand} ${form.model} saved as ${listingStatus}.`,
      'success'
    );
    onSaved?.({ id: createdId, entityKind: 'product', listingStatus });
    onClose();
  };

  if (!open) return null;

  const pct = Math.round((step / 9) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#15243B]/60 p-3 sm:p-5" role="dialog" aria-modal="true" aria-label={isEditing ? 'Edit Product' : 'Add Product'}>
      <div className="w-full max-w-3xl max-h-[92vh] bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#172033]">
              {isEditing ? `Edit Product — ${initialProduct?.name}` : 'Add Product'}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">Step {step} of 9 · {STEPS[step - 1].title}</p>
          </div>
          <div className="flex items-center gap-2">
            {!isEditing && (
              <Button size="xs" variant="secondary" icon={Save} onClick={saveDraftLocal}>
                Save Draft
              </Button>
            )}
            <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="px-5 pt-3 pb-2 bg-[#F8FAFD] border-b border-[#E2E8F0]">
          <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
            <div className="h-full bg-[#1458DD] transition-all duration-200" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-2 flex items-center gap-1 overflow-x-auto pb-1">
            {STEPS.map((st) => (
              <button
                key={st.num}
                type="button"
                onClick={() => setStep(st.num)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap transition ${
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
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-semibold text-[#C93636]">
              {error}
            </div>
          )}

          {step === 1 && (
            <div>
              <h3 className="text-sm font-bold text-[#172033] mb-1">Choose Product Category</h3>
              <p className="text-xs text-[#64748B] mb-4">Only fields relevant to the selected category will be required.</p>
              <div className="grid sm:grid-cols-3 gap-3">
                {[
                  { id: 'New Phone', icon: Smartphone, desc: 'Brand-new sealed smartphones with IMEI tracking.' },
                  { id: 'RePick', icon: RotateCcw, desc: 'Unique pre-owned unit with battery & condition grade.' },
                  { id: 'Accessories', icon: Headphones, desc: 'Chargers, cases & audio with quantity tracking (no IMEI).' },
                ].map((cat) => {
                  const Icon = cat.icon;
                  const active = form.category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setField('category', cat.id)}
                      className={`text-left rounded-xl border p-4 transition ${
                        active ? 'border-[#1458DD] bg-[#EFF5FF] ring-2 ring-[#1458DD]/15' : 'border-[#E2E8F0] bg-white hover:border-[#5487ED]'
                      }`}
                    >
                      <span className={`inline-flex h-9 w-9 items-center justify-center rounded-lg mb-3 ${active ? 'bg-[#1458DD] text-white' : 'bg-slate-100 text-[#475569]'}`}>
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      <div className="text-sm font-bold text-[#172033]">{cat.id}</div>
                      <div className="text-xs text-[#64748B] mt-1">{cat.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[#172033]">Lookup Master Catalogue or Enter Manually</h3>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#94A3B8]" />
                <input
                  value={catSearch}
                  onChange={(e) => setCatSearch(e.target.value)}
                  placeholder="Search catalogue by brand, model, or barcode…"
                  className="w-full rounded-lg border border-[#E2E8F0] pl-9 pr-3 py-2 text-sm focus:border-[#1458DD] focus:outline-none"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {catalogueHits.length === 0 ? (
                  <div className="sm:col-span-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFD] px-3.5 py-4 text-xs text-[#64748B]">
                    No matching {form.category === 'Accessories' ? 'accessory' : 'catalogue'} entries found. Click <strong>Next</strong> to enter product details manually.
                  </div>
                ) : (
                  catalogueHits.map((m, idx) => (
                    <button
                      key={m.id || idx}
                      type="button"
                      onClick={() => {
                        setForm((prev) => ({
                          ...prev,
                          brand: m.brand || prev.brand,
                          model: m.model || prev.model,
                          variantLabel: m.variantLabel || prev.variantLabel,
                          ram: m.ram || prev.ram,
                          storage: m.storage || prev.storage,
                          color: m.color || prev.color,
                          sku: m.sku || prev.sku,
                          barcode: m.barcode || prev.barcode,
                          compatibility: m.compatibility || m.specs?.compatibility || prev.compatibility,
                        }));
                        toast?.(`Autofilled ${m.brand} ${m.model}`, 'info');
                        setStep(3);
                      }}
                      className="rounded-xl border border-[#E2E8F0] px-3 py-2.5 text-left hover:border-[#1458DD] hover:bg-[#EFF5FF] transition"
                    >
                      <div className="text-xs font-bold text-[#172033]">{[m.brand, m.model].filter(Boolean).join(' ') || 'Catalogue entry'}</div>
                      <div className="text-[11px] text-[#64748B]">
                        {[m.variantLabel || m.category, m.source === 'merchant_inventory' ? 'My Inventory' : 'Master Catalogue'].filter(Boolean).join(' · ')}
                      </div>
                    </button>
                  ))
                )}
              </div>
              <p className="text-[11px] text-[#64748B]">Prefer manual entry? Click <strong>Next</strong> to enter custom details.</p>
            </div>
          )}

          {step === 3 && (
            <div className="grid sm:grid-cols-2 gap-3.5">
              <label className="text-xs font-semibold text-[#475569]">Brand *
                <input value={form.brand} onChange={(e) => setField('brand', e.target.value)} placeholder="e.g. Samsung, Apple, OnePlus" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033] focus:border-[#1458DD] focus:outline-none" />
              </label>
              <label className="text-xs font-semibold text-[#475569]">Model / Product Name *
                <input value={form.model} onChange={(e) => setField('model', e.target.value)} placeholder={form.category === 'Accessories' ? 'e.g. 65W GaN Fast Charger' : 'e.g. Galaxy S24 5G'} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033] focus:border-[#1458DD] focus:outline-none" />
              </label>
              {form.category === 'Accessories' && (
                <label className="sm:col-span-2 text-xs font-semibold text-[#475569]">Device Compatibility
                  <input value={form.compatibility} onChange={(e) => setField('compatibility', e.target.value)} placeholder="e.g. Universal USB-C or Apple iPhone 16" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033] focus:border-[#1458DD] focus:outline-none" />
                </label>
              )}
              {form.category === 'RePick' && (
                <>
                  <label className="text-xs font-semibold text-[#475569]">Internal Device ID (auto if blank)
                    <input value={form.deviceId} onChange={(e) => setField('deviceId', e.target.value)} placeholder="e.g. RP-301" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033]" />
                  </label>
                  <label className="text-xs font-semibold text-[#475569]">Condition Grade *
                    <select value={form.conditionGrade} onChange={(e) => setField('conditionGrade', e.target.value)} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033] bg-white">
                      {['Pristine', 'Excellent', 'Good', 'Everyday', 'Fair'].map((g) => <option key={g}>{g}</option>)}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-[#475569]">Battery Health
                    <input value={form.batteryHealth} onChange={(e) => setField('batteryHealth', e.target.value)} placeholder="e.g. 88%" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033]" />
                  </label>
                  <label className="text-xs font-semibold text-[#475569]">Inspection Status
                    <select value={form.inspectionStatus} onChange={(e) => setField('inspectionStatus', e.target.value)} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033] bg-white">
                      {['Pending', 'Passed', 'Needs Repair'].map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </label>
                  <label className="sm:col-span-2 text-xs font-semibold text-[#475569]">Disclosed Defects / Marks
                    <textarea value={form.defects} onChange={(e) => setField('defects', e.target.value)} rows={2} placeholder="Honest notes on frame wear, scratches, or replaced parts." className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033]" />
                  </label>
                </>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="grid sm:grid-cols-2 gap-3.5">
              <label className="sm:col-span-2 text-xs font-semibold text-[#475569]">Variant Label *
                <input value={form.variantLabel} onChange={(e) => setField('variantLabel', e.target.value)} placeholder={form.category === 'Accessories' ? 'e.g. White · 1.5m Braided' : 'e.g. 8/256GB · Phantom Black'} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033]" />
              </label>
              {form.category !== 'Accessories' && (
                <>
                  <label className="text-xs font-semibold text-[#475569]">RAM
                    <input value={form.ram} onChange={(e) => setField('ram', e.target.value)} placeholder="8GB" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033]" />
                  </label>
                  <label className="text-xs font-semibold text-[#475569]">Storage
                    <input value={form.storage} onChange={(e) => setField('storage', e.target.value)} placeholder="128GB" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033]" />
                  </label>
                </>
              )}
              <label className="text-xs font-semibold text-[#475569]">Colour
                <input value={form.color} onChange={(e) => setField('color', e.target.value)} placeholder="Black" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033]" />
              </label>
              <label className="text-xs font-semibold text-[#475569]">SKU Code
                <input value={form.sku} onChange={(e) => setField('sku', e.target.value)} placeholder="Auto-generated if blank" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033]" />
              </label>
              <label className="sm:col-span-2 text-xs font-semibold text-[#475569]">Barcode (EAN / Internal)
                <input value={form.barcode} onChange={(e) => setField('barcode', e.target.value)} placeholder="8901234567890" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033]" />
              </label>
            </div>
          )}

          {step === 5 && (
            <div className="grid sm:grid-cols-2 gap-3.5">
              <label className="text-xs font-semibold text-[#475569]">MRP (₹)
                <input type="number" min="0" value={form.mrp} onChange={(e) => setField('mrp', e.target.value)} placeholder="74999" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033]" />
              </label>
              <label className="text-xs font-semibold text-[#475569]">Purchase Cost (₹ · private)
                <input type="number" min="0" value={form.purchasePrice} onChange={(e) => setField('purchasePrice', e.target.value)} placeholder="58000" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033]" />
              </label>
              <label className="text-xs font-semibold text-[#475569]">Retail Selling Price (₹) *
                <input type="number" min="1" value={form.sellingPrice} onChange={(e) => setField('sellingPrice', e.target.value)} placeholder="65999" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033]" />
              </label>
              <label className="text-xs font-semibold text-[#475569]">Wholesale Price (₹ · authorized roles only)
                <input type="number" min="0" value={form.wholesalePrice} onChange={(e) => setField('wholesalePrice', e.target.value)} placeholder="62000" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033]" />
              </label>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-3.5">
              <div className="grid sm:grid-cols-2 gap-3.5">
                <label className="text-xs font-semibold text-[#475569]">Branch Allocation
                  <select value={form.branchId} onChange={(e) => setField('branchId', e.target.value)} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033] bg-white">
                    {state.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </label>
                {form.category === 'Accessories' ? (
                  <label className="text-xs font-semibold text-[#475569]">Quantity (Non-IMEI) *
                    <input type="number" min="0" value={form.qty} onChange={(e) => setField('qty', e.target.value)} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033]" />
                  </label>
                ) : (
                  <label className="text-xs font-semibold text-[#475569]">Low-Stock Alert Threshold
                    <input type="number" min="0" value={form.reorderLevel} onChange={(e) => setField('reorderLevel', e.target.value)} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033]" />
                  </label>
                )}
              </div>
              {form.category === 'Accessories' ? (
                <div className="rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-3.5 py-2.5 text-xs text-[#103FA3]">
                  Accessories use quantity-based stock management — IMEI numbers are not required.
                </div>
              ) : (
                <label className="block text-xs font-semibold text-[#475569]">
                  {form.category === 'RePick' ? 'IMEI / Serial Reference (Single Unique Unit)' : 'IMEI Numbers (one per line)'}
                  <textarea value={form.imeiList} onChange={(e) => setField('imeiList', e.target.value)} rows={3} placeholder="356938035643801" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033] font-mono" />
                </label>
              )}
            </div>
          )}

          {step === 7 && (
            <div className="space-y-3.5">
              <label className="block text-xs font-semibold text-[#475569]">Product Image URL
                <input value={form.imageUrl} onChange={(e) => setField('imageUrl', e.target.value)} placeholder="https://... or upload below" className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033]" />
              </label>
              <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFD] px-4 py-5 text-xs font-semibold text-[#475569] cursor-pointer hover:border-[#1458DD]">
                <Upload className="h-4 w-4 text-[#1458DD]" />
                <span>Upload Local Product Image (PNG/JPG/WebP, max 1.5 MB)</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleImageFile} />
              </label>
              {form.imageUrl && (
                <div className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] p-3">
                  <img src={form.imageUrl} alt="Preview" className="h-16 w-16 object-contain rounded-lg bg-[#F8FAFD] border border-[#E2E8F0]" />
                  <div className="text-xs text-[#64748B]">Image ready. RePick listings must always use actual unit photos.</div>
                </div>
              )}
            </div>
          )}

          {step === 8 && (
            <div className="space-y-3.5">
              <label className="block text-xs font-semibold text-[#475569]">Warranty Summary
                <input value={form.warranty} onChange={(e) => setField('warranty', e.target.value)} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033]" />
              </label>
              <label className="block text-xs font-semibold text-[#475569]">Return / Inspection Policy
                <textarea value={form.returnPolicy} onChange={(e) => setField('returnPolicy', e.target.value)} rows={2} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033]" />
              </label>
              <label className="block text-xs font-semibold text-[#475569]">Link Approved Policy Template
                <select value={form.policyId} onChange={(e) => setField('policyId', e.target.value)} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033] bg-white">
                  <option value="">None (use summary above)</option>
                  {(DEFAULT_POLICY_TEMPLATES || []).map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>{tpl.name || tpl.title || tpl.id}</option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {step === 9 && (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFD] p-4 grid sm:grid-cols-2 gap-2.5 text-xs">
                <div><span className="text-[#64748B]">Category:</span> <strong className="text-[#172033]">{form.category}</strong></div>
                <div><span className="text-[#64748B]">Product:</span> <strong className="text-[#172033]">{form.brand} {form.model}</strong></div>
                <div><span className="text-[#64748B]">Variant:</span> <strong className="text-[#172033]">{form.variantLabel || `${form.storage} ${form.color}` || 'Standard'}</strong></div>
                <div><span className="text-[#64748B]">Retail Price:</span> <strong className="text-[#172033]">{formatINR(form.sellingPrice)}</strong></div>
                <div><span className="text-[#64748B]">Wholesale:</span> <strong className="text-[#172033]">{form.wholesalePrice ? formatINR(form.wholesalePrice) : '—'}</strong></div>
                <div><span className="text-[#64748B]">Stock Mode:</span> <strong className="text-[#172033]">{form.category === 'Accessories' ? `${form.qty} qty (Non-IMEI)` : form.category === 'RePick' ? `1 unique unit (${form.conditionGrade})` : 'IMEI tracked'}</strong></div>
              </div>
              <div className="flex items-start gap-2 rounded-xl border border-[#F6DF98] bg-[#FFF3D1] px-3.5 py-2.5 text-xs text-[#8A5A00]">
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
                <span>Adding a product to inventory does <strong>not</strong> make it live to customers automatically. Use <strong>Save &amp; Create Listing</strong> to submit for Cellio HQ verification.</span>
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
                <Button size="sm" variant="secondary" onClick={() => commitProduct('draft')}>
                  Save as Draft
                </Button>
                <Button size="sm" variant="primary" onClick={() => commitProduct('save')}>
                  Save Product
                </Button>
                <Button size="sm" className="!bg-[#EA580C] hover:!bg-[#C2410C] !text-white" icon={Send} onClick={() => commitProduct('save_and_list')}>
                  Save &amp; Create Listing
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
