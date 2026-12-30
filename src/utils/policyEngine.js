/**
 * Cellio Business — Policy, Warranty, Barcode Fetch & Immutable Snapshot Engine
 *
 * Principles:
 * - Zero fabricated device specs or external IMEI databases.
 * - Full IMEI is strictly private — always masked in public/customer views.
 * - Policies are strictly validated by category (never blindly copied across categories).
 * - Invoices store immutable deep-cloned policy snapshots that survive future edits.
 */

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const POLICY_TYPES = [
  { id: 'manufacturer_warranty', label: 'Manufacturer Warranty', shortLabel: 'Brand Warranty', owner: 'Manufacturer' },
  { id: 'seller_warranty', label: 'Seller Warranty', shortLabel: 'Seller Warranty', owner: 'Merchant' },
  { id: 'return_policy', label: 'Return Policy', shortLabel: 'Returns', owner: 'Merchant' },
  { id: 'replacement_policy', label: 'Replacement Policy', shortLabel: 'Replacement', owner: 'Merchant' },
  { id: 'exchange_policy', label: 'Exchange Policy', shortLabel: 'Exchange', owner: 'Merchant' },
  { id: 'refund_policy', label: 'Refund Policy', shortLabel: 'Refunds', owner: 'Merchant' },
  { id: 'repair_warranty', label: 'Repair Warranty', shortLabel: 'Repair Warranty', owner: 'Technician' },
  { id: 'delivery_policy', label: 'Delivery Policy', shortLabel: 'Delivery', owner: 'Merchant / Platform' },
];

export const POLICY_CATEGORIES = [
  'Smartphone',
  'Used Phone',
  'Laptop',
  'Tablet',
  'Smartwatch',
  'Accessories',
  'Spare Part',
  'Repair Service',
];

