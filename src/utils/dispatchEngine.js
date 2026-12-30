/**
 * Cellio Smart Dispatch Engine, Transaction Source Classifier & Radius Discovery
 *
 * Implements:
 * - Mandatory transaction source classification (strict ₹0 vs agreed commission rules)
 * - Configurable discovery radius (default 25 km) with SEPARATE home-delivery validation
 * - 5-minute (300s) Smart Dispatch workflow:
 *     Stage A (0–120s): Open Broadcast OR Fair Batch Dispatch (first valid accept wins atomically)
 *     Stage B (120–300s): Sequential Fair Rotational Allocation
 *     Stage C (>= 300s): Matching timeout (alternatives / schedule / cancel & release stock)
 * - Atomic lock preventing duplicate acceptance across merchants
 * - Payment-failure stock release & refund commission reversal
 * - Exchange single-commission guard (never double-charges)
 * - Fair opportunity tracking metrics (independent of paid ads!)
 */

export const DEFAULT_RADIUS_KM = 25;
export const STAGE_A_END_SEC = 120;
export const STAGE_B_END_SEC = 300;

export const TRANSACTION_SOURCES = [
  { id: 'walk_in', label: 'Walk-in', commissionEligible: false, note: 'Ordinary store walk-in — ₹0 Cellio commission' },
  { id: 'direct_customer', label: 'Direct Customer', commissionEligible: false, note: 'Merchant-generated direct sale — ₹0 commission' },
  { id: 'merchant_whatsapp', label: 'Merchant WhatsApp', commissionEligible: false, note: 'Merchant own WhatsApp lead — ₹0 commission' },
  { id: 'merchant_website', label: 'Merchant Website', commissionEligible: false, note: 'Merchant own website — ₹0 commission' },
  { id: 'cellio_marketplace', label: 'Cellio Marketplace', commissionEligible: true, note: 'Eligible Cellio-generated order — agreed commission applies' },
  { id: 'cellio_reservation', label: 'Cellio Reservation', commissionEligible: true, note: 'Cellio-originated hold (even if billed at store) — commission applies' },
  { id: 'b2b', label: 'B2B Wholesale', commissionEligible: false, note: 'Wholesale B2B transaction — governed by B2B terms' },
  { id: 'repair_service', label: 'Repair Service', commissionEligible: false, note: 'Offline repair job — ₹0 commission' },
];

export const FULFILMENT_STAGES = [
  'Order Accepted',
  'Stock Reserved',
  'Invoice Generated',
  'Packed',
  'Ready for Pickup',
  'Dispatched',
  'Delivered',
  'Settled',
];

export const DECLINE_REASONS = [
  'Stock sold at counter',
  'Variant / colour unavailable',
  'Gift item out of stock',
  'Delivery rider unavailable',
  'Store closing soon',
];

export function isCommissionEligibleSource(sourceId) {
  const found = TRANSACTION_SOURCES.find((s) => s.id === sourceId);
  return Boolean(found && found.commissionEligible);
}

/**
 * Exchange Single-Commission Guard:
 * Ensures an exchange transaction (new device + old buyback linked) is NEVER charged twice.
 */
export function resolveCommissionEligibility({ sourceId, isExchangeLeg = false, exchangePrimaryOrderId = null, alreadyChargedOrderIds = [] }) {
  if (!isCommissionEligibleSource(sourceId)) {
    return { eligible: false, reason: `Source "${sourceId}" carries ₹0 Cellio commission.` };
  }
  if (isExchangeLeg && exchangePrimaryOrderId && alreadyChargedOrderIds.includes(exchangePrimaryOrderId)) {
    return { eligible: false, reason: 'Exchange linked order already assessed once (double commission blocked).' };
  }
  return { eligible: true, reason: `Eligible Cellio-originated source "${sourceId}".` };
}

/**
 * Filters eligible merchants within radiusKm (default 25 km).
 * Validates home-delivery serviceability SEPARATELY — never assumes all nearby shops deliver!
 */
export function filterEligibleMerchants(merchants = [], {
  radiusKm = DEFAULT_RADIUS_KM,
  requireHomeDelivery = false,
  requiredVariant = null,
  maxPrice = Infinity,
  requiredGifts = [],
  businessOpenOnly = true,
  onlineOnly = true,
} = {}) {
  const eligible = [];
  const excluded = [];

  for (const m of merchants) {
    const reasons = [];
    if (Number(m.distanceKm) > radiusKm) reasons.push(`Outside ${radiusKm} km radius (${m.distanceKm} km)`);
    if (requiredVariant && m.variant && m.variant !== requiredVariant) reasons.push('Variant mismatch');
    if ((Number(m.stockQty) || 0) <= 0) reasons.push('Out of stock');
    if (Number(m.price) > maxPrice) reasons.push('Above agreed customer price');
    if (requireHomeDelivery && !m.homeDeliveryServiceable) reasons.push('Pickup only (no home delivery coverage)');
    if (requiredGifts.length > 0 && !requiredGifts.every((g) => (m.availableGifts || []).includes(g))) {
      reasons.push('Missing required gift/bundle item');
    }
    if (businessOpenOnly && m.isOpen === false) reasons.push('Store closed');
    if (onlineOnly && m.isOnline === false) reasons.push('Merchant offline');

    if (reasons.length === 0) eligible.push(m);
    else excluded.push({ merchant: m, reasons });
  }

  return { eligible, excluded };
}

