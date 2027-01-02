/**
 * Cellio Business — Unified Products Dashboard & Listing Studio Engine.
 * Projects real inventory records (New Phones, individual RePick units, non-IMEI Accessories)
 * into clean catalog items while keeping Inventory and Marketplace Listings strictly distinct.
 */

export const LISTING_STATUSES = [
  'Draft',
  'Submitted',
  'Under Review',
  'Changes Requested',
  'Approved',
  'Published',
  'Rejected',
  'Paused',
  'Sold Out',
  'Archived',
];

export const ALLOWED_LISTING_TRANSITIONS = {
  Draft: ['Submitted', 'Archived'],
  Submitted: ['Under Review', 'Draft', 'Archived'],
  'Under Review': ['Approved', 'Changes Requested', 'Rejected'],
  'Changes Requested': ['Submitted', 'Draft', 'Archived'],
  Approved: ['Published', 'Paused', 'Archived'],
  Published: ['Paused', 'Sold Out', 'Archived'],
  Rejected: ['Draft', 'Submitted', 'Archived'],
  Paused: ['Published', 'Draft', 'Archived'],
  'Sold Out': ['Published', 'Paused', 'Archived'],
  Archived: ['Draft'],
};

const WHOLESALE_AUTHORIZED_ROLES = new Set([
  'owner',
  'store_manager',
  'accountant',
  'inventory_manager',
]);

export function canViewWholesalePrice(role) {
  return WHOLESALE_AUTHORIZED_ROLES.has(String(role || '').toLowerCase());
}

export function normalizeListingStatus(rawStatus, published = false, availStock = 0) {
  const s = String(rawStatus || '').trim().toLowerCase();
  if (s === 'archived') return 'Archived';
  if (s === 'rejected') return 'Rejected';
  if (s === 'changes_requested' || s === 'changes requested') return 'Changes Requested';
  if (s === 'under_review' || s === 'under review') return 'Under Review';
  if (s === 'submitted' || s === 'pending') return 'Submitted';
  if (s === 'approved') return 'Approved';
  if (s === 'paused') return 'Paused';
  if (s === 'sold_out' || s === 'sold out') return 'Sold Out';
  if (published || s === 'active' || s === 'published') {
    return availStock <= 0 ? 'Sold Out' : 'Published';
  }
  return 'Draft';
}

export function transitionListingStatus(currentStatus, targetStatus) {
  const cur = LISTING_STATUSES.includes(currentStatus) ? currentStatus : 'Draft';
  const next = targetStatus;
  if (!LISTING_STATUSES.includes(next)) {
    return { ok: false, error: `Unknown listing status: ${targetStatus}` };
  }
  if (cur === next) return { ok: true, status: cur };
  const allowed = ALLOWED_LISTING_TRANSITIONS[cur] || [];
  if (!allowed.includes(next)) {
    return { ok: false, error: `Cannot change listing from "${cur}" to "${next}".` };
  }
  return { ok: true, status: next };
}

function classifyProduct(product) {
  const cat = String(product.category || '').toLowerCase();
  if (/accessory|audio|charger|cable|case|guard/.test(cat)) return 'Accessories';
  if (/smartphone|phone|mobile/.test(cat)) return 'New Phone';
  return product.category || 'Other';
}

function computeProductStatus(item) {
  if (item.archived) return 'Archived';
  if (item.listingStatus === 'Draft' && item.availableStock === 0 && item.totalStock === 0) return 'Draft';
  if (item.availableStock <= 0) return 'Out of Stock';
  if (item.lowStock) return 'Low Stock';
  return 'Active';
}

/**
 * Normalizes real state.products + state.repickDevices into one unified catalog view.
 * - New Phones & Accessories aggregate their real variants cleanly per product.
 * - Every RePick device stays as its own UNIQUE unit-level item (never merged!).
 */