export const DEFAULT_POLICY_TEMPLATES = [
  {
    id: 'POL-MFR-NEW-12',
    type: 'manufacturer_warranty',
    name: 'Brand Warranty — 12 Months (New Devices)',
    brand: 'All Authorized Brands',
    categories: ['Smartphone', 'Laptop', 'Tablet', 'Smartwatch'],
    durationMonths: 12,
    partsMonths: 12,
    labourMonths: 12,
    provider: 'Authorized Brand Service Center',
    windowDays: 0,
    covered: 'Manufacturing defects in hardware as per brand booklet.',
    excluded: 'Physical damage, liquid ingress, screen cracks, unauthorized repair.',
    claimProcess: 'Visit nearest authorized brand service center with original tax invoice.',
    serviceLocation: 'Brand Service Center',
    packagingReq: 'Original box & invoice recommended for claims.',
    refundMethod: '',
    processingDays: 0,
    nonReturnable: '',
    valuationNotes: '',
    handoverNotes: '',
    terms: 'Standard manufacturer warranty governed strictly by brand terms & conditions. Proof of purchase (tax invoice with IMEI/serial) is required.',
    active: true,
    version: 1,
    effectiveDate: '2026-01-01',
  },
  {
    id: 'POL-SLR-REPICK-3',
    type: 'seller_warranty',
    name: 'Seller Testing Warranty — 3 Months (RePick Used)',
    brand: 'All Brands',
    categories: ['Used Phone'],
    durationMonths: 3,
    partsMonths: 3,
    labourMonths: 3,
    provider: 'Selling Merchant (Counter Support)',
    windowDays: 0,
    covered: 'Functional defects not disclosed in inspection report (motherboard, speaker, mic, charging port).',
    excluded: 'Battery wear below stated health, physical/water damage, disclosed cosmetic marks.',
    claimProcess: 'Bring device & Cellio invoice to the selling shop counter.',
    serviceLocation: 'Selling Shop Counter',
    packagingReq: 'Original invoice & IMEI verification required.',
    refundMethod: '',
    processingDays: 0,
    nonReturnable: '',
    valuationNotes: '',
    handoverNotes: '',
    terms: 'Seller-backed testing warranty for previously owned RePick devices. Disclosed defects and battery wear are excluded.',
    active: true,
    version: 1,
    effectiveDate: '2026-01-01',
  },
  {
    id: 'POL-RET-NEW-7',
    type: 'return_policy',
    name: '7-Day Sealed / Defective Return (New Electronics)',
    brand: 'All',
    categories: ['Smartphone', 'Laptop', 'Tablet', 'Smartwatch'],
    durationMonths: 0,
    partsMonths: 0,
    labourMonths: 0,
    provider: 'Selling Merchant',
    windowDays: 7,
    covered: 'Sealed unopened boxes or verified dead-on-arrival (DOA) units.',
    excluded: 'Activated devices without DOA slip, missing accessories, physical damage.',
    claimProcess: 'Contact shop within 7 days of invoice date with box & invoice.',
    serviceLocation: 'Selling Shop Counter',
    packagingReq: 'Original seal/box, charger, manuals & invoice required.',
    refundMethod: '',
    processingDays: 0,
    nonReturnable: 'Activated software licenses, ear-hygiene products once unsealed, physical damage.',
    valuationNotes: '',
    handoverNotes: '',
    terms: 'Return allowed within 7 days only for unopened sealed units or verified brand DOA defects with complete packaging.',
    active: true,
    version: 1,
    effectiveDate: '2026-01-01',
  },
  {
    id: 'POL-REP-USED-3',
    type: 'replacement_policy',
    name: '3-Day Counter Replacement (RePick Used)',
    brand: 'All',
    categories: ['Used Phone'],
    durationMonths: 0,
    partsMonths: 0,
    labourMonths: 0,
    provider: 'Selling Merchant',
    windowDays: 3,
    covered: 'Major undisclosed functional failure within 72 hours of purchase.',
    excluded: 'Change of mind after inspection, disclosed scratches/dents, water or drop damage.',
    claimProcess: 'Counter re-inspection within 3 days of invoice date.',
    serviceLocation: 'Selling Shop Counter',
    packagingReq: 'Device in purchase condition + invoice.',
    refundMethod: '',
    processingDays: 0,
    nonReturnable: 'Cosmetic wear already disclosed before payment.',
    valuationNotes: '',
    handoverNotes: '',
    terms: '3-day replacement against equivalent stock if an undisclosed functional fault appears during initial use.',
    active: true,
    version: 1,
    effectiveDate: '2026-01-01',
  },
  {
    id: 'POL-RET-ACC-7',
    type: 'return_policy',
    name: '7-Day Accessories Replacement / Return',
    brand: 'All',
    categories: ['Accessories'],
    durationMonths: 0,
    partsMonths: 0,
    labourMonths: 0,
    provider: 'Selling Merchant',
    windowDays: 7,
    covered: 'Manufacturing defects in chargers, cables, adapters & unopened cases.',
    excluded: 'Applied tempered glass, cut cables, burnt adapters from voltage surge.',
    claimProcess: 'Present defective item & invoice at shop counter.',
    serviceLocation: 'Selling Shop Counter',
    packagingReq: 'Original retail packaging where applicable.',
    refundMethod: '',
    processingDays: 0,
    nonReturnable: 'Applied screen protectors / tempered glass.',
    valuationNotes: '',
    handoverNotes: '',
    terms: 'Defective accessories eligible for 7-day replacement/return with original invoice.',
    active: true,
    version: 1,
    effectiveDate: '2026-01-01',
  },
  {
    id: 'POL-EXC-STD',
    type: 'exchange_policy',
    name: 'Standard Device Exchange Valuation Policy',
    brand: 'All',
    categories: ['Smartphone', 'Used Phone', 'Laptop', 'Tablet'],
    durationMonths: 0,
    partsMonths: 0,
    labourMonths: 0,
    provider: 'Selling Merchant',
    windowDays: 0,
    covered: 'Working devices with valid ownership declaration & ID check.',
    excluded: 'Locked/iCloud-locked/blacklisted or stolen devices.',
    claimProcess: 'Physical counter diagnosis prior to finalizing exchange credit.',
    serviceLocation: 'Selling Shop Counter',
    packagingReq: 'Box/charger improves valuation; deductions apply if missing.',
    refundMethod: '',
    processingDays: 0,
    nonReturnable: '',
    valuationNotes: 'Final quote depends on live screen, battery, camera, frame & accessory check.',
    handoverNotes: '',
    terms: 'Exchange credit applies after physical inspection and ownership declaration.',
    active: true,
    version: 1,
    effectiveDate: '2026-01-01',
  },
  {
    id: 'POL-REF-STD',
    type: 'refund_policy',
    name: 'Standard Refund & Cancellation Policy',
    brand: 'All',
    categories: ['Smartphone', 'Used Phone', 'Laptop', 'Tablet', 'Smartwatch', 'Accessories', 'Spare Part'],
    durationMonths: 0,
    partsMonths: 0,
    labourMonths: 0,
    provider: 'Selling Merchant',
    windowDays: 7,
    covered: 'Cancelled pre-dispatch orders & approved returns.',
    excluded: 'Non-returnable or physically damaged items.',
    claimProcess: 'Submit invoice reference at counter or order support.',
    serviceLocation: 'Original Payment Channel',
    packagingReq: '',
    refundMethod: 'Original payment method (UPI / Bank / Cash)',
    processingDays: 5,
    nonReturnable: '',
    valuationNotes: '',
    handoverNotes: '',
    terms: 'Approved refunds are credited to the original payment method within 3–5 business days.',
    active: true,
    version: 1,
    effectiveDate: '2026-01-01',
  },
  {
    id: 'POL-RPR-90D',
    type: 'repair_warranty',
    name: 'Repair Warranty — 90 Days Parts / 30 Days Labour',
    brand: 'All',
    categories: ['Repair Service', 'Spare Part'],
    durationMonths: 3,
    partsMonths: 3,
    labourMonths: 1,
    provider: 'Repair Workshop',
    windowDays: 90,
    covered: 'Replaced spare part defect (90 days) & workmanship/labour (30 days).',
    excluded: 'Subsequent drop, crack, liquid ingress, unrelated faults or third-party tampering.',
    claimProcess: 'Present repair invoice/job ID at workshop.',
    serviceLocation: 'Repair Workshop',
    packagingReq: '',
    refundMethod: '',
    processingDays: 0,
    nonReturnable: '',
    valuationNotes: '',
    handoverNotes: '',
    terms: 'Separate parts (90 days) and labour (30 days) warranty applies strictly to the repaired issue.',
    active: true,
    version: 1,
    effectiveDate: '2026-01-01',
  },
  {
    id: 'POL-DEL-STD',
    type: 'delivery_policy',
    name: 'Local Delivery & Handover Policy',
    brand: 'All',
    categories: ['Smartphone', 'Used Phone', 'Laptop', 'Tablet', 'Smartwatch', 'Accessories'],
    durationMonths: 0,
    partsMonths: 0,
    labourMonths: 0,
    provider: 'Selling Merchant / Delivery Partner',
    windowDays: 2,
    covered: 'Open-box inspection option where offered & OTP handover confirmation.',
    excluded: 'Unreported transit damage claimed after 48 hours of confirmed delivery.',
    claimProcess: 'Report transit damage with unboxing photos within 48 hours.',
    serviceLocation: 'Doorstep / Store Pickup',
    packagingReq: '',
    refundMethod: '',
    processingDays: 0,
    nonReturnable: '',
    valuationNotes: '',
    handoverNotes: 'Verify seal/device condition & IMEI label at handover before signing OTP.',
    terms: 'Transit damage must be reported within 48 hours with unboxing evidence. Failed deliveries reschedule once.',
    active: true,
    version: 1,
    effectiveDate: '2026-01-01',
  },
];

