/**
 * Cellio Business — Professional A4 Invoice Engine (Template A & Template B)
 *
 * - Template A (Walk-in / Direct / WhatsApp / Merchant Website):
 *     Merchant identity primary. NO prominent Cellio logo in header.
 *     Subtle footer naming Cellio purely as software provider.
 *
 * - Template B (Cellio Marketplace / Cellio Reservation):
 *     Equal-prominence Cellio marketplace name & actual seller legal name
 *     (aligned with Consumer Protection E-Commerce Amendment Rules, 2026).
 *     Actual merchant remains tax supplier under merchant's GSTIN.
 *
 * - Strictly excludes internal purchase costs, margins, and Cellio commission.
 */

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (n) => `₹${(Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigits(n) {
  if (n < 20) return ONES[n];
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ''}`;
}

function threeDigits(n) {
  const h = Math.floor(n / 100);
  const r = n % 100;
  return `${h ? `${ONES[h]} Hundred` : ''}${h && r ? ' ' : ''}${r ? twoDigits(r) : ''}`;
}

export function numberToIndianWords(amount) {
  const num = Math.max(0, Math.round(Number(amount) || 0));
  if (num === 0) return 'Zero Rupees Only';
  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const rest = num % 1000;
  const parts = [];
  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (rest) parts.push(threeDigits(rest));
  return `${parts.join(' ')} Rupees Only`;
}

export function isCellioMarketplaceInvoice(source) {
  return source === 'cellio_marketplace' || source === 'cellio_reservation';
}

export function computeInvoiceTaxBreakdown(items = [], { discount = 0, exchangeCredit = 0, taxInclusive = false, interState = false, applyTax = true } = {}) {
  const subtotal = items.reduce((s, it) => s + (Number(it.unitPrice) || 0) * (Number(it.qty) || 1), 0);
  const totalDisc = Math.max(0, Number(discount) || 0);
  const discFactor = subtotal > 0 ? Math.max(0, (subtotal - totalDisc) / subtotal) : 1;

  let taxableTotal = 0;
  let totalTax = 0;
  const lineRows = items.map((it) => {
    const lineGross = (Number(it.unitPrice) || 0) * (Number(it.qty) || 1);
    const lineAfterDisc = lineGross * discFactor;
    const rate = applyTax ? Math.max(0, Number(it.taxRate) || 0) : 0;
    let taxableValue = lineAfterDisc;
    let lineTax = 0;
    if (rate > 0) {
      if (taxInclusive) {
        taxableValue = lineAfterDisc / (1 + rate / 100);
        lineTax = lineAfterDisc - taxableValue;
      } else {
        lineTax = lineAfterDisc * (rate / 100);
      }
    }
    taxableTotal += taxableValue;
    totalTax += lineTax;
    return {
      ...it,
      hsn: it.hsn || '8517',
      unit: it.unit || 'NOS',
      taxableValue: Math.round(taxableValue * 100) / 100,
      taxRateApplied: rate,
      lineTax: Math.round(lineTax * 100) / 100,
      lineTotal: Math.round((taxableValue + lineTax) * 100) / 100,
    };
  });

  const beforeRound = Math.max(0, taxableTotal + totalTax - Math.max(0, Number(exchangeCredit) || 0));
  const grandTotal = Math.round(beforeRound);
  const roundOff = Math.round((grandTotal - beforeRound) * 100) / 100;

  return {
    lineRows,
    subtotal: Math.round(subtotal * 100) / 100,
    discount: Math.round(totalDisc * 100) / 100,
    taxableTotal: Math.round(taxableTotal * 100) / 100,
    cgst: interState ? 0 : Math.round((totalTax / 2) * 100) / 100,
    sgst: interState ? 0 : Math.round((totalTax / 2) * 100) / 100,
    igst: interState ? Math.round(totalTax * 100) / 100 : 0,
    totalTax: Math.round(totalTax * 100) / 100,
    exchangeCredit: Math.round((Number(exchangeCredit) || 0) * 100) / 100,
    roundOff,
    grandTotal,
    amountInWords: numberToIndianWords(grandTotal),
  };
}

