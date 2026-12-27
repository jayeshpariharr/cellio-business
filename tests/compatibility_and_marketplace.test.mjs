import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEVICE_BRANDS, DEVICE_MODELS, DEVICE_VARIANTS, CANONICAL_PARTS, PART_COMPATIBILITIES,
} from '../src/data/canonicalCatalog.js';
import {
  enforceSupplierEvidenceStatus,
  expandSearchSynonyms,
  searchDevicesByQuery,
  findForwardCompatibleParts,
  getReverseCompatibleDevices,
  getAlternativeOffersForListing,
  searchMarketplaceListings,
  generateWholesaleCSVTemplate,
  parseWholesaleCSV,
} from '../src/utils/compatibility.js';
import { calculateLinePricing, validateOrderQty } from '../src/utils/pricing.js';

const sampleListings = [
  {
    id: 'ws-disp-ip13', canonicalPartId: 'cp-ip13-oled', merchantSku: 'APX-IP13-OLED-A',
    pillar: 'spare_parts', subCategory: 'Displays & Touch Assemblies', componentType: 'complete_display_assembly',
    title: 'iPhone 13 Soft OLED Display Assembly', supplierName: 'Apex', supplierCity: 'Vapi',
    qualityGrade: 'Compatible replacement (Soft OLED)', condition: 'New Replacement',
    published: true, publishedQty: 20, moq: 1, qtyIncrement: 1, unitPrice: 3850, baseUnitPrice: 3950, gstRate: 18, taxInclusive: false,
    slabs: [{ minQty: 1, maxQty: 4, unitPrice: 3850 }, { minQty: 5, maxQty: null, unitPrice: 3650 }],
  },
  {
    id: 'ws-disp-ip13-p2', canonicalPartId: 'cp-ip13-oled', merchantSku: 'SST-IP13-PULLED',
    pillar: 'spare_parts', subCategory: 'Displays & Touch Assemblies', componentType: 'complete_display_assembly',
    title: 'iPhone 13 OLED Assembly — Premium Pulled', supplierName: 'Shree Sai', supplierCity: 'Surat',
    qualityGrade: 'Premium pulled / re-glassed', condition: 'Refurbished / Pulled',
    published: true, publishedQty: 6, moq: 1, qtyIncrement: 1, unitPrice: 5250, baseUnitPrice: 5400, gstRate: 18, taxInclusive: false,
    slabs: [{ minQty: 1, maxQty: null, unitPrice: 5250 }],
  },
  {
    id: 'ws-ip13-glass', canonicalPartId: 'cp-ip13-glass', merchantSku: 'APX-IP13-GLS',
    pillar: 'spare_parts', subCategory: 'Display Glass Only', componentType: 'glass_only',
    title: 'iPhone 13 Outer Front Glass Only', supplierName: 'Apex', supplierCity: 'Vapi',
    qualityGrade: 'Consumable replacement glass', condition: 'New',
    published: true, publishedQty: 60, moq: 2, qtyIncrement: 1, unitPrice: 165, baseUnitPrice: 180, gstRate: 18, taxInclusive: false,
    slabs: [{ minQty: 2, maxQty: null, unitPrice: 165 }],
  },
  {
    id: 'ws-bat-ip13-oos', canonicalPartId: 'cp-ip13-batt', merchantSku: 'APX-IP13-BAT-32',
    pillar: 'spare_parts', subCategory: 'Batteries', componentType: 'battery',
    title: 'iPhone 13 Replacement Battery Cell', supplierName: 'Apex', supplierCity: 'Vapi',
    qualityGrade: 'Compatible replacement', condition: 'New',
    published: true, publishedQty: 0, moq: 1, qtyIncrement: 1, unitPrice: 750, baseUnitPrice: 790, gstRate: 18, taxInclusive: false,
    slabs: [{ minQty: 1, maxQty: null, unitPrice: 750 }],
  },
];

test('Device search supports aliases & exact hardware variant model numbers', () => {
  const byAlias = searchDevicesByQuery('ip13', DEVICE_BRANDS, DEVICE_MODELS, DEVICE_VARIANTS);
  assert.ok(byAlias.some((x) => x.variant.modelNumber === 'A2633'));
  assert.ok(byAlias.some((x) => x.variant.modelNumber === 'A2482'));
  const byCode = searchDevicesByQuery('CPH2467', DEVICE_BRANDS, DEVICE_MODELS, DEVICE_VARIANTS);
  assert.equal(byCode.length, 1);
  assert.equal(byCode[0].model.name, 'Nord CE 3');
});

test('Forward compatibility partitions available, unverified & EXCLUDES incompatible', () => {
  const ip13 = findForwardCompatibleParts({
    variantId: 'dv-ip13-a2633',
    partSubCategory: 'All',
    canonicalParts: CANONICAL_PARTS,
    partCompatibilities: PART_COMPATIBILITIES,
    supplierListings: sampleListings,
  });
  assert.equal(ip13.hasCatalogueData, true);
  assert.ok(ip13.compatibleAvailable.some((e) => e.part.id === 'cp-ip13-oled'));
  assert.ok(ip13.unverified.some((e) => e.part.id === 'cp-ip13-batt'));

  const mini = findForwardCompatibleParts({
    variantId: 'dv-ip13m-a2628',
    partSubCategory: 'All',
    canonicalParts: CANONICAL_PARTS,
    partCompatibilities: PART_COMPATIBILITIES,
    supplierListings: sampleListings,
  });
  // Crucial safety test: iPhone 13 OLED MUST be excluded from iPhone 13 mini!
  assert.equal(mini.compatibleAvailable.length, 0);
  assert.equal(mini.excludedIncompatible.length, 1);
  assert.equal(mini.excludedIncompatible[0].part.id, 'cp-ip13-oled');
});

