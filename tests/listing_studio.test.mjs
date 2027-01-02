import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMasterCatalogueFromState,
  seedStudioListingsFromState,
  validateStudioStep,
  validateForHqSubmission,
  requiresHqReReviewClient,
  projectCustomerPreview,
  filterAndSortStudioListings,
} from '../src/utils/listingStudio.js';

const MOCK_STATE = {
  branches: [{ id: 'b1', name: 'Gunjan Main Branch' }],
  deviceBrands: [{ id: 'br-apple', name: 'Apple' }, { id: 'br-samsung', name: 'Samsung' }],
  deviceModels: [
    { id: 'dm-ip13', brandId: 'br-apple', category: 'Smartphone', name: 'iPhone 13' },
  ],
  deviceVariants: [
    { id: 'dv-ip13-128-blu', modelId: 'dm-ip13', ram: '4GB', storage: '128GB', color: 'Blue', modelNumber: 'IP13-128-BL' },
  ],
  products: [
    {
      id: 'p1', brand: 'Apple', model: 'iPhone 16', category: 'Smartphone', serialized: true,
      img: 'https://cdn.cellio.demo/ip16.jpg',
      variants: [{ id: 'v1', sku: 'APL-IP16', sellingPrice: 74900, purchasePrice: 68000, published: true, specs: { ram: '8GB', storage: '128GB', color: 'Black' }, units: [{ id: 'u1', status: 'Available', branchId: 'b1' }] }],
    },
    {
      id: 'p7', brand: 'Anker', model: '20W Charger', category: 'Accessories', serialized: false,
      variants: [{ id: 'va1', sku: 'ANK-20W', sellingPrice: 1299, purchasePrice: 700, published: false, qtyByBranch: { b1: 8 }, specs: { compatibility: 'Universal USB-C' } }],
    },
  ],
  repickDevices: [
    { deviceId: 'RP001', brand: 'Apple', model: 'iPhone 13', storage: '128GB', color: 'Blue', batteryHealth: '84%', grade: 'Everyday', sellingPrice: 27500, purchaseCost: 21000, imei: '356938000000101', status: 'Available', branchId: 'b1' },
    { deviceId: 'RP002', brand: 'Apple', model: 'iPhone 13', storage: '128GB', color: 'Blue', batteryHealth: '89%', grade: 'Excellent', sellingPrice: 31500, purchaseCost: 24500, imei: '356938000000202', status: 'Available', branchId: 'b1' },
  ],
};

test('Master catalogue & RePick unit separation', () => {
  const master = buildMasterCatalogueFromState(MOCK_STATE);
  assert.ok(master.some((m) => m.brand === 'Apple' && m.modelName === 'iPhone 13'));
  assert.ok(master.some((m) => m.brand === 'Apple' && m.modelName === 'iPhone 16'));
  const seeded = seedStudioListingsFromState(MOCK_STATE, master);
  const rpRows = seeded.filter((r) => r.category === 'REPICK');
  assert.equal(rpRows.length, 2);
  assert.notEqual(rpRows[0].deviceCode, rpRows[1].deviceCode);
});

test('Phone categories block free-form listings; RePick enforces >=4 actual photos on submit & update', () => {
  const master = buildMasterCatalogueFromState(MOCK_STATE);
  const badNew = validateStudioStep(2, { category: 'NEW_PHONES', masterProductId: '', masterVariantId: '' }, master);
  assert.equal(badNew.ok, false);
  const badRp = validateStudioStep(2, { category: 'REPICK', masterProductId: 'fake-free-form', masterVariantId: 'v' }, master);
  assert.equal(badRp.ok, false);
  const badExc = validateStudioStep(2, { category: 'EXCLUSIVES', masterProductId: '', masterVariantId: '' }, master);
  assert.equal(badExc.ok, false);

  const fourPhotos = [1, 2, 3, 4].map((i) => ({ url: `https://cdn.demo/${i}.jpg`, mediaKind: 'actual_upload' }));
  const rpTooFew = validateForHqSubmission({
    category: 'REPICK', masterProductId: 'dm-ip13', masterVariantId: 'dv-ip13-128-blu',
    branchId: 'b1', conditionGrade: 'Excellent', batteryHealthPct: 88, sellingPrice: 30000,
    photos: fourPhotos.slice(0, 3), videoClip: { url: 'https://cdn.demo/vid.mp4' },
  }, master);
  assert.equal(rpTooFew.ok, false);
  assert.equal(rpTooFew.step, 5);

  // Published RePick update cannot drop below 4 photos
  const rpUpdateBad = validateStudioStep(5, {
    category: 'REPICK', photos: fourPhotos.slice(0, 2),
  }, master, { status: 'Published' });
  assert.equal(rpUpdateBad.ok, false);

  // Valid Accessory with NO IMEI passes with 4 photos
  const accOk = validateForHqSubmission({
    category: 'ACCESSORIES', productName: 'USB-C Cable', skuCode: 'ACC-C1',
    branchId: 'b1', availableQty: 10, sellingPrice: 499, photos: fourPhotos,
  }, master);
  assert.equal(accOk.ok, true);

  // Exclusive bundle requires >=4 actual photos and blocks uploadsInProgress
  const excTooFew = validateForHqSubmission({
    category: 'EXCLUSIVES', masterProductId: 'dm-ip13', masterVariantId: 'dv-ip13-128-blu',
    branchId: 'b1', availableQty: 2, sellingPrice: 54999, photos: fourPhotos.slice(0, 2),
  }, master);
  assert.equal(excTooFew.ok, false);
  const excUploading = validateForHqSubmission({
    category: 'EXCLUSIVES', masterProductId: 'dm-ip13', masterVariantId: 'dv-ip13-128-blu',
    branchId: 'b1', availableQty: 2, sellingPrice: 54999, photos: fourPhotos, uploadsInProgress: true,
  }, master);
  assert.equal(excUploading.ok, false);

  // Rejected photo drops valid count below 4
  const rpRejected = validateForHqSubmission({
    category: 'REPICK', masterProductId: 'dm-ip13', masterVariantId: 'dv-ip13-128-blu',
    branchId: 'b1', conditionGrade: 'Excellent', batteryHealthPct: 88, sellingPrice: 30000,
    photos: [...fourPhotos.slice(0, 3), { url: 'https://cdn.demo/bad.jpg', mediaKind: 'actual_upload', reviewStatus: 'rejected' }],
  }, master);
  assert.equal(rpRejected.ok, false);
});

