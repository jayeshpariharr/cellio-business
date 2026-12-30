import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TRANSACTION_SOURCES,
  isCommissionEligibleSource,
  resolveCommissionEligibility,
  filterEligibleMerchants,
  createDispatchRequest,
  acceptDispatchRequest,
  declineDispatchRequest,
  advanceDispatchClock,
  finalizeDispatchPayment,
  applyChannelStockSale,
} from '../src/utils/dispatchEngine.js';
import { computeLandedCost, computeCellioCommission } from '../src/utils/economicsEngine.js';

const TEN_PLUS_SHOPS = [
  { id: 'm1', name: 'Shop 1', distanceKm: 1.2, price: 17200, stockQty: 4, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 6, reliability: 0.96 },
  { id: 'm2', name: 'Shop 2', distanceKm: 2.1, price: 17200, stockQty: 3, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 1, reliability: 0.94 },
  { id: 'm3', name: 'Shop 3', distanceKm: 3.0, price: 17200, stockQty: 2, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 3, reliability: 0.95 },
  { id: 'm4', name: 'Shop 4', distanceKm: 4.5, price: 17200, stockQty: 5, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 2, reliability: 0.92 },
  { id: 'm5', name: 'Shop 5', distanceKm: 5.8, price: 17200, stockQty: 2, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 4, reliability: 0.91 },
  { id: 'm6', name: 'Shop 6', distanceKm: 11.4, price: 17200, stockQty: 3, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 0, reliability: 0.93 },
  { id: 'm7', name: 'Shop 7', distanceKm: 14.2, price: 17200, stockQty: 2, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 1, reliability: 0.90 },
  { id: 'm8', name: 'Shop 8', distanceKm: 16.5, price: 17200, stockQty: 2, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 2, reliability: 0.89 },
  { id: 'm9', name: 'Shop 9', distanceKm: 20.0, price: 17200, stockQty: 4, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 3, reliability: 0.94 },
  { id: 'm10', name: 'Shop 10', distanceKm: 24.0, price: 17200, stockQty: 2, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 5, reliability: 0.92 },
  { id: 'pickup_only', name: 'Pickup Only Shop', distanceKm: 5.0, price: 17100, stockQty: 3, variant: '8/128GB', homeDeliveryServiceable: false, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 0, reliability: 0.95 },
  { id: 'outside_25km', name: 'Outside 25km Depot', distanceKm: 32.0, price: 17100, stockQty: 6, variant: '8/128GB', homeDeliveryServiceable: true, availableGifts: ['Cover', 'Glass'], isOpen: true, isOnline: true, recentOpportunities: 0, reliability: 0.95 },
];

test('Transaction sources strictly enforce ₹0 offline vs Cellio commission', () => {
  assert.equal(TRANSACTION_SOURCES.length, 8);
  assert.equal(isCommissionEligibleSource('walk_in'), false);
  assert.equal(isCommissionEligibleSource('direct_customer'), false);
  assert.equal(isCommissionEligibleSource('merchant_whatsapp'), false);
  assert.equal(isCommissionEligibleSource('merchant_website'), false);
  assert.equal(isCommissionEligibleSource('repair_service'), false);
  assert.equal(isCommissionEligibleSource('cellio_marketplace'), true);
  assert.equal(isCommissionEligibleSource('cellio_reservation'), true); // Even if paid in-store!

  // Exchange single-commission guard blocks double charge
  const exc = resolveCommissionEligibility({
    sourceId: 'cellio_marketplace',
    isExchangeLeg: true,
    exchangePrimaryOrderId: 'ORD-EXC-1',
    alreadyChargedOrderIds: ['ORD-EXC-1'],
  });
  assert.equal(exc.eligible, false);
});

test('Direct walk-in acquisition computes landed cost with ₹0 fee; offline sale cuts online stock', () => {
  const landed = computeLandedCost({ purchasePrice: 22500, gstPct: 0, refurbLabour: 1200, testingCost: 200, costVerified: true });
  assert.equal(landed.landedCost, 23900);

  const fee = computeCellioCommission({ orderId: 'UVCH-1', channel: 'offline_walk_in', sellingPrice: 22500, landedCost: 22500 });
  assert.equal(fee.cellioCommission, 0);

  const sale = applyChannelStockSale(3, 1);
  assert.equal(sale.ok, true);
  assert.equal(sale.remaining, 2);

  const oversell = applyChannelStockSale(2, 5);
  assert.equal(oversell.ok, false);
  assert.equal(oversell.remaining, 2);
});

