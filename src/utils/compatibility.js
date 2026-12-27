// Pure Compatibility, Canonical Search, Verification Governance & Bulk CSV Engine
// Shared business logic — never duplicate compatibility rules inside individual UI cards!

export const COMPAT_STATUS_META = {
  documented: {
    id: 'documented',
    label: 'Documented',
    shortLabel: 'Documented',
    tone: 'green',
    isVerified: true,
    description: 'Backed by manufacturer/component service documentation (demo record in prototype).',
  },
  technician_verified: {
    id: 'technician_verified',
    label: 'Technician Verified',
    shortLabel: 'Tech Verified',
    tone: 'green',
    isVerified: true,
    description: 'Bench-tested & logged by authorized technician reviewer (demo record in prototype).',
  },
  supplier_declared: {
    id: 'supplier_declared',
    label: 'Supplier Declared',
    shortLabel: 'Supplier Declared',
    tone: 'blue',
    isVerified: false,
    description: 'Declared by the supplier. NOT independently verified by Cellio — confirm before bulk orders.',
  },
  unverified: {
    id: 'unverified',
    label: 'Unverified',
    shortLabel: 'Unverified',
    tone: 'amber',
    isVerified: false,
    description: 'Candidate mapping lacking attached evidence or teardown verification.',
  },
  disputed: {
    id: 'disputed',
    label: 'Disputed',
    shortLabel: 'Disputed',
    tone: 'red',
    isVerified: false,
    description: 'At least one technician flagged a fitment or revision mismatch. Review limitations carefully.',
  },
  incompatible: {
    id: 'incompatible',
    label: 'Incompatible',
    shortLabel: 'Incompatible',
    tone: 'red',
    isVerified: true,
    description: 'Confirmed NOT compatible. Automatically excluded from compatible search results.',
  },
};

// Governance Rule: Supplier submissions MUST NEVER self-promote to Cellio verified/documented!
export function enforceSupplierEvidenceStatus(requestedStatus) {
  if (requestedStatus === 'unverified') return 'unverified';
  return 'supplier_declared';
}

const SYNONYM_GROUPS = [
  ['display', 'screen', 'screen assembly', 'folder', 'combo', 'oled', 'lcd', 'amoled'],
  ['battery', 'batt', 'cell'],
  ['charging board', 'charging port', 'sub board', 'sub-board', 'cc board', 'usb-c port', 'dock'],
  ['charger', 'adapter', 'power brick', 'pd charger'],
  ['earbuds', 'earphones', 'tws', 'headphones', 'audio'],
  ['speaker', 'ringer', 'loudspeaker', 'earpiece'],
  ['glass', 'front glass', 'oca glass', 'cover glass'],
  ['ssd', 'nvme', 'storage', 'm.2'],
  ['hot air', 'rework', 'smd', 'heat gun'],
];

export function expandSearchSynonyms(rawQuery = '') {
  const q = String(rawQuery || '').trim().toLowerCase();
  if (!q) return { terms: [], warnings: [] };
  const terms = new Set([q]);
  const warnings = [];
  for (const grp of SYNONYM_GROUPS) {
    if (grp.some((g) => q.includes(g) || g.includes(q))) {
      grp.forEach((g) => terms.add(g));
    }
  }
  if (/\b(display|screen|combo|folder|oled|amoled|lcd|glass)\b/.test(q)) {
    warnings.push('Note: Complete Display Assemblies, Touch Digitizers, and Front Glass-Only parts are distinct products. Check Component Type before ordering.');
  }
  return { terms: Array.from(terms), warnings };
}

export function getVariantLabel(variant, models = [], brands = []) {
  if (!variant) return '';
  const model = models.find((m) => m.id === variant.modelId);
  const brand = brands.find((b) => b.id === model?.brandId);
  return `${brand?.name || ''} ${model?.name || ''} (${variant.modelNumber}${variant.region ? ` · ${variant.region}` : ''})`.trim();
}

export function searchDevicesByQuery(query, brands = [], models = [], variants = []) {
  const q = String(query || '').trim().toLowerCase();
  return variants.filter((v) => {
    const model = models.find((m) => m.id === v.modelId);
    const brand = brands.find((b) => b.id === model?.brandId);
    if (!q) return true;
    const haystack = [
      brand?.name, brand?.normalizedName,
      model?.name, ...(model?.aliases || []), model?.category,
      v.modelNumber, v.region, v.revision,
    ].filter(Boolean).join(' ').toLowerCase();
    return haystack.includes(q);
  }).map((v) => {
    const model = models.find((m) => m.id === v.modelId);
    const brand = brands.find((b) => b.id === model?.brandId);
    return { variant: v, model, brand, label: getVariantLabel(v, models, brands) };
  });
}