test('Forward compatibility shows disputed status on Galaxy S22 EU Exynos variant', () => {
  const res = findForwardCompatibleParts({
    variantId: 'dv-s22-s901b',
    partSubCategory: 'Batteries',
    canonicalParts: CANONICAL_PARTS,
    partCompatibilities: PART_COMPATIBILITIES,
    supplierListings: [],
  });
  assert.equal(res.disputed.length, 1);
  assert.equal(res.compatibleAvailable.length, 0);
});

test('Reverse compatibility returns all mapped variants & verification statuses for ONE canonical part', () => {
  const rev = getReverseCompatibleDevices('cp-ip13-oled', PART_COMPATIBILITIES, DEVICE_BRANDS, DEVICE_MODELS, DEVICE_VARIANTS);
  assert.equal(rev.length, 3);
  assert.ok(rev.some((r) => r.variant.modelNumber === 'A2633' && r.status === 'technician_verified'));
  assert.ok(rev.some((r) => r.variant.modelNumber === 'A2482' && r.status === 'supplier_declared'));
  assert.ok(rev.some((r) => r.variant.modelNumber === 'A2628' && r.status === 'incompatible'));
});

test('Supplier declaration NEVER self-promotes to Cellio verified status', () => {
  assert.equal(enforceSupplierEvidenceStatus('documented'), 'supplier_declared');
  assert.equal(enforceSupplierEvidenceStatus('technician_verified'), 'supplier_declared');
  assert.equal(enforceSupplierEvidenceStatus('unverified'), 'unverified');
});

test('Multiple supplier offers link to one canonical part while keeping quality grades distinct', () => {
  const alts = getAlternativeOffersForListing(sampleListings[0], sampleListings);
  assert.equal(alts.length, 1);
  assert.equal(alts[0].id, 'ws-disp-ip13-p2');
  assert.notEqual(alts[0].qualityGrade, sampleListings[0].qualityGrade);
});

test('Synonym search finds displays & warns about glass-only distinction without surfacing incompatible', () => {
  const syn = expandSearchSynonyms('screen');
  assert.ok(syn.terms.includes('display'));
  assert.ok(syn.warnings.length > 0);
  const res = searchMarketplaceListings({
    query: 'screen',
    pillar: 'spare_parts',
    subCategory: 'All',
    listings: sampleListings,
    canonicalParts: CANONICAL_PARTS,
    partCompatibilities: PART_COMPATIBILITIES,
    brands: DEVICE_BRANDS,
    models: DEVICE_MODELS,
    variants: DEVICE_VARIANTS,
  });
  assert.ok(res.results.some((l) => l.id === 'ws-disp-ip13'));
  assert.ok(res.results.some((l) => l.id === 'ws-ip13-glass'));
  assert.ok(res.warnings.length > 0);
});

test('Single-unit MOQ 1 technician purchase succeeds & applies exact slab price', () => {
  const oled = sampleListings[0];
  const check = validateOrderQty(oled, 1);
  assert.equal(check.valid, true);
  const calc = calculateLinePricing(oled, 1);
  assert.equal(calc.unitPrice, 3850);
  assert.equal(calc.subtotal, 3850);
  assert.equal(calc.taxAmount, Math.round(3850 * 0.18));
});

test('Bulk CSV parser detects duplicate SKUs, invalid model codes & enforces supplier_declared status', () => {
  const tmpl = generateWholesaleCSVTemplate();
  const clean = parseWholesaleCSV(tmpl, sampleListings, DEVICE_VARIANTS);
  assert.equal(clean.summary.total, 2);
  assert.equal(clean.summary.valid, 2);
  assert.ok(clean.rows.every((r) => r.compatibilityStatus === 'supplier_declared' || r.compatibilityStatus === 'unverified'));

  const badCsv = [
    'merchant_sku,title,pillar,sub_category,mpn,quality_grade,condition,total_stock,published_qty,offline_reserved,moq,unit_price,gst_rate,compatible_model_numbers,compatibility_evidence_note,warranty',
    'APX-IP13-OLED-A,Duplicate SKU Test,spare_parts,Displays,MPN-X,Compat,New,10,12,0,1,500,18,FAKE999,,90d',
  ].join('\n');
  const bad = parseWholesaleCSV(badCsv, sampleListings, DEVICE_VARIANTS);
  assert.equal(bad.summary.invalid, 1);
  assert.equal(bad.summary.duplicates, 1);
  assert.equal(bad.rows[0].autoPublish, false);
  assert.ok(bad.rows[0].errors.some((e) => e.includes('Duplicate SKU')));
  assert.ok(bad.rows[0].errors.some((e) => e.includes('Allocation')));
  assert.ok(bad.rows[0].errors.some((e) => e.includes('Unknown variant')));
});