/**
 * Generates an internal Cellio barcode identifier (distinct from retail box EAN/UPC!).
 */
export function generateInternalBarcode(brand = '', model = '', sku = '') {
  const b = String(brand || 'GEN').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 3) || 'GEN';
  const m = String(model || 'ITM').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 4) || 'ITM';
  const s = String(sku || Date.now().toString(36)).replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(-5);
  return `CEL-${b}-${m}-${s}`;
}

/**
 * Strictly masks IMEI/Serial for customer-facing & public marketplace views.
 */
export function maskImei(imei) {
  const clean = String(imei || '').trim();
  if (!clean) return '';
  if (clean.length <= 4) return '••••';
  return `${'•'.repeat(Math.max(4, clean.length - 4))}${clean.slice(-4)}`;
}

/**
 * Computes exact warranty start & expiry dates (YYYY-MM-DD).
 */
export function computeWarrantyDates(purchaseDate, durationMonths = 0) {
  const start = purchaseDate && /^\d{4}-\d{2}-\d{2}/.test(purchaseDate)
    ? purchaseDate.slice(0, 10)
    : new Date().toISOString().slice(0, 10);
  const months = Math.max(0, Number(durationMonths) || 0);
  if (months === 0) return { startDate: start, expiryDate: '' };
  const d = new Date(`${start}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  d.setUTCDate(d.getUTCDate() - 1);
  return { startDate: start, expiryDate: d.toISOString().slice(0, 10) };
}

/**
 * Strict category guard: prevents copying a policy onto an incompatible category accidentally.
 */
export function validatePolicyAssignment(policy, targetCategory) {
  if (!policy || !policy.active) {
    return { allowed: false, reason: 'Policy is inactive or missing.' };
  }
  if (!Array.isArray(policy.categories) || policy.categories.length === 0) {
    return { allowed: false, reason: 'Policy has no assigned categories.' };
  }
  if (!policy.categories.includes(targetCategory)) {
    return {
      allowed: false,
      reason: `Policy "${policy.name}" applies to [${policy.categories.join(', ')}], not "${targetCategory}".`,
    };
  }
  return { allowed: true, reason: '' };
}

/**
 * Searches existing merchant inventory + Cellio Master Catalogue ONLY.
 * Never fabricates specs or claims external IMEI database lookups.
 */
export function lookupCatalogueByBarcodeOrQuery(query, products = [], deviceModels = [], deviceVariants = []) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return { found: false, source: 'none', matches: [] };

  const matches = [];

  // 1) Merchant's own inventory products (exact box barcode / internal barcode / SKU match first)
  products.forEach((p) => {
    (p.variants || []).forEach((v) => {
      const exactBarcode = v.barcode?.toLowerCase() === q || v.internalBarcode?.toLowerCase() === q;
      const exactSku = v.sku?.toLowerCase() === q;
      const textHit = `${p.brand} ${p.model} ${v.label}`.toLowerCase().includes(q);
      if (exactBarcode || exactSku || (q.length >= 3 && textHit)) {
        matches.push({
          source: 'merchant_inventory',
          exact: exactBarcode || exactSku,
          productId: p.id,
          variantId: v.id,
          brand: p.brand,
          model: p.model,
          category: p.category,
          variantLabel: v.label,
          ram: v.specs?.ram || '',
          storage: v.specs?.storage || '',
          color: v.specs?.color || '',
          hsn: p.hsn || '8517',
          taxRate: Number(p.taxRate ?? 18),
          sku: v.sku || '',
          barcode: v.barcode || '',
          internalBarcode: v.internalBarcode || '',
          sellingPrice: Number(v.sellingPrice) || 0,
          mrp: Number(v.mrp) || 0,
          purchasePrice: Number(v.purchasePrice) || 0,
          warranty: p.warranty || '',
          assignedPolicyIds: p.assignedPolicyIds || [],
          specs: v.specs || {},
        });
      }
    });
  });

  // 2) Cellio Master Catalogue (device models & variants)
  deviceVariants.forEach((dv) => {
    const model = deviceModels.find((m) => m.id === dv.modelId);
    if (!model) return;
    const hay = `${dv.modelNumber || ''} ${dv.barcode || ''} ${model.name || ''} ${(model.aliases || []).join(' ')}`.toLowerCase();
    const exact = (dv.modelNumber || '').toLowerCase() === q || (dv.barcode || '').toLowerCase() === q;
    if (exact || (q.length >= 3 && hay.includes(q))) {
      const brandGuess = (model.brandId || '').replace(/^br-/, '').replace(/^\w/, (c) => c.toUpperCase());
      matches.push({
        source: 'master_catalogue',
        exact,
        brand: brandGuess,
        model: model.name,
        category: model.category || 'Smartphone',
        variantLabel: dv.label || dv.modelNumber || 'Standard',
        ram: dv.ram || '',
        storage: dv.storage || '',
        color: dv.color || '',
        hsn: model.category === 'Laptop' ? '8471' : '8517',
        taxRate: 18,
        barcode: dv.barcode || '',
        specs: { modelNumber: dv.modelNumber || '', region: dv.region || '' },
      });
    }
  });

  matches.sort((a, b) => Number(b.exact) - Number(a.exact));
  return {
    found: matches.length > 0,
    source: matches[0]?.source || 'none',
    matches: matches.slice(0, 8),
  };
}

/**
 * Resolves active applicable policies for a specific product (device-level override or category match).
 */
export function resolvePoliciesForDevice(product = {}, policies = DEFAULT_POLICY_TEMPLATES) {
  const category = product.category || 'Smartphone';
  const activePolicies = (policies || []).filter((p) => p.active);

  if (Array.isArray(product.assignedPolicyIds) && product.assignedPolicyIds.length > 0) {
    const picked = product.assignedPolicyIds
      .map((id) => activePolicies.find((p) => p.id === id))
      .filter((p) => p && validatePolicyAssignment(p, category).allowed);
    if (picked.length > 0) return picked;
  }

  return activePolicies.filter((p) => validatePolicyAssignment(p, category).allowed);
}

/**
 * Strips ALL private/internal fields (full IMEI, purchase cost, margins, supplier ID)
 * before displaying a product on Cellio Shop / public marketplace preview!
 */
export function sanitizePublicListing(product = {}, variant = {}, availableQty = 0, policies = []) {
  const resolved = resolvePoliciesForDevice(product, policies);
  const mfr = resolved.find((p) => p.type === 'manufacturer_warranty');
  const slr = resolved.find((p) => p.type === 'seller_warranty');
  const ret = resolved.find((p) => p.type === 'return_policy');
  const rep = resolved.find((p) => p.type === 'replacement_policy');
  const exc = resolved.find((p) => p.type === 'exchange_policy');
  const del = resolved.find((p) => p.type === 'delivery_policy');

  return {
    brand: product.brand,
    model: product.model,
    category: product.category,
    variantLabel: variant.label,
    publicPrice: Number(variant.publicPrice ?? variant.sellingPrice ?? 0),
    availableQty: Math.max(0, Number(availableQty) || 0),
    publicBarcode: variant.barcode || '',
    condition: product.condition || (product.category === 'Used Phone' ? 'Previously Owned' : 'Sealed New'),
    specs: variant.specs || {},
    policies: {
      manufacturerWarranty: mfr ? `${mfr.durationMonths} mo · ${mfr.provider}` : null,
      sellerWarranty: slr ? `${slr.durationMonths} mo · ${slr.provider}` : null,
      returnPolicy: ret ? `${ret.windowDays}-day · ${ret.covered}` : null,
      replacementPolicy: rep ? `${rep.windowDays}-day · ${rep.covered}` : null,
      exchangePolicy: exc ? exc.name : null,
      deliveryPolicy: del ? del.handoverNotes || del.terms : null,
      marketplaceTerms: 'Cellio facilitates discovery and order records. Product warranty and fulfilment remain the responsibility of the listed seller/brand.',
    },
  };
}

/**
 * Creates an IMMUTABLE deep-cloned Policy Snapshot attached to an issued invoice!
 * Editing merchant policies later MUST NEVER mutate historical snapshots.
 */
export function createImmutablePolicySnapshot({
  invoiceId,
  items = [],
  policies = DEFAULT_POLICY_TEMPLATES,
  businessName = '',
  purchaseDate,
  customerAcknowledged = true,
}) {
  const issuedDate = purchaseDate && /^\d{4}-\d{2}-\d{2}/.test(purchaseDate)
    ? purchaseDate.slice(0, 10)
    : new Date().toISOString().slice(0, 10);
  const refCode = `POLREF-${String(invoiceId || 'DOC').replace(/[^A-Za-z0-9]/g, '').toUpperCase()}`;
  const capturedAt = new Date().toISOString();

  const itemSnapshots = items.map((it) => {
    const prodLike = {
      category: it.category || 'Smartphone',
      assignedPolicyIds: it.assignedPolicyIds || [],
    };
    const applicable = resolvePoliciesForDevice(prodLike, policies);
    const warrantyPol = applicable.find((p) => p.type === 'manufacturer_warranty')
      || applicable.find((p) => p.type === 'seller_warranty')
      || applicable.find((p) => p.type === 'repair_warranty');
    const retPol = applicable.find((p) => p.type === 'return_policy');
    const repPol = applicable.find((p) => p.type === 'replacement_policy');
    const dates = warrantyPol ? computeWarrantyDates(issuedDate, warrantyPol.durationMonths) : { startDate: issuedDate, expiryDate: '' };

    return {
      itemName: it.name,
      category: prodLike.category,
      imeiMasked: it.imei ? maskImei(it.imei) : '',
      warrantyProvider: warrantyPol?.provider || businessName || 'As per invoice',
      warrantyDurationMonths: warrantyPol?.durationMonths || 0,
      warrantyStartDate: dates.startDate,
      warrantyExpiryDate: dates.expiryDate,
      shortReturnSummary: retPol ? `${retPol.windowDays}-day return (${retPol.name})` : (repPol ? `${repPol.windowDays}-day replacement` : 'See full terms'),
      shortReplacementSummary: repPol ? `${repPol.windowDays}-day replacement` : '',
      policies: applicable.map((p) => ({
        policyId: p.id,
        type: p.type,
        name: p.name,
        version: p.version || 1,
        effectiveDate: p.effectiveDate || issuedDate,
        provider: p.provider || businessName,
        durationMonths: p.durationMonths || 0,
        windowDays: p.windowDays || 0,
        covered: p.covered || '',
        excluded: p.excluded || '',
        claimProcess: p.claimProcess || '',
        terms: p.terms || '',
      })),
    };
  });

  // Return a frozen deep clone so nothing accidentally mutates historical terms!
  return JSON.parse(JSON.stringify({
    refCode,
    invoiceRef: invoiceId,
    businessName,
    issuedDate,
    capturedAt,
    customerAcknowledged: Boolean(customerAcknowledged),
    digitalLink: `#policy/${refCode}`,
    items: itemSnapshots,
  }));
}