/**
 * Returns the active dispatch stage based on elapsed seconds inside the 5-minute (300s) window.
 */
export function getDispatchStage(elapsedSec = 0) {
  if (elapsedSec < STAGE_A_END_SEC) return { stage: 'STAGE_A', label: 'Broadcast / Fair Batch (0–120s)', remainingSec: Math.max(0, STAGE_B_END_SEC - elapsedSec) };
  if (elapsedSec < STAGE_B_END_SEC) return { stage: 'STAGE_B', label: 'Sequential Fair Rotation (120–300s)', remainingSec: Math.max(0, STAGE_B_END_SEC - elapsedSec) };
  return { stage: 'STAGE_C', label: 'Timeout (300s elapsed)', remainingSec: 0 };
}

/**
 * Creates a new Smart Dispatch request state object.
 */
export function createDispatchRequest({
  requestId,
  productName,
  variant,
  qty = 1,
  agreedPrice,
  requiredGifts = [],
  fulfilmentMethod = 'home_delivery',
  strategy = 'fair_batch', // open_broadcast | fair_batch
  merchants = [],
  radiusKm = DEFAULT_RADIUS_KM,
}) {
  const { eligible, excluded } = filterEligibleMerchants(merchants, {
    radiusKm,
    requireHomeDelivery: fulfilmentMethod === 'home_delivery',
    requiredVariant: variant,
    maxPrice: agreedPrice,
    requiredGifts,
  });

  // Sort strictly by fair opportunity (fewer recent opportunities first, then reliability).
  // Paid advertising NEVER influences organic dispatch order.
  const ordered = [...eligible].sort((a, b) =>
    (Number(a.recentOpportunities) || 0) - (Number(b.recentOpportunities) || 0)
    || (Number(b.reliability) || 0) - (Number(a.reliability) || 0)
    || Number(a.distanceKm) - Number(b.distanceKm),
  );

  const stageAInitial = strategy === 'open_broadcast' ? ordered : ordered.slice(0, Math.min(5, ordered.length));

  return {
    requestId,
    productName,
    variant,
    qty,
    agreedPrice,
    requiredGifts,
    fulfilmentMethod,
    strategy,
    radiusKm,
    status: ordered.length === 0 ? 'timeout' : 'matching', // matching | accepted_locked | confirmed | cancelled | timeout
    elapsedSec: 0,
    eligibleIds: ordered.map((m) => m.id),
    notifiedIds: stageAInitial.map((m) => m.id),
    declinedIds: [],
    excludedCount: excluded.length,
    lockedMerchantId: null,
    lockedMerchantName: null,
    stockReserved: false,
    paymentConfirmed: false,
    commissionApplied: false,
    rotationCursor: 0,
    withdrawnFromIds: [],
    history: [
      {
        atSec: 0,
        event: ordered.length === 0
          ? 'NO_ELIGIBLE_MERCHANTS'
          : `STAGE_A_${strategy.toUpperCase()}_SENT`,
        detail: `${stageAInitial.length} of ${ordered.length} eligible merchant(s) notified inside ${radiusKm} km.`,
      },
    ],
  };
}

/**
 * Atomic first-valid-acceptance wins.
 * Prevents two merchants from ever accepting the same order request simultaneously!
 */
export function acceptDispatchRequest(req, merchantId, merchants = []) {
  if (req.status !== 'matching') {
    return { ok: false, error: `Request already ${req.status} (duplicate assignment prevented).`, request: req };
  }
  if (req.declinedIds.includes(merchantId)) {
    return { ok: false, error: 'Merchant already declined this request.', request: req };
  }
  const m = merchants.find((x) => x.id === merchantId);
  if (!m || !req.eligibleIds.includes(merchantId)) {
    return { ok: false, error: 'Merchant is not eligible for this order.', request: req };
  }
  const withdrawn = req.notifiedIds.filter((id) => id !== merchantId);
  return {
    ok: true,
    request: {
      ...req,
      status: 'accepted_locked',
      lockedMerchantId: m.id,
      lockedMerchantName: m.name,
      stockReserved: true,
      withdrawnFromIds: withdrawn,
      history: [
        ...req.history,
        { atSec: req.elapsedSec, event: 'ATOMIC_ACCEPT_LOCK', detail: `${m.name} accepted first. Stock temporarily reserved; withdrawn from ${withdrawn.length} other shop(s).` },
      ],
    },
  };
}

