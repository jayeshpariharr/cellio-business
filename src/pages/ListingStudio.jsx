import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus, Search, LayoutGrid, List, RotateCcw, Eye, Edit3, Send, Pause, Play,
  Archive, Package, ShieldCheck, Layers, SlidersHorizontal, CheckCircle2, XCircle,
  AlertTriangle, X, ExternalLink,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { Button, formatINR } from '../components/UI';
import { ListingStudioWizard, CustomerAnonymousPreview } from '../components/ListingStudioWizard';
import { isLiveMode, cellioApi } from '../utils/cellioBackendClient';
import {
  STUDIO_STORAGE_KEY,
  STUDIO_CATEGORIES,
  STUDIO_STATUS_TABS,
  MIN_REQUIRED_PHOTOS,
  countActiveActualPhotos,
  requiresFourPhotosForCategory,
  buildMasterCatalogueFromState,
  seedStudioListingsFromState,
  filterAndSortStudioListings,
  requiresHqReReviewClient,
  categoryLabel,
} from '../utils/listingStudio';

const STATUS_BADGE = {
  Draft: 'bg-slate-100 text-[#475569]',
  Submitted: 'bg-[#EFF5FF] text-[#1458DD]',
  'Under Review': 'bg-[#EFF5FF] text-[#103FA3]',
  'Changes Requested': 'bg-[#FFF3D1] text-[#8A5A00]',
  Approved: 'bg-[#ECFDF5] text-[#16865B]',
  Published: 'bg-[#ECFDF5] text-[#16865B]',
  Rejected: 'bg-[#FEF2F2] text-[#C93636]',
  Paused: 'bg-[#FFF3D1] text-[#8A5A00]',
  'Sold Out': 'bg-slate-200 text-[#334155]',
  Archived: 'bg-slate-100 text-[#64748B]',
};

