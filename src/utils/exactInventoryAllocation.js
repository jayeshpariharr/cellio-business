/**
 * Resolve a marketplace order to one exact merchant stock record.
 * Product names are display-only and are never used for stock allocation.
 */
export function resolveExactInventoryAllocation(products, orderInput = {}, orderId = '') {
  const productId = String(orderInput.productId || '').trim();
  const variantId = String(orderInput.variantId || '').trim();
  if (!productId || !variantId) {
    return { ok: false, error: 'Order is missing exact product and variant identifiers. Refresh the order before accepting it.' };
  }

  const product = (Array.isArray(products) ? products : []).find((item) => item.id === productId);
  if (!product) return { ok: false, error: 'The ordered product is not present in this branch catalogue.' };

  const variant = (product.variants || []).find((item) => item.id === variantId);
  if (!variant) return { ok: false, error: 'The ordered variant does not belong to the selected product.' };

  const qty = Number(orderInput.qty ?? 1);
  if (!Number.isSafeInteger(qty) || qty < 1) {
    return { ok: false, error: 'Order quantity must be a positive whole number.' };
  }

  if (product.serialized) {
    if (qty !== 1) {
      return { ok: false, error: 'A serialized device order must resolve to one exact physical unit.' };
    }

    const unitId = String(orderInput.inventoryUnitId || orderInput.unitId || '').trim();
    if (!unitId) {
      return { ok: false, error: 'The order has no exact IMEI/unit allocation. Stock was not changed.' };
    }

    const unit = (variant.units || []).find((item) => item.id === unitId);
    if (!unit) return { ok: false, error: 'The selected IMEI/unit does not belong to the ordered variant.' };

    const branchId = String(orderInput.branchId || unit.branchId || '').trim();
    if (!branchId || unit.branchId !== branchId) {
      return { ok: false, error: 'The selected unit is not held by the order branch. Stock was not changed.' };
    }

    for (const field of ['imei1', 'imei2', 'serial']) {
      const expected = orderInput[field];
      if (expected && String(expected).trim() !== String(unit[field] || '').trim()) {
        return { ok: false, error: `The scanned ${field.toUpperCase()} does not match the allocated unit.` };
      }
    }

    const alreadyHeldForThisOrder = unit.status === 'Reserved' && unit.reservedFor === orderId;
    if (unit.status !== 'Available' && !alreadyHeldForThisOrder) {
      return { ok: false, error: 'The exact unit is no longer available. Refresh the order; no substitute was selected.' };
    }

    return { ok: true, product, variant, unit, branchId, qty };
  }

  const branchId = String(orderInput.branchId || '').trim();
  if (!branchId) {
    return { ok: false, error: 'The order is missing its exact fulfilment branch.' };
  }

  const availableQty = Number(variant.qtyByBranch?.[branchId] ?? 0);
  if (!Number.isSafeInteger(availableQty) || availableQty < qty) {
    return { ok: false, error: 'The selected branch does not have enough quantity for this exact variant.' };
  }

  return { ok: true, product, variant, unit: null, branchId, qty };
}
