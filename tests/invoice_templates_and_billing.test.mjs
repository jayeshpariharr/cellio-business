import test from 'node:test';
import assert from 'node:assert/strict';
import {
  numberToIndianWords,
  isCellioMarketplaceInvoice,
  computeInvoiceTaxBreakdown,
  buildA4InvoiceHtml,
} from '../src/utils/invoiceTemplates.js';

const sampleBusiness = {
  name: 'Shree Ganesh Mobiles LLP',
  address: 'Shop 12, Heena Arcade, Gunjan, Vapi, Gujarat 396195',
  phone: '+91 98250 11111',
  email: 'billing@shreeganeshmobiles.example',
  gstStatus: 'GSTIN: 24ABCDE1234F1Z5',
  gstin: '24ABCDE1234F1Z5',
};

test('numberToIndianWords formats zero, thousands, lakhs and crores accurately', () => {
  assert.equal(numberToIndianWords(0), 'Zero Rupees Only');
  assert.equal(numberToIndianWords(850), 'Eight Hundred Fifty Rupees Only');
  assert.equal(numberToIndianWords(17200), 'Seventeen Thousand Two Hundred Rupees Only');
  assert.equal(numberToIndianWords(125430), 'One Lakh Twenty Five Thousand Four Hundred Thirty Rupees Only');
  assert.equal(numberToIndianWords(20500000), 'Two Crore Five Lakh Rupees Only');
});

test('isCellioMarketplaceInvoice maps direct sources to Template A and Cellio sources to Template B', () => {
  assert.equal(isCellioMarketplaceInvoice('walk_in'), false);
  assert.equal(isCellioMarketplaceInvoice('direct_customer'), false);
  assert.equal(isCellioMarketplaceInvoice('merchant_whatsapp'), false);
  assert.equal(isCellioMarketplaceInvoice('merchant_website'), false);
  assert.equal(isCellioMarketplaceInvoice('b2b'), false);
  assert.equal(isCellioMarketplaceInvoice('cellio_marketplace'), true);
  assert.equal(isCellioMarketplaceInvoice('cellio_reservation'), true);
});

test('computeInvoiceTaxBreakdown supports tax-exclusive non-18% GST rates and CGST/SGST split', () => {
  const res = computeInvoiceTaxBreakdown(
    [
      { name: 'Phone', unitPrice: 10000, qty: 1, taxRate: 12 },
      { name: 'Cover', unitPrice: 500, qty: 1, taxRate: 5 },
      { name: 'Monitor', unitPrice: 10000, qty: 1, taxRate: 28 },
    ],
    { discount: 0, exchangeCredit: 0, taxInclusive: false, interState: false, applyTax: true }
  );
  // Tax: 1200 + 25 + 2800 = 4025
  assert.equal(res.taxableTotal, 20500);
  assert.equal(res.totalTax, 4025);
  assert.equal(res.cgst, 2012.5);
  assert.equal(res.sgst, 2012.5);
  assert.equal(res.igst, 0);
  assert.equal(res.grandTotal, 24525);
});

test('computeInvoiceTaxBreakdown supports tax-inclusive pricing, inter-state IGST, 0% exempt & round-off', () => {
  const incl = computeInvoiceTaxBreakdown(
    [{ name: 'Sealed Smartphone', unitPrice: 11800, qty: 1, taxRate: 18 }],
    { taxInclusive: true, interState: true, applyTax: true }
  );
  assert.equal(incl.taxableTotal, 10000);
  assert.equal(incl.totalTax, 1800);
  assert.equal(incl.igst, 1800);
  assert.equal(incl.cgst, 0);
  assert.equal(incl.sgst, 0);
  assert.equal(incl.grandTotal, 11800);

  const exempt = computeInvoiceTaxBreakdown(
    [{ name: 'RePick Phone (0% test)', unitPrice: 14999.4, qty: 1, taxRate: 0 }],
    { taxInclusive: false, interState: false, applyTax: true }
  );
  assert.equal(exempt.totalTax, 0);
  assert.equal(exempt.grandTotal, 14999);
  assert.equal(exempt.roundOff, -0.4);
});