test('25 km radius excludes outside shops & separates home-delivery validation', () => {
  const { eligible, excluded } = filterEligibleMerchants(TEN_PLUS_SHOPS, {
    radiusKm: 25,
    requireHomeDelivery: true,
    requiredVariant: '8/128GB',
    maxPrice: 17200,
    requiredGifts: ['Cover', 'Glass'],
  });
  assert.equal(eligible.length, 10);
  assert.equal(excluded.some((e) => e.merchant.id === 'outside_25km'), true);
  assert.equal(excluded.some((e) => e.merchant.id === 'pickup_only'), true);
});

test('10 merchants open broadcast: atomic first acceptance prevents duplicate assignment', () => {
  const req = createDispatchRequest({
    requestId: 'DSP-100',
    productName: 'Moto G86 Power',
    variant: '8/128GB',
    agreedPrice: 17200,
    requiredGifts: ['Cover', 'Glass'],
    fulfilmentMethod: 'home_delivery',
    strategy: 'open_broadcast',
    merchants: TEN_PLUS_SHOPS,
    radiusKm: 25,
  });
  assert.equal(req.notifiedIds.length, 10);

  const first = acceptDispatchRequest(req, 'm6', TEN_PLUS_SHOPS);
  assert.equal(first.ok, true);
  assert.equal(first.request.status, 'accepted_locked');
  assert.equal(first.request.withdrawnFromIds.length, 9);

  // Second merchant attempting to accept the same request MUST be blocked!
  const dup = acceptDispatchRequest(first.request, 'm2', TEN_PLUS_SHOPS);
  assert.equal(dup.ok, false);
  assert.equal(dup.request.lockedMerchantId, 'm6');
});

test('5-minute dispatch: Stage B rotation after 120s, decline reassign, Stage C timeout at 300s & payment failure release', () => {
  let req = createDispatchRequest({
    requestId: 'DSP-200',
    productName: 'Moto G86 Power',
    variant: '8/128GB',
    agreedPrice: 17200,
    requiredGifts: ['Cover', 'Glass'],
    fulfilmentMethod: 'home_delivery',
    strategy: 'fair_batch',
    merchants: TEN_PLUS_SHOPS,
    radiusKm: 25,
  });
  assert.equal(req.notifiedIds.length, 5); // Fair batch starts with 5 comparable low-opp shops

  // Decline reassigns to next eligible
  req = declineDispatchRequest(req, req.notifiedIds[0], 'Stock sold at counter', TEN_PLUS_SHOPS);
  assert.equal(req.declinedIds.length, 1);
  assert.equal(req.status, 'matching');

  // Advance past 120s -> switches to Stage B sequential fair rotation
  req = advanceDispatchClock(req, 125, TEN_PLUS_SHOPS);
  assert.ok(req.history.some((h) => h.event === 'STAGE_B_ROTATIONAL_OFFER'));

  // Accept & fail payment -> stock reservation released cleanly, ₹0 commission
  const acc = acceptDispatchRequest(req, 'm2', TEN_PLUS_SHOPS);
  assert.equal(acc.ok, true);
  const fail = finalizeDispatchPayment(acc.request, { paymentSucceeded: false });
  assert.equal(fail.request.status, 'cancelled');
  assert.equal(fail.request.stockReserved, false);
  assert.equal(fail.request.commissionApplied, false);

  // Timeout at 300s
  let reqTimeout = createDispatchRequest({
    requestId: 'DSP-300',
    productName: 'Moto G86 Power',
    variant: '8/128GB',
    agreedPrice: 17200,
    requiredGifts: ['Cover', 'Glass'],
    fulfilmentMethod: 'home_delivery',
    strategy: 'open_broadcast',
    merchants: TEN_PLUS_SHOPS,
    radiusKm: 25,
  });
  reqTimeout = advanceDispatchClock(reqTimeout, 305, TEN_PLUS_SHOPS);
  assert.equal(reqTimeout.status, 'timeout');
  assert.equal(reqTimeout.stockReserved, false);
});
