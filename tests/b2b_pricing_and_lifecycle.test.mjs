import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateSlabs,
  computeSlabUnitPrice,
  validateOrderQty,
  calculateLinePricing,
  groupCartBySupplier,
  canTransitionB2BOrder,
  computePoolAllocation,
} from '../src/utils/pricing.js';

const CHARGER_SLABS = [
  { minQty: 10, maxQty: 19, unitPrice: 110 },
  { minQty: 20, maxQty: 49, unitPrice: 100 },
  { minQty: 50, maxQty: 99, unitPrice: 90 },
  { minQty: 100, maxQty: null, unitPrice: 85 },
];

test('Quantity Slab Validation rejects overlaps & ambiguous ranges', () => {
  assert.equal(validateSlabs(CHARGER_SLABS).valid, true);
  assert.equal(validateSlabs([]).valid, false);
  assert.equal(validateSlabs([
    { minQty: 10, maxQty: 25, unitPrice: 110 },
    { minQty: 20, maxQty: 49, unitPrice: 100 },
  ]).valid, false);
  assert.equal(validateSlabs([
    { minQty: 10, maxQty: null, unitPrice: 110 },
    { minQty: 20, maxQty: 49, unitPrice: 100 },
  ]).valid, false);
  assert.equal(validateSlabs([{ minQty: 10, maxQty: 5, unitPrice: 100 }]).valid, false);
});

test('All-units volume slab boundaries (exact spec check)', () => {
  assert.equal(computeSlabUnitPrice(CHARGER_SLABS, 10, 120), 110);
  assert.equal(computeSlabUnitPrice(CHARGER_SLABS, 19, 120), 110);
  assert.equal(computeSlabUnitPrice(CHARGER_SLABS, 20, 120), 100);
  assert.equal(computeSlabUnitPrice(CHARGER_SLABS, 49, 120), 100);
  assert.equal(computeSlabUnitPrice(CHARGER_SLABS, 50, 120), 90);
  assert.equal(computeSlabUnitPrice(CHARGER_SLABS, 99, 120), 90);
  assert.equal(computeSlabUnitPrice(CHARGER_SLABS, 100, 120), 85);
  assert.equal(computeSlabUnitPrice(CHARGER_SLABS, 300, 120), 85);
});

test('MOQ, increment & published stock enforcement', () => {
  const listing = { moq: 10, qtyIncrement: 5, publishedQty: 300 };
  assert.equal(validateOrderQty(listing, 9).valid, false);
  assert.equal(validateOrderQty(listing, 10).valid, true);
  assert.equal(validateOrderQty(listing, 12).valid, false); // violates step 5
  assert.equal(validateOrderQty(listing, 15).valid, true);
  assert.equal(validateOrderQty(listing, 305).valid, false); // exceeds published stock
  assert.equal(validateOrderQty(listing, 2.5).valid, false); // non-integer
});

test('Cart pricing & multi-supplier grouping + snapshot math', () => {
  const charger = { id: 'ws-chg', baseUnitPrice: 120, gstRate: 18, taxInclusive: false, slabs: CHARGER_SLABS };
  const display = { id: 'ws-dsp', baseUnitPrice: 3850, gstRate: 18, taxInclusive: false, slabs: [{ minQty: 1, maxQty: 4, unitPrice: 3850 }, { minQty: 5, maxQty: null, unitPrice: 3600 }] };
  const calc = calculateLinePricing(charger, 20);
  assert.equal(calc.unitPrice, 100);
  assert.equal(calc.subtotal, 2000);
  assert.equal(calc.volumeDiscount, 400); // (120 - 100) * 20
  assert.equal(calc.taxAmount, 360);
  assert.equal(calc.total, 2360);

  const grouped = groupCartBySupplier([
    { supplierId: 'sup-b', supplierName: 'Business B Wholesale', listing: charger, qty: 20 },
    { supplierId: 'sup-b', supplierName: 'Business B Wholesale', listing: display, qty: 5 },
    { supplierId: 'sup-c', supplierName: 'Surat Audio Hub', listing: charger, qty: 10 },
  ]);
  assert.equal(grouped.length, 2);
  assert.equal(grouped[0].subtotal, 2000 + 18000);
  assert.equal(grouped[1].subtotal, 1100);
});

test('B2B Order Lifecycle & Unified Inventory Pool prevent double allocation', () => {
  assert.equal(canTransitionB2BOrder('placed', 'confirmed'), true);
  assert.equal(canTransitionB2BOrder('placed', 'received'), false); // cannot skip confirm & dispatch!
  assert.equal(canTransitionB2BOrder('confirmed', 'dispatched'), true);
  assert.equal(canTransitionB2BOrder('dispatched', 'received'), true);
  assert.equal(canTransitionB2BOrder('received', 'received'), false); // no double GRN!
  assert.equal(canTransitionB2BOrder('cancelled', 'confirmed'), false);

  // Example from spec: 500 chargers -> 300 wholesale + 200 offline = valid; 350+200 = invalid!
  assert.equal(computePoolAllocation({ totalStock: 500, reservedOffline: 200, wholesaleQty: 300 }).valid, true);
  assert.equal(computePoolAllocation({ totalStock: 500, reservedOffline: 200, wholesaleQty: 350 }).valid, false);
});
