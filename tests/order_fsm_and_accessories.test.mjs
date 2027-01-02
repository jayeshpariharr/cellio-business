import test from 'node:test';
import assert from 'node:assert/strict';
import { transitionOrderState } from '../src/utils/orderStateMachine.js';
import {
  createAccessorySku,
  processAccessoryPosSale,
  adjustAccessoryStock,
  projectAccessoryForRole,
} from '../src/utils/accessoryInventory.js';

test('Order FSM blocks skipping steps, missing evidence, duplicate invoices, and self-pickup', () => {
  const initial = { id: 'CL-101', status: 'paid_pending_acceptance', deliveryMode: 'doorstep' };
  const jump = transitionOrderState(initial, 'pickup_verified', { deliveryPartnerCode: 'RIDER-1' });
  assert.equal(jump.ok, false);

  let state = transitionOrderState(initial, 'accepted');
  assert.equal(state.ok, true);

  assert.equal(transitionOrderState(state.order, 'stock_confirmed').ok, false);
  state = transitionOrderState(state.order, 'stock_confirmed', { confirmedUnitId: 'inv-1' });
  assert.equal(state.ok, true);

  state = transitionOrderState(state.order, 'prepared');
  state = transitionOrderState(state.order, 'packed');
  state = transitionOrderState(state.order, 'invoiced');
  assert.equal(state.ok, true);
  assert.equal(state.order.stockFinalState, 'reserved');
  assert.equal(transitionOrderState(state.order, 'invoiced').ok, false);

  assert.equal(transitionOrderState(state.order, 'pickup_verified').ok, false);
  const pickupBlocked = transitionOrderState({ ...state.order, deliveryMode: 'self_pickup' }, 'pickup_verified', { deliveryPartnerCode: 'R1' });
  assert.equal(pickupBlocked.ok, false);

  state = transitionOrderState(state.order, 'pickup_verified', { deliveryPartnerCode: 'SIM-R1' });
  state = transitionOrderState(state.order, 'out_for_delivery');
  assert.equal(transitionOrderState(state.order, 'delivered').ok, false);

  state = transitionOrderState(state.order, 'delivered', { deliveryOtpVerified: true });
  assert.equal(state.ok, true);
  assert.equal(state.order.stockFinalState, 'sold');
});

test('Non-serialized accessories inventory tracks quantity, margin, POS zero-commission & role privacy', () => {
  const badImei = createAccessorySku({ skuCode: 'ACC-1', title: 'Cable', branchId: 'b1', imei1: '123456789012345' });
  assert.equal(badImei.ok, false);

  const created = createAccessorySku({
    skuCode: 'ACC-GAN-65',
    barcode: '8901234560001',
    title: '65W GaN Fast Charger',
    category: 'Chargers',
    compatibility: 'Universal USB-C',
    branchId: 'biz-retail-1',
    qtyAvailable: 6,
    lowStockThreshold: 5,
    purchaseCostPaise: 110000,
    mrpPaise: 249900,
    sellingPricePaise: 189900,
    marketplaceEnabled: false,
  });
  assert.equal(created.ok, true);
  assert.equal(created.sku.trackingType, 'quantity');
  assert.equal(created.sku.marginPaise, 79900);

  const techView = projectAccessoryForRole(created.sku, 'technician');
  assert.equal(techView.purchaseCostPaise, undefined);
  assert.equal(techView.marginPaise, undefined);

  const sold = processAccessoryPosSale(created.sku, 2, 'upi');
  assert.equal(sold.ok, true);
  assert.equal(sold.sku.qtyAvailable, 4);
  assert.equal(sold.sku.lowStock, true);
  assert.equal(sold.sale.commissionPaise, 0);
  assert.equal(sold.sale.invoiceBranding, 'merchant_walkin');

  assert.equal(processAccessoryPosSale(sold.sku, 10).ok, false);
  assert.equal(adjustAccessoryStock(sold.sku, -10).ok, false);

  const restocked = adjustAccessoryStock(sold.sku, 4, 'Supplier return replacement');
  assert.equal(restocked.ok, true);
  assert.equal(restocked.sku.qtyAvailable, 8);
  assert.equal(restocked.sku.lowStock, false);
});
