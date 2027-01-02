/**
 * Non-Serialized Quantity-Based Accessories Inventory & Retail POS Engine.
 * Founder decision: Accessories belong inside Cellio Business ERP with SKU/barcode/quantity tracking
 * — never forced into smartphone IMEI tracking.
 */

export function createAccessorySku(input = {}) {
  if (input.imei1 || input.imei2 || input.imei) {
    return { ok: false, error: 'Accessories use quantity-based tracking, not IMEI tracking.' };
  }
  const skuCode = String(input.skuCode || '').trim();
  const title = String(input.title || '').trim();
  const branchId = String(input.branchId || '').trim();
  if (!skuCode || !title || !branchId) {
    return { ok: false, error: 'skuCode, title, and branchId are required.' };
  }
  const qtyAvailable = Number(input.qtyAvailable ?? 0);
  if (!Number.isSafeInteger(qtyAvailable) || qtyAvailable < 0) {
    return { ok: false, error: 'qtyAvailable must be a non-negative integer.' };
  }
  const lowStockThreshold = Number(input.lowStockThreshold ?? 5);
  const purchaseCostPaise = Math.max(0, Math.round(Number(input.purchaseCostPaise ?? 0)));
  const mrpPaise = Math.max(0, Math.round(Number(input.mrpPaise ?? 0)));
  const sellingPricePaise = Math.max(0, Math.round(Number(input.sellingPricePaise ?? 0)));

  return {
    ok: true,
    sku: {
      id: input.id || `acc-${skuCode.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      skuCode,
      barcode: input.barcode ? String(input.barcode).trim() : null,
      title,
      category: String(input.category || 'Accessories'),
      compatibility: String(input.compatibility || 'Universal'),
      branchId,
      trackingType: 'quantity',
      qtyAvailable,
      qtyReserved: 0,
      lowStockThreshold: Math.max(0, Math.floor(lowStockThreshold)),
      lowStock: qtyAvailable <= lowStockThreshold,
      purchaseCostPaise,
      mrpPaise,
      sellingPricePaise,
      marginPaise: sellingPricePaise - purchaseCostPaise,
      marginPct: sellingPricePaise > 0 ? Number((((sellingPricePaise - purchaseCostPaise) / sellingPricePaise) * 100).toFixed(1)) : 0,
      marketplaceEnabled: Boolean(input.marketplaceEnabled ?? false),
    },
  };
}

export function processAccessoryPosSale(sku, qtyInput, paymentMode = 'upi') {
  const qty = Number(qtyInput);
  if (!sku || sku.trackingType !== 'quantity') {
    return { ok: false, error: 'Invalid non-serialized accessory SKU.' };
  }
  if (!Number.isSafeInteger(qty) || qty < 1) {
    return { ok: false, error: 'Sale quantity must be a positive integer.' };
  }
  if (sku.qtyAvailable < qty) {
    return { ok: false, error: `Insufficient quantity (${sku.qtyAvailable} available).` };
  }
  const nextQty = sku.qtyAvailable - qty;
  const totalPaise = sku.sellingPricePaise * qty;
  return {
    ok: true,
    sku: {
      ...sku,
      qtyAvailable: nextQty,
      lowStock: nextQty <= sku.lowStockThreshold,
    },
    sale: {
      accessorySkuId: sku.id,
      skuCode: sku.skuCode,
      branchId: sku.branchId,
      channel: 'walk_in_pos',
      qty,
      unitPricePaise: sku.sellingPricePaise,
      totalPaise,
      commissionPaise: 0, // Walk-in POS sales ALWAYS carry zero marketplace commission
      invoiceBranding: 'merchant_walkin',
      paymentMode: String(paymentMode || 'upi'),
    },
  };
}

export function adjustAccessoryStock(sku, qtyDelta, reason = 'Manual adjustment') {
  const delta = Number(qtyDelta);
  if (!Number.isSafeInteger(delta) || delta === 0) {
    return { ok: false, error: 'qtyDelta must be a non-zero integer.' };
  }
  const nextQty = sku.qtyAvailable + delta;
  if (nextQty < 0) {
    return { ok: false, error: 'Adjustment cannot make accessory quantity negative.' };
  }
  return {
    ok: true,
    sku: {
      ...sku,
      qtyAvailable: nextQty,
      lowStock: nextQty <= sku.lowStockThreshold,
    },
    movement: {
      accessorySkuId: sku.id,
      branchId: sku.branchId,
      qtyDelta: delta,
      qtyAfter: nextQty,
      reason: String(reason || 'Manual adjustment'),
    },
  };
}

export function projectAccessoryForRole(sku, role = 'owner') {
  const financeAllowed = new Set(['owner', 'accountant', 'platform_admin']).has(String(role).toLowerCase());
  if (financeAllowed) return { ...sku };
  const { purchaseCostPaise, marginPaise, marginPct, ...safe } = sku;
  return safe;
}
