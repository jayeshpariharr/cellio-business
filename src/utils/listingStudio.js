/**
 * Cellio Business — Complete Listing Studio Engine.
 * Mirrors cellio-backend/src/utils/listingStudio.js invariants:
 *  - NEW_PHONES: HQ-managed Master Catalogue (no free-form phone creation; HQ media)
 *  - REPICK: Master Catalogue + unique physical device + >=4 actual photos (submit/update/republish)
 *  - EXCLUSIVES: Master Catalogue + merchant offer details (HQ approval required)
 *  - ACCESSORIES: Merchant-managed product & SKU (non-IMEI quantity-based; >=4 photos for marketplace)
 */

export const STUDIO_STORAGE_KEY = 'cellio_listing_studio_v1';
export const STUDIO_DRAFT_KEY = 'cellio_listing_studio_draft_v1';

export const STUDIO_CATEGORIES = [
  {
    id: 'NEW_PHONES',
    label: 'New Phones',
    badge: 'HQ controlled',
    badgeTone: 'blue',
    desc: 'Map your shop stock to Cellio HQ’s official sealed smartphone catalogue. No duplicate base listings or images.',
  },
  {
    id: 'REPICK',
    label: 'RePick',
    badge: 'Unit-specific',
    badgeTone: 'green',
    desc: 'Pick a phone from the Master Catalogue, then create one unique device record with 4+ actual photos.',
  },
  {
    id: 'EXCLUSIVES',
    label: 'Exclusive',
    badge: 'HQ approval required',
    badgeTone: 'amber',
    desc: 'Anchor your exclusive offer or gift bundle to an existing Master Catalogue phone for HQ verification.',
  },
  {
    id: 'ACCESSORIES',
    label: 'Accessories',
    badge: 'Merchant managed',
    badgeTone: 'slate',
    desc: 'Create your own accessory products, SKUs, variants & quantity stock (no IMEI required).',
  },
];

