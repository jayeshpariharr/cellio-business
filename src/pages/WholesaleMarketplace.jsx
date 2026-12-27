import React, { useMemo, useState, useEffect } from 'react';
import {
  Search, ShoppingCart, Heart, ShieldCheck, Truck, FileText, Package,
  Plus, Minus, Trash2, CheckCircle2, Sparkles, ArrowRight, Wrench,
  MapPin, RotateCcw, Store, AlertTriangle, Info, Cpu, Layers, Clock,
  ChevronDown, ChevronUp, X, Ban, Send,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { Card, Button, Badge, Modal, formatINR } from '../components/UI';
import { calculateLinePricing, validateOrderQty, groupCartBySupplier } from '../utils/pricing';
import { EXTENSIBLE_TAXONOMY } from '../data/canonicalCatalog';
import {
  COMPAT_STATUS_META,
  findForwardCompatibleParts,
  getReverseCompatibleDevices,
  getAlternativeOffersForListing,
  searchMarketplaceListings,
  getVariantLabel,
} from '../utils/compatibility';
import { WholesaleRFQ } from './WholesaleRFQ';

const DELIVERY_AREAS = ['Vapi', 'Gunjan, Vapi', 'Chala, Vapi', 'GIDC, Vapi', 'Daman', 'Silvassa', 'Valsad', 'Surat'];

export function WholesaleMarketplace() {
  const {
    state, routeIntent, clearRouteIntent, navigate,
    addToB2BCart, removeFromB2BCart, toggleSaveWholesale, toggleSaveSupplier,
    checkoutB2BCart, placeDirectB2BOrder, requestPart, createServiceOrder, toast,
  } = useBusiness();

  const brands = state.deviceBrands || [];
  const models = state.deviceModels || [];
  const variants = state.deviceVariants || [];
  const canonicalParts = state.canonicalParts || [];
  const partCompatibilities = state.partCompatibilities || [];
  const catalog = useMemo(() => (state.wholesaleCatalog || []).filter((w) => w.published !== false), [state.wholesaleCatalog]);
  const b2bServices = state.b2bServices || [];
  const storefronts = state.supplierStorefronts || [];

  // View & filters
  const [view, setView] = useState('browse'); // browse | saved | repeat | suppliers | rfqs
  const [deliveryArea, setDeliveryArea] = useState(state.businessProfile?.serviceArea || 'Vapi');
  const [search, setSearch] = useState('');
  const [pillar, setPillar] = useState('all');
  const [subCategory, setSubCategory] = useState('All');
  const [qualityFilter, setQualityFilter] = useState('All');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [singleUnitOnly, setSingleUnitOnly] = useState(false);
  const [linkedJobId, setLinkedJobId] = useState('');

  // Intelligent Spare Parts Finder (Forward Compatibility)
  const [finderOpen, setFinderOpen] = useState(true);
  const [selBrandId, setSelBrandId] = useState('');
  const [selModelId, setSelModelId] = useState('');
  const [selVariantId, setSelVariantId] = useState('');
  const [finderSubCat, setFinderSubCat] = useState('All');
  const [showExcluded, setShowExcluded] = useState(false);

  // Modals
  const [selected, setSelected] = useState(null);
  const [qty, setQty] = useState(1);
  const [compatSearch, setCompatSearch] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [partReqOpen, setPartReqOpen] = useState(false);
  const [partReqNotes, setPartReqNotes] = useState('');
  const [selectedService, setSelectedService] = useState(null);
  const [serviceIssue, setServiceIssue] = useState('');
  const [serviceDeviceLabel, setServiceDeviceLabel] = useState('');

  // Apply Repair-to-Marketplace or Service intent seamlessly!
  useEffect(() => {
    if (!routeIntent) return;
    if (routeIntent.linkedRepairJobId) setLinkedJobId(routeIntent.linkedRepairJobId);
    if (routeIntent.openServices) {
      setPillar('b2b_services');
      setView('browse');
      setFinderOpen(false);
      if (routeIntent.deviceLabel) setServiceDeviceLabel(routeIntent.deviceLabel);
      clearRouteIntent();
      return;
    }
    if (routeIntent.variantId) {
      const v = variants.find((x) => x.id === routeIntent.variantId);
      const m = v ? models.find((x) => x.id === v.modelId) : null;
      if (m) {
        setSelBrandId(m.brandId);
        setSelModelId(m.id);
        setSelVariantId(v.id);
        setFinderOpen(true);
        setPillar('spare_parts');
        setView('browse');
      }
    } else if (routeIntent.compat || routeIntent.search) {
      const q = (routeIntent.compat || routeIntent.search || '').toLowerCase();
      const matchedModel = models.find((m) => {
        const b = brands.find((br) => br.id === m.brandId);
        return `${b?.name || ''} ${m.name}`.toLowerCase().includes(q) || q.includes(m.name.toLowerCase());
      });
      if (matchedModel) {
        setSelBrandId(matchedModel.brandId);
        setSelModelId(matchedModel.id);
        const firstVar = variants.find((v) => v.modelId === matchedModel.id);
        if (firstVar) setSelVariantId(firstVar.id);
        setFinderOpen(true);
        setPillar('spare_parts');
      } else {
        setSearch(routeIntent.search || routeIntent.compat || '');
      }
    }
    clearRouteIntent();
  }, [routeIntent, clearRouteIntent, variants, models, brands]);

  const activeTaxonomy = EXTENSIBLE_TAXONOMY.find((t) => t.id === pillar) || EXTENSIBLE_TAXONOMY[0];
  const modelsForBrand = useMemo(() => models.filter((m) => !selBrandId || m.brandId === selBrandId), [models, selBrandId]);
  const variantsForModel = useMemo(() => variants.filter((v) => !selModelId || v.modelId === selModelId), [variants, selModelId]);
  const selectedVariantObj = useMemo(() => variants.find((v) => v.id === selVariantId), [variants, selVariantId]);

  // Forward Compatibility Engine
  const forwardResults = useMemo(() => findForwardCompatibleParts({
    variantId: selVariantId,
    partSubCategory: finderSubCat,
    canonicalParts,
    partCompatibilities,
    supplierListings: catalog,
  }), [selVariantId, finderSubCat, canonicalParts, partCompatibilities, catalog]);

  // Main Marketplace Search & Filters
  const { results: searchMatched, warnings: searchWarnings } = useMemo(() => searchMarketplaceListings({
    query: search,
    pillar: pillar === 'b2b_services' ? 'all' : pillar,
    subCategory,
    listings: catalog,
    canonicalParts,
    partCompatibilities,
    brands,
    models,
    variants,
  }), [search, pillar, subCategory, catalog, canonicalParts, partCompatibilities, brands, models, variants]);

  const filteredListings = useMemo(() => searchMatched.filter((l) => {
    if (inStockOnly && (l.publishedQty ?? 0) <= 0) return false;
    if (singleUnitOnly && (l.moq ?? 1) > 1) return false;
    if (qualityFilter !== 'All' && !String(l.qualityGrade || '').toLowerCase().includes(qualityFilter.toLowerCase())) return false;
    return true;
  }), [searchMatched, inStockOnly, singleUnitOnly, qualityFilter]);

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return b2bServices.filter((s) => {
      const subOk = subCategory === 'All' || s.category === subCategory;
      const qOk = !q || `${s.title} ${s.category} ${s.description} ${s.providerName} ${(s.supportedDevices || []).join(' ')}`.toLowerCase().includes(q);
      return subOk && qOk;
    });
  }, [b2bServices, subCategory, search]);

  const savedItems = useMemo(() => catalog.filter((w) => (state.savedWholesaleIds || []).includes(w.id)), [catalog, state.savedWholesaleIds]);

  const repeatItems = useMemo(() => {
    const ids = new Set();
    (state.b2bOrders || []).filter((o) => o.direction === 'purchase').forEach((o) => (o.items || []).forEach((it) => ids.add(it.listingId)));
    return catalog.filter((w) => ids.has(w.id));
  }, [state.b2bOrders, catalog]);

  const cartEnriched = useMemo(() => (state.b2bCart || []).map((c) => {
    const listing = (state.wholesaleCatalog || []).find((w) => w.id === c.listingId);
    return listing ? { ...c, listing } : null;
  }).filter(Boolean), [state.b2bCart, state.wholesaleCatalog]);

  const groupedCart = useMemo(() => groupCartBySupplier(cartEnriched), [cartEnriched]);
  const totalCartItems = cartEnriched.reduce((s, c) => s + c.qty, 0);

  const openProduct = (item) => {
    setSelected(item);
    setQty(Math.max(1, Number(item.moq) || 1));
    setCompatSearch('');
  };

  const selectedCalc = selected ? calculateLinePricing(selected, qty) : null;
  const selectedQtyCheck = selected ? validateOrderQty(selected, qty) : { valid: true };
  const selectedCanonical = selected ? canonicalParts.find((cp) => cp.id === selected.canonicalPartId) : null;
  const selectedAltOffers = selected ? getAlternativeOffersForListing(selected, catalog) : [];
  const selectedReverseCompat = useMemo(() => {
    if (!selected?.canonicalPartId) return [];
    const list = getReverseCompatibleDevices(selected.canonicalPartId, partCompatibilities, brands, models, variants);
    const q = compatSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((r) => `${r.displayLabel} ${r.limitations || ''} ${r.status}`.toLowerCase().includes(q));
  }, [selected, partCompatibilities, brands, models, variants, compatSearch]);

  const renderProductCard = (item) => {
    const saved = (state.savedWholesaleIds || []).includes(item.id);
    const bestSlab = (item.slabs || []).reduce((min, s) => Math.min(min, s.unitPrice), item.unitPrice);
    const outOfStock = (item.publishedQty ?? 0) <= 0;
    const revCount = item.canonicalPartId ? partCompatibilities.filter((pc) => pc.partId === item.canonicalPartId && pc.status !== 'incompatible').length : 0;
    const hasVerifiedCompat = item.canonicalPartId && partCompatibilities.some((pc) => pc.partId === item.canonicalPartId && (pc.status === 'documented' || pc.status === 'technician_verified'));

    return (
      <article
        key={item.id}
        className="group bg-white border border-[#E2E8F0] hover:border-[#1458DD] rounded-2xl p-3 flex flex-col gap-2.5 transition-all hover:shadow-md"
      >
        <button
          type="button"
          onClick={() => openProduct(item)}
          className="relative h-40 w-full rounded-xl bg-[#F8FAFD] border border-[#EEF2F6] p-3 flex items-center justify-center overflow-hidden text-left"
        >
          {item.img ? (
            <img referrerpolicy="no-referrer" loading="lazy" src={item.img} alt={item.title} className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform" />
          ) : (
            <div className="flex flex-col items-center gap-1 text-[#94A3B8]">
              <Package className="h-9 w-9" />
              <span className="text-[10px] font-semibold">No Photo (Demo)</span>
            </div>
          )}
          {outOfStock ? (
            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#FEE2E2] border border-[#FCA5A5] text-[10px] font-bold text-[#991B1B]">Out of Stock</span>
          ) : bestSlab < item.unitPrice ? (
            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#FFF3D1] border border-[#F3DCA0] text-[10px] font-bold text-[#172033]">
              From {formatINR(bestSlab)}/{item.uom || 'u'}
            </span>
          ) : null}
          {item.componentType === 'glass_only' && (
            <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-[#15243B]/90 text-white text-[9px] font-bold">
              GLASS ONLY · NO OLED
            </span>
          )}
          <span
            role="button"
            tabIndex={0}
            aria-label={saved ? 'Remove saved' : 'Save product'}
            onClick={(e) => { e.stopPropagation(); toggleSaveWholesale(item.id); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); toggleSaveWholesale(item.id); } }}
            className={`absolute top-2 right-2 w-8 h-8 rounded-full border flex items-center justify-center bg-white shadow-sm ${saved ? 'border-[#FCA5A5] text-[#C93636]' : 'border-[#E2E8F0] text-[#64748B]'}`}
          >
            <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
          </span>
        </button>

        <div className="space-y-1 flex-1">
          <div className="flex items-center gap-1 flex-wrap">
            <Badge tone="blue">{item.subCategory || item.category}</Badge>
            {item.moq === 1 && <Badge tone="amber">MOQ 1</Badge>}
            {hasVerifiedCompat && <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#16865B]"><CheckCircle2 className="h-3 w-3" /> Verified Fit</span>}
          </div>
          <button type="button" onClick={() => openProduct(item)} className="text-left w-full">
            <h3 className="text-[13px] font-extrabold text-[#172033] leading-snug line-clamp-2 hover:text-[#1458DD]">{item.title}</h3>
          </button>
          <div className="text-[11px] text-[#64748B] truncate">{item.spec}</div>
          {revCount > 0 ? (
            <div className="text-[10px] font-semibold text-[#103FA3] truncate">
              Mapped to {revCount} device variant{revCount === 1 ? '' : 's'}
            </div>
          ) : (item.compatibility || []).length > 0 ? (
            <div className="text-[10px] font-semibold text-[#475569] truncate">Fits: {item.compatibility.slice(0, 2).join(', ')}</div>
          ) : null}
          <div className="text-[10px] text-[#475569] truncate">{item.supplierName} · {item.supplierCity}</div>
        </div>

        <div className="pt-2 border-t border-[#F1F5F9] space-y-2 mt-auto">
          <div className="flex items-end justify-between gap-2">
            <div>
              <div className="text-base font-extrabold text-[#172033] tabular">
                {formatINR(item.unitPrice)} <span className="text-[10px] font-medium text-[#64748B]">/{item.uom || 'u'}</span>
              </div>
              <div className="text-[10px] text-[#64748B]">
                MOQ {item.moq} · {outOfStock ? 'Restocking' : `${item.publishedQty} avail`} · {item.taxInclusive ? 'Incl. GST' : `+${item.gstRate}% GST`}
              </div>
            </div>
          </div>
          <Button size="xs" className="w-full" variant={outOfStock ? 'secondary' : 'primary'} onClick={() => openProduct(item)}>
            {outOfStock ? 'View Details & Compat' : 'View & Select Qty'}
          </Button>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-4">
      {/* CONSUMER-STYLE MARKETPLACE HERO & SEARCH BAR */}
      <section className="rounded-2xl bg-gradient-to-br from-[#1458DD] via-[#103FA3] to-[#15243B] text-white p-4 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFB800] text-[#172033] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide">
                Cellio B2B Marketplace
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold">
                <Info className="h-3 w-3" /> Synthetic Demo Catalogue &amp; Compatibility
              </span>
            </div>
            <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight">
              Wholesale parts, accessories, devices &amp; technical services
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold">
              <MapPin className="h-3.5 w-3.5 text-[#FFB800]" />
              <select
                aria-label="Buyer delivery location"
                value={deliveryArea}
                onChange={(e) => setDeliveryArea(e.target.value)}
                className="bg-transparent text-white font-bold focus:outline-none [&>option]:text-[#172033]"
              >
                {DELIVERY_AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </label>
            <Button size="sm" variant="amber" icon={ShoppingCart} onClick={() => setCartOpen(true)}>
              Cart ({totalCartItems})
            </Button>
          </div>
        </div>

        {/* Prominent Product & Compatibility Search */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              className="w-full rounded-xl bg-white pl-10 pr-9 py-3 text-sm text-[#172033] placeholder-[#64748B] font-medium focus:outline-none focus:ring-2 focus:ring-[#FFB800]"
              placeholder="Search model (e.g. iPhone 13, A2633, CPH2467), part (display, battery, glass), MPN, SKU or supplier..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setView('browse'); }}
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#172033]">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <Button size="md" variant="secondary" icon={Cpu} onClick={() => { setFinderOpen((o) => !o); setView('browse'); }}>
            Find Parts by Device
          </Button>
        </div>

        {/* Quick Consumer-Style Utility Row */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
          {[
            { id: 'browse', label: 'Browse All', icon: Layers },
            { id: 'repeat', label: `Repeat Purchases (${repeatItems.length})`, icon: RotateCcw },
            { id: 'saved', label: `Saved (${savedItems.length})`, icon: Heart },
            { id: 'suppliers', label: `Suppliers (${storefronts.length})`, icon: Store },
            { id: 'rfqs', label: `Optional RFQs (${state.wholesaleRfqs.length})`, icon: FileText },
          ].map((u) => {
            const Icon = u.icon;
            const active = view === u.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => setView(u.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-bold transition ${
                  active ? 'bg-white text-[#103FA3]' : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {u.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => navigate('orders')}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-bold bg-white/10 text-white hover:bg-white/20"
          >
            <Package className="h-3.5 w-3.5" /> Track Orders ({(state.b2bOrders || []).length})
          </button>
          <button
            type="button"
            onClick={() => navigate('wholesale_sell')}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-bold bg-[#FFB800]/20 text-[#FFF3D1] hover:bg-[#FFB800]/30 ml-auto"
          >
            + Sell on Marketplace
          </button>
        </div>
      </section>

      {linkedJobId && (
        <div className="rounded-xl border border-[#1458DD] bg-[#EFF5FF] px-4 py-2.5 text-xs text-[#103FA3] flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <Wrench className="h-4 w-4 shrink-0" />
            <span><strong>Procurement for Repair {linkedJobId}:</strong> Orders &amp; outsourced services placed now link directly to this repair job.</span>
          </span>
          <button type="button" className="font-bold underline" onClick={() => setLinkedJobId('')}>Clear link</button>
        </div>
      )}

      {/* Search Technical Warning (e.g. display vs glass-only distinction) */}
      {searchWarnings.length > 0 && view === 'browse' && (
        <div className="rounded-xl border border-[#F3DCA0] bg-[#FFF3D1] px-4 py-2 text-xs text-[#7C4A03] flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{searchWarnings[0]}</span>
        </div>
      )}

      {view === 'rfqs' ? (
        <WholesaleRFQ />
      ) : view === 'suppliers' ? (
        <div className="grid md:grid-cols-2 gap-4">
          {storefronts.map((sup) => {
            const isSaved = (state.savedSupplierIds || []).includes(sup.id);
            const supCount = catalog.filter((l) => l.supplierId === sup.id).length;
            const svcCount = b2bServices.filter((s) => s.providerId === sup.id).length;
            return (
              <Card key={sup.id} title={sup.name}>
                <div className="space-y-2 text-xs text-[#475569]">
                  <div className="flex flex-wrap gap-1.5">
                    {sup.verified && <Badge tone="green"><CheckCircle2 className="h-3 w-3" /> Verified Partner (Demo)</Badge>}
                    <Badge tone="blue">{sup.city}</Badge>
                    {supCount > 0 && <Badge tone="slate">{supCount} wholesale listing{supCount === 1 ? '' : 's'}</Badge>}
                    {svcCount > 0 && <Badge tone="amber">{svcCount} B2B service{svcCount === 1 ? '' : 's'}</Badge>}
                  </div>
                  <div className="flex items-center gap-1.5"><Truck className="h-3.5 w-3.5 text-[#1458DD]" /> Coverage: <strong>{sup.coverage}</strong></div>
                  <div>SLA: <strong>{sup.sla}</strong> · {sup.minOrderNote}</div>
                  <div className="flex gap-2 pt-2">
                    <Button size="xs" onClick={() => { setSearch(sup.name.split(' (')[0]); setView('browse'); setPillar('all'); }}>
                      Browse Storefront
                    </Button>
                    <Button size="xs" variant="secondary" onClick={() => { toggleSaveSupplier(sup.id); toast('Supplier bookmark updated.', 'info'); }}>
                      {isSaved ? 'Saved Supplier ✓' : '+ Save Supplier'}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : view === 'saved' || view === 'repeat' ? (
        <div className="space-y-3">
          <h2 className="text-base font-extrabold text-[#172033]">
            {view === 'saved' ? `Saved Products (${savedItems.length})` : `Recently Purchased / Repeat Orders (${repeatItems.length})`}
          </h2>
          {(view === 'saved' ? savedItems : repeatItems).length === 0 ? (
            <Card><div className="py-8 text-center text-xs text-[#64748B]">Nothing here yet. Save products or complete a wholesale purchase to reorder quickly!</div></Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {(view === 'saved' ? savedItems : repeatItems).map(renderProductCard)}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* 6-PILLAR EXTENSIBLE CATEGORY STRIP */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-3 space-y-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {EXTENSIBLE_TAXONOMY.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => { setPillar(t.id); setSubCategory('All'); }}
                  className={`min-h-[36px] px-3.5 rounded-xl border text-xs font-extrabold whitespace-nowrap transition ${
                    pillar === t.id ? 'bg-[#1458DD] text-white border-[#1458DD]' : 'bg-[#F8FAFD] text-[#475569] border-[#E2E8F0] hover:border-[#1458DD]'
                  }`}
                >
                  {t.shortLabel}
                </button>
              ))}
            </div>
            {activeTaxonomy.subcategories.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#F1F5F9]">
                <button
                  type="button"
                  onClick={() => setSubCategory('All')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${subCategory === 'All' ? 'bg-[#15243B] text-white border-[#15243B]' : 'bg-white text-[#475569] border-[#E2E8F0]'}`}
                >
                  All {activeTaxonomy.shortLabel}
                </button>
                {activeTaxonomy.subcategories.map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setSubCategory(sc)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${subCategory === sc ? 'bg-[#EFF5FF] text-[#103FA3] border-[#1458DD]' : 'bg-white text-[#64748B] border-[#E2E8F0] hover:border-[#5487ED]'}`}
                  >
                    {sc}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* INTELLIGENT SPARE PARTS FINDER (FORWARD COMPATIBILITY) */}
          {pillar !== 'b2b_services' && (
            <section className="rounded-2xl border border-[#DCE8FF] bg-white overflow-hidden">
              <button
                type="button"
                onClick={() => setFinderOpen((o) => !o)}
                className="w-full px-4 py-3 bg-[#EFF5FF] flex items-center justify-between gap-2 text-left"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Cpu className="h-4 w-4 text-[#1458DD] shrink-0" />
                  <span className="text-xs sm:text-sm font-extrabold text-[#103FA3]">
                    Find Parts by Device (Exact Variant Compatibility)
                  </span>
                  {selectedVariantObj && (
                    <Badge tone="blue">{getVariantLabel(selectedVariantObj, models, brands)}</Badge>
                  )}
                </div>
                {finderOpen ? <ChevronUp className="h-4 w-4 text-[#103FA3]" /> : <ChevronDown className="h-4 w-4 text-[#103FA3]" />}
              </button>

              {finderOpen && (
                <div className="p-4 space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <label className="space-y-1">
                      <span className="label-base">1. Brand</span>
                      <select
                        className="input-base"
                        aria-label="Select device brand"
                        value={selBrandId}
                        onChange={(e) => { setSelBrandId(e.target.value); setSelModelId(''); setSelVariantId(''); }}
                      >
                        <option value="">Select Brand…</option>
                        {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="label-base">2. Model</span>
                      <select
                        className="input-base"
                        aria-label="Select device model"
                        value={selModelId}
                        disabled={!selBrandId}
                        onChange={(e) => { setSelModelId(e.target.value); setSelVariantId(''); }}
                      >
                        <option value="">Select Model…</option>
                        {modelsForBrand.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.category})</option>)}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="label-base">3. Exact Variant / Model No.</span>
                      <select
                        className="input-base"
                        aria-label="Select exact hardware variant"
                        value={selVariantId}
                        disabled={!selModelId}
                        onChange={(e) => setSelVariantId(e.target.value)}
                      >
                        <option value="">Select Exact Variant…</option>
                        {variantsForModel.map((v) => <option key={v.id} value={v.id}>{v.modelNumber} — {v.region}</option>)}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="label-base">4. Part Category</span>
                      <select
                        className="input-base"
                        aria-label="Filter compatible part category"
                        value={finderSubCat}
                        onChange={(e) => setFinderSubCat(e.target.value)}
                      >
                        <option value="All">All Compatible Parts</option>
                        {EXTENSIBLE_TAXONOMY.find((t) => t.id === 'spare_parts').subcategories.map((sc) => <option key={sc} value={sc}>{sc}</option>)}
                      </select>
                    </label>
                  </div>

                  {!selVariantId ? (
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                      <span>Quick try (synthetic demo mappings):</span>
                      {[
                        { label: 'iPhone 13 (A2633)', b: 'br-apple', m: 'dm-ip13', v: 'dv-ip13-a2633' },
                        { label: 'iPhone 13 mini (A2628)', b: 'br-apple', m: 'dm-ip13-mini', v: 'dv-ip13m-a2628' },
                        { label: 'Galaxy S22 (SM-S901E)', b: 'br-samsung', m: 'dm-s22', v: 'dv-s22-s901e' },
                        { label: 'Nord CE 3 (CPH2467)', b: 'br-oneplus', m: 'dm-nord-ce3', v: 'dv-nord-ce3-cph2467' },
                      ].map((q) => (
                        <button
                          key={q.v}
                          type="button"
                          onClick={() => { setSelBrandId(q.b); setSelModelId(q.m); setSelVariantId(q.v); setFinderSubCat('All'); }}
                          className="px-2.5 py-1 rounded-full bg-[#EFF5FF] text-[#103FA3] font-bold hover:bg-[#DCE8FF]"
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-3 pt-2 border-t border-[#E2E8F0]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone="green">{forwardResults.compatibleAvailable.length} Available</Badge>
                          <Badge tone="slate">{forwardResults.compatibleOutOfStock.length} Out of Stock</Badge>
                          <Badge tone="amber">{forwardResults.unverified.length} Unverified</Badge>
                          {forwardResults.disputed.length > 0 && <Badge tone="red">{forwardResults.disputed.length} Disputed</Badge>}
                          {forwardResults.excludedIncompatible.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setShowExcluded((s) => !s)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEE2E2] text-[#991B1B] text-[10px] font-bold"
                            >
                              <Ban className="h-3 w-3" /> {forwardResults.excludedIncompatible.length} Incompatible Excluded
                            </button>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <Button size="xs" variant="secondary" icon={Send} onClick={() => setPartReqOpen(true)}>Request Part</Button>
                          <button type="button" onClick={() => { setSelVariantId(''); setSelModelId(''); setSelBrandId(''); }} className="text-[11px] font-bold text-[#64748B] underline">Reset</button>
                        </div>
                      </div>

                      {showExcluded && forwardResults.excludedIncompatible.length > 0 && (
                        <div className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-[11px] text-[#991B1B] space-y-1">
                          <div className="font-extrabold">Automatically Excluded (Confirmed Incompatible):</div>
                          {forwardResults.excludedIncompatible.map((ex) => (
                            <div key={ex.part.id}>• <strong>{ex.part.name}</strong> — {ex.mapping.evidenceSource}. {ex.mapping.limitations}</div>
                          ))}
                        </div>
                      )}

                      {!forwardResults.hasCatalogueData ? (
                        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFD] p-5 text-center space-y-2">
                          <div className="font-bold text-[#172033]">No catalogue compatibility data for this selection yet.</div>
                          <p className="text-[11px] text-[#64748B]">Cellio never invents compatibility or mixes unrelated products to fill results.</p>
                          <Button size="xs" icon={Send} onClick={() => setPartReqOpen(true)}>Request Part for {selectedVariantObj?.modelNumber}</Button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {[
                            { title: 'Compatible — Available Now', list: forwardResults.compatibleAvailable, tone: 'green' },
                            { title: 'Compatible — Temporarily Out of Stock', list: forwardResults.compatibleOutOfStock, tone: 'slate' },
                            { title: 'Unverified Candidate Parts (Confirm Before Ordering)', list: forwardResults.unverified, tone: 'amber' },
                            { title: 'Disputed Compatibility (Review Limitations)', list: forwardResults.disputed, tone: 'red' },
                          ].filter((sec) => sec.list.length > 0).map((sec) => (
                            <div key={sec.title} className="space-y-2">
                              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#475569]">{sec.title} ({sec.list.length})</div>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                                {sec.list.map((entry) => {
                                  const meta = COMPAT_STATUS_META[entry.mapping.status] || COMPAT_STATUS_META.unverified;
                                  const firstOffer = entry.inStockOffers[0] || entry.offers[0];
                                  return (
                                    <div key={entry.part.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFD] p-3 flex flex-col gap-1.5">
                                      <div className="flex flex-wrap items-center gap-1">
                                        <Badge tone={meta.tone}>{meta.shortLabel}</Badge>
                                        <Badge tone="slate">{entry.part.subCategory}</Badge>
                                        {entry.part.componentType === 'glass_only' && <Badge tone="red">Glass Only</Badge>}
                                      </div>
                                      <div className="font-extrabold text-[#172033] leading-snug">{entry.part.name}</div>
                                      <div className="text-[10px] text-[#64748B]">MPN: {entry.part.mpn} · {entry.mapping.limitations}</div>
                                      <div className="mt-auto pt-1.5 flex items-center justify-between gap-2">
                                        {firstOffer ? (
                                          <>
                                            <span className="text-[11px] font-bold text-[#103FA3] tabular">
                                              {entry.inStockOffers.length > 0 ? `${entry.inStockOffers.length} offer${entry.inStockOffers.length === 1 ? '' : 's'} from ${formatINR(Math.min(...entry.inStockOffers.map((o) => o.unitPrice)))}` : 'Out of stock'}
                                            </span>
                                            <Button size="xs" onClick={() => openProduct(firstOffer)}>Open</Button>
                                          </>
                                        ) : (
                                          <Button size="xs" variant="secondary" onClick={() => setPartReqOpen(true)}>Request Stock</Button>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* B2B SERVICES DISCOVERY VIEW (DISTINCT SCHEMA — NO STOCK QTY!) */}
          {pillar === 'b2b_services' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-[#172033]">B2B Technical &amp; Outsourced Repair Services ({filteredServices.length})</h2>
                  <p className="text-xs text-[#64748B]">Services use dedicated quote, handover &amp; SLA workflows — customer device info stays masked.</p>
                </div>
                <Button size="xs" variant="secondary" onClick={() => navigate('orders')}>View Service Orders</Button>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                {filteredServices.map((svc) => (
                  <article key={svc.id} className="bg-white border border-[#E2E8F0] hover:border-[#1458DD] rounded-2xl p-4 flex flex-col gap-2.5 transition">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="blue">{svc.category}</Badge>
                        {svc.verified && <Badge tone="green"><CheckCircle2 className="h-3 w-3" /> Verified Lab (Demo)</Badge>}
                      </div>
                      <span className="text-xs font-extrabold text-[#103FA3] tabular">From {formatINR(svc.startingPrice)}</span>
                    </div>
                    <h3 className="text-sm font-extrabold text-[#172033]">{svc.title}</h3>
                    <p className="text-xs text-[#475569]">{svc.description}</p>
                    <div className="flex flex-wrap gap-1">
                      {(svc.capabilities || []).map((c) => <span key={c} className="px-2 py-0.5 rounded bg-[#EFF5FF] text-[#103FA3] text-[10px] font-bold">{c}</span>)}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-[#475569] pt-2 border-t border-[#F1F5F9]">
                      <div className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-[#1458DD]" /> SLA: <strong>{svc.turnaround}</strong></div>
                      <div className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-[#1458DD]" /> {svc.coverage}</div>
                      <div className="sm:col-span-2"><strong>Handover:</strong> {svc.handoverMethod}</div>
                      <div className="sm:col-span-2"><strong>Warranty:</strong> {svc.warranty}</div>
                    </div>
                    <div className="mt-auto pt-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#64748B] truncate">{svc.providerName}</span>
                      <Button size="xs" onClick={() => { setSelectedService(svc); setServiceIssue(''); if (!serviceDeviceLabel && linkedJobId) setServiceDeviceLabel(`Masked Job Ref #${linkedJobId}`); }}>
                        Request Service / Quote
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ) : (
            /* MAIN CONSUMER-STYLE WHOLESALE PRODUCT GRID */
            <div className="space-y-3">
              {/* Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-extrabold text-[#172033]">
                  {pillar === 'all' ? 'Explore All Wholesale Listings' : activeTaxonomy.label} ({filteredListings.length})
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <select className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 font-semibold" value={qualityFilter} onChange={(e) => setQualityFilter(e.target.value)} aria-label="Filter by quality">
                    <option value="All">All Quality Grades</option>
                    <option value="Genuine">Genuine / Sealed</option>
                    <option value="Compatible">Compatible Replacement</option>
                    <option value="Pulled">Premium Pulled / Graded</option>
                  </select>
                  <label className="inline-flex items-center gap-1.5 bg-white border border-[#E2E8F0] rounded-lg px-2.5 py-1.5 font-semibold cursor-pointer">
                    <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} /> In Stock
                  </label>
                  <label className="inline-flex items-center gap-1.5 bg-white border border-[#E2E8F0] rounded-lg px-2.5 py-1.5 font-semibold cursor-pointer">
                    <input type="checkbox" checked={singleUnitOnly} onChange={(e) => setSingleUnitOnly(e.target.checked)} /> MOQ 1 (Single Unit)
                  </label>
                </div>
              </div>

              {filteredListings.length === 0 ? (
                <Card>
                  <div className="py-10 text-center text-xs text-[#64748B] space-y-2">
                    <div className="font-bold text-[#172033]">No wholesale listings match your filters.</div>
                    <div className="flex justify-center gap-2">
                      <Button size="xs" variant="secondary" onClick={() => { setSearch(''); setPillar('all'); setSubCategory('All'); setQualityFilter('All'); setInStockOnly(false); setSingleUnitOnly(false); }}>Clear Filters</Button>
                      <Button size="xs" onClick={() => setPartReqOpen(true)}>Request Missing Part</Button>
                    </div>
                  </div>
                </Card>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredListings.map(renderProductCard)}
                </div>
              )}

              {/* Recently Purchased Strip */}
              {repeatItems.length > 0 && pillar === 'all' && !search && (
                <section className="pt-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-extrabold text-[#172033] inline-flex items-center gap-1.5"><RotateCcw className="h-4 w-4 text-[#1458DD]" /> Reorder From Recent Purchases</h2>
                    <button type="button" className="text-xs font-bold text-[#1458DD]" onClick={() => setView('repeat')}>View all →</button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {repeatItems.slice(0, 4).map(renderProductCard)}
                  </div>
                </section>
              )}
            </div>
          )}
        </>
      )}

      {/* COMPLETE PRODUCT DETAIL MODAL (REVERSE COMPATIBILITY + ALT SUPPLIER OFFERS + SLABS) */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title || 'Wholesale Product'}
        size="xl"
        footer={selected && (
          <div className="flex flex-wrap items-center justify-between w-full gap-2">
            <div className="text-xs text-[#475569]">
              Total ({selectedCalc.qty} {selected.uom || 'unit'}): <strong className="text-base text-[#103FA3] tabular">{formatINR(selectedCalc.total)}</strong>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => { setSelected(null); setView('rfqs'); }}>
                Request Quote
              </Button>
              <Button variant="secondary" size="sm" disabled={(selected.publishedQty ?? 0) <= 0 || !selectedQtyCheck.valid} onClick={() => { if (addToB2BCart(selected.id, qty, linkedJobId)) setSelected(null); }}>
                Add to Cart
              </Button>
              <Button size="sm" disabled={(selected.publishedQty ?? 0) <= 0 || !selectedQtyCheck.valid} onClick={() => {
                const oid = placeDirectB2BOrder(selected.id, qty, linkedJobId);
                if (oid) { setSelected(null); navigate('orders'); }
              }}>
                Order Now
              </Button>
            </div>
          </div>
        )}
      >
        {selected && (
          <div className="space-y-5 text-xs">
            <div className="grid md:grid-cols-12 gap-5">
              {/* Left: Photo & Supplier */}
              <div className="md:col-span-5 space-y-3">
                <div className="h-52 rounded-2xl bg-[#F8FAFD] border border-[#E2E8F0] p-4 flex items-center justify-center">
                  {selected.img ? <img referrerpolicy="no-referrer" src={selected.img} alt={selected.title} className="max-h-full max-w-full object-contain" /> : <Package className="h-12 w-12 text-[#94A3B8]" />}
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFD] p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#172033]">{selected.supplierName}</span>
                    <button type="button" onClick={() => { toggleSaveSupplier(selected.supplierId); toast('Supplier bookmark updated.', 'info'); }} className="text-[11px] font-bold text-[#1458DD] shrink-0">
                      {(state.savedSupplierIds || []).includes(selected.supplierId) ? 'Saved ✓' : '+ Save'}
                    </button>
                  </div>
                  <div className="text-[#475569] inline-flex items-center gap-1"><Truck className="h-3.5 w-3.5 text-[#1458DD]" /> {selected.deliveryCoverage}</div>
                  <div className="text-[#64748B]">Lead time: {selected.leadTime} · {selected.creditAvailable}</div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-lg bg-white border border-[#E2E8F0] p-2"><span className="text-[#64748B] block">MPN / Canonical</span><strong className="break-all">{selectedCanonical?.mpn || selected.mpn || '—'}</strong></div>
                  <div className="rounded-lg bg-white border border-[#E2E8F0] p-2"><span className="text-[#64748B] block">Merchant SKU</span><strong>{selected.merchantSku || '—'}</strong></div>
                  <div className="rounded-lg bg-white border border-[#E2E8F0] p-2"><span className="text-[#64748B] block">Pack / UOM</span><strong>{selected.packSize}</strong></div>
                  <div className="rounded-lg bg-white border border-[#E2E8F0] p-2"><span className="text-[#64748B] block">Published Stock</span><strong>{selected.publishedQty} avail</strong></div>
                </div>
              </div>

              {/* Right: Slabs, Qty, Specs */}
              <div className="md:col-span-7 space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="blue">{selected.subCategory || selected.category}</Badge>
                  <Badge tone="amber">{selected.condition || 'New'}</Badge>
                  <Badge tone="slate">{selected.qualityGrade}</Badge>
                  {selected.isDemoData && <Badge tone="slate">Demo Data</Badge>}
                </div>
                <p className="text-[#475569]">{selected.spec}</p>
                <div className="rounded-lg bg-[#F8FAFD] border border-[#E2E8F0] p-2.5 text-[11px]">
                  <strong>Warranty &amp; Replacement:</strong> {selected.warranty} · {selected.replacementTerms}
                </div>

                {/* Interactive Quantity Pricing Slabs */}
                <div className="rounded-xl border border-[#DCE8FF] overflow-hidden">
                  <div className="bg-[#EFF5FF] px-3 py-2 font-bold text-[#103FA3] flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" /> Quantity Pricing Slabs ({selected.taxInclusive ? 'GST Inclusive' : `+ ${selected.gstRate}% GST`})
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-[#E2E8F0] bg-white">
                    {(selected.slabs || []).map((s, idx) => {
                      const active = qty >= s.minQty && (s.maxQty == null || qty <= s.maxQty);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setQty(s.minQty)}
                          className={`p-2.5 text-center transition-colors ${active ? 'bg-[#1458DD] text-white' : 'hover:bg-[#EFF5FF]'}`}
                        >
                          <div className="text-[10px] opacity-85">{s.minQty}{s.maxQty == null ? '+' : `–${s.maxQty}`} units</div>
                          <div className="text-sm font-extrabold tabular">{formatINR(s.unitPrice)}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Qty Stepper */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] p-3">
                  <div>
                    <div className="font-bold text-[#172033]">Order Quantity</div>
                    <div className="text-[10px] text-[#64748B]">MOQ {selected.moq} · Increment +{selected.qtyIncrement || 1}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setQty((q) => Math.max(selected.moq, q - (selected.qtyIncrement || 1)))} className="w-9 h-9 rounded-lg border border-[#CBD5E1] flex items-center justify-center"><Minus className="h-4 w-4" /></button>
                    <input type="number" className="w-20 h-9 rounded-lg border border-[#CBD5E1] text-center font-extrabold tabular" value={qty} onChange={(e) => setQty(Number(e.target.value) || 0)} />
                    <button type="button" onClick={() => setQty((q) => Math.min(Math.max(selected.moq, selected.publishedQty || 0), q + (selected.qtyIncrement || 1)))} className="w-9 h-9 rounded-lg border border-[#CBD5E1] flex items-center justify-center"><Plus className="h-4 w-4" /></button>
                  </div>
                </div>
                {!selectedQtyCheck.valid && <div className="text-xs font-bold text-[#C93636]">{selectedQtyCheck.error}</div>}
                <div className="rounded-xl bg-[#F8FAFD] border border-[#E2E8F0] p-3 space-y-1 tabular">
                  <div className="flex justify-between"><span className="text-[#64748B]">Applied Slab Rate</span><strong>{formatINR(selectedCalc.unitPrice)} / unit</strong></div>
                  {selectedCalc.volumeDiscount > 0 && <div className="flex justify-between text-[#16865B]"><span>Volume Savings</span><strong>−{formatINR(selectedCalc.volumeDiscount)}</strong></div>}
                  <div className="flex justify-between"><span className="text-[#64748B]">Subtotal</span><strong>{formatINR(selectedCalc.subtotal)}</strong></div>
                  <div className="flex justify-between"><span className="text-[#64748B]">GST ({selectedCalc.gstRate}% {selectedCalc.taxInclusive ? 'incl.' : 'excl.'})</span><strong>{formatINR(selectedCalc.taxAmount)}</strong></div>
                  <div className="flex justify-between text-sm pt-1 border-t border-[#E2E8F0]"><span className="font-extrabold">Estimated Payable (excl. shipping)</span><strong className="text-[#103FA3]">{formatINR(selectedCalc.total)}</strong></div>
                </div>
              </div>
            </div>

            {/* OTHER SUPPLIER OFFERS FOR SAME CANONICAL PART */}
            {selectedAltOffers.length > 0 && (
              <div className="rounded-xl border border-[#E2E8F0] p-3.5 space-y-2">
                <div className="font-extrabold text-[#172033]">Other Supplier Offers for Canonical Part ({selectedCanonical?.mpn})</div>
                <p className="text-[10px] text-[#64748B]">Materially different quality grades and conditions are kept explicitly separated.</p>
                <div className="grid sm:grid-cols-2 gap-2">
                  {selectedAltOffers.map((alt) => (
                    <div key={alt.id} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFD] p-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold truncate">{alt.supplierName}</div>
                        <div className="text-[10px] text-[#64748B]">{alt.qualityGrade} · {alt.condition} · MOQ {alt.moq}</div>
                        <div className="font-extrabold text-[#103FA3] tabular">{formatINR(alt.unitPrice)}/{alt.uom || 'u'} ({alt.publishedQty} avail)</div>
                      </div>
                      <Button size="xs" variant="secondary" onClick={() => openProduct(alt)}>Switch</Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* REVERSE COMPATIBILITY: COMPATIBLE DEVICES */}
            <div className="rounded-xl border border-[#DCE8FF] overflow-hidden">
              <div className="bg-[#EFF5FF] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-extrabold text-[#103FA3]">Compatible Devices (Reverse Compatibility Lookup)</div>
                  <div className="text-[10px] text-[#475569]">One canonical part entry mapped many-to-many to exact hardware variants (synthetic demo mappings).</div>
                </div>
                <input
                  className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] w-48"
                  placeholder="Search model / code…"
                  value={compatSearch}
                  onChange={(e) => setCompatSearch(e.target.value)}
                />
              </div>
              {selectedReverseCompat.length === 0 ? (
                <div className="p-4 text-[11px] text-[#64748B] bg-white">No device-specific compatibility mappings recorded for this item yet.</div>
              ) : (
                <div className="divide-y divide-[#F1F5F9] bg-white max-h-60 overflow-y-auto">
                  {selectedReverseCompat.map((rc) => (
                    <div key={rc.id} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-extrabold text-[#172033]">{rc.displayLabel}</span>
                          <Badge tone={rc.meta.tone}>{rc.meta.label}</Badge>
                        </div>
                        <div className="text-[10px] text-[#475569]">
                          <strong>Source:</strong> {rc.evidenceSource} {rc.verifiedAt ? `· ${rc.verifiedAt}` : ''} · <strong>Reviewer:</strong> {rc.reviewer}
                        </div>
                        {rc.limitations && <div className="text-[10px] text-[#64748B]">Note: {rc.limitations}</div>}
                      </div>
                      <span className="text-[10px] font-bold text-[#64748B] shrink-0">{rc.compatibilityType}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* REQUEST MISSING / UNAVAILABLE PART MODAL */}
      <Modal
        open={partReqOpen}
        onClose={() => setPartReqOpen(false)}
        title="Request Missing or Out-of-Stock Part"
        size="md"
        footer={
          <Button size="sm" icon={Send} onClick={() => {
            const label = selectedVariantObj ? getVariantLabel(selectedVariantObj, models, brands) : (search || 'General Electronics');
            const id = requestPart({ variantLabel: label, partCategory: finderSubCat === 'All' ? 'General Spare Part' : finderSubCat, notes: partReqNotes, linkedRepairJobId: linkedJobId });
            if (id) { setPartReqNotes(''); setPartReqOpen(false); }
          }}>
            Submit Part Request
          </Button>
        }
      >
        <div className="space-y-3 text-xs">
          <div className="rounded-lg bg-[#EFF5FF] border border-[#DCE8FF] p-3 text-[#103FA3]">
            Target Device: <strong>{selectedVariantObj ? getVariantLabel(selectedVariantObj, models, brands) : (search || 'Unspecified')}</strong><br />
            Category: <strong>{finderSubCat === 'All' ? 'General Spare Part' : finderSubCat}</strong> {linkedJobId && <>· Linked to <strong>{linkedJobId}</strong></>}
          </div>
          <label className="space-y-1 block">
            <span className="label-base">Requirement Details / Quality Preference</span>
            <textarea className="input-base min-h-[80px]" placeholder="Specify quantity, exact IC/revision, connector photo reference, or deadline…" value={partReqNotes} onChange={(e) => setPartReqNotes(e.target.value)} />
          </label>
        </div>
      </Modal>

      {/* REQUEST B2B SERVICE / QUOTE MODAL */}
      <Modal
        open={Boolean(selectedService)}
        onClose={() => setSelectedService(null)}
        title={`Request Service: ${selectedService?.title || ''}`}
        size="md"
        footer={selectedService && (
          <Button size="sm" onClick={() => {
            const id = createServiceOrder({
              serviceId: selectedService.id,
              linkedRepairJobId: linkedJobId,
              deviceLabel: serviceDeviceLabel || 'Masked Device Ref',
              issueSummary: serviceIssue || 'Standard inspection & quotation request',
            });
            if (id) { setSelectedService(null); navigate('orders'); }
          }}>
            Send Quotation Request
          </Button>
        )}
      >
        {selectedService && (
          <div className="space-y-3 text-xs">
            <div className="rounded-lg bg-[#EFF5FF] border border-[#DCE8FF] p-3 text-[#103FA3]">
              <strong>{selectedService.providerName}</strong> · {selectedService.turnaround} · From {formatINR(selectedService.startingPrice)}<br />
              <span className="text-[11px]">Privacy Rule: Do NOT enter customer phone number or personal address — keep handover reference masked.</span>
            </div>
            <label className="block space-y-1">
              <span className="label-base">Device &amp; Masked Job Reference</span>
              <input className="input-base" value={serviceDeviceLabel} onChange={(e) => setServiceDeviceLabel(e.target.value)} placeholder="e.g. Samsung Galaxy S22 (SM-S901E) — Masked Ref #1046" />
            </label>
            <label className="block space-y-1">
              <span className="label-base">Fault Summary / Work Requested</span>
              <textarea className="input-base min-h-[80px]" value={serviceIssue} onChange={(e) => setServiceIssue(e.target.value)} placeholder="Describe symptoms, prior work, and expected test report…" />
            </label>
          </div>
        )}
      </Modal>

      {/* MULTI-SUPPLIER B2B CART MODAL */}
      <Modal
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        title={`B2B Wholesale Cart (${totalCartItems} units across ${groupedCart.length} supplier${groupedCart.length === 1 ? '' : 's'})`}
        size="lg"
        footer={groupedCart.length > 0 && (
          <Button size="sm" icon={ArrowRight} onClick={() => {
            const ids = checkoutB2BCart();
            if (ids.length) { setCartOpen(false); navigate('orders'); }
          }}>
            Submit {groupedCart.length} Supplier Order Request{groupedCart.length === 1 ? '' : 's'}
          </Button>
        )}
      >
        {groupedCart.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#64748B]">Your B2B cart is empty. Browse products or use Find Parts by Device to add items!</div>
        ) : (
          <div className="space-y-4 text-xs">
            {groupedCart.map((grp) => (
              <div key={grp.supplierId} className="rounded-xl border border-[#E2E8F0] overflow-hidden">
                <div className="bg-[#EFF5FF] px-3.5 py-2 flex items-center justify-between">
                  <span className="font-extrabold text-[#103FA3]">{grp.supplierName}</span>
                  <span className="text-[#475569]">{grp.supplierCity}</span>
                </div>
                <div className="divide-y divide-[#F1F5F9]">
                  {grp.items.map((it) => (
                    <div key={it.listingId} className="p-3 flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="font-bold truncate">{it.listing.title}</div>
                        <div className="text-[11px] text-[#64748B]">{it.qty} × {formatINR(it.calc.unitPrice)} {it.linkedRepairJobId ? `· For ${it.linkedRepairJobId}` : ''}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <strong className="tabular">{formatINR(it.calc.total)}</strong>
                        <button type="button" onClick={() => removeFromB2BCart(it.listingId)} className="text-[#C93636]"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="bg-[#F8FAFD] px-3.5 py-2 flex justify-between font-bold tabular">
                  <span>Supplier Order Total (Incl. GST)</span>
                  <span className="text-[#103FA3]">{formatINR(grp.grandTotal)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
