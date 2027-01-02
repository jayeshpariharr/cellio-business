/**
 * Strict Sequential Fulfilment State Machine (mirrors cellio-backend src/utils/orderStateMachine.js).
 * Prevents skipping from acceptance straight to handover or invoicing before packing.
 */

export const FULFILMENT_SEQUENCE = [
  'paid_pending_acceptance',
  'accepted',
  'stock_confirmed',
  'prepared',
  'packed',
  'invoiced',
  'pickup_verified',
  'out_for_delivery',
  'delivered',
];

export const ALLOWED_TRANSITIONS = {
  quote_created: ['pending_payment', 'cancelled'],
  pending_payment: ['paid_pending_acceptance', 'cancelled'],
  paid_pending_acceptance: ['accepted', 'rejected', 'cancelled'],
  accepted: ['stock_confirmed', 'cancelled'],
  stock_confirmed: ['prepared', 'cancelled'],
  prepared: ['packed', 'cancelled'],
  packed: ['invoiced', 'cancelled'],
  invoiced: ['pickup_verified', 'cancelled'],
  pickup_verified: ['out_for_delivery', 'refused'],
  out_for_delivery: ['delivered', 'refused'],
  delivered: ['returned'],
  rejected: [],
  cancelled: [],
  refused: [],
  returned: [],
};

export function canAdvanceOrder(fromStatus, toStatus) {
  return (ALLOWED_TRANSITIONS[fromStatus] || []).includes(toStatus);
}

export function transitionOrderState(order, toStatus, evidence = {}, nowIso = new Date().toISOString()) {
  if (!order || !order.status) {
    return { ok: false, error: 'Order record missing status.' };
  }
  if (!canAdvanceOrder(order.status, toStatus)) {
    return {
      ok: false,
      error: `Cannot transition order from "${order.status}" to "${toStatus}". Fulfilment steps must execute strictly in order.`,
    };
  }
  if (toStatus === 'stock_confirmed' && !evidence.confirmedUnitId && !evidence.confirmedAccessorySkuId) {
    return { ok: false, error: 'Confirm exact stock unit or accessory SKU before continuing.' };
  }
  if (toStatus === 'invoiced' && order.invoiceNumber) {
    return { ok: false, error: 'Invoice already issued; duplicate marketplace invoice blocked.' };
  }
  if (toStatus === 'pickup_verified' && !evidence.pickupProof && !evidence.deliveryPartnerCode) {
    return { ok: false, error: 'Delivery partner verification code or pickup proof required before handover.' };
  }
  if (toStatus === 'delivered' && evidence.deliveryOtpVerified !== true && !evidence.deliveryProof) {
    return { ok: false, error: 'Doorstep OTP or delivery proof required to mark delivered.' };
  }
  if (toStatus === 'pickup_verified' && order.deliveryMode && order.deliveryMode !== 'doorstep') {
    return { ok: false, error: 'Phase 1 supports doorstep delivery only (no self-pickup handover).' };
  }

  return {
    ok: true,
    order: {
      ...order,
      status: toStatus,
      confirmedUnitId: toStatus === 'stock_confirmed' ? (evidence.confirmedUnitId || order.confirmedUnitId || null) : order.confirmedUnitId,
      invoiceNumber: toStatus === 'invoiced' ? (evidence.invoiceNumber || `CL-INV-${order.id}`) : order.invoiceNumber,
      pickupProof: toStatus === 'pickup_verified' ? (evidence.pickupProof || evidence.deliveryPartnerCode) : order.pickupProof,
      deliveryProof: toStatus === 'delivered' ? (evidence.deliveryProof || 'SIM-OTP-VERIFIED') : order.deliveryProof,
      stockFinalState: toStatus === 'delivered' ? 'sold' : 'reserved',
      updatedAt: nowIso,
    },
  };
}