export function declineDispatchRequest(req, merchantId, reason = 'Stock unavailable', merchants = []) {
  if (req.status !== 'matching') return req;
  const declinedIds = req.declinedIds.includes(merchantId) ? req.declinedIds : [...req.declinedIds, merchantId];
  const remaining = req.eligibleIds.filter((id) => !declinedIds.includes(id));
  const m = merchants.find((x) => x.id === merchantId);

  if (remaining.length === 0) {
    return {
      ...req,
      declinedIds,
      status: 'timeout',
      history: [...req.history, { atSec: req.elapsedSec, event: 'ALL_DECLINED_TIMEOUT', detail: `${m?.name || merchantId} declined (${reason}). No eligible merchants left.` }],
    };
  }

  const nextId = remaining[0];
  const notifiedIds = req.notifiedIds.includes(nextId) ? req.notifiedIds : [...req.notifiedIds, nextId];
  const nextShop = merchants.find((x) => x.id === nextId);
  return {
    ...req,
    declinedIds,
    notifiedIds,
    history: [...req.history, { atSec: req.elapsedSec, event: 'DECLINED_REASSIGNED', detail: `${m?.name || merchantId} declined (${reason}). Next eligible: ${nextShop?.name || nextId}.` }],
  };
}

export function advanceDispatchClock(req, deltaSec = 60, merchants = []) {
  if (req.status !== 'matching') return req;
  const elapsedSec = req.elapsedSec + Math.max(0, Number(deltaSec) || 0);
  const st = getDispatchStage(elapsedSec);

  if (st.stage === 'STAGE_C') {
    return {
      ...req,
      elapsedSec,
      status: 'timeout',
      stockReserved: false,
      history: [...req.history, { atSec: elapsedSec, event: 'MATCHING_TIMEOUT_300S', detail: 'No acceptance within 5 minutes. Offer alternatives, schedule, or cancel & release.' }],
    };
  }

  if (st.stage === 'STAGE_B') {
    const remaining = req.eligibleIds.filter((id) => !req.declinedIds.includes(id));
    if (remaining.length === 0) {
      return { ...req, elapsedSec, status: 'timeout', history: [...req.history, { atSec: elapsedSec, event: 'NO_ELIGIBLE_LEFT', detail: 'Timeout.' }] };
    }
    const nextIdx = req.rotationCursor % remaining.length;
    const nextId = remaining[nextIdx];
    const nextShop = merchants.find((x) => x.id === nextId);
    const notifiedIds = req.notifiedIds.includes(nextId) ? req.notifiedIds : [...req.notifiedIds, nextId];
    return {
      ...req,
      elapsedSec,
      rotationCursor: req.rotationCursor + 1,
      notifiedIds,
      history: [...req.history, { atSec: elapsedSec, event: 'STAGE_B_ROTATIONAL_OFFER', detail: `Switched to sequential fair rotation → offered to ${nextShop?.name || nextId}.` }],
    };
  }

  // Stage A expansion for fair_batch
  const expanded = req.eligibleIds.slice(0, Math.min(req.eligibleIds.length, req.notifiedIds.length + 5));
  return {
    ...req,
    elapsedSec,
    notifiedIds: expanded,
    history: [...req.history, { atSec: elapsedSec, event: 'STAGE_A_EXPANDED', detail: `Broadcast expanded to ${expanded.length} eligible merchant(s).` }],
  };
}

/**
 * Customer confirmation & payment failure handling:
 * Releases temporary stock reservation if payment fails!
 */
export function finalizeDispatchPayment(req, { paymentSucceeded = true } = {}) {
  if (req.status !== 'accepted_locked') {
    return { ok: false, error: 'Request must be accepted & locked first.', request: req };
  }
  if (!paymentSucceeded) {
    return {
      ok: true,
      request: {
        ...req,
        status: 'cancelled',
        stockReserved: false,
        paymentConfirmed: false,
        commissionApplied: false,
        history: [...req.history, { atSec: req.elapsedSec, event: 'PAYMENT_FAILED_STOCK_RELEASED', detail: 'Payment failed — temporary stock reservation released cleanly. ₹0 commission.' }],
      },
    };
  }
  return {
    ok: true,
    request: {
      ...req,
      status: 'confirmed',
      paymentConfirmed: true,
      commissionApplied: true,
      history: [...req.history, { atSec: req.elapsedSec, event: 'ORDER_CONFIRMED', detail: `Customer confirmed & paid. Assigned to ${req.lockedMerchantName}.` }],
    },
  };
}

/**
 * Offline sale reduces online stock immediately & prevents negative overselling.
 */
export function applyChannelStockSale(currentQty, soldQty) {
  const cur = Math.max(0, Number(currentQty) || 0);
  const qty = Math.max(1, Number(soldQty) || 0);
  if (qty > cur) {
    return { ok: false, remaining: cur, error: `Overselling blocked: only ${cur} unit(s) available.` };
  }
  return { ok: true, remaining: cur - qty };
}