test('Template A (walk-in) puts merchant primary, subtle Cellio footer, no prominent Cellio header, no cost/commission', () => {
  const html = buildA4InvoiceHtml({
    id: 'INV-1001',
    type: 'Sale',
    source: 'walk_in',
    date: '2026-12-30',
    time: '11:30',
    customerName: 'Ramesh Patel',
    customerPhone: '9999900000',
    items: [{ name: 'Moto G86 Power 8/128', imei: '356789012345678', hsn: '8517', qty: 1, unitPrice: 17200, cost: 15100, taxRate: 18 }],
    discount: 0,
    exchangeCredit: 0,
    taxAmount: 3096,
    total: 20296,
    udhariAmount: 0,
    payments: [{ mode: 'UPI', amount: 20296 }],
  }, sampleBusiness);

  assert.match(html, /Shree Ganesh Mobiles LLP/);
  assert.match(html, /Invoice generated using Cellio Business\./);
  assert.match(html, /Cellio connects customers with local electronics retailers/);
  assert.doesNotMatch(html, /Cellio Marketplace<\/span>/);
  assert.doesNotMatch(html, /15100|15,100/); // purchase cost MUST never leak
  assert.doesNotMatch(html, /commission/i);   // commission MUST never leak
  assert.match(html, /@page\s*\{\s*size:\s*A4 portrait/i);
  assert.match(html, /thead\s*\{\s*display:\s*table-header-group/i);
});

test('Template B (cellio_marketplace / cellio_reservation) shows equal-prominence Cellio & actual seller GSTIN', () => {
  const html = buildA4InvoiceHtml({
    id: 'INV-1002',
    type: 'Sale',
    source: 'cellio_reservation',
    cellioOrderId: 'VM-4402',
    date: '2026-12-30',
    time: '14:15',
    customerName: 'Priya Shah',
    items: [{ name: 'iPhone 16 128GB', imei: '359988776655443', hsn: '8517', qty: 1, unitPrice: 74900, cost: 71000, taxRate: 18 }],
    discount: 0,
    exchangeCredit: 0,
    taxAmount: 13482,
    total: 88382,
    udhariAmount: 0,
    payments: [{ mode: 'UPI', amount: 88382 }],
    gifts: 'Back Cover + 9H Glass',
  }, sampleBusiness);

  assert.match(html, /Cellio Marketplace/);
  assert.match(html, /Shree Ganesh Mobiles LLP/);
  assert.match(html, /Seller Inv #: <strong>INV-1002<\/strong>/);
  assert.match(html, /Cellio Order #: <strong>VM-4402<\/strong>/);
  assert.match(html, /GSTIN: 24ABCDE1234F1Z5/);
  assert.match(html, /Back Cover \+ 9H Glass/);
  assert.doesNotMatch(html, /71000|71,000/); // purchase cost MUST never leak
  assert.doesNotMatch(html, /commission/i);   // commission MUST never leak
});

test('Returned invoice renders as Credit Note / Sales Return', () => {
  const html = buildA4InvoiceHtml({
    id: 'INV-1003',
    type: 'Sale',
    status: 'Returned',
    source: 'walk_in',
    date: '2026-12-30',
    customerName: 'Amit Desai',
    items: [{ name: 'Adapter 20W', qty: 1, unitPrice: 1200, taxRate: 18 }],
    taxAmount: 216,
    total: 1416,
  }, sampleBusiness);
  assert.match(html, /CREDIT NOTE \/ SALES RETURN/);
});

test('Signed negative gross profit math preserves losses without clamping to zero', () => {
  const breakdown = computeInvoiceTaxBreakdown(
    [{ name: 'Clearance Phone', unitPrice: 9000, qty: 1, taxRate: 0 }],
    { discount: 500, taxInclusive: false, applyTax: false }
  );
  const costTotal = 10200;
  const grossProfit = Math.round((breakdown.taxableTotal - costTotal) * 100) / 100;
  assert.equal(grossProfit, -1700);
});