export function buildUnifiedProductsCatalog({
  products = [],
  repickDevices = [],
  listingOverrides = {},
  branches = [],
  activeBranchId = 'all',
  lowStockDefault = 3,
} = {}) {
  const branchIds = branches.map((b) => b.id);
  const items = [];

  for (const p of products) {
    const typeGroup = classifyProduct(p);
    const variants = Array.isArray(p.variants) ? p.variants : [];
    const branchStockMap = {};
    let totalStock = 0;
    let availableStock = 0;
    let minRetail = Infinity;
    let minWholesale = Infinity;
    let hasPublished = false;
    let bestStatus = 'Draft';
    const allImeis = [];

    for (const bId of branchIds) branchStockMap[bId] = 0;

    for (const v of variants) {
      const rp = Number(v.sellingPrice) || 0;
      const wp = Number(v.wholesalePrice || v.b2bPrice || (v.purchasePrice ? Math.round(v.purchasePrice * 1.03) : 0));
      if (rp > 0 && rp < minRetail) minRetail = rp;
      if (wp > 0 && wp < minWholesale) minWholesale = wp;

      if (p.serialized) {
        for (const u of v.units || []) {
          const bId = u.branchId || branchIds[0] || 'b1';
          if (u.imei1) allImeis.push(u.imei1);
          if (u.imei2) allImeis.push(u.imei2);
          if (u.serial) allImeis.push(u.serial);
          totalStock += 1;
          if (u.status === 'Available') {
            availableStock += 1;
            branchStockMap[bId] = (branchStockMap[bId] || 0) + 1;
          }
        }
      } else {
        const qb = v.qtyByBranch || {};
        for (const [bId, q] of Object.entries(qb)) {
          const qty = Math.max(0, Number(q) || 0);
          totalStock += qty;
          availableStock += qty;
          branchStockMap[bId] = (branchStockMap[bId] || 0) + qty;
        }
      }

      if (v.published) hasPublished = true;
      const candidateStatus = normalizeListingStatus(v.listingStatus, v.published, availableStock);
      if (candidateStatus === 'Published') bestStatus = 'Published';
      else if (bestStatus === 'Draft' && candidateStatus !== 'Draft') bestStatus = candidateStatus;
    }

    const filteredBranchStock = activeBranchId && activeBranchId !== 'all'
      ? (branchStockMap[activeBranchId] || 0)
      : availableStock;
    const reorderLevel = Number(p.reorderLevel ?? lowStockDefault);
    const lowStock = filteredBranchStock > 0 && filteredBranchStock <= reorderLevel;
    const override = listingOverrides[p.id] || {};
    const listingStatus = override.listingStatus || bestStatus;
    const archived = Boolean(p.archived || override.archived || listingStatus === 'Archived');

    const primaryVariant = variants[0] || {};
    const item = {
      id: p.id,
      entityKind: 'product',
      name: `${p.brand || ''} ${p.model || ''}`.trim() || 'Untitled Product',
      brand: p.brand || 'Unbranded',
      model: p.model || '',
      sku: primaryVariant.sku || p.id.toUpperCase(),
      barcode: primaryVariant.barcode || '',
      category: typeGroup,
      rawCategory: p.category || typeGroup,
      productType: typeGroup === 'Accessories' ? 'Quantity (Non-IMEI)' : (p.serialized ? (p.serialType === 'serial' ? 'Serial Tracked' : 'IMEI Tracked') : 'Quantity'),
      serialized: Boolean(p.serialized),
      image: p.img || p.image || primaryVariant.image || '',
      retailPrice: Number.isFinite(minRetail) ? minRetail : 0,
      wholesalePrice: Number.isFinite(minWholesale) ? minWholesale : 0,
      purchasePrice: Number(primaryVariant.purchasePrice) || 0,
      mrp: Number(primaryVariant.mrp) || 0,
      variantLabel: primaryVariant.label || `${variants.length} variant(s)`,
      variantCount: variants.length,
      variants,
      branchStockMap,
      availableStock: filteredBranchStock,
      allBranchesStock: availableStock,
      totalStock,
      reorderLevel,
      lowStock,
      warranty: p.warranty || 'Check product record',
      supplierId: p.supplierId || '',
      imeis: allImeis,
      listingStatus,
      published: listingStatus === 'Published',
      archived,
      isUniqueUnit: false,
      createdAt: p.createdAt || primaryVariant.lastStockConfirmedAt || '2026-12-01',
      raw: p,
    };
    item.productStatus = computeProductStatus(item);
    items.push(item);
  }

  // RePick: ALWAYS individual unit-level records — never merged!
  for (const rp of repickDevices) {
    const bId = rp.branchId || branchIds[0] || 'b1';
    const isAvailable = !/sold|delivered|archived/i.test(String(rp.status || ''));
    const branchStockMap = {};
    for (const id of branchIds) branchStockMap[id] = 0;
    if (isAvailable) branchStockMap[bId] = 1;
    const availForView = activeBranchId && activeBranchId !== 'all'
      ? (branchStockMap[activeBranchId] || 0)
      : (isAvailable ? 1 : 0);

    const override = listingOverrides[rp.id] || {};
    const inferredListing = normalizeListingStatus(
      override.listingStatus || rp.listingStatus || (rp.published ? 'Published' : 'Draft'),
      Boolean(rp.published),
      isAvailable ? 1 : 0
    );
    const archived = Boolean(rp.archived || override.archived || inferredListing === 'Archived');

    const item = {
      id: rp.id,
      entityKind: 'repick',
      deviceId: rp.id,
      name: `${rp.brand || ''} ${rp.model || ''}`.trim() || `RePick ${rp.id}`,
      brand: rp.brand || 'Pre-Owned',
      model: rp.model || '',
      sku: rp.id,
      barcode: rp.barcode || '',
      category: 'RePick',
      rawCategory: 'RePick',
      productType: 'Unique Unit (IMEI)',
      serialized: true,
      image: (Array.isArray(rp.photos) && rp.photos[0]) || rp.image || '',
      retailPrice: Number(rp.sellingPrice || rp.price || 0),
      wholesalePrice: Number(rp.wholesalePrice || 0),
      purchasePrice: Number(rp.purchaseCost || rp.buyCost || 0),
      mrp: Number(rp.mrp || 0),
      variantLabel: [rp.storage, rp.color, rp.grade || rp.conditionGrade].filter(Boolean).join(' · ') || 'Pre-owned unit',
      variantCount: 1,
      variants: [],
      branchStockMap,
      availableStock: availForView,
      allBranchesStock: isAvailable ? 1 : 0,
      totalStock: 1,
      reorderLevel: 0,
      lowStock: false,
      warranty: rp.warranty || 'Partner check cover',
      supplierId: rp.source || '',
      imeis: [rp.imei1, rp.imei2, rp.imei].filter(Boolean),
      batteryHealth: rp.batteryHealth || rp.battery || '',
      conditionGrade: rp.grade || rp.conditionGrade || 'Inspected',
      defects: rp.defects || rp.defectNotes || '',
      inspectionStatus: rp.inspectionStatus || rp.inspection || 'Pending',
      listingStatus: inferredListing,
      published: inferredListing === 'Published',
      archived,
      isUniqueUnit: true,
      createdAt: rp.acquiredDate || rp.createdAt || '2026-12-10',
      raw: rp,
    };
    item.productStatus = computeProductStatus(item);
    items.push(item);
  }

  return items;
}

