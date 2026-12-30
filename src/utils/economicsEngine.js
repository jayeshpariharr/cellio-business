/**
 * Cellio Business — Landed Cost, Margin Calculator, Commission Engine & Fair Allocation
 *
 * Pure, deterministic, zero-dependency business math module.
 * All monetary amounts in INR (rounded to 2 decimals cleanly).
 * General overheads (rent, salaries) are strictly EXCLUDED from product-level gross margin.
 */

const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

export const DEFAULT_COMMISSION_RULES = {
  newDeviceMarginPct: 9,          // Configurable 8–10% (or any admin rate) on verified gross margin
  usedDeviceMarginPct: 9,         // When acquisition + refurb cost is verified
  usedDeviceFallbackPricePct: 2.5, // Fallback % on selling price when cost cannot be verified
  accessoryMarginPct: 10,         // Category-specific commission
  sparePartMarginPct: 8,          // Category-specific commission
  repairCommissionPct: 0,         // Default 0% (technician subscription model)
  applyOnlyOnMarketplace: true,   // Offline walk-in sales ALWAYS ₹0 commission
};

export const CALCULATOR_CATEGORIES = [
  { id: 'new_smartphone', label: 'New Smartphone' },
  { id: 'used_smartphone', label: 'Used Smartphone (RePick)' },
  { id: 'accessory', label: 'Accessory' },
  { id: 'spare_part', label: 'Spare Part' },
  { id: 'bundle', label: 'Bundle / Combo' },
  { id: 'exchange_deal', label: 'Exchange Deal' },
  { id: 'repair_service', label: 'Repair Service' },
  { id: 'delivery_expense', label: 'Delivery Expense' },
  { id: 'cellio_commission', label: 'Cellio Commission' },
];

/**
 * Computes exact Landed Cost with proper GST input tax credit handling.
 * - Recoverable input GST is NOT double-counted as product cost.
 * - Non-recoverable GST (unregistered / composition dealer) IS added to product cost.
 */
export function computeLandedCost(input = {}) {
  const purchasePrice = Math.max(0, Number(input.purchasePrice) || 0);
  const gstPct = Math.max(0, Number(input.gstPct) || 0);
  const gstIncludedInPurchase = Boolean(input.gstIncludedInPurchase ?? true);
  const gstRecoverable = Boolean(input.gstRecoverable ?? true);

  let baseExTax = purchasePrice;
  let taxAmount = 0;
  if (gstPct > 0) {
    if (gstIncludedInPurchase) {
      baseExTax = purchasePrice / (1 + gstPct / 100);
      taxAmount = purchasePrice - baseExTax;
    } else {
      taxAmount = purchasePrice * (gstPct / 100);
    }
  }

  const effectivePurchaseCost = gstRecoverable ? baseExTax : (baseExTax + taxAmount);
  const freight = Math.max(0, Number(input.freight) || 0);
  const handling = Math.max(0, Number(input.handling) || 0);
  const otherDirectCosts = Math.max(0, Number(input.otherDirectCosts) || 0);

  // Used / Refurbishment IMEI-level direct costs
  const displayCost = Math.max(0, Number(input.displayCost) || 0);
  const batteryCost = Math.max(0, Number(input.batteryCost) || 0);
  const sparePartsCost = Math.max(0, Number(input.sparePartsCost) || 0);
  const refurbLabour = Math.max(0, Number(input.refurbLabour) || 0);
  const testingCost = Math.max(0, Number(input.testingCost) || 0);
  const refurbTotal = displayCost + batteryCost + sparePartsCost + refurbLabour + testingCost;

  // Deductions
  const discounts = Math.max(0, Number(input.discounts) || 0);
  const creditNotes = Math.max(0, Number(input.creditNotes) || 0);
  const earnedIncentives = Math.max(0, Number(input.earnedIncentives) || 0);
  const totalDeductions = discounts + creditNotes + earnedIncentives;

  const landedCost = Math.max(
    0,
    effectivePurchaseCost + freight + handling + otherDirectCosts + refurbTotal - totalDeductions,
  );

  return {
    purchasePrice: r2(purchasePrice),
    baseExTax: r2(baseExTax),
    inputGstAmount: r2(taxAmount),
    gstRecoverable,
    gstAddedToCost: gstRecoverable ? 0 : r2(taxAmount),
    effectivePurchaseCost: r2(effectivePurchaseCost),
    freight: r2(freight),
    handling: r2(handling),
    otherDirectCosts: r2(otherDirectCosts),
    refurbTotal: r2(refurbTotal),
    totalDeductions: r2(totalDeductions),
    landedCost: r2(landedCost),
    costStatus: input.costVerified ? 'Verified' : 'Pending Verification',
  };
}

