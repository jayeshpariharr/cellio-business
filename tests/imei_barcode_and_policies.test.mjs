import test from 'node:test';
import assert from 'node:assert/strict';
import {
  POLICY_TYPES,
  DEFAULT_POLICY_TEMPLATES,
  generateInternalBarcode,
  maskImei,
  computeWarrantyDates,
  validatePolicyAssignment,
  lookupCatalogueByBarcodeOrQuery,
  resolvePoliciesForDevice,
  sanitizePublicListing,
  createImmutablePolicySnapshot,
  buildDigitalPolicyDocHtml,
} from '../src/utils/policyEngine.js';
import { buildA4InvoiceHtml } from '../src/utils/invoiceTemplates.js';

const demoProducts = [
  {
    id: 'p1',
    brand: 'Samsung',
    model: 'Galaxy S24',
    category: 'Smartphone',
    hsn: '8517',
    taxRate: 18,
    warranty: '1 Year Brand Warranty',
    assignedPolicyIds: ['POL-MFR-NEW-12', 'POL-RET-NEW-7'],
    variants: [{
      id: 'v1',
      label: '8/256GB Onyx Black',
      sku: 'SAM-S24-256',
      barcode: '8806095345678',
      internalBarcode: 'CEL-SAM-GALA-S2425',
      sellingPrice: 64999,
      purchasePrice: 58500,
      specs: { ram: '8GB', storage: '256GB', color: 'Onyx Black' },
      units: [{ id: 'u1', imei1: '356789012345678', imei2: '356789012345679', status: 'Available' }],
    }],
  },
];

const demoModels = [{ id: 'dm-ip14', brandId: 'br-apple', category: 'Smartphone', name: 'iPhone 14', aliases: ['ip14'] }];
const demoVariants = [{ id: 'dv-ip14', modelId: 'dm-ip14', label: '128GB Blue', modelNumber: 'A2649', barcode: '194253401111', ram: '6GB', storage: '128GB', color: 'Blue' }];

test('All 8 required policy types exist and default templates are active', () => {
  const ids = POLICY_TYPES.map((t) => t.id);
  for (const req of [
    'manufacturer_warranty', 'seller_warranty', 'return_policy', 'replacement_policy',
    'exchange_policy', 'refund_policy', 'repair_warranty', 'delivery_policy',
  ]) {
    assert.ok(ids.includes(req), `Missing policy type: ${req}`);
  }
  assert.ok(DEFAULT_POLICY_TEMPLATES.length >= 8);
});

test('Internal Cellio barcode is distinct and deterministic; IMEI masking never exposes full digits', () => {
  const bc = generateInternalBarcode('Samsung', 'Galaxy S24', 'SAM-S24-256');
  assert.match(bc, /^CEL-SAM-GALA-/);
  assert.equal(maskImei('356789012345678'), '•••••••••••5678');
  assert.equal(maskImei('1234'), '••••');
  assert.equal(maskImei(''), '');
});

test('Catalogue barcode fetch matches merchant inventory first and Master Catalogue second', () => {
  const invHit = lookupCatalogueByBarcodeOrQuery('8806095345678', demoProducts, demoModels, demoVariants);
  assert.equal(invHit.found, true);
  assert.equal(invHit.source, 'merchant_inventory');
  assert.equal(invHit.matches[0].ram, '8GB');

  const catHit = lookupCatalogueByBarcodeOrQuery('194253401111', demoProducts, demoModels, demoVariants);
  assert.equal(catHit.found, true);
  assert.equal(catHit.source, 'master_catalogue');
  assert.equal(catHit.matches[0].model, 'iPhone 14');

  const miss = lookupCatalogueByBarcodeOrQuery('0000000000000', demoProducts, demoModels, demoVariants);
  assert.equal(miss.found, false);
});

