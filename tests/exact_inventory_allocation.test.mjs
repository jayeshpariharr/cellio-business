import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveExactInventoryAllocation } from '../src/utils/exactInventoryAllocation.js';

const products = [
  {
    id: 'phone-16',
    brand: 'Apple',
    model: 'iPhone 16',
    serialized: true,
    variants: [{
      id: 'phone-16-128-black',
      label: '128GB · Black',
      sellingPrice: 74900,
      units: [
        { id: 'unit-a', branchId: 'branch-a', status: 'Available', imei1: '111111111111111', imei2: '111111111111112', serial: 'SER-A', cost: 68500 },
        { id: 'unit-b', branchId: 'branch-b', status: 'Available', imei1: '222222222222221', imei2: '222222222222222', serial: 'SER-B', cost: 68500 },
        { id: 'unit-held', branchId: 'branch-a', status: 'Reserved', reservedFor: 'ORDER-OTHER', imei1: '333333333333331' },
        { id: 'unit-own-hold', branchId: 'branch-a', status: 'Reserved', reservedFor: 'ORDER-1', imei1: '444444444444441' },
      ],
    }],
  },
  {
    id: 'phone-16-pro',
    brand: 'Apple',
    model: 'iPhone 16 Pro',
    serialized: true,
    variants: [{ id: 'phone-16-pro-256', label: '256GB · Natural', units: [{ id: 'pro-unit', branchId: 'branch-a', status: 'Available' }] }],
  },
  {
    id: 'case-clear',
    brand: 'Cellio',
    model: 'Clear Case',
    category: 'Accessories',
    serialized: false,
    variants: [{
      id: 'case-clear-one',
      label: 'iPhone 16 · Clear',
      sellingPrice: 499,
      purchasePrice: 180,
      qtyByBranch: { 'branch-a': 8, 'branch-b': 2 },
    }],
  },
];

test('serialized order resolves only the exact allocated unit and branch', () => {
  const result = resolveExactInventoryAllocation(products, {
    productId: 'phone-16',
    variantId: 'phone-16-128-black',
    unitId: 'unit-a',
    branchId: 'branch-a',
    imei1: '111111111111111',
    qty: 1,
  }, 'ORDER-1');

  assert.equal(result.ok, true);
  assert.equal(result.product.id, 'phone-16');
  assert.equal(result.variant.id, 'phone-16-128-black');
  assert.equal(result.unit.id, 'unit-a');
  assert.equal(result.branchId, 'branch-a');
});

test('missing exact IDs never fall back to the first available device by name', () => {
  const result = resolveExactInventoryAllocation(products, {
    model: 'iPhone 16',
    qty: 1,
  }, 'ORDER-2');

  assert.equal(result.ok, false);
  assert.match(result.error, /exact product and variant identifiers/);
});

test('a unit from a different branch is rejected', () => {
  const result = resolveExactInventoryAllocation(products, {
    productId: 'phone-16',
    variantId: 'phone-16-128-black',
    unitId: 'unit-b',
    branchId: 'branch-a',
    qty: 1,
  }, 'ORDER-3');

  assert.equal(result.ok, false);
  assert.match(result.error, /not held by the order branch/);
});

test('a reserved unit cannot be taken by another order', () => {
  const result = resolveExactInventoryAllocation(products, {
    productId: 'phone-16',
    variantId: 'phone-16-128-black',
    unitId: 'unit-held',
    branchId: 'branch-a',
    qty: 1,
  }, 'ORDER-NEW');

  assert.equal(result.ok, false);
  assert.match(result.error, /no longer available/);
});

test('a unit already held for the same order can be safely resumed', () => {
  const result = resolveExactInventoryAllocation(products, {
    productId: 'phone-16',
    variantId: 'phone-16-128-black',
    unitId: 'unit-own-hold',
    branchId: 'branch-a',
    qty: 1,
  }, 'ORDER-1');

  assert.equal(result.ok, true);
  assert.equal(result.unit.id, 'unit-own-hold');
});

test('an IMEI mismatch is rejected even when the unit ID is supplied', () => {
  const result = resolveExactInventoryAllocation(products, {
    productId: 'phone-16',
    variantId: 'phone-16-128-black',
    unitId: 'unit-a',
    branchId: 'branch-a',
    imei1: '999999999999999',
    qty: 1,
  }, 'ORDER-4');

  assert.equal(result.ok, false);
  assert.match(result.error, /IMEI1 does not match/);
});

test('serialized orders cannot consume multiple physical units through one unit ID', () => {
  const result = resolveExactInventoryAllocation(products, {
    productId: 'phone-16',
    variantId: 'phone-16-128-black',
    unitId: 'unit-a',
    branchId: 'branch-a',
    qty: 2,
  }, 'ORDER-5');

  assert.equal(result.ok, false);
  assert.match(result.error, /one exact physical unit/);
});

test('non-serialized accessory inventory uses exact variant, branch and quantity', () => {
  const result = resolveExactInventoryAllocation(products, {
    productId: 'case-clear',
    variantId: 'case-clear-one',
    branchId: 'branch-a',
    qty: 3,
  }, 'ORDER-6');

  assert.equal(result.ok, true);
  assert.equal(result.unit, null);
  assert.equal(result.qty, 3);
  assert.equal(result.branchId, 'branch-a');
});

test('non-serialized stock shortage is rejected without substituting another branch', () => {
  const result = resolveExactInventoryAllocation(products, {
    productId: 'case-clear',
    variantId: 'case-clear-one',
    branchId: 'branch-b',
    qty: 3,
  }, 'ORDER-7');

  assert.equal(result.ok, false);
  assert.match(result.error, /does not have enough quantity/);
});