export const STUDIO_STATUS_TABS = [
  'All',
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

export const IN_THE_BOX_OPTIONS = [
  'Phone handset',
  'Charging cable',
  'Adapter',
  'SIM ejector',
  'Documentation',
  'Original box',
  'Other included accessories',
];

export const REPICK_PHOTO_SLOTS = [
  'Front view',
  'Back view',
  'Left/right side view',
  'Close-up of condition / defects',
];

export const MASTER_SPEC_KEYS = ['Display', 'Processor', 'Camera', 'Battery', 'Network'];

export const MEDIA_LIMITS = {
  minPhotoWidth: 400,
  minPhotoHeight: 400,
  recommendedPhotoSize: 800,
  maxPhotoBytes: 2 * 1024 * 1024,
  maxVideoBytes: 25 * 1024 * 1024,
  maxVideoDurationSec: 60,
  allowedVideoTypes: ['video/mp4', 'video/webm', 'video/quicktime'],
};

export const MIN_REQUIRED_PHOTOS = 4;

export function countActiveActualPhotos(photos = []) {
  return (Array.isArray(photos) ? photos : []).filter(
    (p) =>
      p?.url &&
      p.mediaKind !== 'stock' &&
      p.mediaKind !== 'ai_generated' &&
      p.reviewStatus !== 'rejected' &&
      p.reviewStatus !== 'replacement_requested'
  ).length;
}

export function requiresFourPhotosForCategory(cat, listing = null) {
  if (cat === 'REPICK' || cat === 'ACCESSORIES') return true;
  if (cat === 'EXCLUSIVES') return listing?.isBundleOrDeviceSubmission !== false;
  return false;
}

export function categoryLabel(cat) {
  return STUDIO_CATEGORIES.find((c) => c.id === cat)?.label || cat;
}

export function normalizeStudioCategory(raw) {
  const s = String(raw || '').trim().toUpperCase();
  if (s.includes('NEW')) return 'NEW_PHONES';
  if (s.includes('REPICK') || s.includes('USED')) return 'REPICK';
  if (s.includes('EXCLUS')) return 'EXCLUSIVES';
  if (s.includes('ACCESS')) return 'ACCESSORIES';
  return 'NEW_PHONES';
}

export function buildMasterCatalogueFromState(state = {}) {
  const brandMap = Object.fromEntries((state.deviceBrands || []).map((b) => [b.id, b.name]));
  const models = state.deviceModels || [];
  const variants = state.deviceVariants || [];
  const products = state.products || [];

  const formatBrand = (brandId) =>
    brandMap[brandId] ||
    String(brandId || '')
      .replace(/^br-/, '')
      .replace(/^\w/, (c) => c.toUpperCase()) ||
    'Brand';

  const result = models
    .filter((m) => String(m.category || 'Smartphone').toLowerCase() === 'smartphone')
    .map((m) => {
      const brand = formatBrand(m.brandId);
      const matchProd = products.find(
        (p) =>
          String(p.brand || '').toLowerCase() === brand.toLowerCase() &&
          String(p.model || '').toLowerCase().includes(String(m.name || '').toLowerCase())
      );
      const officialMedia = matchProd?.img
        ? [{ id: `hq-${m.id}-1`, url: matchProd.img, label: 'Official Studio Front', source: 'hq_catalogue', isCover: true, sortOrder: 0 }]
        : [];
      const modelVars = variants.filter((v) => v.modelId === m.id);
      const builtVars = modelVars.length
        ? modelVars.map((v, idx) => ({
            id: v.id,
            ram: v.ram || '8GB',
            storage: v.storage || '128GB',
            color: v.color || 'Black',
            officialSku: v.modelNumber || `${brand.slice(0, 3).toUpperCase()}-${m.id.toUpperCase()}-V${idx + 1}`,
          }))
        : [
            { id: `${m.id}-128-blk`, ram: '8GB', storage: '128GB', color: 'Black', officialSku: `${brand.slice(0, 3).toUpperCase()}-${m.id.toUpperCase()}-128B` },
            { id: `${m.id}-256-blu`, ram: '8GB', storage: '256GB', color: 'Blue', officialSku: `${brand.slice(0, 3).toUpperCase()}-${m.id.toUpperCase()}-256BL` },
          ];
      return {
        id: m.id,
        brand,
        modelName: m.name,
        officialTitle: `${brand} ${m.name}`,
        managedBy: 'cellio_hq',
        specsCard: {
          Display: '6.5" Super OLED · 120Hz',
          Processor: '5G Flagship Chipset',
          Camera: '50MP Main + Ultra-Wide',
          Battery: '5000 mAh Fast Charge',
          Network: '5G Dual SIM',
        },
        inTheBox: ['Handset', 'Charging cable', 'SIM ejector', 'Original box', 'Documentation'],
        officialMedia,
        warrantySummary: '1 Year Official Brand Warranty',
        variants: builtVars,
      };
    });

  // Also ensure active smartphone products in merchant state (e.g. iPhone 16) exist in the HQ catalogue selector
  for (const p of products) {
    if (!/smartphone|phone|mobile/i.test(String(p.category || ''))) continue;
    const exists = result.some(
      (r) =>
        r.brand.toLowerCase() === String(p.brand || '').toLowerCase() &&
        r.modelName.toLowerCase() === String(p.model || '').toLowerCase()
    );
    if (!exists) {
      const mId = `mc-${p.id}`;
      const builtVars = (p.variants || []).map((v) => ({
        id: v.id,
        ram: v.specs?.ram || '8GB',
        storage: v.specs?.storage || '128GB',
        color: v.specs?.color || 'Black',
        officialSku: v.sku || `${mId.toUpperCase()}-${v.id.toUpperCase()}`,
      }));
      result.unshift({
        id: mId,
        brand: p.brand,
        modelName: p.model,
        officialTitle: `${p.brand} ${p.model}`,
        managedBy: 'cellio_hq',
        specsCard: {
          Display: p.specs?.display || '6.1"–6.7" OLED 120Hz',
          Processor: p.specs?.processor || 'Flagship 5G SoC',
          Camera: p.specs?.camera || 'Dual / Triple Pro Camera',
          Battery: p.specs?.battery || 'All-day battery',
          Network: '5G Dual SIM',
        },
        inTheBox: ['Handset', 'Charging cable', 'SIM ejector', 'Original box', 'Documentation'],
        officialMedia: p.img
          ? [{ id: `hq-${mId}-1`, url: p.img, label: 'Official Studio Image', source: 'hq_catalogue', isCover: true, sortOrder: 0 }]
          : [],
        warrantySummary: p.warranty || '1 Year Official Brand Warranty',
        variants: builtVars.length
          ? builtVars
          : [{ id: `${mId}-v1`, ram: '8GB', storage: '128GB', color: 'Black', officialSku: `${mId.toUpperCase()}-V1` }],
      });
    }
  }

  return result;
}

export function seedStudioListingsFromState(state = {}, masterCatalogue = []) {
  const now = new Date().toISOString().slice(0, 10);
  const branchId = state.branches?.[0]?.id || 'b1';
  const rows = [];
  let seq = 101;

  for (const p of state.products || []) {
    const isAcc = /accessory|audio|charger|cable|case|guard/i.test(String(p.category || '')) || p.serialized === false;
    const isPhone = /smartphone|phone|mobile/i.test(String(p.category || ''));
    if (!isAcc && !isPhone) continue;
    const v = p.variants?.[0] || {};
    const avail = isAcc
      ? Object.values(v.qtyByBranch || {}).reduce((s, n) => s + Number(n || 0), 0)
      : (v.units || []).filter((u) => u.status === 'Available').length;
    if (isPhone) {
      const master = masterCatalogue.find(
        (m) =>
          m.brand.toLowerCase() === String(p.brand || '').toLowerCase() &&
          (m.modelName.toLowerCase() === String(p.model || '').toLowerCase() || m.id === `mc-${p.id}`)
      );
      const mVar = master?.variants?.find((mv) => mv.id === v.id) || master?.variants?.[0];
      rows.push({
        id: `slst-seed-${p.id}`,
        listingRef: `CL-NEW-${seq++}`,
        category: 'NEW_PHONES',
        masterProductId: master?.id || '',
        masterVariantId: mVar?.id || '',
        brand: p.brand,
        modelName: p.model,
        productName: `${p.brand} ${p.model}`,
        ram: mVar?.ram || v.specs?.ram || '8GB',
        storage: mVar?.storage || v.specs?.storage || '128GB',
        color: mVar?.color || v.specs?.color || 'Black',
        skuCode: v.sku || mVar?.officialSku || '',
        branchId: v.units?.[0]?.branchId || branchId,
        availableQty: avail,
        purchaseCost: Number(v.purchasePrice || 0),
        sellingPrice: Number(v.sellingPrice || 0),
        wholesalePrice: Number(v.wholesalePrice || 0),
        photos: master?.officialMedia || [],
        videoClip: null,
        specsCard: master?.specsCard || {},
        inTheBox: master?.inTheBox || ['Handset', 'Charging cable', 'SIM ejector', 'Original box', 'Documentation'],
        warrantySummary: p.warranty || '1 Year Brand Manufacturer Warranty',
        policySummary: 'Cellio Standard Platform Policy (Non-overridable)',
        description: `Sealed brand-new ${p.brand} ${p.model} mapped to Cellio HQ Master Catalogue.`,
        status: v.published ? (avail > 0 ? 'Published' : 'Sold Out') : 'Draft',
        submittedAt: v.published ? '2026-12-28' : '',
        updatedAt: now,
        lastReviewReason: v.published ? 'Verified HQ catalogue mapping' : '',
        history: [{ at: now, from: null, to: v.published ? 'Published' : 'Draft', actor: 'Seed', reason: 'Synced from store inventory' }],
      });
    } else {
      const photos = p.img
        ? [1, 2, 3, 4].map((i) => ({ id: `acc-${p.id}-${i}`, url: p.img, sha256Hash: `seed-${p.id}-${i}`, isCover: i === 1, sortOrder: i - 1 }))
        : [];
      rows.push({
        id: `slst-seed-${p.id}`,
        listingRef: `CL-ACC-${seq++}`,
        category: 'ACCESSORIES',
        masterProductId: null,
        masterVariantId: null,
        brand: p.brand,
        modelName: p.model,
        productName: `${p.brand} ${p.model}`,
        accessoryCategory: p.category || 'Accessories',
        compatibility: v.specs?.compatibility || 'Universal',
        ram: '',
        storage: '',
        color: v.specs?.color || 'Standard',
        skuCode: v.sku || `ACC-${p.id.toUpperCase()}`,
        barcode: v.barcode || '',
        branchId: Object.keys(v.qtyByBranch || {})[0] || branchId,
        availableQty: avail,
        purchaseCost: Number(v.purchasePrice || 0),
        sellingPrice: Number(v.sellingPrice || 0),
        wholesalePrice: Number(v.wholesalePrice || 0),
        photos,
        videoClip: null,
        specsCard: { Compatibility: v.specs?.compatibility || 'Universal', Category: p.category || 'Accessories', Tracking: 'Quantity (Non-IMEI)' },
        inTheBox: ['Additional accessories', 'Documentation'],
        warrantySummary: p.warranty || '6 Months Warranty',
        policySummary: '7-Day Defective Replacement (Cellio Standard)',
        description: `${p.brand} ${p.model} accessory listing with quantity-based inventory.`,
        status: v.published ? (avail > 0 ? 'Published' : 'Sold Out') : 'Draft',
        submittedAt: v.published ? '2026-12-29' : '',
        updatedAt: now,
        lastReviewReason: '',
        history: [{ at: now, from: null, to: v.published ? 'Published' : 'Draft', actor: 'Seed', reason: 'Synced from accessories inventory' }],
      });
    }
  }

  for (const r of state.repickDevices || []) {
    const devCode = r.deviceId || r.id;
    const master = masterCatalogue.find((m) => String(r.model || '').toLowerCase().includes(m.modelName.toLowerCase()));
    const mVar = master?.variants?.find((v) => String(v.storage).toLowerCase() === String(r.storage || '').toLowerCase()) || master?.variants?.[0];
    const sold = String(r.status || '').toLowerCase() === 'sold';
    const baseImg = r.img || master?.officialMedia?.[0]?.url || '';
    const photos = baseImg
      ? [
          { id: `rp-${devCode}-1`, url: baseImg, sha256Hash: `rp-${devCode}-1`, isCover: true, sortOrder: 0, label: 'Front' },
          { id: `rp-${devCode}-2`, url: baseImg, sha256Hash: `rp-${devCode}-2`, isCover: false, sortOrder: 1, label: 'Back' },
          { id: `rp-${devCode}-3`, url: baseImg, sha256Hash: `rp-${devCode}-3`, isCover: false, sortOrder: 2, label: 'Side' },
          { id: `rp-${devCode}-4`, url: baseImg, sha256Hash: `rp-${devCode}-4`, isCover: false, sortOrder: 3, label: 'Close-up' },
        ]
      : [];
    rows.push({
      id: `slst-rp-${devCode}`,
      listingRef: `CL-REP-${seq++}`,
      category: 'REPICK',
      masterProductId: master?.id || '',
      masterVariantId: mVar?.id || '',
      deviceCode: devCode,
      brand: r.brand,
      modelName: r.model,
      productName: `${r.brand} ${r.model}`,
      ram: mVar?.ram || '',
      storage: r.storage || mVar?.storage || '',
      color: r.color || mVar?.color || '',
      skuCode: devCode,
      imei1Internal: r.imei || '',
      imei2Internal: r.imei2 || '',
      batteryHealthPct: parseInt(String(r.batteryHealth || r.battery || '88'), 10) || 88,
      conditionGrade: r.grade || r.condition || 'Excellent',
      screenCondition: r.screenCondition || 'Clean · minor micro-marks',
      bodyCondition: r.bodyCondition || 'Light frame wear',
      defectsNotes: r.defects || 'None disclosed beyond grade.',
      repairHistoryNotes: r.repairHistory || 'No board repair reported',
      boxAvailable: Boolean(r.boxAvailable),
      branchId: r.branchId || branchId,
      availableQty: sold ? 0 : 1,
      purchaseCost: Number(r.purchaseCost || r.cost || 0),
      sellingPrice: Number(r.sellingPrice || r.askPrice || 0),
      wholesalePrice: 0,
      photos,
      videoClip: null,
      specsCard: {
        ...(master?.specsCard || {}),
        'Condition Grade': r.grade || r.condition || 'Excellent',
        'Battery Health': `${parseInt(String(r.batteryHealth || r.battery || '88'), 10) || 88}%`,
      },
      inTheBox: ['Handset', 'Charging cable', ...(r.boxAvailable ? ['Original box'] : [])],
      warrantySummary: r.warranty || '3 Months Seller Testing Warranty',
      policySummary: '3-Day Functional Inspection Policy (Cellio Standard)',
      description: `Individual inspected RePick unit (${devCode}). Real device photos required.`,
      status: sold ? 'Sold Out' : (r.published ? 'Published' : 'Draft'),
      submittedAt: r.published ? '2026-12-30' : '',
      updatedAt: now,
      lastReviewReason: '',
      history: [{ at: now, from: null, to: sold ? 'Sold Out' : 'Draft', actor: 'Seed', reason: 'Individual RePick unit record' }],
    });
  }

  return rows;
}

export function validateStudioStep(step, form, masterCatalogue = [], existingListing = null) {
  const cat = form.category || 'NEW_PHONES';
  if (step === 1) {
    if (!['NEW_PHONES', 'REPICK', 'EXCLUSIVES', 'ACCESSORIES'].includes(cat)) {
      return { ok: false, error: 'Choose one of the 4 Cellio listing categories.' };
    }
    return { ok: true };
  }
  if (step === 2) {
    if (cat !== 'ACCESSORIES') {
      if (!form.masterProductId) return { ok: false, error: `Select an approved ${categoryLabel(cat)} product from the Cellio HQ Master Catalogue.` };
      if (!form.masterVariantId) return { ok: false, error: 'Select RAM / Storage / Colour variant from the Master Catalogue.' };
      const exists = masterCatalogue.some((p) => p.id === form.masterProductId);
      if (!exists) return { ok: false, error: 'Free-form phone listings are blocked. Choose a valid HQ catalogue entry.' };
    } else {
      if (!String(form.productName || '').trim()) return { ok: false, error: 'Accessory product name is required.' };
      if (!String(form.skuCode || '').trim()) return { ok: false, error: 'Accessory SKU code is required.' };
    }
    return { ok: true };
  }
  if (step === 3) {
    if (!form.branchId) return { ok: false, error: 'Select a branch to map inventory.' };
    if (cat !== 'REPICK' && (form.availableQty === '' || Number(form.availableQty) < 0)) {
      return { ok: false, error: 'Available quantity must be 0 or higher.' };
    }
    return { ok: true };
  }
  if (step === 4 && cat === 'REPICK') {
    const bat = Number(form.batteryHealthPct);
    if (!form.conditionGrade) return { ok: false, error: 'Select condition grade for this RePick device.' };
    if (!Number.isFinite(bat) || bat < 1 || bat > 100) return { ok: false, error: 'Enter battery health between 1% and 100%.' };
    return { ok: true };
  }
  if (step === 5) {
    if (form.uploadsInProgress) {
      return { ok: false, error: 'Please wait for all photo and video uploads to finish before proceeding.' };
    }
    const validCount = countActiveActualPhotos(form.photos);
    const enforcePhotos = Boolean(form._strictSubmit) || ['Submitted', 'Under Review', 'Approved', 'Published'].includes(existingListing?.status);
    if (requiresFourPhotosForCategory(cat, form) && enforcePhotos && validCount < MIN_REQUIRED_PHOTOS) {
      return {
        ok: false,
        error: `Minimum ${MIN_REQUIRED_PHOTOS} actual photos mandatory for ${categoryLabel(cat)} (${validCount}/${MIN_REQUIRED_PHOTOS} Photos Uploaded). Video clip does not count.`,
      };
    }
    return { ok: true };
  }
  if (step === 6) {
    if (!form.sellingPrice || Number(form.sellingPrice) <= 0) {
      return { ok: false, error: 'Selling price must be greater than ₹0.' };
    }
    return { ok: true };
  }
  return { ok: true };
}

export function validateForHqSubmission(form, masterCatalogue = [], existingListing = null) {
  const strict = { ...form, _strictSubmit: true };
  for (const st of [1, 2, 3, 4, 5, 6]) {
    const res = validateStudioStep(st, strict, masterCatalogue, existingListing);
    if (!res.ok) return { ...res, step: st };
  }
  return { ok: true };
}

export function requiresHqReReviewClient(existing, next) {
  if (!existing || !['Approved', 'Published'].includes(existing.status)) return false;
  if (next.masterProductId && next.masterProductId !== existing.masterProductId) return true;
  if (next.masterVariantId && next.masterVariantId !== existing.masterVariantId) return true;
  if (existing.category === 'REPICK') {
    if (next.conditionGrade && next.conditionGrade !== existing.conditionGrade) return true;
    if (next.defectsNotes !== undefined && next.defectsNotes !== existing.defectsNotes) return true;
  }
  const oldPhotos = (existing.photos || []).map((p) => p.url).join('|');
  const newPhotos = (next.photos || []).map((p) => p.url).join('|');
  if (existing.category !== 'NEW_PHONES' && oldPhotos !== newPhotos) return true;
  if ((existing.videoClip?.url || '') !== (next.videoClip?.url || '')) return true;
  if (existing.category === 'EXCLUSIVES' && JSON.stringify(existing.offerDetails || {}) !== JSON.stringify(next.offerDetails || {})) return true;
  return false;
}

/**
 * Strict Seller-Anonymous Customer Preview Projection.
 * Strips ALL shop/merchant identity, address, locality, distance, phone, IDs, costs, wholesale & IMEI.
 */
export function projectCustomerPreview(listing, masterCatalogue = []) {
  const master = masterCatalogue.find((m) => m.id === listing.masterProductId);
  const photos = listing.category === 'NEW_PHONES'
    ? (master?.officialMedia || listing.photos || [])
    : (listing.photos || []).length
      ? listing.photos
      : (master?.officialMedia || []);
  return {
    title: listing.category === 'ACCESSORIES'
      ? (listing.productName || `${listing.brand || ''} ${listing.modelName || ''}`.trim())
      : (master?.officialTitle || listing.productName || `${listing.brand || ''} ${listing.modelName || ''}`.trim()),
    category: categoryLabel(listing.category),
    brand: master?.brand || listing.brand || '',
    variantLabel: listing.category === 'ACCESSORIES'
      ? [listing.color, listing.compatibility].filter(Boolean).join(' · ')
      : [listing.ram, listing.storage, listing.color].filter(Boolean).join(' · '),
    condition: listing.category === 'REPICK' ? (listing.conditionGrade || 'Pre-owned') : 'Brand New · Sealed',
    batteryHealthPct: listing.category === 'REPICK' ? listing.batteryHealthPct : null,
    defectsNotes: listing.category === 'REPICK' ? listing.defectsNotes : '',
    offerDetails: listing.category === 'EXCLUSIVES' ? (listing.offerDetails || {}) : null,
    sellingPrice: Number(listing.sellingPrice || 0),
    inStock: Number(listing.availableQty || 0) > 0 && listing.status !== 'Sold Out',
    photos: photos.filter((p) => p?.url && p.reviewStatus !== 'rejected' && p.reviewStatus !== 'replacement_requested'),
    videoClip: listing.videoClip && listing.videoClip.reviewStatus !== 'rejected' && listing.videoClip.reviewStatus !== 'replacement_requested'
      ? listing.videoClip
      : null,
    specsCard: listing.category === 'ACCESSORIES' ? (listing.specsCard || {}) : { ...(master?.specsCard || {}), ...(listing.supplementalSpecs || {}) },
    inTheBox: listing.inTheBox || [],
    otherBoxNote: listing.otherBoxNote || '',
    warrantySummary: listing.warrantySummary || master?.warrantySummary || 'Standard Warranty',
    deliveryText: 'Doorstep OTP Delivery · 2–4 hrs in serviceable zones',
    sellerLabel: 'Cellio Verified',
  };
}

export function filterAndSortStudioListings(listings = [], filters = {}) {
  const {
    category = 'All',
    status = 'All',
    brand = 'All',
    model = 'All',
    color = 'All',
    storage = 'All',
    branchId = 'All',
    stock = 'All',
    dateFrom = '',
    search = '',
    sort = 'updated_desc',
  } = filters;
  const q = String(search || '').trim().toLowerCase();

  const out = listings.filter((item) => {
    if (category !== 'All' && item.category !== category) return false;
    if (status !== 'All' && item.status !== status) return false;
    if (brand !== 'All' && item.brand !== brand) return false;
    if (model !== 'All' && item.modelName !== model) return false;
    if (color !== 'All' && item.color !== color) return false;
    if (storage !== 'All' && item.storage !== storage) return false;
    if (branchId !== 'All' && item.branchId !== branchId) return false;
    if (stock === 'in_stock' && Number(item.availableQty || 0) <= 0) return false;
    if (stock === 'low_stock' && !(Number(item.availableQty || 0) > 0 && Number(item.availableQty || 0) <= 2)) return false;
    if (stock === 'out_of_stock' && Number(item.availableQty || 0) > 0) return false;
    if (dateFrom && String(item.updatedAt || '') < dateFrom) return false;
    if (q) {
      // Search excludes sensitive IMEI numbers from public-facing search
      const hay = [item.productName, item.brand, item.modelName, item.skuCode, item.listingRef, item.deviceCode].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  out.sort((a, b) => {
    if (sort === 'price_asc') return Number(a.sellingPrice || 0) - Number(b.sellingPrice || 0);
    if (sort === 'price_desc') return Number(b.sellingPrice || 0) - Number(a.sellingPrice || 0);
    if (sort === 'stock_desc') return Number(b.availableQty || 0) - Number(a.availableQty || 0);
    if (sort === 'name_asc') return String(a.productName || '').localeCompare(String(b.productName || ''));
    return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
  });
  return out;
}
