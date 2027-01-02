import React, { useMemo, useState } from 'react';
import {
  Plus, Search, LayoutGrid, List, SlidersHorizontal, RotateCcw, Package,
  Eye, Edit3, Boxes, Send, Pause, Play, Archive, AlertTriangle, ChevronRight,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { Badge, Button, StatusPill, formatINR } from '../components/UI';
import { AddProductWizard } from '../components/AddProductWizard';
import { ProductDetailsDrawer } from '../components/ProductDetailsDrawer';
import {
  LISTING_STATUSES,
  buildUnifiedProductsCatalog,
  filterAndSortProducts,
  transitionListingStatus,
  canViewWholesalePrice,
} from '../utils/productsDashboard';

const STATUS_TABS = ['All', 'Active', 'Draft', 'Under Review', 'Published', 'Rejected', 'Archived'];

export function ProductsDashboard() {
  const { state, updateState, navigate, toast, can } = useBusiness();
  const [tab, setTab] = useState('All');
  const [viewMode, setViewMode] = useState('grid'); // grid | list
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [productType, setProductType] = useState('All');
  const [brand, setBrand] = useState('All');
  const [stockFilter, setStockFilter] = useState('all');
  const [listingStatus, setListingStatus] = useState('All');
  const [branchId, setBranchId] = useState('all');
  const [showAdv, setShowAdv] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('recent');

  const [wizardOpen, setWizardOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [drawerItemId, setDrawerItemId] = useState(null);

  const canWholesale = canViewWholesalePrice(state.activeRole);
  const canEdit = can('inventory', 'edit') || state.activeRole === 'owner';

  const allItems = useMemo(
    () =>
      buildUnifiedProductsCatalog({
        products: state.products || [],
        repickDevices: state.repickDevices || [],
        listingOverrides: state.productListingMeta || {},
        branches: state.branches || [],
        activeBranchId: branchId,
        lowStockDefault: state.businessProfile?.lowStockDefault ?? 3,
      }),
    [state.products, state.repickDevices, state.productListingMeta, state.branches, branchId, state.businessProfile?.lowStockDefault]
  );

  const brands = useMemo(() => ['All', ...new Set(allItems.map((i) => i.brand).filter(Boolean))].sort(), [allItems]);
  const productTypes = useMemo(() => ['All', ...new Set(allItems.map((i) => i.productType).filter(Boolean))], [allItems]);
  const categories = useMemo(() => ['All', 'New Phone', 'RePick', 'Accessories', ...new Set(allItems.map((i) => i.category).filter((c) => !['New Phone', 'RePick', 'Accessories'].includes(c)))], [allItems]);

  const tabCounts = useMemo(() => {
    const out = {};
    for (const t of STATUS_TABS) {
      out[t] = filterAndSortProducts(allItems, { tab: t }).length;
    }
    return out;
  }, [allItems]);

  const filtered = useMemo(
    () =>
      filterAndSortProducts(allItems, {
        tab, search, category, productType, brand, stockFilter,
        listingStatus, branchId, minPrice, maxPrice, sort,
      }),
    [allItems, tab, search, category, productType, brand, stockFilter, listingStatus, branchId, minPrice, maxPrice, sort]
  );

  const drawerItem = useMemo(
    () => (drawerItemId ? allItems.find((i) => i.id === drawerItemId) || null : null),
    [allItems, drawerItemId]
  );

  const hasFilters =
    search !== '' || category !== 'All' || productType !== 'All' || brand !== 'All' ||
    stockFilter !== 'all' || listingStatus !== 'All' || branchId !== 'all' || minPrice !== '' || maxPrice !== '';

  const clearFilters = () => {
    setSearch('');
    setCategory('All');
    setProductType('All');
    setBrand('All');
    setStockFilter('all');
    setListingStatus('All');
    setBranchId('all');
    setMinPrice('');
    setMaxPrice('');
  };

  const handleTransitionListing = (item, targetStatus) => {
    const res = transitionListingStatus(item.listingStatus, targetStatus);
    if (!res.ok) {
      toast?.(res.error, 'warning');
      return;
    }
    updateState((prev) => ({
      ...prev,
      productListingMeta: {
        ...(prev.productListingMeta || {}),
        [item.id]: {
          ...(prev.productListingMeta?.[item.id] || {}),
          listingStatus: res.status,
          archived: res.status === 'Archived',
          updatedAt: new Date().toISOString(),
        },
      },
      auditLog: [
        {
          id: `AL-${Date.now().toString(36)}`,
          at: new Date().toISOString().slice(0, 16).replace('T', ' '),
          actor: `${prev.businessProfile.ownerName} (${prev.activeRole})`,
          action: `Listing ${item.name} (${item.sku}): ${item.listingStatus} → ${res.status}`,
        },
        ...(prev.auditLog || []).slice(0, 149),
      ],
    }));
    toast?.(`${item.name} moved to "${res.status}".`, 'success');
  };

  return (
    <div className="space-y-4">
      {/* Breadcrumb + Page Header (Clean White SaaS ERP Style) */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] px-4 py-4 sm:px-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#64748B]">
              <span>{state.businessProfile.name}</span>
              <ChevronRight className="h-3 w-3" />
              <span className="text-[#1458DD]">Products</span>
            </div>
            <div className="flex items-center gap-2.5 mt-1">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#172033]">Products</h1>
              <Badge tone="blue">{allItems.length} total</Badge>
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              Unified catalog for New Phones, individual RePick units &amp; non-IMEI Accessories — separate from live marketplace approval.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" icon={Boxes} onClick={() => navigate('inventory')}>
              Inventory
            </Button>
            <Button size="sm" variant="soft" icon={Send} onClick={() => navigate('marketplace')}>
              Listing Studio
            </Button>
            {canEdit && (
              <Button
                size="sm"
                className="!bg-[#EA580C] hover:!bg-[#C2410C] !text-white shadow-sm"
                icon={Plus}
                onClick={() => { setEditItem(null); setWizardOpen(true); }}
              >
                Add Product
              </Button>
            )}
          </div>
        </div>

        {/* Functional Status Tabs */}
        <div className="mt-4 -mb-4 flex items-center gap-1 overflow-x-auto border-t border-slate-100 pt-2" role="tablist" aria-label="Product status tabs">
          {STATUS_TABS.map((t) => {
            const active = tab === t;
            return (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold whitespace-nowrap border-b-2 transition ${
                  active ? 'border-[#1458DD] text-[#1458DD]' : 'border-transparent text-[#64748B] hover:text-[#172033]'
                }`}
              >
                <span>{t}</span>
                <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${active ? 'bg-[#EFF5FF] text-[#1458DD]' : 'bg-slate-100 text-[#64748B]'}`}>
                  {tabCounts[t] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Combined Filters, Search, Sort & View Switcher */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#94A3B8]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, brand, SKU, barcode, IMEI, or RePick device ID…"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFD] pl-9 pr-3 py-2 text-xs sm:text-sm text-[#172033] focus:bg-white focus:border-[#1458DD] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs font-semibold text-[#172033]" aria-label="Category filter">
              {categories.map((c) => <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>)}
            </select>
            <select value={brand} onChange={(e) => setBrand(e.target.value)} className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs font-semibold text-[#172033]" aria-label="Brand filter">
              {brands.map((b) => <option key={b} value={b}>{b === 'All' ? 'All Brands' : b}</option>)}
            </select>
            <select value={stockFilter} onChange={(e) => setStockFilter(e.target.value)} className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs font-semibold text-[#172033]" aria-label="Stock filter">
              <option value="all">All Stock</option>
              <option value="in_stock">In Stock</option>
              <option value="low_stock">Low Stock</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs font-semibold text-[#172033]" aria-label="Sort products">
              <option value="recent">Sort: Recently Added</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="stock_desc">Stock: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
            <Button size="xs" variant={showAdv ? 'soft' : 'secondary'} icon={SlidersHorizontal} onClick={() => setShowAdv((v) => !v)}>
              Filters
            </Button>
            <div className="inline-flex rounded-lg border border-[#E2E8F0] p-0.5 bg-[#F8FAFD]" role="group" aria-label="View mode">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`rounded-md p-1.5 transition ${viewMode === 'grid' ? 'bg-white text-[#1458DD] shadow-sm' : 'text-[#64748B]'}`}
                aria-label="Grid view"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`rounded-md p-1.5 transition ${viewMode === 'list' ? 'bg-white text-[#1458DD] shadow-sm' : 'text-[#64748B]'}`}
                aria-label="List view"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Advanced Combined Filters */}
        {showAdv && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-3 border-t border-slate-100">
            <select value={productType} onChange={(e) => setProductType(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2.5 py-2 text-xs font-medium text-[#172033]">
              {productTypes.map((pt) => <option key={pt} value={pt}>{pt === 'All' ? 'All Tracking Types' : pt}</option>)}
            </select>
            <select value={listingStatus} onChange={(e) => setListingStatus(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2.5 py-2 text-xs font-medium text-[#172033]">
              <option value="All">All Listing Statuses</option>
              {LISTING_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2.5 py-2 text-xs font-medium text-[#172033]">
              <option value="all">All Branches</option>
              {state.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <input type="number" min="0" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="Min ₹ price" className="rounded-lg border border-[#E2E8F0] px-2.5 py-2 text-xs" />
            <input type="number" min="0" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="Max ₹ price" className="rounded-lg border border-[#E2E8F0] px-2.5 py-2 text-xs" />
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-[#64748B]">
          <span>Showing <strong className="text-[#172033]">{filtered.length}</strong> of {allItems.length} item(s)</span>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 font-semibold text-[#1458DD] hover:underline">
              <RotateCcw className="h-3 w-3" /> Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-10 text-center">
          <Package className="h-10 w-10 text-[#94A3B8] mx-auto mb-2" />
          <h3 className="text-sm font-bold text-[#172033]">No products match your current filters</h3>
          <p className="text-xs text-[#64748B] mt-1">Adjust or clear filters, or add a new smartphone, RePick unit, or accessory.</p>
          <div className="mt-4 flex justify-center gap-2">
            {hasFilters && <Button size="sm" variant="secondary" onClick={clearFilters}>Clear Filters</Button>}
            {canEdit && <Button size="sm" className="!bg-[#EA580C] hover:!bg-[#C2410C] !text-white" icon={Plus} onClick={() => { setEditItem(null); setWizardOpen(true); }}>Add Product</Button>}
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* 3-col Desktop / 2-col Tablet / 1-col Mobile Clean SaaS Product Cards */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              onClick={() => setDrawerItemId(item.id)}
              className="bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#94A3B8] hover:shadow-md transition cursor-pointer flex flex-col overflow-hidden"
            >
              <div className="p-4 flex gap-3.5 items-start">
                <div className="h-20 w-20 shrink-0 rounded-xl border border-[#E2E8F0] bg-[#F8FAFD] flex items-center justify-center overflow-hidden">
                  {item.image ? (
                    <img src={item.image} alt={item.name} className="h-full w-full object-contain p-1.5" loading="lazy" />
                  ) : (
                    <Package className="h-7 w-7 text-[#94A3B8]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#172033] leading-snug line-clamp-2">{item.name}</h3>
                    <StatusPill status={item.productStatus} />
                  </div>
                  <div className="text-[11px] font-mono text-[#64748B] mt-0.5 truncate">SKU: {item.sku}</div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    <Badge tone={item.category === 'RePick' ? 'amber' : item.category === 'Accessories' ? 'slate' : 'blue'}>
                      {item.category}
                    </Badge>
                    <Badge tone="slate">{item.isUniqueUnit ? 'Unique Unit' : item.productType}</Badge>
                  </div>
                </div>
              </div>

              <div className="px-4 pb-3 space-y-2 text-xs flex-1">
                <div className="text-[#64748B] truncate">{item.variantLabel}</div>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F8FAFD] border border-slate-100 p-2.5">
                  <div>
                    <div className="text-[10px] font-semibold uppercase text-[#64748B]">Retail</div>
                    <div className="text-sm font-bold text-[#172033] tabular">{item.retailPrice > 0 ? formatINR(item.retailPrice) : '—'}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold uppercase text-[#64748B]">Wholesale</div>
                    <div className="text-sm font-bold text-[#172033] tabular">
                      {canWholesale ? (item.wholesalePrice > 0 ? formatINR(item.wholesalePrice) : '—') : 'Hidden'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#172033]">
                    {item.lowStock && <AlertTriangle className="h-3.5 w-3.5 text-[#D97706]" />}
                    {item.availableStock} unit{item.availableStock === 1 ? '' : 's'}
                    {item.lowStock && <span className="text-[10px] font-bold text-[#D97706]">Low</span>}
                  </span>
                  <span className="text-[#64748B]">
                    {item.isUniqueUnit ? (item.batteryHealth ? `Battery ${item.batteryHealth}` : item.conditionGrade) : `${item.variantCount} variant${item.variantCount === 1 ? '' : 's'}`}
                  </span>
                  <StatusPill status={item.listingStatus} />
                </div>
              </div>

              {/* Quick Actions */}
              <div
                className="px-3 py-2.5 border-t border-slate-100 bg-[#F8FAFD] flex items-center justify-between gap-1.5 flex-wrap"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => setDrawerItemId(item.id)} className="rounded-lg px-2 py-1 text-[11px] font-semibold text-[#172033] hover:bg-white border border-transparent hover:border-[#E2E8F0] inline-flex items-center gap-1">
                    <Eye className="h-3 w-3" /> View
                  </button>
                  {canEdit && (
                    <button type="button" onClick={() => { setEditItem(item); setWizardOpen(true); }} className="rounded-lg px-2 py-1 text-[11px] font-semibold text-[#172033] hover:bg-white border border-transparent hover:border-[#E2E8F0] inline-flex items-center gap-1">
                      <Edit3 className="h-3 w-3" /> Edit
                    </button>
                  )}
                  <button type="button" onClick={() => navigate('inventory')} className="rounded-lg px-2 py-1 text-[11px] font-semibold text-[#172033] hover:bg-white border border-transparent hover:border-[#E2E8F0] inline-flex items-center gap-1">
                    <Boxes className="h-3 w-3" /> Stock
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  {item.listingStatus === 'Published' ? (
                    <button type="button" onClick={() => handleTransitionListing(item, 'Paused')} className="rounded-lg px-2 py-1 text-[11px] font-semibold text-[#8A5A00] hover:bg-[#FFF3D1] inline-flex items-center gap-1">
                      <Pause className="h-3 w-3" /> Pause
                    </button>
                  ) : item.listingStatus === 'Paused' ? (
                    <button type="button" onClick={() => handleTransitionListing(item, 'Published')} className="rounded-lg px-2 py-1 text-[11px] font-semibold text-[#16865B] hover:bg-[#ECFDF5] inline-flex items-center gap-1">
                      <Play className="h-3 w-3" /> Resume
                    </button>
                  ) : item.listingStatus === 'Draft' || item.listingStatus === 'Rejected' ? (
                    <button type="button" onClick={() => handleTransitionListing(item, 'Submitted')} className="rounded-lg px-2 py-1 text-[11px] font-semibold text-[#EA580C] hover:bg-[#FFEDD5] inline-flex items-center gap-1">
                      <Send className="h-3 w-3" /> List
                    </button>
                  ) : null}
                  {!item.archived && (
                    <button type="button" onClick={() => handleTransitionListing(item, 'Archived')} className="rounded-lg p-1 text-[#64748B] hover:bg-slate-200/70" title="Archive Product" aria-label="Archive Product">
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        /* Clean List Table View */
        <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F8FAFD] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 text-left">Product</th>
                <th className="px-3 py-3 text-left">Category</th>
                <th className="px-3 py-3 text-left">SKU / ID</th>
                <th className="px-3 py-3 text-right">Retail</th>
                <th className="px-3 py-3 text-right">Wholesale</th>
                <th className="px-3 py-3 text-right">Stock</th>
                <th className="px-3 py-3 text-left">Listing</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-[#F8FAFD] cursor-pointer" onClick={() => setDrawerItemId(item.id)}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 shrink-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFD] flex items-center justify-center overflow-hidden">
                        {item.image ? <img src={item.image} alt="" className="h-full w-full object-contain p-0.5" /> : <Package className="h-4 w-4 text-[#94A3B8]" />}
                      </div>
                      <div>
                        <div className="font-bold text-[#172033]">{item.name}</div>
                        <div className="text-[11px] text-[#64748B]">{item.variantLabel}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3"><Badge tone={item.category === 'RePick' ? 'amber' : 'blue'}>{item.category}</Badge></td>
                  <td className="px-3 py-3 font-mono text-[#64748B]">{item.sku}</td>
                  <td className="px-3 py-3 text-right font-bold tabular text-[#172033]">{formatINR(item.retailPrice)}</td>
                  <td className="px-3 py-3 text-right tabular text-[#64748B]">{canWholesale ? (item.wholesalePrice > 0 ? formatINR(item.wholesalePrice) : '—') : 'Hidden'}</td>
                  <td className="px-3 py-3 text-right font-semibold tabular">{item.availableStock}</td>
                  <td className="px-3 py-3"><StatusPill status={item.listingStatus} /></td>
                  <td className="px-4 py-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                    <Button size="xs" variant="secondary" onClick={() => setDrawerItemId(item.id)}>View</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AddProductWizard
        open={wizardOpen}
        onClose={() => { setWizardOpen(false); setEditItem(null); }}
        initialProduct={editItem}
      />

      <ProductDetailsDrawer
        item={drawerItem}
        onClose={() => setDrawerItemId(null)}
        onEdit={(it) => { setDrawerItemId(null); setEditItem(it); setWizardOpen(true); }}
        onTransitionListing={handleTransitionListing}
      />
    </div>
  );
}
