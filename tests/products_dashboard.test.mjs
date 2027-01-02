import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildUnifiedProductsCatalog,
  filterAndSortProducts,
  transitionListingStatus,
  validateProductWizardStep,
  canViewWholesalePrice,
} from '../src/utils/productsDashboard.js';

const branches = [
  { id: 'b1', name: 'Main Branch' },
  { id: 'b2', name: 'Second Branch' },
];

const products = [
  {
    id: 'p1',
    brand: 'Samsung',
    model: 'Galaxy S24',
    category: 'Smartphone',
    serialized: true,
    serialType: 'imei',
    reorderLevel: 2,
    createdAt: '2027-01-01',
    variants: [
      {
        id: 'v1',
        label: '256GB · Black',
        sku: 'SAM-S24-256-BLK',
        barcode: '890111',
        purchasePrice: 58000,
        sellingPrice: 65999,
        wholesalePrice: 62000,
        published: true,
        listingStatus: 'active',
        units: [
          { id: 'u1', imei1: '351111111111111', status: 'Available', branchId: 'b1' },
          { id: 'u2', imei1: '351111111111112', status: 'Available', branchId: 'b2' },
        ],
      },
    ],
  },
  {
    id: 'p7',
    brand: 'Apple',
    model: '20W Charger',
    category: 'Electronics Accessory',
    serialized: false,
    serialType: 'none',
    reorderLevel: 5,
    createdAt: '2026-12-20',
    variants: [
      {
        id: 'v7',
        label: 'White USB-C',
        sku: 'ACC-APL-20W',
        barcode: '890222',
        purchasePrice: 1200,
        sellingPrice: 1699,
        published: false,
        listingStatus: 'draft',
        qtyByBranch: { b1: 3, b2: 1 },
      },
    ],
  },
];

const repickDevices = [
  { id: 'RP001', brand: 'Apple', model: 'iPhone 13', storage: '128GB', color: 'Midnight', grade: 'Everyday', batteryHealth: '84%', sellingPrice: 27500, status: 'Available', branchId: 'b1', published: false, listingStatus: 'Draft', imei1: '359999000000001' },
  { id: 'RP002', brand: 'Apple', model: 'iPhone 13', storage: '128GB', color: 'Midnight', grade: 'Excellent', batteryHealth: '89%', sellingPrice: 29900, status: 'Available', branchId: 'b2', published: true, listingStatus: 'Published', imei1: '359999000000002' },
];

test('Unified Products Catalog keeps RePick units separate & handles branch stock and low-stock', () => {
  const all = buildUnifiedProductsCatalog({ products, repickDevices, branches });
  assert.equal(all.length, 4); // 1 new phone + 1 accessory + 2 SEPARATE RePick units

  const rp1 = all.find((x) => x.deviceId === 'RP001');
  const rp2 = all.find((x) => x.deviceId === 'RP002');
  assert.ok(rp1 && rp2);
  assert.equal(rp1.isUniqueUnit, true);
  assert.equal(rp2.isUniqueUnit, true);
  assert.notEqual(rp1.id, rp2.id);

  const acc = all.find((x) => x.id === 'p7');
  assert.equal(acc.category, 'Accessories');
  assert.equal(acc.productType, 'Quantity (Non-IMEI)');
  assert.equal(acc.availableStock, 4);
  assert.equal(acc.lowStock, true);

  const b2Only = buildUnifiedProductsCatalog({ products, repickDevices, branches, activeBranchId: 'b2' });
  assert.equal(b2Only.find((x) => x.id === 'p1').availableStock, 1);
  assert.equal(b2Only.find((x) => x.id === 'p7').availableStock, 1);
  assert.equal(b2Only.find((x) => x.id === 'RP001').availableStock, 0);
  assert.equal(b2Only.find((x) => x.id === 'RP002').availableStock, 1);
});

test('Combined filters, search by IMEI/SKU/deviceId & sorting work together without resetting', () => {
  const items = buildUnifiedProductsCatalog({ products, repickDevices, branches });

  assert.equal(filterAndSortProducts(items, { tab: 'Published' }).length, 2);
  assert.equal(filterAndSortProducts(items, { tab: 'Draft', category: 'RePick' }).length, 1);
  assert.equal(filterAndSortProducts(items, { search: '351111111111112' })[0].id, 'p1');
  assert.equal(filterAndSortProducts(items, { search: 'RP002' })[0].id, 'RP002');
  const lowStockAll = filterAndSortProducts(items, { stockFilter: 'low_stock' });
  assert.deepEqual(lowStockAll.map((x) => x.id).sort(), ['p1', 'p7']);
  assert.equal(filterAndSortProducts(items, { stockFilter: 'low_stock', category: 'Accessories' })[0].id, 'p7');

  const byPriceAsc = filterAndSortProducts(items, { sort: 'price_asc' });
  assert.equal(byPriceAsc[0].id, 'p7');
  assert.equal(byPriceAsc[byPriceAsc.length - 1].id, 'p1');
});

test('Listing status lifecycle prevents unreviewed Draft jumping straight to Published & gates wholesale pricing', () => {
  assert.equal(transitionListingStatus('Draft', 'Published').ok, false);
  assert.equal(transitionListingStatus('Draft', 'Submitted').ok, true);
  assert.equal(transitionListingStatus('Submitted', 'Under Review').ok, true);
  assert.equal(transitionListingStatus('Under Review', 'Approved').ok, true);
  assert.equal(transitionListingStatus('Approved', 'Published').ok, true);
  assert.equal(transitionListingStatus('Published', 'Paused').ok, true);
  assert.equal(transitionListingStatus('Paused', 'Published').ok, true);

  assert.equal(canViewWholesalePrice('owner'), true);
  assert.equal(canViewWholesalePrice('store_manager'), true);
  assert.equal(canViewWholesalePrice('technician'), false);
  assert.equal(canViewWholesalePrice('cashier'), false);
});

test('Add Product 9-step wizard validates category-appropriate fields (no IMEI required for Accessories)', () => {
  assert.equal(validateProductWizardStep(3, { category: 'Accessories', brand: '', model: '' }).ok, false);
  assert.equal(validateProductWizardStep(3, { category: 'RePick', brand: 'Apple', model: 'iPhone 13', conditionGrade: '' }).ok, false);
  assert.equal(validateProductWizardStep(5, { category: 'New Phone', sellingPrice: 0 }).ok, false);
  assert.equal(validateProductWizardStep(6, { category: 'Accessories', qty: 12 }).ok, true);
  assert.equal(validateProductWizardStep(6, { category: 'Accessories', qty: -1 }).ok, false);
});
