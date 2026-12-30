import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLandedCost,
  computeCellioCommission,
  computeMarketBenchmark,
  allocateFairOrder,
} from '../src/utils/economicsEngine.js';

test('Landed Cost treats recoverable ITC GST vs non-recoverable GST accurately', () => {
  const itc = computeLandedCost({
    purchasePrice: 11800,
    gstPct: 18,
    gstIncludedInPurchase: true,
    gstRecoverable: true,
    freight: 200,
    handling: 50,
    discounts: 250,
    costVerified: true,
  });
  assert.equal(itc.baseExTax, 10000);
  assert.equal(itc.gstAddedToCost, 0);
  assert.equal(itc.landedCost, 10000); // 10000 + 200 + 50 - 250
  assert.equal(itc.costStatus, 'Verified');

  const nonItc = computeLandedCost({
    purchasePrice: 11800,
    gstPct: 18,
    gstIncludedInPurchase: true,
    gstRecoverable: false,
    freight: 200,
    handling: 50,
    discounts: 250,
    costVerified: false,
  });
  assert.equal(nonItc.gstAddedToCost, 1800);
  assert.equal(nonItc.landedCost, 11800);
  assert.equal(nonItc.costStatus, 'Pending Verification');
});

test('Used-device landed cost includes IMEI-level refurbishment breakdown', () => {
  const used = computeLandedCost({
    purchasePrice: 18000,
    gstPct: 0,
    displayCost: 2200,
    batteryCost: 900,
    sparePartsCost: 300,
    refurbLabour: 400,
    testingCost: 200,
    creditNotes: 500,
    costVerified: true,
  });
  assert.equal(used.refurbTotal, 4000);
  assert.equal(used.landedCost, 21500); // 18000 + 4000 - 500
});

test('Cellio Commission Engine: marketplace margin %, offline ₹0, refund reversal, duplicate block, used fallback', () => {
  // 1. Completed new phone marketplace sale (9% of verified gross margin)
  const mk = computeCellioCommission({
    orderId: 'ORD-1',
    channel: 'cellio_marketplace',
    orderStatus: 'completed',
    category: 'new_smartphone',
    sellingPrice: 11800, // 10000 ex-tax
    taxRatePct: 18,
    taxIncluded: true,
    landedCost: 8000, // 2000 gross margin
    costVerified: true,
    giftCost: 200,
    rules: { newDeviceMarginPct: 9 },
  });
  assert.equal(mk.grossMargin, 2000);
  assert.equal(mk.cellioCommission, 180); // 9% of 2000
  assert.equal(mk.estimatedContribution, 1620); // 2000 - 180 - 200

  // 2. Offline walk-in sale MUST be ₹0 commission
  const off = computeCellioCommission({
    orderId: 'WALK-1',
    channel: 'offline_walk_in',
    orderStatus: 'completed',
    category: 'new_smartphone',
    sellingPrice: 11800,
    taxRatePct: 18,
    taxIncluded: true,
    landedCost: 8000,
  });
  assert.equal(off.cellioCommission, 0);
  assert.equal(off.isEligible, false);

  // 3. Refunded order reverses commission to ₹0
  const ref = computeCellioCommission({
    orderId: 'ORD-1',
    channel: 'cellio_marketplace',
    orderStatus: 'refunded',
    sellingPrice: 11800,
    landedCost: 8000,
  });
  assert.equal(ref.cellioCommission, 0);
  assert.equal(ref.isReversed, true);

  // 4. Duplicate order ID blocked
  const dup = computeCellioCommission({
    orderId: 'ORD-1',
    channel: 'cellio_marketplace',
    orderStatus: 'completed',
    sellingPrice: 11800,
    landedCost: 8000,
    deductedOrderIds: ['ORD-1'],
  });
  assert.equal(dup.duplicateBlocked, true);
  assert.equal(dup.cellioCommission, 0);

  // 5. Used device with unverified cost uses selling-price fallback %
  const fb = computeCellioCommission({
    orderId: 'ORD-U2',
    channel: 'cellio_marketplace',
    orderStatus: 'completed',
    category: 'used_smartphone',
    sellingPrice: 10000,
    taxRatePct: 0,
    costVerified: false,
    rules: { usedDeviceFallbackPricePct: 2.5 },
  });
  assert.equal(fb.commissionBasis, 'selling_price_fallback');
  assert.equal(fb.cellioCommission, 250);
});

test('Market Price Benchmark & Fair Rotational Allocation skip out-of-stock & rejected shops', () => {
  const offers = [
    { id: 'a', name: 'Shop A', price: 17200, stockQty: 4, available: true, recentOrders: 8, acceptanceRate: 0.96, serviceZones: ['gunjan'] },
    { id: 'b', name: 'Shop B', price: 17250, stockQty: 2, available: true, recentOrders: 1, acceptanceRate: 0.94, serviceZones: ['gunjan'] },
    { id: 'c', name: 'Shop C', price: 17100, stockQty: 0, available: true, recentOrders: 0, acceptanceRate: 0.99, serviceZones: ['gunjan'] },
  ];

  const bench = computeMarketBenchmark(offers.map((o) => ({ price: o.price, inStock: o.stockQty > 0 })));
  assert.equal(bench.count, 2);
  assert.equal(bench.average, 17225);

  // Shop C out of stock, Shop A has 8 recent orders -> Shop B MUST be picked fairly
  const a1 = allocateFairOrder(offers, { maxPrice: 17500, requiredZone: 'gunjan' });
  assert.equal(a1.assigned.id, 'b');

  // If Shop B rejects -> falls through cleanly to Shop A
  const a2 = allocateFairOrder(offers, { maxPrice: 17500, requiredZone: 'gunjan', rejectedIds: ['b'] });
  assert.equal(a2.assigned.id, 'a');
});
