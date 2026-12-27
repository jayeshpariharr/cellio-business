/**
 * Authoritative Client-Side Pricing & Order Lifecycle Helpers (Mirrors cellio-backend rules).
 * Note: Frontend validates for UX only; cellio-backend remains authoritative in production.
 */

export function validateSlabs(slabs) {
  if (!Array.isArray(slabs) || slabs.length === 0) {
    return { valid: false, error: 'Add at least one quantity pricing slab.' };
  }
  const normalized = slabs.map((s) => ({
    minQty: Number(s.minQty),
    maxQty: s.maxQty === '' || s.maxQty == null ? null : Number(s.maxQty),
    unitPrice: Number(s.unitPrice),
  })).sort((a, b) => a.minQty - b.minQty);

  for (let i = 0; i < normalized.length; i++) {
    const cur = normalized[i];
    if (!Number.isFinite(cur.minQty) || cur.minQty < 1) {
      return { valid: false, error: `Slab #${i + 1}: minimum quantity must be >= 1.` };
    }
    if (cur.maxQty !== null && (!Number.isFinite(cur.maxQty) || cur.maxQty < cur.minQty)) {
      return { valid: false, error: `Slab #${i + 1}: max quantity must be >= min quantity.` };
    }
    if (!Number.isFinite(cur.unitPrice) || cur.unitPrice <= 0) {
      return { valid: false, error: `Slab #${i + 1}: unit price must be > 0.` };
    }
    if (i > 0) {
      const prev = normalized[i - 1];
      if (prev.maxQty === null || cur.minQty <= prev.maxQty) {
        return { valid: false, error: `Overlapping or ambiguous slab between ${prev.minQty}–${prev.maxQty ?? '∞'} and ${cur.minQty}–${cur.maxQty ?? '∞'}.` };
      }
    }
  }
  return { valid: true, slabs: normalized };
}

export function computeSlabUnitPrice(slabs, qty, fallbackPrice = 0) {
  const q = Number(qty) || 0;
  if (!Array.isArray(slabs) || slabs.length === 0) return Number(fallbackPrice) || 0;
  const hit = slabs
    .map((s) => ({
      minQty: Number(s.minQty),
      maxQty: s.maxQty === '' || s.maxQty == null ? null : Number(s.maxQty),
      unitPrice: Number(s.unitPrice),
    }))
    .filter((s) => q >= s.minQty && (s.maxQty === null || q <= s.maxQty))
    .sort((a, b) => b.minQty - a.minQty)[0];
  return hit ? hit.unitPrice : Number(fallbackPrice) || 0;
}

export function validateOrderQty(listing, qty) {
  const q = Number(qty);
  if (!Number.isInteger(q) || q <= 0) return { valid: false, error: 'Enter a whole number quantity.' };
  const moq = Math.max(1, Number(listing.moq) || 1);
  if (q < moq) return { valid: false, error: `Minimum order quantity (MOQ) is ${moq} units.` };
  const step = Math.max(1, Number(listing.qtyIncrement) || 1);
  if (step > 1 && (q - moq) % step !== 0) {
    return { valid: false, error: `Order in increments of ${step} (e.g. ${moq}, ${moq + step}, ${moq + step * 2}).` };
  }
  const avail = Number(listing.publishedQty ?? listing.availableQty ?? 0);
  if (q > avail) return { valid: false, error: `Only ${avail} units currently published for wholesale.` };
  return { valid: true, qty: q };
}

export function calculateLinePricing(listing, qty) {
  const q = Math.max(0, Number(qty) || 0);
  const baseUnitPrice = Number(listing.baseUnitPrice ?? listing.unitPrice ?? 0);
  const unitPrice = computeSlabUnitPrice(listing.slabs, q, baseUnitPrice);
  const subtotal = unitPrice * q;
  const baseSubtotal = baseUnitPrice * q;
  const volumeDiscount = Math.max(0, baseSubtotal - subtotal);
  const gstRate = Math.max(0, Number(listing.gstRate) || 0);
  const taxInclusive = Boolean(listing.taxInclusive);
  const taxAmount = taxInclusive ? Math.round((subtotal * gstRate) / (100 + gstRate)) : Math.round((subtotal * gstRate) / 100);
  const total = taxInclusive ? subtotal : subtotal + taxAmount;
  return { qty: q, baseUnitPrice, unitPrice, subtotal, volumeDiscount, gstRate, taxInclusive, taxAmount, total };
}

export function groupCartBySupplier(cartItems = []) {
  const map = new Map();
  for (const item of cartItems) {
    const key = item.supplierId || 'unknown';
    if (!map.has(key)) {
      map.set(key, {
        supplierId: key,
        supplierName: item.supplierName || 'Independent Supplier',
        supplierCity: item.supplierCity || 'Vapi',
        items: [],
        subtotal: 0,
        volumeDiscount: 0,
        taxAmount: 0,
        shipping: 0,
        grandTotal: 0,
      });
    }
    const grp = map.get(key);
    const calc = calculateLinePricing(item.listing, item.qty);
    grp.items.push({ ...item, calc });
    grp.subtotal += calc.subtotal;
    grp.volumeDiscount += calc.volumeDiscount;
    grp.taxAmount += calc.taxAmount;
    grp.grandTotal += calc.total;
  }
  return Array.from(map.values());
}

export const B2B_ORDER_TRANSITIONS = {
  placed: ['confirmed', 'cancelled'],
  confirmed: ['dispatched', 'cancelled'],
  dispatched: ['received', 'returned'],
  received: ['returned'],
  cancelled: [],
  returned: [],
};

export function canTransitionB2BOrder(from, to) {
  return (B2B_ORDER_TRANSITIONS[from] || []).includes(to);
}

/**
 * Computes net inventory pool so totalStock is never double-allocated across offline, consumer, and wholesale.
 */
export function computePoolAllocation({ totalStock, reservedOffline = 0, consumerQty = 0, wholesaleQty = 0 }) {
  const total = Math.max(0, Number(totalStock) || 0);
  const off = Math.max(0, Number(reservedOffline) || 0);
  const cons = Math.max(0, Number(consumerQty) || 0);
  const ws = Math.max(0, Number(wholesaleQty) || 0);
  const allocated = off + cons + ws;
  return { total, reservedOffline: off, consumerQty: cons, wholesaleQty: ws, unallocated: total - allocated, valid: allocated <= total };
}