/**
 * Generates a readable standalone HTML digital policy sheet from an immutable snapshot.
 */
export function buildDigitalPolicyDocHtml(snapshot, business = {}) {
  if (!snapshot) return '';
  const itemsHtml = (snapshot.items || []).map((item) => `
    <div style="border:1px solid #CBD5E1;border-radius:8px;padding:12px;margin-bottom:14px;">
      <h3 style="margin:0 0 6px;font-size:14px;color:#0F172A;">${esc(item.itemName)} ${item.imeiMasked ? `<span style="font-family:monospace;font-size:11px;color:#475569;">(${esc(item.imeiMasked)})</span>` : ''}</h3>
      <div style="font-size:11px;color:#334155;margin-bottom:8px;">
        <strong>Warranty:</strong> ${esc(item.warrantyProvider)} · ${item.warrantyDurationMonths > 0 ? `${item.warrantyDurationMonths} months (${esc(item.warrantyStartDate)} to ${esc(item.warrantyExpiryDate)})` : 'As listed'}
      </div>
      ${(item.policies || []).map((p) => `
        <div style="border-top:1px dashed #E2E8F0;padding-top:8px;margin-top:8px;font-size:11px;">
          <div><strong>${esc(p.name)}</strong> <span style="color:#64748B;">(${esc(p.policyId)} • v${esc(p.version)} • eff. ${esc(p.effectiveDate)})</span></div>
          <div style="color:#334155;margin-top:2px;">${esc(p.terms)}</div>
          ${p.covered ? `<div style="color:#166534;margin-top:2px;"><strong>Covered:</strong> ${esc(p.covered)}</div>` : ''}
          ${p.excluded ? `<div style="color:#991B1B;margin-top:2px;"><strong>Excluded:</strong> ${esc(p.excluded)}</div>` : ''}
          ${p.claimProcess ? `<div style="color:#475569;margin-top:2px;"><strong>Claim Process:</strong> ${esc(p.claimProcess)}</div>` : ''}
        </div>
      `).join('')}
    </div>
  `).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Policy Snapshot ${esc(snapshot.refCode)}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #0F172A; background: #FFFFFF; max-width: 780px; margin: 0 auto; padding: 20px; font-size: 12px; }
  @media print { .no-print { display: none; } }
</style>
</head>
<body>
  <div style="border-bottom:2px solid #1458DD;padding-bottom:10px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:flex-end;">
    <div>
      <div style="font-size:18px;font-weight:800;color:#1458DD;">Warranty &amp; Product Policy Snapshot</div>
      <div style="font-size:12px;color:#334155;">${esc(business.name || snapshot.businessName)} · ${esc(business.gstStatus || '')}</div>
    </div>
    <div style="text-align:right;font-family:monospace;font-size:11px;">
      <div>Ref: <strong>${esc(snapshot.refCode)}</strong></div>
      <div>Invoice: <strong>${esc(snapshot.invoiceRef)}</strong></div>
      <div>Captured: ${esc(snapshot.issuedDate)}</div>
    </div>
  </div>
  <div style="background:#EFF5FF;border:1px solid #DCE8FF;padding:8px 12px;border-radius:6px;font-size:11px;color:#103FA3;margin-bottom:14px;">
    <strong>Immutable Record:</strong> These exact terms were locked at invoice issuance (${esc(snapshot.capturedAt)}). Subsequent changes to merchant policies do not modify this customer record.
  </div>
  ${itemsHtml}
</body>
</html>`;
}