test('Strict category validation blocks applying New Smartphone warranty to Used Phone', () => {
  const newMfr = DEFAULT_POLICY_TEMPLATES.find((p) => p.id === 'POL-MFR-NEW-12');
  const usedSlr = DEFAULT_POLICY_TEMPLATES.find((p) => p.id === 'POL-SLR-REPICK-3');
  assert.equal(validatePolicyAssignment(newMfr, 'Smartphone').allowed, true);
  assert.equal(validatePolicyAssignment(newMfr, 'Used Phone').allowed, false);
  assert.equal(validatePolicyAssignment(usedSlr, 'Used Phone').allowed, true);
  assert.equal(validatePolicyAssignment(usedSlr, 'Smartphone').allowed, false);

  const usedResolved = resolvePoliciesForDevice({ category: 'Used Phone', assignedPolicyIds: ['POL-MFR-NEW-12'] }, DEFAULT_POLICY_TEMPLATES);
  assert.equal(usedResolved.some((p) => p.id === 'POL-MFR-NEW-12'), false);
});

test('Public Cellio Shop sanitizer strips full IMEI, purchase cost & margin while showing policies', () => {
  const pub = sanitizePublicListing(demoProducts[0], demoProducts[0].variants[0], 1, DEFAULT_POLICY_TEMPLATES);
  const json = JSON.stringify(pub);
  assert.doesNotMatch(json, /356789012345678/);
  assert.doesNotMatch(json, /58500/);
  assert.doesNotMatch(json, /"purchasePrice"|"units"|"supplierId"/);
  assert.ok(pub.policies.manufacturerWarranty);
  assert.ok(pub.policies.returnPolicy);
  assert.ok(pub.policies.marketplaceTerms);
});

test('Warranty dates calculate start and expiry accurately', () => {
  const d = computeWarrantyDates('2026-12-30', 12);
  assert.equal(d.startDate, '2026-12-30');
  assert.equal(d.expiryDate, '2027-12-29');
});

test('Immutable policy snapshot survives subsequent merchant policy edits', () => {
  const editablePolicies = DEFAULT_POLICY_TEMPLATES.map((p) => ({ ...p }));
  const snap = createImmutablePolicySnapshot({
    invoiceId: 'INV-2050',
    items: [{ name: 'Samsung Galaxy S24', category: 'Smartphone', imei: '356789012345678', assignedPolicyIds: ['POL-MFR-NEW-12', 'POL-RET-NEW-7'] }],
    policies: editablePolicies,
    businessName: 'Shree Ganesh Mobiles',
    purchaseDate: '2026-12-30',
  });

  // Merchant edits policy later (shortens return window from 7 days -> 1 day!)
  const ret = editablePolicies.find((p) => p.id === 'POL-RET-NEW-7');
  ret.windowDays = 1;
  ret.name = 'Changed Policy 1-Day';

  assert.equal(snap.refCode, 'POLREF-INV2050');
  assert.match(snap.items[0].shortReturnSummary, /7-day return/);
  assert.equal(snap.items[0].imeiMasked, '•••••••••••5678');

  const docHtml = buildDigitalPolicyDocHtml(snap, { name: 'Shree Ganesh Mobiles' });
  assert.match(docHtml, /7-Day Sealed/);
  assert.doesNotMatch(docHtml, /356789012345678/);
  assert.doesNotMatch(docHtml, /Changed Policy 1-Day/);

  const a4Html = buildA4InvoiceHtml({
    id: 'INV-2050',
    type: 'Sale',
    source: 'walk_in',
    date: '2026-12-30',
    customerName: 'Ramesh Patel',
    items: [{ name: 'Samsung Galaxy S24', imei: '356789012345678', qty: 1, unitPrice: 64999, taxRate: 18 }],
    taxAmount: 11700,
    total: 76699,
    policySnapshot: snap,
  }, { name: 'Shree Ganesh Mobiles', gstStatus: 'GSTIN: 24ABCDE1234F1Z5' });
  assert.match(a4Html, /Warranty &amp; Product Policies/);
  assert.match(a4Html, /POLREF-INV2050/);
  assert.match(a4Html, /#policy\/POLREF-INV2050/);
});