/**
 * Automatic Cellio Commission Engine.
 * Rules:
 * - Zero commission on offline walk-in sales.
 * - Reversed to ₹0 on cancelled / refunded orders.
 * - Prevents duplicate commission deduction via deductedOrderIds Set.
 * - Transparent breakdown from Selling Price -> Tax -> Verified Landed Cost -> Gross Margin -> Commission.
 */
export function computeCellioCommission({
  orderId,
  channel = 'cellio_marketplace', // cellio_marketplace | offline_walk_in
  orderStatus = 'completed',      // completed | cancelled | refunded | pending
  category = 'new_smartphone',
  sellingPrice = 0,
  taxRatePct = 18,
  taxIncluded = true,
  landedCost = 0,
  costVerified = true,
  giftCost = 0,
  bundleCost = 0,
  discount = 0,
  directSellingExpenses = 0,
  deliveryExpense = 0,
  rules = DEFAULT_COMMISSION_RULES,
  deductedOrderIds = [],
}) {
  const effectiveRules = { ...DEFAULT_COMMISSION_RULES, ...(rules || {}) };
  const grossSelling = Math.max(0, Number(sellingPrice) - Number(discount || 0));
  const netRevenueExTax = taxRatePct > 0
    ? (taxIncluded ? grossSelling / (1 + taxRatePct / 100) : grossSelling)
    : grossSelling;
  const applicableTax = taxRatePct > 0
    ? (taxIncluded ? grossSelling - netRevenueExTax : grossSelling * (taxRatePct / 100))
    : 0;

  const grossMargin = netRevenueExTax - Math.max(0, Number(landedCost) || 0);
  const commissionableMargin = Math.max(0, grossMargin);

  // Duplicate guard
  const alreadyDeducted = Boolean(orderId && deductedOrderIds.includes(orderId));
  const isOffline = channel !== 'cellio_marketplace';
  const isReversed = orderStatus === 'cancelled' || orderStatus === 'refunded';
  const isEligible = !isOffline && !isReversed && orderStatus === 'completed';

  let basis = 'none';
  let appliedPct = 0;
  let commissionAmount = 0;
  let reason = '';

  if (isOffline) {
    reason = 'No commission on offline walk-in sales.';
  } else if (isReversed) {
    reason = `Commission reversed (order ${orderStatus}).`;
  } else if (orderStatus !== 'completed') {
    reason = 'Commission applies only after order completion.';
  } else if (alreadyDeducted) {
    reason = 'Duplicate commission prevented (already deducted for this order ID).';
  } else if (category === 'used_smartphone') {
    if (costVerified) {
      basis = 'verified_gross_margin';
      appliedPct = Number(effectiveRules.usedDeviceMarginPct) || 0;
      commissionAmount = commissionableMargin * (appliedPct / 100);
      reason = `${appliedPct}% on verified gross margin.`;
    } else {
      basis = 'selling_price_fallback';
      appliedPct = Number(effectiveRules.usedDeviceFallbackPricePct) || 0;
      commissionAmount = netRevenueExTax * (appliedPct / 100);
      reason = `${appliedPct}% fallback on ex-tax selling price (cost unverified).`;
    }
  } else if (category === 'accessory') {
    basis = 'verified_gross_margin';
    appliedPct = Number(effectiveRules.accessoryMarginPct) || 0;
    commissionAmount = commissionableMargin * (appliedPct / 100);
    reason = `${appliedPct}% accessory category rule on gross margin.`;
  } else if (category === 'spare_part') {
    basis = 'verified_gross_margin';
    appliedPct = Number(effectiveRules.sparePartMarginPct) || 0;
    commissionAmount = commissionableMargin * (appliedPct / 100);
    reason = `${appliedPct}% spare part category rule on gross margin.`;
  } else if (category === 'repair_service') {
    basis = 'repair_rule';
    appliedPct = Number(effectiveRules.repairCommissionPct) || 0;
    commissionAmount = commissionableMargin * (appliedPct / 100);
    reason = appliedPct === 0 ? '0% repair commission (subscription/flat model).' : `${appliedPct}% repair rule.`;
  } else {
    // New smartphones, bundles, exchange deals
    basis = 'verified_gross_margin';
    appliedPct = Number(effectiveRules.newDeviceMarginPct) || 0;
    commissionAmount = commissionableMargin * (appliedPct / 100);
    reason = `${appliedPct}% on verified gross margin.`;
  }

  const otherDirectCosts = Math.max(0, Number(giftCost) || 0)
    + Math.max(0, Number(bundleCost) || 0)
    + Math.max(0, Number(directSellingExpenses) || 0)
    + Math.max(0, Number(deliveryExpense) || 0);

  const estimatedContribution = grossMargin - commissionAmount - otherDirectCosts;
  const grossMarginPct = netRevenueExTax > 0 ? (grossMargin / netRevenueExTax) * 100 : 0;

  return {
    orderId: orderId || null,
    channel,
    orderStatus,
    category,
    grossSellingPrice: r2(grossSelling),
    applicableTax: r2(applicableTax),
    netRevenueExTax: r2(netRevenueExTax),
    landedCost: r2(landedCost),
    grossMargin: r2(grossMargin),
    grossMarginPct: r2(grossMarginPct),
    commissionableGrossMargin: r2(commissionableMargin),
    commissionBasis: basis,
    commissionPct: r2(appliedPct),
    cellioCommission: r2(commissionAmount),
    otherDirectSellingCosts: r2(otherDirectCosts),
    estimatedContribution: r2(estimatedContribution),
    isEligible,
    isReversed,
    duplicateBlocked: alreadyDeducted,
    reason,
    note: 'Excludes fixed overheads (shop rent, staff salaries, electricity).',
  };
}