// Forward Compatibility: strict partitioning — incompatible items are NEVER mixed into results!
export function findForwardCompatibleParts({
  variantId,
  partSubCategory = 'All',
  canonicalParts = [],
  partCompatibilities = [],
  supplierListings = [],
}) {
  if (!variantId) {
    return {
      compatibleAvailable: [],
      compatibleOutOfStock: [],
      unverified: [],
      disputed: [],
      excludedIncompatible: [],
      hasCatalogueData: false,
    };
  }
  const mappings = partCompatibilities.filter((pc) => pc.deviceVariantId === variantId);
  const compatibleAvailable = [];
  const compatibleOutOfStock = [];
  const unverified = [];
  const disputed = [];
  const excludedIncompatible = [];

  for (const map of mappings) {
    const part = canonicalParts.find((cp) => cp.id === map.partId);
    if (!part) continue;
    if (partSubCategory !== 'All' && part.subCategory !== partSubCategory) continue;

    const offers = supplierListings.filter((l) => l.canonicalPartId === part.id && l.published !== false);
    const inStockOffers = offers.filter((l) => (l.publishedQty ?? 0) > 0);
    const entry = { part, mapping: map, offers, inStockOffers };

    if (map.status === 'incompatible') {
      excludedIncompatible.push(entry);
    } else if (map.status === 'disputed') {
      disputed.push(entry);
    } else if (map.status === 'unverified') {
      unverified.push(entry);
    } else if (inStockOffers.length > 0) {
      compatibleAvailable.push(entry);
    } else {
      compatibleOutOfStock.push(entry);
    }
  }

  const hasCatalogueData =
    compatibleAvailable.length + compatibleOutOfStock.length + unverified.length + disputed.length + excludedIncompatible.length > 0;

  return {
    compatibleAvailable,
    compatibleOutOfStock,
    unverified,
    disputed,
    excludedIncompatible,
    hasCatalogueData,
  };
}

// Reverse Compatibility: show every mapped device variant for a single canonical part
export function getReverseCompatibleDevices(canonicalPartId, partCompatibilities = [], brands = [], models = [], variants = []) {
  if (!canonicalPartId) return [];
  return partCompatibilities
    .filter((pc) => pc.partId === canonicalPartId)
    .map((pc) => {
      const variant = variants.find((v) => v.id === pc.deviceVariantId);
      const model = models.find((m) => m.id === variant?.modelId);
      const brand = brands.find((b) => b.id === model?.brandId);
      return {
        ...pc,
        meta: COMPAT_STATUS_META[pc.status] || COMPAT_STATUS_META.unverified,
        variant,
        model,
        brand,
        displayLabel: variant ? getVariantLabel(variant, models, brands) : pc.deviceVariantId,
      };
    })
    .sort((a, b) => {
      const order = { documented: 1, technician_verified: 2, supplier_declared: 3, unverified: 4, disputed: 5, incompatible: 6 };
      return (order[a.status] || 9) - (order[b.status] || 9);
    });
}

// Group multiple supplier offers under one canonical part while keeping materially different quality grades clear!
export function getAlternativeOffersForListing(listing, allListings = []) {
  if (!listing?.canonicalPartId) return [];
  return allListings.filter(
    (l) => l.canonicalPartId === listing.canonicalPartId && l.id !== listing.id && l.published !== false
  );
}

// Search Marketplace Listings across title, MPN, SKU, category, specs, aliases, supported devices, supplier!
export function searchMarketplaceListings({
  query = '',
  pillar = 'all',
  subCategory = 'All',
  listings = [],
  canonicalParts = [],
  partCompatibilities = [],
  brands = [],
  models = [],
  variants = [],
}) {
  const { terms, warnings } = expandSearchSynonyms(query);
  const rawQ = String(query || '').trim().toLowerCase();

  const results = listings.filter((l) => {
    if (l.published === false) return false;
    if (pillar !== 'all' && l.pillar !== pillar) return false;
    if (subCategory !== 'All' && l.subCategory !== subCategory && l.category !== subCategory) return false;
    if (!rawQ) return true;

    const cp = canonicalParts.find((p) => p.id === l.canonicalPartId);
    const rev = l.canonicalPartId
      ? getReverseCompatibleDevices(l.canonicalPartId, partCompatibilities, brands, models, variants)
          .filter((r) => r.status !== 'incompatible') // Never surface via an INCOMPATIBLE mapping!
      : [];

    const haystack = [
      l.title, l.category, l.subCategory, l.spec, l.supplierName, l.supplierCity,
      l.merchantSku, l.mpn, l.qualityGrade, ...(l.compatibility || []),
      cp?.name, cp?.mpn, ...(cp?.aliases || []), cp?.componentType?.replace(/_/g, ' '),
      ...rev.map((r) => `${r.brand?.name || ''} ${r.model?.name || ''} ${(r.model?.aliases || []).join(' ')} ${r.variant?.modelNumber || ''}`),
    ].filter(Boolean).join(' ').toLowerCase();

    return haystack.includes(rawQ) || terms.some((t) => haystack.includes(t));
  });

  return { results, warnings };
}