export function ListingStudio() {
  const { state, navigate, toast } = useBusiness();
  const masterCatalogue = useMemo(() => buildMasterCatalogueFromState(state), [state]);
  const liveBackend = isLiveMode();

  const [listings, setListings] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STUDIO_STORAGE_KEY) || 'null');
      if (Array.isArray(saved) && saved.length) return saved;
    } catch { /* ignore */ }
    return seedStudioListingsFromState(state, buildMasterCatalogueFromState(state));
  });

  useEffect(() => {
    try { localStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify(listings)); } catch { /* ignore */ }
  }, [listings]);

  const [categoryTab, setCategoryTab] = useState('All');
  const [statusTab, setStatusTab] = useState('All');
  const [search, setSearch] = useState('');
  const [brand, setBrand] = useState('All');
  const [model, setModel] = useState('All');
  const [color, setColor] = useState('All');
  const [storage, setStorage] = useState('All');
  const [branchId, setBranchId] = useState('All');
  const [stock, setStock] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [sort, setSort] = useState('updated_desc');
  const [view, setView] = useState('grid');
  const [showFilters, setShowFilters] = useState(false);

  const [wizardOpen, setWizardOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [previewItem, setPreviewItem] = useState(null);
  const [quickEdit, setQuickEdit] = useState(null); // { item, mode: 'stock'|'price', val }
  const [sandboxHqOpen, setSandboxHqOpen] = useState(false);
  const [hqReason, setHqReason] = useState({});
  const [hqPhotoReason, setHqPhotoReason] = useState({});

  const brands = useMemo(() => ['All', ...Array.from(new Set(listings.map((l) => l.brand).filter(Boolean))).sort()], [listings]);
  const models = useMemo(() => ['All', ...Array.from(new Set(listings.map((l) => l.modelName).filter(Boolean))).sort()], [listings]);
  const colors = useMemo(() => ['All', ...Array.from(new Set(listings.map((l) => l.color).filter(Boolean))).sort()], [listings]);
  const storages = useMemo(() => ['All', ...Array.from(new Set(listings.map((l) => l.storage).filter(Boolean))).sort()], [listings]);

  const statusCounts = useMemo(() => {
    const scoped = categoryTab === 'All' ? listings : listings.filter((l) => l.category === categoryTab);
    const counts = { All: scoped.length };
    for (const s of STUDIO_STATUS_TABS) if (s !== 'All') counts[s] = 0;
    for (const l of scoped) counts[l.status] = (counts[l.status] || 0) + 1;
    return counts;
  }, [listings, categoryTab]);

  const filtered = useMemo(
    () =>
      filterAndSortStudioListings(listings, {
        category: categoryTab,
        status: statusTab,
        brand,
        model,
        color,
        storage,
        branchId,
        stock,
        dateFrom,
        search,
        sort,
      }),
    [listings, categoryTab, statusTab, brand, model, color, storage, branchId, stock, dateFrom, search, sort]
  );

  const existingAccessories = useMemo(
    () => listings.filter((l) => l.category === 'ACCESSORIES'),
    [listings]
  );

  const pendingHqCount = useMemo(
    () => listings.filter((l) => ['Submitted', 'Under Review'].includes(l.status)).length,
    [listings]
  );

  const clearFilters = () => {
    setSearch('');
    setBrand('All');
    setModel('All');
    setColor('All');
    setStorage('All');
    setBranchId('All');
    setStock('All');
    setDateFrom('');
    setSort('updated_desc');
  };

  const handleSaveListing = (payload, submitForReview, existing) => {
    const now = new Date().toISOString().slice(0, 10);
    if (existing) {
      if (requiresFourPhotosForCategory(existing.category, existing) && ['Submitted', 'Under Review', 'Approved', 'Published'].includes(existing.status)) {
        const photoCount = countActiveActualPhotos(payload.photos);
        if (photoCount < MIN_REQUIRED_PHOTOS) {
          return { ok: false, error: `${categoryLabel(existing.category)} updates cannot drop below ${MIN_REQUIRED_PHOTOS} actual photos (${photoCount}/${MIN_REQUIRED_PHOTOS} Photos Uploaded).` };
        }
      }
      const needsReReview = requiresHqReReviewClient(existing, payload);
      const nextStatus = submitForReview || needsReReview ? 'Submitted' : existing.status;
      const updated = {
        ...existing,
        ...payload,
        deviceCode: existing.deviceCode || payload.deviceCode, // preserve exact RePick unit ID!
        skuCode: existing.skuCode || payload.skuCode,
        status: Number(payload.availableQty) === 0 && ['Approved', 'Published'].includes(nextStatus) ? 'Sold Out' : nextStatus,
        submittedAt: submitForReview || needsReReview ? now : existing.submittedAt,
        updatedAt: now,
        history: [
          ...(existing.history || []),
          ...(nextStatus !== existing.status
            ? [{ at: now, from: existing.status, to: nextStatus, actor: 'Merchant', reason: needsReReview ? 'Major change triggered HQ re-review' : 'Resubmitted for HQ review' }]
            : []),
        ],
      };
      setListings((prev) => prev.map((x) => (x.id === existing.id ? updated : x)));
      toast?.(
        needsReReview
          ? `Major change detected — ${updated.listingRef} sent back to Cellio HQ for re-review.`
          : `Updated ${updated.listingRef}.`,
        needsReReview ? 'warning' : 'success'
      );
      return { ok: true };
    }

    const id = `slst-${Date.now().toString(36)}`;
    const prefix = payload.category.slice(0, 3);
    const listingRef = `CL-${prefix}-${Math.floor(200 + Math.random() * 799)}`;
    const created = {
      ...payload,
      id,
      listingRef,
      status: submitForReview ? 'Submitted' : 'Draft',
      submittedAt: submitForReview ? now : '',
      updatedAt: now,
      lastReviewReason: '',
      history: [{ at: now, from: null, to: submitForReview ? 'Submitted' : 'Draft', actor: 'Merchant', reason: submitForReview ? 'Submitted for HQ approval' : 'Saved draft' }],
    };
    setListings((prev) => [created, ...prev]);
    if (liveBackend && cellioApi.createStudioListing) {
      cellioApi.createStudioListing(undefined, {
        ...payload,
        sellingPricePaise: Math.round(Number(payload.sellingPrice || 0) * 100),
        purchaseCostPaise: Math.round(Number(payload.purchaseCost || 0) * 100),
        submitForReview,
      }).catch((err) => toast?.(`Saved locally; backend sync failed: ${err.message}`, 'warning'));
    }
    toast?.(
      submitForReview
        ? `${listingRef} submitted for Cellio HQ moderation (not live until approved).`
        : `${listingRef} saved as Draft.`,
      'success'
    );
    return { ok: true };
  };

  const applyQuickAction = (item, action) => {
    const now = new Date().toISOString().slice(0, 10);
    if (action === 'submit') {
      const activeCnt = countActiveActualPhotos(item.photos);
      if (requiresFourPhotosForCategory(item.category, item) && activeCnt < MIN_REQUIRED_PHOTOS) {
        toast?.(`Cannot submit: at least ${MIN_REQUIRED_PHOTOS} actual photos required (${activeCnt}/${MIN_REQUIRED_PHOTOS} Photos Uploaded).`, 'warning');
        return;
      }
      setListings((prev) => prev.map((x) => x.id === item.id ? { ...x, status: 'Submitted', submittedAt: now, updatedAt: now, history: [...(x.history || []), { at: now, from: x.status, to: 'Submitted', actor: 'Merchant', reason: 'Submitted for HQ review' }] } : x));
      toast?.(`${item.listingRef} submitted for HQ Review.`, 'success');
      return;
    }
    if (action === 'pause') {
      setListings((prev) => prev.map((x) => x.id === item.id ? { ...x, status: 'Paused', updatedAt: now } : x));
      toast?.(`${item.listingRef} paused.`, 'info');
      return;
    }
    if (action === 'resume') {
      const next = Number(item.availableQty || 0) <= 0 ? 'Sold Out' : 'Published';
      setListings((prev) => prev.map((x) => x.id === item.id ? { ...x, status: next, updatedAt: now } : x));
      toast?.(`${item.listingRef} set to ${next}.`, 'success');
      return;
    }
    if (action === 'archive') {
      setListings((prev) => prev.map((x) => x.id === item.id ? { ...x, status: 'Archived', updatedAt: now } : x));
      toast?.(`${item.listingRef} archived.`, 'info');
    }
  };

  const commitQuickEdit = () => {
    if (!quickEdit) return;
    const { item, mode, val } = quickEdit;
    const num = Number(val);
    if (!Number.isFinite(num) || num < 0 || (mode === 'price' && num <= 0)) {
      toast?.('Enter a valid amount.', 'warning');
      return;
    }
    const now = new Date().toISOString().slice(0, 10);
    setListings((prev) => prev.map((x) => {
      if (x.id !== item.id) return x;
      if (mode === 'stock') {
        const nextQty = x.category === 'REPICK' ? (num > 0 ? 1 : 0) : Math.floor(num);
        const nextStatus = nextQty === 0 && ['Approved', 'Published'].includes(x.status) ? 'Sold Out' : x.status;
        return { ...x, availableQty: nextQty, status: nextStatus, updatedAt: now };
      }
      return { ...x, sellingPrice: num, updatedAt: now };
    }));
    toast?.(`Updated ${mode} for ${item.listingRef} (master mapping & SKU preserved).`, 'success');
    setQuickEdit(null);
  };

  const sandboxReview = (item, action) => {
    const reason = String(hqReason[item.id] || '').trim();
    if (['reject', 'request_changes'].includes(action) && !reason) {
      toast?.('Enter a clear reason before rejecting or requesting changes.', 'warning');
      return;
    }
    if (action === 'approve' && requiresFourPhotosForCategory(item.category, item) && countActiveActualPhotos(item.photos) < MIN_REQUIRED_PHOTOS) {
      toast?.(`Cannot approve with fewer than ${MIN_REQUIRED_PHOTOS} active/approved photos (${countActiveActualPhotos(item.photos)}/${MIN_REQUIRED_PHOTOS}).`, 'warning');
      return;
    }
    const now = new Date().toISOString().slice(0, 10);
    const nextStatus = action === 'approve' ? 'Published' : action === 'reject' ? 'Rejected' : 'Changes Requested';
    setListings((prev) => prev.map((x) => x.id === item.id ? {
      ...x,
      status: nextStatus,
      lastReviewReason: reason || 'Approved in Sandbox HQ review',
      updatedAt: now,
      history: [...(x.history || []), { at: now, from: x.status, to: nextStatus, actor: 'HQ Reviewer (Sandbox)', reason: reason || 'Approved' }],
    } : x));
    toast?.(`HQ (Sandbox): ${item.listingRef} → ${nextStatus}.`, 'success');
  };

  const sandboxMediaReview = (item, photoId, action) => {
    const key = `${item.id}:${photoId}`;
    const reason = String(hqPhotoReason[key] || '').trim();
    if (['reject', 'request_replacement'].includes(action) && !reason) {
      toast?.('Enter a reason before rejecting or requesting a photo replacement.', 'warning');
      return;
    }
    const now = new Date().toISOString().slice(0, 10);
    const reviewStatus = action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'replacement_requested';
    setListings((prev) => prev.map((x) => {
      if (x.id !== item.id) return x;
      if (photoId === 'video') {
        return { ...x, videoClip: { ...x.videoClip, reviewStatus, reviewReason: reason }, updatedAt: now };
      }
      const nextPhotos = (x.photos || []).map((p) => (p.id === photoId ? { ...p, reviewStatus, reviewReason: reason } : p));
      const activeCnt = countActiveActualPhotos(nextPhotos);
      const needsDowngrade = requiresFourPhotosForCategory(x.category, x) && activeCnt < MIN_REQUIRED_PHOTOS && ['Submitted', 'Under Review', 'Approved', 'Published'].includes(x.status);
      return {
        ...x,
        photos: nextPhotos,
        status: needsDowngrade ? 'Changes Requested' : x.status,
        lastReviewReason: needsDowngrade ? `Photo flagged (${activeCnt}/4 remaining): ${reason}` : x.lastReviewReason,
        updatedAt: now,
      };
    }));
    toast?.(`HQ (Sandbox): Media ${photoId === 'video' ? 'video' : 'photo'} marked ${reviewStatus.replace('_', ' ')}.`, 'info');
  };

  const branchName = (id) => state.branches?.find((b) => b.id === id)?.name || id;

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-xs text-[#64748B] flex items-center gap-1.5 mb-1">
              <span>{state.shop?.name || 'Cellio Business'}</span>
              <span>›</span>
              <span className="font-semibold text-[#1458DD]">Listing Studio</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#172033]">Listing Studio</h1>
              <span className="rounded-full bg-[#EFF5FF] px-2.5 py-0.5 text-xs font-bold text-[#1458DD] tabular-nums">{listings.length} total</span>
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${liveBackend ? 'bg-[#ECFDF5] text-[#16865B]' : 'bg-[#FFF3D1] text-[#8A5A00]'}`}>
                {liveBackend ? 'Live Backend Connected' : 'Demo Sandbox Sync'}
              </span>
            </div>
            <p className="text-xs text-[#64748B] mt-1">
              99acres-guided publishing: New Phones (HQ catalogue), RePick (unit-specific, 4+ photos), Exclusive (HQ review) &amp; Accessories (merchant SKUs).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" icon={ShieldCheck} onClick={() => setSandboxHqOpen(true)}>
              HQ Queue (Sandbox) {pendingHqCount > 0 ? `· ${pendingHqCount}` : ''}
            </Button>
            <Button size="sm" variant="secondary" icon={ExternalLink} onClick={() => navigate('marketplace')}>
              Exclusives Bundles
            </Button>
            <Button size="sm" className="!bg-[#EA580C] hover:!bg-[#C2410C] !text-white" icon={Plus} onClick={() => { setEditing(null); setWizardOpen(true); }}>
              + Add / Map Product
            </Button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[{ id: 'All', label: 'All Categories' }, ...STUDIO_CATEGORIES.map((c) => ({ id: c.id, label: c.label }))].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategoryTab(c.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition ${
                categoryTab === c.id ? 'bg-[#15243B] text-white' : 'bg-[#F8FAFD] border border-[#E2E8F0] text-[#475569] hover:border-[#1458DD]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* 11 Status Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[#E2E8F0] pb-2">
          {STUDIO_STATUS_TABS.map((tab) => {
            const active = statusTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusTab(tab)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                  active ? 'bg-[#EFF5FF] text-[#1458DD] font-bold' : 'text-[#64748B] hover:bg-slate-100'
                }`}
              >
                <span>{tab}</span>
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${active ? 'bg-[#1458DD] text-white' : 'bg-slate-100 text-[#475569]'}`}>
                  {statusCounts[tab] || 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#94A3B8]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, model, SKU, or internal listing ref…"
              className="w-full rounded-lg border border-[#E2E8F0] pl-9 pr-3 py-2 text-xs focus:border-[#1458DD] focus:outline-none"
            />
          </div>
          <select value={brand} onChange={(e) => setBrand(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2.5 py-2 text-xs bg-white">
            {brands.map((b) => <option key={b} value={b}>{b === 'All' ? 'All Brands' : b}</option>)}
          </select>
          <select value={stock} onChange={(e) => setStock(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2.5 py-2 text-xs bg-white">
            <option value="All">All Stock</option>
            <option value="in_stock">In Stock</option>
            <option value="low_stock">Low Stock (≤2)</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2.5 py-2 text-xs bg-white">
            <option value="updated_desc">Sort: Recently Updated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="stock_desc">Stock: High to Low</option>
            <option value="name_asc">Name: A → Z</option>
          </select>
          <button type="button" onClick={() => setShowFilters((v) => !v)} className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs font-semibold text-[#334155] hover:bg-slate-50">
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          </button>
          <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 py-2 text-xs font-semibold text-[#64748B] hover:text-[#172033]">
            <RotateCcw className="h-3.5 w-3.5" /> Clear
          </button>
          <div className="inline-flex rounded-lg border border-[#E2E8F0] p-0.5">
            <button type="button" onClick={() => setView('grid')} className={`rounded p-1.5 ${view === 'grid' ? 'bg-[#EFF5FF] text-[#1458DD]' : 'text-[#64748B]'}`} aria-label="Grid view"><LayoutGrid className="h-4 w-4" /></button>
            <button type="button" onClick={() => setView('list')} className={`rounded p-1.5 ${view === 'list' ? 'bg-[#EFF5FF] text-[#1458DD]' : 'text-[#64748B]'}`} aria-label="List view"><List className="h-4 w-4" /></button>
          </div>
        </div>

        {showFilters && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-[#E2E8F0]">
            <select value={model} onChange={(e) => setModel(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs bg-white">
              {models.map((m) => <option key={m} value={m}>{m === 'All' ? 'All Models' : m}</option>)}
            </select>
            <select value={color} onChange={(e) => setColor(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs bg-white">
              {colors.map((c) => <option key={c} value={c}>{c === 'All' ? 'All Colours' : c}</option>)}
            </select>
            <select value={storage} onChange={(e) => setStorage(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs bg-white">
              {storages.map((s) => <option key={s} value={s}>{s === 'All' ? 'All Storage' : s}</option>)}
            </select>
            <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs bg-white">
              <option value="All">All Branches</option>
              {(state.branches || []).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs bg-white" />
          </div>
        )}
        <div className="text-xs text-[#64748B]">Showing <strong className="text-[#172033]">{filtered.length}</strong> of {listings.length} listing(s)</div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center">
          <Package className="h-8 w-8 text-[#94A3B8] mx-auto mb-2" />
          <div className="text-sm font-bold text-[#172033]">No listings match these filters</div>
          <p className="text-xs text-[#64748B] mt-1">Clear filters or map a product from Cellio HQ’s Master Catalogue.</p>
        </div>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filtered.map((item) => {
            const thumb = item.photos?.[0]?.url || '';
            const badgeCls = STATUS_BADGE[item.status] || 'bg-slate-100 text-[#475569]';
            const photoOk = !requiresFourPhotosForCategory(item.category, item) || countActiveActualPhotos(item.photos) >= MIN_REQUIRED_PHOTOS;
            return (
              <div key={item.id} className="rounded-2xl border border-[#E2E8F0] bg-white p-4 flex flex-col gap-3 hover:border-[#5487ED] transition">
                <div className="flex items-start gap-3">
                  <div className="h-16 w-16 shrink-0 rounded-xl bg-[#F8FAFD] border border-[#E2E8F0] flex items-center justify-center overflow-hidden">
                    {thumb ? <img src={thumb} alt={item.productName} className="h-full w-full object-contain p-1" /> : <Layers className="h-6 w-6 text-[#94A3B8]" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#172033] truncate">{item.productName}</h3>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeCls}`}>{item.status}</span>
                    </div>
                    <div className="text-[11px] text-[#64748B] font-mono truncate">{item.listingRef}{item.deviceCode ? ` · ${item.deviceCode}` : ''}</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <span className="rounded-full bg-[#EFF5FF] px-2 py-0.5 text-[10px] font-bold text-[#1458DD]">{categoryLabel(item.category)}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-[#475569]">
                        {[item.storage, item.color].filter(Boolean).join(' · ') || item.skuCode}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F8FAFD] border border-[#E2E8F0] p-2.5 text-xs">
                  <div>
                    <div className="text-[10px] text-[#64748B] uppercase font-bold">Selling Price</div>
                    <div className="font-extrabold text-[#172033] tabular-nums">{formatINR(item.sellingPrice)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#64748B] uppercase font-bold">Stock · Media</div>
                    <div className="font-semibold text-[#172033]">
                      {item.availableQty} qty ·{' '}
                      <span className={photoOk ? 'text-[#16865B]' : 'text-[#C93636]'}>
                        {item.category === 'NEW_PHONES' ? 'HQ' : `${(item.photos || []).length}/4`}
                      </span>
                    </div>
                  </div>
                </div>

                {item.lastReviewReason && ['Rejected', 'Changes Requested'].includes(item.status) && (
                  <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-2.5 py-1.5 text-[11px] text-[#C93636]">
                    <strong>HQ note:</strong> {item.lastReviewReason}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#64748B]">
                  <span>{branchName(item.branchId)}</span>
                  <span>Updated {item.updatedAt}</span>
                </div>

                <div className="pt-2 border-t border-[#E2E8F0] flex flex-wrap items-center gap-1.5">
                  <button type="button" onClick={() => setPreviewItem(item)} className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2 py-1 text-[11px] font-semibold text-[#334155] hover:bg-slate-50"><Eye className="h-3 w-3" /> Preview</button>
                  <button type="button" onClick={() => { setEditing(item); setWizardOpen(true); }} className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2 py-1 text-[11px] font-semibold text-[#334155] hover:bg-slate-50"><Edit3 className="h-3 w-3" /> Edit</button>
                  <button type="button" onClick={() => setQuickEdit({ item, mode: 'stock', val: item.availableQty })} className="rounded-lg border border-[#E2E8F0] px-2 py-1 text-[11px] font-semibold text-[#334155] hover:bg-slate-50">Stock</button>
                  <button type="button" onClick={() => setQuickEdit({ item, mode: 'price', val: item.sellingPrice })} className="rounded-lg border border-[#E2E8F0] px-2 py-1 text-[11px] font-semibold text-[#334155] hover:bg-slate-50">Price</button>
                  {['Draft', 'Changes Requested', 'Rejected'].includes(item.status) && (
                    <button type="button" onClick={() => applyQuickAction(item, 'submit')} className="inline-flex items-center gap-1 rounded-lg bg-[#EFF5FF] px-2 py-1 text-[11px] font-bold text-[#1458DD] ml-auto"><Send className="h-3 w-3" /> Submit</button>
                  )}
                  {item.status === 'Published' && (
                    <button type="button" onClick={() => applyQuickAction(item, 'pause')} className="inline-flex items-center gap-1 rounded-lg bg-[#FFF3D1] px-2 py-1 text-[11px] font-bold text-[#8A5A00] ml-auto"><Pause className="h-3 w-3" /> Pause</button>
                  )}
                  {item.status === 'Paused' && (
                    <button type="button" onClick={() => applyQuickAction(item, 'resume')} className="inline-flex items-center gap-1 rounded-lg bg-[#ECFDF5] px-2 py-1 text-[11px] font-bold text-[#16865B] ml-auto"><Play className="h-3 w-3" /> Resume</button>
                  )}
                  {item.status !== 'Archived' && (
                    <button type="button" onClick={() => applyQuickAction(item, 'archive')} className="p-1 rounded-lg text-[#64748B] hover:bg-slate-100" title="Archive"><Archive className="h-3.5 w-3.5" /></button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[780px]">
            <thead className="bg-[#F8FAFD] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-3.5 py-2.5 font-bold">Product</th>
                <th className="px-3 py-2.5 font-bold">Category</th>
                <th className="px-3 py-2.5 font-bold">Ref / SKU</th>
                <th className="px-3 py-2.5 font-bold">Stock</th>
                <th className="px-3 py-2.5 font-bold">Price</th>
                <th className="px-3 py-2.5 font-bold">Status</th>
                <th className="px-3 py-2.5 font-bold">Updated</th>
                <th className="px-3 py-2.5 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-[#F8FAFD]">
                  <td className="px-3.5 py-2.5 font-bold text-[#172033]">{item.productName}<div className="font-normal text-[11px] text-[#64748B]">{[item.storage, item.color].filter(Boolean).join(' · ')}</div></td>
                  <td className="px-3 py-2.5">{categoryLabel(item.category)}</td>
                  <td className="px-3 py-2.5 font-mono text-[11px]">{item.listingRef}<div className="text-[#64748B]">{item.deviceCode || item.skuCode}</div></td>
                  <td className="px-3 py-2.5 tabular-nums">{item.availableQty}</td>
                  <td className="px-3 py-2.5 font-bold tabular-nums">{formatINR(item.sellingPrice)}</td>
                  <td className="px-3 py-2.5"><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_BADGE[item.status] || ''}`}>{item.status}</span></td>
                  <td className="px-3 py-2.5 text-[#64748B]">{item.updatedAt}</td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1">
                    <button type="button" onClick={() => setPreviewItem(item)} className="text-[#1458DD] font-semibold">Preview</button>
                    <button type="button" onClick={() => { setEditing(item); setWizardOpen(true); }} className="text-[#334155] font-semibold">Edit</button>
                    <button type="button" onClick={() => setQuickEdit({ item, mode: 'stock', val: item.availableQty })} className="text-[#334155] font-semibold">Stock</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 9-Step Wizard */}
      <ListingStudioWizard
        open={wizardOpen}
        onClose={() => { setWizardOpen(false); setEditing(null); }}
        masterCatalogue={masterCatalogue}
        branches={state.branches || []}
        existingListing={editing}
        existingAccessories={existingAccessories}
        onSaveListing={handleSaveListing}
        toast={toast}
      />

      {/* Anonymous Customer Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#15243B]/60 p-3" role="dialog" aria-modal="true" aria-label="Customer Preview">
          <div className="w-full max-w-3xl max-h-[92vh] rounded-2xl bg-white p-4 sm:p-5 overflow-y-auto space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#172033]">Customer-Facing Preview · {previewItem.listingRef}</h3>
              <button type="button" onClick={() => setPreviewItem(null)} className="p-1.5 rounded-lg hover:bg-slate-100"><X className="h-4 w-4" /></button>
            </div>
            <CustomerAnonymousPreview listing={previewItem} masterCatalogue={masterCatalogue} mode="desktop" />
          </div>
        </div>
      )}

      {/* Quick Update Stock / Price */}
      {quickEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#15243B]/60 p-3" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 space-y-3 border border-[#E2E8F0]">
            <h3 className="text-sm font-bold text-[#172033]">
              Update {quickEdit.mode === 'stock' ? 'Stock' : 'Selling Price'} · {quickEdit.item.listingRef}
            </h3>
            <p className="text-xs text-[#64748B]">Preserves master catalogue mapping, SKU{quickEdit.item.deviceCode ? ` & device ID ${quickEdit.item.deviceCode}` : ''}.</p>
            <input
              type="number"
              min="0"
              value={quickEdit.val}
              onChange={(e) => setQuickEdit((q) => ({ ...q, val: e.target.value }))}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="secondary" onClick={() => setQuickEdit(null)}>Cancel</Button>
              <Button size="sm" onClick={commitQuickEdit}>Save</Button>
            </div>
          </div>
        </div>
      )}

      {/* Sandbox HQ Moderation Queue (for single-browser demo; live HQ lives in cellio-hq / cellio-admin) */}
      {sandboxHqOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#15243B]/60 p-3" role="dialog" aria-modal="true" aria-label="HQ Moderation Queue">
          <div className="w-full max-w-3xl max-h-[90vh] rounded-2xl bg-white border border-[#E2E8F0] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#172033]">Cellio HQ Moderation Queue (Sandbox Demo)</h3>
                <p className="text-[11px] text-[#64748B]">Live moderation runs in Cellio HQ (:4180/hq) &amp; cellio-admin backed by cellio-backend.</p>
              </div>
              <button type="button" onClick={() => setSandboxHqOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100"><X className="h-4 w-4" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {listings.filter((l) => ['Submitted', 'Under Review', 'Changes Requested'].includes(l.status)).length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#CBD5E1] p-6 text-center text-xs text-[#64748B]">No submissions pending review right now.</div>
              ) : (
                listings.filter((l) => ['Submitted', 'Under Review', 'Changes Requested'].includes(l.status)).map((item) => (
                  <div key={item.id} className="rounded-xl border border-[#E2E8F0] p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-[#172033]">{item.productName} · <span className="font-mono text-xs text-[#64748B]">{item.listingRef}</span></div>
                        <div className="text-[11px] text-[#64748B]">
                          Merchant: <strong>{state.shop?.name || 'Demo Store'}</strong> · {categoryLabel(item.category)} · Active Photos: <strong>{!requiresFourPhotosForCategory(item.category, item) ? 'HQ Managed' : `${countActiveActualPhotos(item.photos)}/4`}</strong> · Video: <strong>{item.videoClip?.url ? 'Yes' : 'No'}</strong> · Price: <strong>{formatINR(item.sellingPrice)}</strong>
                        </div>
                      </div>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_BADGE[item.status]}`}>{item.status}</span>
                    </div>

                    {/* Per-photo inspection & individual rejection */}
                    {(item.photos || []).length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                        {(item.photos || []).map((ph, idx) => {
                          const pKey = `${item.id}:${ph.id}`;
                          return (
                            <div key={ph.id || idx} className={`rounded-lg border p-1.5 space-y-1 text-[10px] ${ph.reviewStatus === 'rejected' || ph.reviewStatus === 'replacement_requested' ? 'border-[#C93636] bg-[#FEF2F2]/40' : 'border-[#E2E8F0] bg-[#F8FAFD]'}`}>
                              <img src={ph.url} alt={ph.label || `Photo ${idx + 1}`} className="h-16 w-full object-contain rounded bg-white" />
                              <div className="font-semibold truncate">{ph.label || `Photo ${idx + 1}`} · {ph.reviewStatus || 'pending'}</div>
                              {item.category !== 'NEW_PHONES' && (
                                <>
                                  <input
                                    value={hqPhotoReason[pKey] || ''}
                                    onChange={(e) => setHqPhotoReason((m) => ({ ...m, [pKey]: e.target.value }))}
                                    placeholder="Photo issue reason…"
                                    className="w-full rounded border border-[#CBD5E1] px-1.5 py-0.5 text-[10px] bg-white"
                                  />
                                  <div className="flex gap-1">
                                    <button type="button" onClick={() => sandboxMediaReview(item, ph.id, 'approve')} className="flex-1 rounded bg-[#ECFDF5] text-[#16865B] font-bold py-0.5">✓</button>
                                    <button type="button" onClick={() => sandboxMediaReview(item, ph.id, 'request_replacement')} className="flex-1 rounded bg-[#FFF3D1] text-[#8A5A00] font-bold py-0.5">Repl</button>
                                    <button type="button" onClick={() => sandboxMediaReview(item, ph.id, 'reject')} className="flex-1 rounded bg-[#FEF2F2] text-[#C93636] font-bold py-0.5">Rej</button>
                                  </div>
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Video Review */}
                    {item.videoClip?.url && (
                      <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFD] p-2 space-y-1.5">
                        <div className="text-[11px] font-bold text-[#172033]">Video Clip Review ({item.videoClip.reviewStatus || 'pending'})</div>
                        <video src={item.videoClip.url} controls className="w-full max-h-40 rounded bg-black" />
                        <div className="flex gap-1.5">
                          <input value={hqPhotoReason[`${item.id}:video`] || ''} onChange={(e) => setHqPhotoReason((m) => ({ ...m, [`${item.id}:video`]: e.target.value }))} placeholder="Video note (required to reject)…" className="flex-1 rounded border border-[#CBD5E1] px-2 py-1 text-[11px] bg-white" />
                          <button type="button" onClick={() => sandboxMediaReview(item, 'video', 'approve')} className="rounded bg-[#ECFDF5] text-[#16865B] px-2 py-1 text-[10px] font-bold">Approve Video</button>
                          <button type="button" onClick={() => sandboxMediaReview(item, 'video', 'reject')} className="rounded bg-[#FEF2F2] text-[#C93636] px-2 py-1 text-[10px] font-bold">Reject Video</button>
                        </div>
                      </div>
                    )}

                    {/* Specs & In the Box Review */}
                    <div className="grid sm:grid-cols-2 gap-2 text-[11px] text-[#475569] bg-[#F8FAFD] rounded-lg border border-[#E2E8F0] p-2">
                      <div><strong>Specs:</strong> {Object.keys({ ...(item.specsCard || {}), ...(item.supplementalSpecs || {}) }).slice(0, 4).join(', ') || 'HQ default'}</div>
                      <div><strong>In the Box:</strong> {(item.inTheBox || []).join(', ') || 'None specified'}</div>
                    </div>

                    <input
                      value={hqReason[item.id] || ''}
                      onChange={(e) => setHqReason((r) => ({ ...r, [item.id]: e.target.value }))}
                      placeholder="Review reason (mandatory for Request Changes or Reject)…"
                      className="w-full rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button size="xs" icon={CheckCircle2} onClick={() => sandboxReview(item, 'approve')}>Approve &amp; Publish</Button>
                      <Button size="xs" variant="secondary" icon={AlertTriangle} onClick={() => sandboxReview(item, 'request_changes')}>Request Changes</Button>
                      <Button size="xs" variant="secondary" className="!text-[#C93636]" icon={XCircle} onClick={() => sandboxReview(item, 'reject')}>Reject</Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