/**
 * Calculates Average Market Price benchmark from eligible offers.
 * Merchants always retain full control over their own selling price.
 */
export function computeMarketBenchmark(offers = []) {
  const valid = offers.filter((o) => Number(o.price) > 0 && o.inStock !== false);
  if (!valid.length) return { count: 0, average: 0, lowest: 0, highest: 0 };
  const prices = valid.map((o) => Number(o.price));
  const sum = prices.reduce((a, b) => a + b, 0);
  return {
    count: valid.length,
    average: r2(sum / valid.length),
    lowest: Math.min(...prices),
    highest: Math.max(...prices),
  };
}

/**
 * Fair Rotational Order Allocation Engine.
 * - Filters strictly by confirmed stock, price commitment & delivery serviceability.
 * - Prefers eligible merchants with fewer recent Cellio orders (and skips rejectedIds).
 * - Never forces equal sales or overrides customer requirements.
 */
export function allocateFairOrder(merchants = [], { maxPrice = Infinity, requiredZone = null, rejectedIds = [] } = {}) {
  const eligible = merchants.filter((m) => {
    if (!m.available || (Number(m.stockQty) || 0) <= 0) return false;
    if (rejectedIds.includes(m.id)) return false;
    if (Number(m.price) > maxPrice) return false;
    if (requiredZone && Array.isArray(m.serviceZones) && !m.serviceZones.includes(requiredZone)) return false;
    return true;
  });

  if (!eligible.length) {
    return { assigned: null, eligibleCount: 0, reason: 'No eligible merchants with confirmed stock and matching terms.' };
  }

  // Sort by lowest recent order count first, then best acceptance rate, then lowest price
  const sorted = [...eligible].sort((a, b) =>
    (Number(a.recentOrders) || 0) - (Number(b.recentOrders) || 0)
    || (Number(b.acceptanceRate) || 0) - (Number(a.acceptanceRate) || 0)
    || Number(a.price) - Number(b.price),
  );

  const chosen = sorted[0];
  return {
    assigned: chosen,
    eligibleCount: eligible.length,
    queue: sorted,
    reason: `Selected ${chosen.name} (${chosen.recentOrders || 0} recent orders, ${chosen.stockQty} in stock, ${Math.round((chosen.acceptanceRate || 0) * 100)}% acceptance).`,
  };
}