export function filterAndSortProducts(items = [], filters = {}) {
  const {
    tab = 'All',
    search = '',
    category = 'All',
    productType = 'All',
    brand = 'All',
    stockFilter = 'all',
    listingStatus = 'All',
    branchId = 'all',
    minPrice = '',
    maxPrice = '',
    sort = 'recent',
  } = filters;

  const q = String(search || '').trim().toLowerCase();
  const minP = minPrice !== '' && Number.isFinite(Number(minPrice)) ? Number(minPrice) : null;
  const maxP = maxPrice !== '' && Number.isFinite(Number(maxPrice)) ? Number(maxPrice) : null;

  const filtered = items.filter((item) => {
    // Status tab
    if (tab === 'Active' && (item.archived || item.productStatus === 'Draft')) return false;
    if (tab === 'Draft' && item.listingStatus !== 'Draft') return false;
    if (tab === 'Under Review' && !['Submitted', 'Under Review', 'Changes Requested'].includes(item.listingStatus)) return false;
    if (tab === 'Published' && item.listingStatus !== 'Published') return false;
    if (tab === 'Rejected' && item.listingStatus !== 'Rejected') return false;
    if (tab === 'Archived' && !item.archived && item.listingStatus !== 'Archived') return false;

    // Combined dropdown filters
    if (category !== 'All' && item.category !== category) return false;
    if (productType !== 'All' && item.productType !== productType) return false;
    if (brand !== 'All' && item.brand !== brand) return false;
    if (listingStatus !== 'All' && item.listingStatus !== listingStatus) return false;
    if (branchId && branchId !== 'all' && (item.branchStockMap?.[branchId] ?? 0) <= 0 && stockFilter === 'in_stock') return false;

    if (stockFilter === 'in_stock' && item.availableStock <= 0) return false;
    if (stockFilter === 'low_stock' && !item.lowStock) return false;
    if (stockFilter === 'out_of_stock' && item.availableStock > 0) return false;

    if (minP !== null && item.retailPrice < minP) return false;
    if (maxP !== null && item.retailPrice > maxP) return false;

    if (q) {
      const hay = [
        item.name, item.brand, item.model, item.sku, item.barcode, item.category,
        item.variantLabel, item.deviceId, item.conditionGrade, ...(item.imeis || []),
      ].filter(Boolean).join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  if (sort === 'price_asc') sorted.sort((a, b) => a.retailPrice - b.retailPrice);
  else if (sort === 'price_desc') sorted.sort((a, b) => b.retailPrice - a.retailPrice);
  else if (sort === 'stock_desc') sorted.sort((a, b) => b.availableStock - a.availableStock);
  else if (sort === 'name_asc') sorted.sort((a, b) => a.name.localeCompare(b.name));
  else sorted.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

  return sorted;
}

export function validateProductWizardStep(step, form = {}) {
  const cat = form.category || 'New Phone';
  if (step === 1 && !['New Phone', 'RePick', 'Accessories'].includes(cat)) {
    return { ok: false, error: 'Select New Phone, RePick, or Accessories.' };
  }
  if (step === 3) {
    if (!String(form.brand || '').trim() || !String(form.model || '').trim()) {
      return { ok: false, error: 'Brand and model/product name are required.' };
    }
    if (cat === 'RePick' && !String(form.conditionGrade || '').trim()) {
      return { ok: false, error: 'Condition grade is required for RePick devices.' };
    }
  }
  if (step === 4) {
    if (cat !== 'RePick' && !String(form.variantLabel || '').trim()) {
      return { ok: false, error: 'Variant label (e.g. 8/128GB · Black or Standard) is required.' };
    }
  }
  if (step === 5) {
    const sp = Number(form.sellingPrice);
    if (!Number.isFinite(sp) || sp <= 0) {
      return { ok: false, error: 'Enter a valid retail selling price greater than ₹0.' };
    }
  }
  if (step === 6 && cat === 'Accessories') {
    const qty = Number(form.qty);
    if (!Number.isFinite(qty) || qty < 0) {
      return { ok: false, error: 'Accessories require a non-negative quantity (no IMEI needed).' };
    }
  }
  return { ok: true };
}