export function buildA4InvoiceHtml(inv, business = {}) {
  const isMp = isCellioMarketplaceInvoice(inv.source);
  const gstRegistered = Boolean(business.gstin || /gst/i.test(business.gstStatus || ''));
  const docTitle = inv.type === 'Quotation'
    ? 'QUOTATION'
    : (inv.status === 'Reversed' || inv.status === 'Returned' ? 'CREDIT NOTE / SALES RETURN' : (gstRegistered && inv.taxAmount > 0 ? 'TAX INVOICE' : (gstRegistered ? 'BILL OF SUPPLY' : 'RETAIL INVOICE')));

  const breakdown = computeInvoiceTaxBreakdown(inv.items || [], {
    discount: inv.discount || 0,
    exchangeCredit: inv.exchangeCredit || 0,
    taxInclusive: Boolean(inv.taxInclusive),
    interState: Boolean(inv.interState),
    applyTax: inv.applyTax !== undefined ? Boolean(inv.applyTax) : Number(inv.taxAmount) > 0,
  });

  const rowsHtml = breakdown.lineRows.map((it, idx) => `
    <tr>
      <td style="text-align:center">${idx + 1}</td>
      <td>
        <strong>${esc(it.name)}</strong>
        ${it.imei ? `<div style="font-size:10px;color:#475569;font-family:monospace">IMEI/SN: ${esc(it.imei)}</div>` : ''}
        ${it.warranty ? `<div style="font-size:10px;color:#475569">Warranty: ${esc(it.warranty)}</div>` : ''}
      </td>
      <td style="text-align:center">${esc(it.hsn)}</td>
      <td style="text-align:center">${esc(it.qty)} ${esc(it.unit)}</td>
      <td style="text-align:right">${fmt(it.unitPrice)}</td>
      <td style="text-align:right">${fmt(it.taxableValue)}</td>
      <td style="text-align:center">${it.taxRateApplied}%</td>
      <td style="text-align:right">${fmt(it.lineTotal)}</td>
    </tr>
  `).join('');

  const headerHtml = isMp ? `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0F172A;padding-bottom:12px;margin-bottom:14px;">
      <div>
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:8px;">
          <span style="font-size:16px;font-weight:800;color:#1458DD;">Cellio Marketplace</span>
          <span style="color:#94A3B8">|</span>
          <span style="font-size:16px;font-weight:800;color:#0F172A;">${esc(business.name || 'Seller Name')}</span>
        </div>
        <div style="font-size:11px;color:#334155;"><strong>Actual Tax Supplier:</strong> ${esc(business.name || '')}</div>
        <div style="font-size:11px;color:#334155;">${esc(business.address || '')}</div>
        <div style="font-size:11px;color:#334155;">${esc(business.phone || '')} · ${esc(business.gstStatus || '')}</div>
        <div style="font-size:10px;color:#64748B;margin-top:3px;">Marketplace Support: support@cellio.in (Tax Invoice issued by seller above)</div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:15px;font-weight:800;">${esc(docTitle)}</div>
        <div style="font-size:11px;font-family:monospace;">Seller Inv #: <strong>${esc(inv.id)}</strong></div>
        <div style="font-size:11px;font-family:monospace;">Cellio Order #: <strong>${esc(inv.cellioOrderId || inv.id)}</strong></div>
        <div style="font-size:11px;color:#475569;">Date: ${esc(inv.date)} ${esc(inv.time || '')}</div>
      </div>
    </div>
  ` : `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0F172A;padding-bottom:12px;margin-bottom:14px;">
      <div>
        <div style="font-size:19px;font-weight:800;color:#0F172A;">${esc(business.name || 'Merchant Name')}</div>
        <div style="font-size:11px;color:#334155;margin-top:3px;">${esc(business.address || '')}</div>
        <div style="font-size:11px;color:#334155;">Phone: ${esc(business.phone || '')} · Email: ${esc(business.email || '')}</div>
        <div style="font-size:11px;color:#0F172A;font-weight:700;margin-top:2px;">${esc(business.gstStatus || 'GST / Registration details')}</div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:16px;font-weight:800;">${esc(docTitle)}</div>
        <div style="font-size:12px;font-family:monospace;margin-top:3px;">Invoice #: <strong>${esc(inv.id)}</strong></div>
        <div style="font-size:11px;color:#475569;">Date: ${esc(inv.date)} ${esc(inv.time || '')}</div>
        <div style="font-size:10px;color:#475569;">Place of Supply: ${esc(inv.placeOfSupply || 'Gujarat (24)')}</div>
      </div>
    </div>
  `;

  const footerHtml = isMp
    ? `<div style="margin-top:24px;border-top:1px solid #CBD5E1;padding-top:8px;font-size:10px;color:#475569;text-align:center;">
         Cellio Marketplace facilitated this order. The tax supplier named above (${esc(business.name || 'Seller')}) is legally responsible for GST invoicing, product warranty, and fulfilment.
       </div>`
    : `<div style="margin-top:24px;border-top:1px solid #CBD5E1;padding-top:8px;font-size:10px;color:#64748B;text-align:center;">
         Invoice generated using Cellio Business.<br/>
         Cellio connects customers with local electronics retailers and provides digital business management solutions.
       </div>`;

  const snap = inv.policySnapshot;
  const policySectionHtml = snap && Array.isArray(snap.items) && snap.items.length > 0 ? `
    <div style="margin-top:14px;border:1px solid #CBD5E1;border-radius:4px;padding:9px 10px;font-size:10.5px;background:#F8FAFC;page-break-inside:avoid;">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #E2E8F0;padding-bottom:4px;margin-bottom:6px;">
        <strong style="font-size:11px;color:#0F172A;">Warranty &amp; Product Policies (Immutable Snapshot)</strong>
        <span style="font-family:monospace;font-size:10px;color:#1458DD;">Ref: ${esc(snap.refCode)}</span>
      </div>
      ${snap.items.map((pi) => `
        <div style="margin-bottom:4px;">
          <strong>${esc(pi.itemName)}</strong>:
          ${esc(pi.warrantyProvider)} ·
          ${pi.warrantyDurationMonths > 0 ? `${pi.warrantyDurationMonths} mo (${esc(pi.warrantyStartDate)} to ${esc(pi.warrantyExpiryDate)})` : 'Standard terms'}
          · ${esc(pi.shortReturnSummary || '')}
        </div>
      `).join('')}
      <div style="margin-top:5px;padding-top:4px;border-top:1px dashed #CBD5E1;color:#475569;display:flex;justify-content:space-between;gap:8px;font-size:9.5px;">
        <span>Full terms stored digitally under <strong>${esc(snap.digitalLink || `#policy/${snap.refCode}`)}</strong> (QR printed from live server URL in production).</span>
        <span style="white-space:nowrap;">Locked: ${esc(snap.issuedDate || '')}</span>
      </div>
    </div>
  ` : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${esc(docTitle)} — ${esc(inv.id)}</title>
<style>
  @page { size: A4 portrait; margin: 12mm; }
  body { font-family: Arial, Helvetica, sans-serif; color: #0F172A; background: #FFFFFF; margin: 0; padding: 12px; font-size: 12px; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; }
  thead { display: table-header-group; }
  th, td { border: 1px solid #CBD5E1; padding: 7px 8px; vertical-align: top; }
  th { background: #F1F5F9; font-size: 11px; text-transform: uppercase; }
  tr { page-break-inside: avoid; }
  @media print { .no-print { display: none !important; } body { padding: 0; } }
</style>
</head>
<body>
  ${headerHtml}
  <div style="display:flex;justify-content:space-between;gap:16px;font-size:11px;margin-bottom:10px;">
    <div style="flex:1;border:1px solid #CBD5E1;padding:8px;border-radius:4px;">
      <strong>Bill To:</strong> ${esc(inv.customerName || 'Walk-in Customer')}
      ${inv.customerPhone ? `<div>Phone: ${esc(inv.customerPhone)}</div>` : ''}
      ${inv.customerGstin ? `<div>Customer GSTIN: ${esc(inv.customerGstin)}</div>` : ''}
    </div>
    <div style="flex:1;border:1px solid #CBD5E1;padding:8px;border-radius:4px;">
      <strong>Payment Status:</strong> ${inv.udhariAmount > 0 ? `Partial / Due ${fmt(inv.udhariAmount)}` : 'Paid'}<br/>
      <strong>Modes:</strong> ${esc((inv.payments || []).map((p) => `${p.mode} ₹${p.amount}`).join(', ') || 'Cash / UPI')}<br/>
      <strong>Source:</strong> ${esc(inv.source || 'walk_in')}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:32px">#</th>
        <th style="text-align:left">Description &amp; IMEI/SN</th>
        <th style="width:65px">HSN</th>
        <th style="width:60px">Qty</th>
        <th style="width:85px;text-align:right">Rate</th>
        <th style="width:85px;text-align:right">Taxable</th>
        <th style="width:52px">GST</th>
        <th style="width:90px;text-align:right">Total</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>

  <div style="display:flex;justify-content:space-between;gap:16px;margin-top:12px;">
    <div style="flex:1;font-size:11px;">
      <div><strong>Amount in Words:</strong><br/>${esc(breakdown.amountInWords)}</div>
      <div style="margin-top:8px;color:#475569;"><strong>Warranty &amp; Returns:</strong> Standard manufacturer warranty applies on sealed devices. Retain this invoice for claims.</div>
      ${inv.gifts ? `<div style="margin-top:6px;"><strong>Included Gifts:</strong> ${esc(inv.gifts)}</div>` : ''}
    </div>
    <div style="width:240px;font-size:11px;border:1px solid #CBD5E1;padding:8px;">
      <div style="display:flex;justify-content:space-between;"><span>Subtotal</span><span>${fmt(breakdown.subtotal)}</span></div>
      ${breakdown.discount > 0 ? `<div style="display:flex;justify-content:space-between;"><span>Discount</span><span>-${fmt(breakdown.discount)}</span></div>` : ''}
      ${breakdown.totalTax > 0 ? (inv.interState
        ? `<div style="display:flex;justify-content:space-between;"><span>IGST</span><span>${fmt(breakdown.igst)}</span></div>`
        : `<div style="display:flex;justify-content:space-between;"><span>CGST</span><span>${fmt(breakdown.cgst)}</span></div><div style="display:flex;justify-content:space-between;"><span>SGST</span><span>${fmt(breakdown.sgst)}</span></div>`) : ''}
      ${breakdown.exchangeCredit > 0 ? `<div style="display:flex;justify-content:space-between;"><span>Exchange Credit</span><span>-${fmt(breakdown.exchangeCredit)}</span></div>` : ''}
      ${breakdown.roundOff !== 0 ? `<div style="display:flex;justify-content:space-between;"><span>Round Off</span><span>${fmt(breakdown.roundOff)}</span></div>` : ''}
      <div style="display:flex;justify-content:space-between;border-top:1px solid #0F172A;margin-top:5px;padding-top:5px;font-size:14px;font-weight:800;">
        <span>Grand Total</span><span>${fmt(breakdown.grandTotal)}</span>
      </div>
    </div>
  </div>

  ${policySectionHtml}

  <div style="margin-top:28px;display:flex;justify-content:flex-end;font-size:11px;">
    <div style="text-align:center;min-width:190px;border-top:1px solid #0F172A;padding-top:4px;">
      Authorised Signatory<br/><strong>${esc(business.name || '')}</strong>
    </div>
  </div>
  ${footerHtml}
</body>
</html>`;
}

export function openA4InvoicePrintWindow(inv, business = {}, { autoPrint = true } = {}) {
  if (typeof window === 'undefined') return false;
  const html = buildA4InvoiceHtml(inv, business);
  const win = window.open('', '_blank', 'width=900,height=720');
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  if (autoPrint) {
    setTimeout(() => {
      try { win.focus(); win.print(); } catch { /* ignore popup restrictions */ }
    }, 220);
  }
  return true;
}
