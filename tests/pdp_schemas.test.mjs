import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEVICE_CATEGORIES,
  getCategorySchema,
  summarizeInspection,
  buildPublicDevicePassport,
  UNIVERSAL_DEMO_DEVICES,
} from '../src/data/pdpSchemas.js';

test('All 12 universal electronic device categories have specs & RePick checks', () => {
  assert.equal(DEVICE_CATEGORIES.length, 12);
  const ids = DEVICE_CATEGORIES.map((c) => c.id);
  for (const req of ['smartphone', 'feature_phone', 'laptop', 'tablet', 'smartwatch', 'earbuds', 'gaming_console', 'camera', 'monitor', 'desktop_pc', 'speaker', 'other']) {
    assert.ok(ids.includes(req), `Missing category ${req}`);
    const sch = getCategorySchema(req);
    assert.ok(sch.highlights.length >= 4);
    assert.ok(sch.repickChecks.length >= 7);
    assert.ok(Object.keys(sch.specGroups).length >= 1);
  }
});

test('Battery-less categories (monitor, desktop_pc, gaming_console) hide battery section', () => {
  assert.equal(getCategorySchema('monitor').hasBattery, false);
  assert.equal(getCategorySchema('desktop_pc').hasBattery, false);
  assert.equal(getCategorySchema('gaming_console').hasBattery, false);
  assert.equal(getCategorySchema('smartphone').hasBattery, true);
  assert.equal(getCategorySchema('laptop').hasBattery, true);
  const passMon = buildPublicDevicePassport({ id: 'RP-9', category: 'monitor', brand: 'LG', model: '27GP850' });
  assert.equal(passMon.hasBattery, false);
  assert.equal(passMon.battery, null);
});

test('Inspection summary never claims 100% tested when any applicable check is untested', () => {
  const sch = getCategorySchema('monitor');
  const checks = Object.fromEntries(sch.repickChecks.map((k) => [k, 'Passed']));
  checks['Speakers (if built-in)'] = 'Not Applicable';
  const complete = summarizeInspection(checks, sch.repickChecks);
  assert.equal(complete.isComplete, true);
  assert.equal(complete.applicable, 9);
  assert.equal(complete.notApplicable, 1);

  checks['Stand / tilt stability'] = 'Not Tested';
  const incomplete = summarizeInspection(checks, sch.repickChecks);
  assert.equal(incomplete.isComplete, false);
  assert.equal(incomplete.notTested, 1);
  assert.match(incomplete.summaryLabel, /1 untested/);
});

test('Device Passport strips full IMEI, purchase cost, margin & PII', () => {
  const p = buildPublicDevicePassport({
    id: 'RP-00142',
    category: 'smartphone',
    brand: 'Apple',
    model: 'iPhone 13',
    imei: '358910000161999',
    purchaseCost: 22000,
    refurbCost: 1500,
    ownerPhone: '9876543210',
    batteryHealth: null,
  });
  const serialized = JSON.stringify(p);
  assert.equal(serialized.includes('358910000161999'), false);
  assert.equal(serialized.includes('22000'), false);
  assert.equal(serialized.includes('9876543210'), false);
  assert.equal(p.maskedIdentifier, '••••1999');
  assert.equal(p.battery.healthPct, 'Not measured');
});

test('Universal demo devices cover non-smartphone New & RePick experiences honestly', () => {
  assert.ok(UNIVERSAL_DEMO_DEVICES.length >= 8);
  const ear = UNIVERSAL_DEMO_DEVICES.find((d) => d.category === 'earbuds');
  assert.ok(ear.hygieneNote && ear.batteryHealth === null);
  const watch = UNIVERSAL_DEMO_DEVICES.find((d) => d.category === 'smartwatch');
  assert.ok(watch.waterCaveatNote);
});