// Bulk CSV Import template & row validator (protects existing catalogue & never auto-publishes unverified claims!)
export function generateWholesaleCSVTemplate() {
  return [
    'merchant_sku,title,pillar,sub_category,mpn,quality_grade,condition,total_stock,published_qty,offline_reserved,moq,unit_price,gst_rate,compatible_model_numbers,compatibility_evidence_note,warranty',
    'SKU-CHG-25W-01,25W PPS USB-C Fast Charger Adapter,accessories,Chargers,DEMO-25W-PPS,Compatible replacement,New Sealed,200,150,50,10,165,18,"SM-S901E;SM-A546E",Supplier datasheet attached,6 months swap',
    'SKU-BAT-IP13-99,iPhone 13 High-Capacity Battery Demo,spare_parts,Batteries,DEMO-APL-IP13-BAT-3227,Compatible replacement,New,40,30,10,1,690,18,A2633,Pending bench verification,90 days testing',
  ].join('\n');
}

function splitCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') { inQuotes = !inQuotes; continue; }
    if (ch === ',' && !inQuotes) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur.trim());
  return out;
}

export function parseWholesaleCSV(csvText, existingListings = [], deviceVariants = []) {
  const lines = String(csvText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) {
    return { rows: [], errors: ['CSV must include a header row and at least one product row.'], summary: { total: 0, valid: 0, invalid: 0, duplicates: 0 } };
  }
  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const existingSkus = new Set(existingListings.map((l) => (l.merchantSku || '').toLowerCase()).filter(Boolean));
  const seenSkus = new Set();
  const variantByNum = new Map(deviceVariants.map((v) => [v.modelNumber.toLowerCase(), v]));

  const rows = [];
  const errors = [];
  let duplicates = 0;

  for (let i = 1; i < lines.length; i++) {
    const vals = splitCsvLine(lines[i]);
    const raw = {};
    headers.forEach((h, idx) => { raw[h] = vals[idx] ?? ''; });

    const rowErrors = [];
    const sku = raw.merchant_sku || '';
    const title = raw.title || '';
    const totalStock = Number(raw.total_stock || 0);
    const publishedQty = Number(raw.published_qty || 0);
    const offlineReserved = Number(raw.offline_reserved || 0);
    const unitPrice = Number(raw.unit_price || 0);
    const moq = Math.max(1, Number(raw.moq || 1));

    if (!sku) rowErrors.push('Missing merchant_sku');
    if (!title) rowErrors.push('Missing title');
    if (sku && (existingSkus.has(sku.toLowerCase()) || seenSkus.has(sku.toLowerCase()))) {
      rowErrors.push(`Duplicate SKU: ${sku}`);
      duplicates++;
    }
    if (unitPrice <= 0) rowErrors.push('unit_price must be > 0');
    if (publishedQty + offlineReserved > totalStock) rowErrors.push(`Allocation (${publishedQty}+${offlineReserved}) > total_stock (${totalStock})`);

    const modelNums = (raw.compatible_model_numbers || '').split(';').map((s) => s.trim()).filter(Boolean);
    const matchedVariantIds = [];
    const unknownModels = [];
    for (const mn of modelNums) {
      const found = variantByNum.get(mn.toLowerCase());
      if (found) matchedVariantIds.push(found.id);
      else unknownModels.push(mn);
    }
    if (unknownModels.length) rowErrors.push(`Unknown variant model number(s): ${unknownModels.join(', ')}`);

    seenSkus.add(sku.toLowerCase());
    const valid = rowErrors.length === 0;
    const hasEvidence = Boolean((raw.compatibility_evidence_note || '').trim());
    rows.push({
      rowNum: i + 1,
      valid,
      errors: rowErrors,
      autoPublish: valid && hasEvidence && unknownModels.length === 0,
      compatibilityStatus: enforceSupplierEvidenceStatus(hasEvidence ? 'supplier_declared' : 'unverified'),
      data: {
        merchantSku: sku,
        title,
        pillar: raw.pillar || 'accessories',
        subCategory: raw.sub_category || raw.pillar || 'Accessories',
        category: raw.sub_category || 'Accessories',
        mpn: raw.mpn || '',
        qualityGrade: raw.quality_grade || 'Compatible replacement',
        condition: raw.condition || 'New',
        totalStock,
        publishedQty,
        offlineReserved,
        moq,
        unitPrice,
        baseUnitPrice: unitPrice,
        gstRate: Number(raw.gst_rate || 18),
        matchedVariantIds,
        compatibilityEvidenceNote: raw.compatibility_evidence_note || '',
        warranty: raw.warranty || 'Confirm terms',
      },
    });
    if (!valid) errors.push(`Row ${i + 1} (${sku || 'no SKU'}): ${rowErrors.join('; ')}`);
  }

  const validCount = rows.filter((r) => r.valid).length;
  return {
    rows,
    errors,
    summary: { total: rows.length, valid: validCount, invalid: rows.length - validCount, duplicates },
  };
}
