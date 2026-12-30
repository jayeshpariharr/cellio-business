import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_REPAIR_RATE_CARDS,
  DEFAULT_TECHNICIANS,
  REPAIR_LIFECYCLE_STAGES,
  sanitizeRepairOfferForCustomer,
  sanitizeRepairOfferForTechnician,
  sanitizeBookingForCustomer,
  checkTechnicianEligibility,
  createRepairDispatchRequest,
  acceptRepairJobAtomically,
  advanceOrRotateRepairDispatch,
  createRevisedQuote,
  buildCellioCustomerRepairInvoiceHtml,
  buildTechnicianSubcontractInvoiceHtml,
} from '../src/utils/repairMarketplaceEngine.js';

const s24Card = DEFAULT_REPAIR_RATE_CARDS.find((r) => r.id === 'RC-S24-DSP-GEN');

test('Customer & Technician views strictly isolate confidential financial values & hide Cellio spread', () => {
  const custOffer = sanitizeRepairOfferForCustomer(s24Card);
  const techOffer = sanitizeRepairOfferForTechnician(s24Card);

  assert.equal(custOffer.customerPrice, 4500);
  assert.equal('technicianPayout' in custOffer, false);
  assert.equal('techMargin' in custOffer, false);
  assert.doesNotMatch(JSON.stringify(custOffer), /\b(4000|3200|500)\b/);

  assert.equal(techOffer.fixedPayout, 4000);
  assert.equal('customerPrice' in techOffer, false);
  assert.doesNotMatch(JSON.stringify(techOffer), /\b(4500|500)\b/);
});

test('Customer booking status hides technician personal name, phone & branding', () => {
  const view = sanitizeBookingForCustomer({
    id: 'CLR-801',
    brand: 'Samsung',
    model: 'Galaxy S24',
    repairType: 'Display replacement',
    partQuality: 'genuine_service_pack',
    status: 'Technician Assigned',
    customerPrice: 4500,
    assignedTechId: 'TECH-01',
    technicianName: 'Rajesh Verma',
    technicianPhone: '9825011111',
  });
  const json = JSON.stringify(view);
  assert.equal(view.brandLabel, 'Cellio Repair');
  assert.doesNotMatch(json, /Rajesh|9825011111|TECH-01/);
});

test('2-minute simultaneous broadcast + atomic accept blocks duplicate assignment', () => {
  const d0 = createRepairDispatchRequest({
    id: 'CLR-900',
    brand: 'Samsung',
    repairType: 'Display replacement',
    serviceArea: 'Vapi',
    partQuality: 'genuine_service_pack',
    rateCardId: 'RC-S24-DSP-GEN',
    partsWarrantyDays: 180,
  }, DEFAULT_TECHNICIANS);

  assert.equal(d0.status, 'broadcast_2min');
  assert.equal(d0.eligibleIds.length, 3);

  const first = acceptRepairJobAtomically(d0, 'TECH-02');
  assert.equal(first.ok, true);
  assert.equal(first.dispatch.assignedTechId, 'TECH-02');

  const second = acceptRepairJobAtomically(first.dispatch, 'TECH-01');
  assert.equal(second.ok, false);
  assert.match(second.error, /already assigned/i);
});

test('Fair rotational allocation after 120s picks lowest recent jobs count first', () => {
  const d0 = createRepairDispatchRequest({
    id: 'CLR-901',
    brand: 'Samsung',
    repairType: 'Display replacement',
    serviceArea: 'Vapi',
    partQuality: 'genuine_service_pack',
    rateCardId: 'RC-S24-DSP-GEN',
    partsWarrantyDays: 180,
  }, DEFAULT_TECHNICIANS);

  const rotated = advanceOrRotateRepairDispatch(d0, DEFAULT_TECHNICIANS, { addSec: 125 });
  assert.equal(rotated.status, 'rotational_queue');
  assert.equal(rotated.notifiedIds[0], 'TECH-03'); // recentJobsCount: 0
});

test('Eligibility filter rejects missing skill or unsupported warranty', () => {
  const res = checkTechnicianEligibility(DEFAULT_TECHNICIANS[1], {
    brand: 'Apple',
    repairType: 'Motherboard repair',
    serviceArea: 'Vapi',
    partQuality: 'genuine_service_pack',
    partsWarrantyDays: 180,
  });
  assert.equal(res.eligible, false);
});

test('9-stage repair lifecycle & revised quote pauses job until customer approves', () => {
  assert.equal(REPAIR_LIFECYCLE_STAGES.length, 9);
  assert.equal(REPAIR_LIFECYCLE_STAGES[0], 'Request Received');
  assert.equal(REPAIR_LIFECYCLE_STAGES[8], 'Completed');

  const rq = createRevisedQuote({ id: 'CLR-801', timeline: [] }, { addedAmount: 950, reason: 'Charging sub-board corroded' });
  assert.equal(rq.ok, true);
  assert.equal(rq.job.pausedForApproval, true);
  assert.equal(rq.job.revisedQuote.status, 'pending_customer_approval');
});

test('Separate Cellio Customer A4 Invoice & Technician Subcontract Invoice protect confidentiality', () => {
  const job = {
    id: 'CLR-801',
    brand: 'Samsung',
    model: 'Galaxy S24',
    variant: '8GB / 256GB',
    repairType: 'Display replacement',
    partQuality: 'genuine_service_pack',
    customerName: 'Ananya Mehta',
    customerPrice: 4500,
    partCharge: 3600,
    labourCharge: 900,
    technicianPayout: 4000,
    partsWarrantyDays: 180,
    labourWarrantyDays: 90,
  };

  const custHtml = buildCellioCustomerRepairInvoiceHtml(job);
  assert.match(custHtml, /Cellio Repair/);
  assert.match(custHtml, /CLR-801/);
  assert.doesNotMatch(custHtml, /Rajesh Verma|4000|4,000/);

  const techHtml = buildTechnicianSubcontractInvoiceHtml(job, DEFAULT_TECHNICIANS[0]);
  assert.match(techHtml, /4,000/);
  assert.doesNotMatch(techHtml, /4,500|4500/);
});