test('Customer preview strictly strips seller identity, cost, wholesale & IMEI; major edit triggers re-review', () => {
  const master = buildMasterCatalogueFromState(MOCK_STATE);
  const listing = {
    category: 'REPICK', masterProductId: 'dm-ip13', masterVariantId: 'dv-ip13-128-blu',
    brand: 'Apple', modelName: 'iPhone 13', shopName: 'Gunjan Secret Shop', address: 'Vapi Rd',
    phone: '9876543210', purchaseCost: 22000, wholesalePrice: 26000, imei1Internal: '356938000000101',
    sellingPrice: 31500, availableQty: 1, conditionGrade: 'Excellent', batteryHealthPct: 89,
    inTheBox: ['Handset', 'Original box'], status: 'Published',
    photos: [
      { url: 'https://cdn.demo/1.jpg', reviewStatus: 'approved' },
      { url: 'https://cdn.demo/rejected.jpg', reviewStatus: 'rejected' },
    ],
  };
  const preview = projectCustomerPreview(listing, master);
  const raw = JSON.stringify(preview);
  assert.equal(preview.photos.length, 1);
  assert.equal(raw.includes('rejected.jpg'), false);
  for (const forbidden of ['Gunjan Secret Shop', 'Vapi Rd', '9876543210', '22000', '26000', '356938000000101', 'merchantId']) {
    assert.equal(raw.includes(forbidden), false, `Preview leaked ${forbidden}`);
  }
  assert.equal(preview.sellerLabel, 'Cellio Verified');

  // Price-only edit keeps approval; media/condition edit triggers re-review
  assert.equal(requiresHqReReviewClient(listing, { ...listing, sellingPrice: 29999 }), false);
  assert.equal(requiresHqReReviewClient(listing, { ...listing, photos: [{ url: 'https://cdn.demo/changed.jpg' }] }), true);
  assert.equal(requiresHqReReviewClient(listing, { ...listing, conditionGrade: 'Good' }), true);
});

test('Combined filters search SKU/ref/name and never match internal IMEI', () => {
  const rows = [
    { id: '1', category: 'REPICK', status: 'Published', brand: 'Apple', modelName: 'iPhone 13', color: 'Blue', storage: '128GB', branchId: 'b1', availableQty: 1, sellingPrice: 27500, productName: 'Apple iPhone 13', listingRef: 'CL-REP-101', skuCode: 'RP001', imei1Internal: '356938000099999', updatedAt: '2027-01-01' },
    { id: '2', category: 'ACCESSORIES', status: 'Draft', brand: 'Anker', modelName: '20W Charger', color: 'White', storage: '', branchId: 'b1', availableQty: 8, sellingPrice: 1299, productName: 'Anker 20W Charger', listingRef: 'CL-ACC-102', skuCode: 'ANK-20W', updatedAt: '2027-01-02' },
  ];
  assert.equal(filterAndSortStudioListings(rows, { search: '356938000099999' }).length, 0);
  assert.equal(filterAndSortStudioListings(rows, { search: 'CL-REP-101', category: 'REPICK', status: 'Published' }).length, 1);
  assert.equal(filterAndSortStudioListings(rows, { category: 'ACCESSORIES', stock: 'in_stock' }).length, 1);
});
