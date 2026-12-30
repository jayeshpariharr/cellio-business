import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isCellioMarketplaceInvoice,
  buildA4InvoiceHtml,
} from '../src/utils/invoiceTemplates.js';
import { createImmutablePolicySnapshot, DEFAULT_POLICY_TEMPLATES } from '../src/utils/policyEngine.js';

const seller = {
  name: 'Shree Ganesh Mobiles LLP',
  address: 'Shop 12, Heena Arcade, Vapi, Gujarat 396195',
  phone: '+91 98250 11111',
  email: 'billing@shreeganeshmobiles.example',
  gstStatus: 'GSTIN: 24ABCDE1234F1Z5',
  gstin: '24ABCDE1234F1Z5',
};

test('Workflow A (Walk-in): Template A shows merchant branding primary, subtle Cellio footer & ₹0 fee', () => {
  assert.equal(isCellioMarketplaceInvoice('walk_in'), false);
  const html = buildA4InvoiceHtml({
    id: 'INV-1010',
    type: 'Sale',
    source: 'walk_in',
    date: '2026-12-30',
    customerName: 'Ramesh Patel',
    items: [{ name: 'Samsung Galaxy A55', imei: '356789012345678', qty: 1, unitPrice: 34999, cost: 32000, taxRate: 18 }],
    taxAmount: 6300,
    total: 41299,
    payments: [{ mode: 'UPI', amount: 41299 }],
  }, seller);

  assert.match(html, /Shree Ganesh Mobiles LLP/);
  assert.match(html, /Invoice generated using Cellio Business\./);
  assert.doesNotMatch(html, /Cellio Marketplace<\/span>/);
  assert.doesNotMatch(html, /32000|32,000/);
  assert.doesNotMatch(html, /commission/i);
});

test('Workflow B (Cellio Auto-Invoice): Template B displays marketplace + actual merchant GSTIN & Policy Snapshot', () => {
  assert.equal(isCellioMarketplaceInvoice('cellio_marketplace'), true);
  const snap = createImmutablePolicySnapshot({
    invoiceId: 'INVM-1002',
    items: [{ name: 'Pixel 10A', category: 'Smartphone', imei: '359911223344556' }],
    policies: DEFAULT_POLICY_TEMPLATES,
    businessName: seller.name,
    purchaseDate: '2026-12-30',
  });
  const html = buildA4InvoiceHtml({
    id: 'INVM-1002',
    type: 'Sale',
    workflow: 'auto_cellio_marketplace',
    stage: 'issued_pre_dispatch',
    source: 'cellio_marketplace',
    cellioOrderId: 'DSP-9088',
    date: '2026-12-30',
    customerName: 'Cellio Customer',
    items: [{ name: 'Pixel 10A 8/128GB', imei: '359911223344556', qty: 1, unitPrice: 42999, cost: 33800, taxRate: 18 }],
    taxInclusive: true,
    taxAmount: 6559,
    total: 42999,
    payments: [{ mode: 'Online Prepaid (Cellio)', amount: 42999 }],
    policySnapshot: snap,
  }, seller);

  assert.match(html, /Cellio Marketplace/);
  assert.match(html, /Actual Tax Supplier:<\/strong> Shree Ganesh Mobiles LLP/);
  assert.match(html, /GSTIN: 24ABCDE1234F1Z5/);
  assert.match(html, /Seller Inv #: <strong>INVM-1002<\/strong>/);
  assert.match(html, /Cellio Order #: <strong>DSP-9088<\/strong>/);
  assert.match(html, /POLREF-INVM1002/);
  assert.doesNotMatch(html, /33800|33,800/);
  assert.doesNotMatch(html, /commission/i);
});
