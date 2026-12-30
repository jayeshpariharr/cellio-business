/**
 * Cellio Repair Marketplace — Pricing, Allocation, Lifecycle & Dual Invoice Engine
 *
 * Strictly enforces:
 * 1. Principal Service Provider privacy: Customers see ONLY Cellio Repair + Booking ID
 *    (zero technician personal name, phone, branding, or direct contact).
 * 2. Confidential Financial Separation:
 *    - Customer sees `customerPrice` ONLY.
 *    - Technician sees `technicianPayout` ONLY.
 *    - Cellio's gross spread (`customerPrice - technicianPayout`) is NEVER exposed to either.
 * 3. Atomic 2-minute simultaneous broadcast + fair rotational allocation after 120s.
 * 4. Separate Cellio Customer Repair A4 Invoice vs Technician Subcontract Invoice.
 */

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (n) => `₹${(Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const REPAIR_DEVICE_CATEGORIES = [
  { id: 'smartphone', label: 'Smartphone Repair' },
  { id: 'laptop', label: 'Laptop Repair' },
  { id: 'tablet', label: 'Tablet Repair' },
  { id: 'smartwatch', label: 'Smartwatch Repair' },
  { id: 'earbuds', label: 'Earbuds Repair' },
  { id: 'other', label: 'Other Electronics' },
];

export const PART_QUALITY_GRADES = [
  { id: 'genuine_service_pack', label: 'Genuine Service Pack', badge: 'Service Pack', note: 'Supplied per manufacturer specification where available & verified.' },
  { id: 'original_pulled', label: 'Original Pulled / Refurbished', badge: 'Orig. Pulled', note: 'Tested reclaimed original module; never sold as factory-new.' },
  { id: 'premium_compatible', label: 'Premium Compatible', badge: 'Premium Compat.', note: 'High-grade aftermarket replacement tested for fit & reliability.' },
  { id: 'standard_compatible', label: 'Standard Compatible', badge: 'Standard Compat.', note: 'Budget-friendly compatible replacement with testing warranty.' },
];

export const REPAIR_LIFECYCLE_STAGES = [
  'Request Received',
  'Technician Assigned',
  'Device Pickup / Received',
  'Initial Inspection',
  'Repair in Progress',
  'Quality Testing',
  'Ready for Delivery',
  'Delivered',
  'Completed',
];

export const FIRST_BROADCAST_WINDOW_SEC = 120; // First 2 minutes: simultaneous broadcast

export const QC_CHECKLISTS_BY_REPAIR = {
  'Display replacement': ['Display brightness & uniformity', 'Multi-touch responsiveness', 'Proximity sensor check', 'Frame adhesion & seal', 'Front camera alignment'],
  'Battery replacement': ['Charging current & fast-charge test', 'Battery health reading', 'Idle drain sanity check', 'Back-panel sealing', 'Thermal check'],
  'Charging port repair': ['Cable grip & loose-port test', 'Data transfer check', 'Fast-charging wattage test', 'Microphone check (sub-board)', 'Network antenna check'],
  'Camera replacement': ['Auto-focus & macro test', 'Optical stabilization check', 'Flash sync test', 'Video recording & mic sync'],
  'Speaker replacement': ['Max volume distortion test', 'Earpiece call clarity', 'Ringer & media stereo balance'],
  'Microphone repair': ['Voice memo clarity test', 'Noise cancellation check', 'Live test call audio'],
  'Back glass replacement': ['Flush fit & gap inspection', 'Wireless charging test (if supported)', 'Camera lens bezel alignment'],
  'Motherboard repair': ['Power rail boot stability', 'Wi-Fi / Bluetooth / 5G signal', 'Charging & audio IC test', 'Extended burn-in test'],
  'Software repair': ['OS boot & app responsiveness', 'Biometric unlock test', 'Backup / data safety confirmation'],
  'Water damage diagnosis': ['Internal corrosion visual report', 'Short-circuit rail diagnostics', 'Component-level quote approval'],
};

/**
 * Approved Repair Rate Cards — stores confidential `customerPrice` & `technicianPayout` separately.
 * Always use `sanitizeRepairOfferForCustomer` / `sanitizeRepairOfferForTechnician` before rendering!
 */
export const DEFAULT_REPAIR_RATE_CARDS = [
  {
    id: 'RC-S24-DSP-GEN',
    category: 'smartphone',
    brand: 'Samsung',
    model: 'Galaxy S24',
    variant: '8GB / 256GB',
    repairType: 'Display replacement',
    partQuality: 'genuine_service_pack',
    customerPrice: 4500,
    partCharge: 3600,
    labourCharge: 900,
    technicianPayout: 4000, // FIXED PAYOUT (Cellio spread ₹500 NEVER exposed!)
    partCostAssumption: 3200,
    techMargin: 800,
    eta: '2–3 days',
    partsWarrantyDays: 180,
    labourWarrantyDays: 90,
    requiresDiagnosis: false,
    partAvailability: 'Confirmed',
    status: 'approved',
    effectiveDate: '2026-01-01',
  },
  {
    id: 'RC-S24-DSP-PRM',
    category: 'smartphone',
    brand: 'Samsung',
    model: 'Galaxy S24',
    variant: '8GB / 256GB',
    repairType: 'Display replacement',
    partQuality: 'premium_compatible',
    customerPrice: 3100,
    partCharge: 2300,
    labourCharge: 800,
    technicianPayout: 2700,
    partCostAssumption: 2050,
    techMargin: 650,
    eta: '1–2 days',
    partsWarrantyDays: 90,
    labourWarrantyDays: 30,
    requiresDiagnosis: false,
    partAvailability: 'Confirmed',
    status: 'approved',
    effectiveDate: '2026-01-01',
  },
  {
    id: 'RC-IP15-BAT-GEN',
    category: 'smartphone',
    brand: 'Apple',
    model: 'iPhone 15',
    variant: '128GB',
    repairType: 'Battery replacement',
    partQuality: 'original_pulled',
    customerPrice: 3800,
    partCharge: 2900,
    labourCharge: 900,
    technicianPayout: 3300,
    partCostAssumption: 2550,
    techMargin: 750,
    eta: '1 day',
    partsWarrantyDays: 90,
    labourWarrantyDays: 45,
    requiresDiagnosis: false,
    partAvailability: 'Confirmed',
    status: 'approved',
    effectiveDate: '2026-01-01',
  },
  {
    id: 'RC-V30-CHG-PRM',
    category: 'smartphone',
    brand: 'Vivo',
    model: 'V30',
    variant: '8GB / 128GB',
    repairType: 'Charging port repair',
    partQuality: 'premium_compatible',
    customerPrice: 1299,
    partCharge: 799,
    labourCharge: 500,
    technicianPayout: 1050,
    partCostAssumption: 600,
    techMargin: 450,
    eta: 'Same day',
    partsWarrantyDays: 90,
    labourWarrantyDays: 30,
    requiresDiagnosis: false,
    partAvailability: 'Confirmed',
    status: 'approved',
    effectiveDate: '2026-01-01',
  },
  {
    id: 'RC-RN13-DSP-STD',
    category: 'smartphone',
    brand: 'Redmi',
    model: 'Note 13',
    variant: '6GB / 128GB',
    repairType: 'Display replacement',
    partQuality: 'standard_compatible',
    customerPrice: 1999,
    partCharge: 1399,
    labourCharge: 600,
    technicianPayout: 1650,
    partCostAssumption: 1150,
    techMargin: 500,
    eta: 'Same day',
    partsWarrantyDays: 60,
    labourWarrantyDays: 30,
    requiresDiagnosis: false,
    partAvailability: 'Confirmed',
    status: 'approved',
    effectiveDate: '2026-01-01',
  },
  {
    id: 'RC-OP12-WTR-DIAG',
    category: 'smartphone',
    brand: 'OnePlus',
    model: '12',
    variant: '12GB / 256GB',
    repairType: 'Water damage diagnosis',
    partQuality: 'genuine_service_pack',
    customerPrice: 499,
    partCharge: 0,
    labourCharge: 499,
    technicianPayout: 350,
    partCostAssumption: 0,
    techMargin: 350,
    eta: '1–2 days',
    partsWarrantyDays: 0,
    labourWarrantyDays: 0,
    requiresDiagnosis: true,
    partAvailability: 'Diagnosis Required',
    status: 'approved',
    effectiveDate: '2026-01-01',
  },
];

export const DEFAULT_TECHNICIANS = [
  {
    id: 'TECH-01',
    internalName: 'Rajesh Verma (Partner Bench A)',
    skills: ['Display replacement', 'Battery replacement', 'Charging port repair', 'Back glass replacement', 'Water damage diagnosis'],
    deviceSpecializations: ['Samsung', 'Apple', 'OnePlus', 'Vivo', 'Redmi'],
    serviceAreas: ['Vapi', 'Gunjan', 'Chala', 'GIDC'],
    verified: true,
    available: true,
    activeJobs: 2,
    maxCapacity: 6,
    supportedQualities: ['genuine_service_pack', 'original_pulled', 'premium_compatible', 'standard_compatible'],
    agreedRateCardIds: ['RC-S24-DSP-GEN', 'RC-S24-DSP-PRM', 'RC-IP15-BAT-GEN', 'RC-V30-CHG-PRM', 'RC-RN13-DSP-STD', 'RC-OP12-WTR-DIAG'],
    supportsWarrantyDays: 180,
    recentJobsCount: 3,
    lastAssignedAt: '2026-12-28T10:00:00Z',
  },
  {
    id: 'TECH-02',
    internalName: 'Imran Shaikh (Partner Bench B)',
    skills: ['Display replacement', 'Battery replacement', 'Charging port repair', 'Speaker replacement', 'Microphone repair'],
    deviceSpecializations: ['Samsung', 'Vivo', 'Redmi', 'OnePlus'],
    serviceAreas: ['Vapi', 'Gunjan', 'Char Rasta', 'Daman'],
    verified: true,
    available: true,
    activeJobs: 1,
    maxCapacity: 5,
    supportedQualities: ['genuine_service_pack', 'premium_compatible', 'standard_compatible'],
    agreedRateCardIds: ['RC-S24-DSP-GEN', 'RC-S24-DSP-PRM', 'RC-V30-CHG-PRM', 'RC-RN13-DSP-STD'],
    supportsWarrantyDays: 180,
    recentJobsCount: 1,
    lastAssignedAt: '2026-12-25T14:00:00Z',
  },
  {
    id: 'TECH-03',
    internalName: 'Kiran Patel (Partner Bench C)',
    skills: ['Display replacement', 'Motherboard repair', 'Water damage diagnosis', 'Battery replacement'],
    deviceSpecializations: ['Apple', 'Samsung', 'OnePlus'],
    serviceAreas: ['Vapi', 'Silvassa', 'Chala'],
    verified: true,
    available: true,
    activeJobs: 0,
    maxCapacity: 4,
    supportedQualities: ['genuine_service_pack', 'original_pulled', 'premium_compatible'],
    agreedRateCardIds: ['RC-S24-DSP-GEN', 'RC-IP15-BAT-GEN', 'RC-OP12-WTR-DIAG'],
    supportsWarrantyDays: 180,
    recentJobsCount: 0,
    lastAssignedAt: '2026-12-20T09:00:00Z',
  },
];

/**
 * Customer-facing view: STRICTLY strips `technicianPayout`, `partCostAssumption`,
 * `techMargin`, and Cellio's internal gross spread!
 */
export function sanitizeRepairOfferForCustomer(rateCard) {
  if (!rateCard) return null;
  const qMeta = PART_QUALITY_GRADES.find((q) => q.id === rateCard.partQuality);
  return {
    id: rateCard.id,
    category: rateCard.category,
    brand: rateCard.brand,
    model: rateCard.model,
    variant: rateCard.variant,
    repairType: rateCard.repairType,
    partQuality: rateCard.partQuality,
    partQualityLabel: qMeta?.label || rateCard.partQuality,
    partQualityNote: qMeta?.note || '',
    customerPrice: rateCard.customerPrice,
    eta: rateCard.eta,
    partsWarrantyDays: rateCard.partsWarrantyDays,
    labourWarrantyDays: rateCard.labourWarrantyDays,
    requiresDiagnosis: Boolean(rateCard.requiresDiagnosis),
    partAvailability: rateCard.partAvailability || 'Confirmed',
  };
}

/**
 * Technician-facing view: STRICTLY strips `customerPrice`, `partCharge`, `labourCharge`,
 * and Cellio's internal gross spread! Technician sees ONLY their fixed agreed payout.
 */
export function sanitizeRepairOfferForTechnician(rateCard) {
  if (!rateCard) return null;
  const qMeta = PART_QUALITY_GRADES.find((q) => q.id === rateCard.partQuality);
  return {
    id: rateCard.id,
    brand: rateCard.brand,
    model: rateCard.model,
    variant: rateCard.variant,
    repairType: rateCard.repairType,
    partQualityLabel: qMeta?.label || rateCard.partQuality,
    fixedPayout: rateCard.technicianPayout,
    eta: rateCard.eta,
    partsWarrantyDays: rateCard.partsWarrantyDays,
    labourWarrantyDays: rateCard.labourWarrantyDays,
    partAvailability: rateCard.partAvailability || 'Confirmed',
  };
}

/**
 * Customer-facing booking status view: STRICTLY hides technician personal name,
 * phone number, branding, and direct contact details!
 */
export function sanitizeBookingForCustomer(job) {
  if (!job) return null;
  return {
    bookingId: job.id,
    brandLabel: 'Cellio Repair',
    device: `${job.brand} ${job.model}`,
    repairType: job.repairType,
    partQualityLabel: PART_QUALITY_GRADES.find((q) => q.id === job.partQuality)?.label || job.partQuality,
    status: job.status,
    expectedCompletion: job.eta || '2–3 days',
    customerPrice: job.customerPrice,
    supportContact: 'Cellio Repair Support (support@cellio.in)',
    revisedQuote: job.revisedQuote ? {
      addedAmount: job.revisedQuote.addedAmount,
      reason: job.revisedQuote.reason,
      status: job.revisedQuote.status,
    } : null,
  };
}

/**
 * Checks whether a technician meets ALL 8 eligibility requirements.
 */
export function checkTechnicianEligibility(tech, req) {
  if (!tech.verified) return { eligible: false, reason: 'Not verified' };
  if (!tech.available) return { eligible: false, reason: 'Unavailable' };
  if ((tech.activeJobs || 0) >= (tech.maxCapacity || 5)) return { eligible: false, reason: 'At capacity' };
  if (!(tech.skills || []).includes(req.repairType)) return { eligible: false, reason: 'Missing repair skill' };
  if (!(tech.deviceSpecializations || []).includes(req.brand)) return { eligible: false, reason: 'No brand specialization' };
  if (req.serviceArea && !(tech.serviceAreas || []).includes(req.serviceArea)) return { eligible: false, reason: 'Outside service area' };
  if (req.partQuality && !(tech.supportedQualities || []).includes(req.partQuality)) return { eligible: false, reason: 'Part quality unsupported' };
  if (req.rateCardId && !(tech.agreedRateCardIds || []).includes(req.rateCardId)) return { eligible: false, reason: 'Payout not accepted' };
  if ((req.partsWarrantyDays || 0) > (tech.supportsWarrantyDays || 0)) return { eligible: false, reason: 'Warranty requirement unmet' };
  return { eligible: true, reason: '' };
}

/**
 * Creates a Repair Dispatch Request in Stage 1 (First 2-Minute Simultaneous Broadcast).
 */
export function createRepairDispatchRequest(booking, technicians = DEFAULT_TECHNICIANS) {
  const eligible = [];
  const excluded = [];
  for (const t of technicians) {
    const check = checkTechnicianEligibility(t, booking);
    if (check.eligible) eligible.push(t.id);
    else excluded.push({ id: t.id, reason: check.reason });
  }
  return {
    bookingId: booking.id,
    status: eligible.length > 0 ? 'broadcast_2min' : 'no_technician_available',
    stage: eligible.length > 0 ? 'First 2-Minute Acceptance Window' : 'Unavailable',
    elapsedSec: 0,
    eligibleIds: eligible,
    notifiedIds: [...eligible], // Simultaneous broadcast to ALL eligible technicians
    declinedIds: [],
    excluded,
    assignedTechId: null,
    rotationQueueIds: [],
    history: [{
      atSec: 0,
      event: eligible.length > 0 ? 'BROADCAST_ALL_ELIGIBLE' : 'NO_ELIGIBLE_TECH',
      detail: eligible.length > 0
        ? `Sent simultaneously to ${eligible.length} eligible verified technician(s).`
        : 'No eligible technician available — offer alternate slot honestly.',
    }],
  };
}

/**
 * Atomic First-Accept Assignment: guarantees two technicians CANNOT accept the same job!
 */
export function acceptRepairJobAtomically(dispatch, techId) {
  if (dispatch.assignedTechId) {
    return {
      ok: false,
      error: `Job already assigned atomically to ${dispatch.assignedTechId}.`,
      dispatch,
    };
  }
  if (!dispatch.eligibleIds.includes(techId)) {
    return { ok: false, error: 'Technician is not eligible for this repair.', dispatch };
  }
  if (dispatch.declinedIds.includes(techId)) {
    return { ok: false, error: 'Technician already declined this request.', dispatch };
  }
  return {
    ok: true,
    dispatch: {
      ...dispatch,
      status: 'assigned',
      stage: 'Technician Assigned',
      assignedTechId: techId,
      history: [
        ...dispatch.history,
        { atSec: dispatch.elapsedSec, event: 'ATOMIC_ACCEPT', detail: `Assigned to ${techId} (locked against duplicate accept).` },
      ],
    },
  };
}

/**
 * Fair Rotational Allocation after 2 minutes (120s):
 * Prioritizes lowest recent jobs count, then oldest lastAssignedAt.
 */
export function advanceOrRotateRepairDispatch(dispatch, technicians = DEFAULT_TECHNICIANS, { addSec = 0, declinedTechId = '' } = {}) {
  if (dispatch.assignedTechId) return dispatch;
  const elapsedSec = (dispatch.elapsedSec || 0) + addSec;
  const declinedIds = declinedTechId && !dispatch.declinedIds.includes(declinedTechId)
    ? [...dispatch.declinedIds, declinedTechId]
    : [...dispatch.declinedIds];

  const remaining = dispatch.eligibleIds
    .filter((id) => !declinedIds.includes(id))
    .map((id) => technicians.find((t) => t.id === id))
    .filter(Boolean)
    .sort((a, b) => {
      if ((a.recentJobsCount || 0) !== (b.recentJobsCount || 0)) return (a.recentJobsCount || 0) - (b.recentJobsCount || 0);
      return new Date(a.lastAssignedAt || 0).getTime() - new Date(b.lastAssignedAt || 0).getTime();
    });

  if (remaining.length === 0) {
    return {
      ...dispatch,
      elapsedSec,
      declinedIds,
      notifiedIds: [],
      status: 'no_technician_available',
      stage: 'No Technician Available',
      history: [
        ...dispatch.history,
        { atSec: elapsedSec, event: 'EXHAUSTED', detail: 'All eligible technicians declined or timed out — notify customer honestly with alternate slot.' },
      ],
    };
  }

  if (elapsedSec >= FIRST_BROADCAST_WINDOW_SEC) {
    const nextTech = remaining[0];
    return {
      ...dispatch,
      elapsedSec,
      declinedIds,
      status: 'rotational_queue',
      stage: 'Fair Rotational Allocation',
      notifiedIds: [nextTech.id],
      rotationQueueIds: remaining.map((t) => t.id),
      history: [
        ...dispatch.history,
        { atSec: elapsedSec, event: 'ROTATE_NEXT', detail: `Rotated to ${nextTech.id} (recent jobs: ${nextTech.recentJobsCount}).` },
      ],
    };
  }

  return {
    ...dispatch,
    elapsedSec,
    declinedIds,
    notifiedIds: remaining.map((t) => t.id),
    history: declinedTechId
      ? [...dispatch.history, { atSec: elapsedSec, event: 'TECH_DECLINED', detail: `${declinedTechId} declined; still open in 2-min broadcast.` }]
      : dispatch.history,
  };
}

/**
 * Pause repair & create Revised Quote for additional damage — NEVER charge without customer approval!
 */
export function createRevisedQuote(job, { addedAmount, reason, evidenceNote = '' }) {
  const amt = Math.max(0, Number(addedAmount) || 0);
  if (!amt || !String(reason || '').trim()) {
    return { ok: false, error: 'Additional amount and clear reason are required.' };
  }
  return {
    ok: true,
    job: {
      ...job,
      pausedForApproval: true,
      revisedQuote: {
        addedAmount: amt,
        reason: String(reason).trim(),
        evidenceNote: String(evidenceNote).trim(),
        status: 'pending_customer_approval',
        createdAt: new Date().toISOString(),
      },
      timeline: [
        ...(job.timeline || []),
        { at: new Date().toISOString().slice(0, 16).replace('T', ' '), text: `Repair paused — Revised Quote (+₹${amt}) sent to customer via Cellio for approval.` },
      ],
    },
  };
}

/**
 * Automatic Cellio Customer Repair A4 Invoice (Principal Service Provider — ZERO technician PII or payout!).
 */
export function buildCellioCustomerRepairInvoiceHtml(job) {
  const partCharge = Number(job.partCharge ?? Math.round((job.customerPrice || 0) * 0.78));
  const labourCharge = Number(job.labourCharge ?? Math.max(0, (job.customerPrice || 0) - partCharge));
  const revisedAdd = job.revisedQuote?.status === 'approved' ? Number(job.revisedQuote.addedAmount || 0) : 0;
  const totalInclTax = Number(job.customerPrice || 0) + revisedAdd;
  const taxable = Math.round((totalInclTax / 1.18) * 100) / 100;
  const gst = Math.round((totalInclTax - taxable) * 100) / 100;
  const qLabel = PART_QUALITY_GRADES.find((q) => q.id === job.partQuality)?.label || job.partQuality || 'Standard';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Cellio Repair Invoice — ${esc(job.id)}</title>
<style>
  @page { size: A4 portrait; margin: 12mm; }
  body { font-family: Arial, Helvetica, sans-serif; color: #0F172A; background: #FFF; margin: 0; padding: 14px; font-size: 12px; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; }
  th, td { border: 1px solid #CBD5E1; padding: 8px; }
  th { background: #F1F5F9; font-size: 11px; text-transform: uppercase; }
</style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;border-bottom:2px solid #1458DD;padding-bottom:10px;">
    <div>
      <div style="font-size:20px;font-weight:800;color:#1458DD;">Cellio Repair</div>
      <div style="font-size:11px;color:#334155;">Cellio Electronics Service Desk (Principal Service Provider)</div>
      <div style="font-size:10px;color:#64748B;">Support: support@cellio.in · Booking-linked service warranty</div>
    </div>
    <div style="text-align:right;font-size:11px;">
      <div style="font-size:15px;font-weight:800;">TAX INVOICE (REPAIR)</div>
      <div>Booking ID: <strong>${esc(job.id)}</strong></div>
      <div>Invoice #: <strong>${esc(job.customerInvoiceId || `CLRINV-${job.id}`)}</strong></div>
      <div>Date: ${esc(job.completedDate || job.createdDate || new Date().toISOString().slice(0, 10))}</div>
    </div>
  </div>

  <div style="display:flex;justify-content:space-between;gap:14px;margin-top:12px;font-size:11px;">
    <div style="flex:1;border:1px solid #CBD5E1;padding:8px;">
      <strong>Bill To:</strong> ${esc(job.customerName || 'Customer')}<br/>
      <strong>Device:</strong> ${esc(job.brand)} ${esc(job.model)} ${esc(job.variant || '')}
    </div>
    <div style="flex:1;border:1px solid #CBD5E1;padding:8px;">
      <strong>Payment Status:</strong> ${esc(job.paymentStatus || 'Paid to Cellio')}<br/>
      <strong>Part Quality:</strong> ${esc(qLabel)}
    </div>
  </div>

  <table>
    <thead>
      <tr><th style="text-align:left">Repair Service Breakdown</th><th style="width:120px;text-align:right">Amount (₹)</th></tr>
    </thead>
    <tbody>
      <tr><td><strong>${esc(job.repairType)}</strong> — Replacement Part (${esc(qLabel)})</td><td style="text-align:right">${fmt(partCharge)}</td></tr>
      <tr><td>Service &amp; Bench Labour Charges</td><td style="text-align:right">${fmt(labourCharge)}</td></tr>
      ${revisedAdd > 0 ? `<tr><td>Approved Additional Work: ${esc(job.revisedQuote.reason)}</td><td style="text-align:right">${fmt(revisedAdd)}</td></tr>` : ''}
      <tr><td style="text-align:right;color:#475569;">Taxable Value (ex-GST 18%)</td><td style="text-align:right">${fmt(taxable)}</td></tr>
      <tr><td style="text-align:right;color:#475569;">GST (CGST 9% + SGST 9%)</td><td style="text-align:right">${fmt(gst)}</td></tr>
      <tr style="font-weight:800;font-size:14px;background:#F8FAFC;"><td style="text-align:right">Total Paid</td><td style="text-align:right">${fmt(totalInclTax)}</td></tr>
    </tbody>
  </table>

  <div style="margin-top:14px;border:1px solid #CBD5E1;padding:9px;font-size:11px;background:#F8FAFC;">
    <strong>Repair Warranty (Coordinated by Cellio):</strong>
    Parts Warranty: <strong>${esc(job.partsWarrantyDays || 0)} days</strong> ·
    Labour Warranty: <strong>${esc(job.labourWarrantyDays || 0)} days</strong>.<br/>
    <span style="color:#475569;">Excludes subsequent physical drops, liquid ingress, or unauthorized tampering. Contact Cellio support with Booking ID ${esc(job.id)} for warranty claims.</span>
  </div>
</body>
</html>`;
}

/**
 * Separate Technician Subcontract Service Invoice (to Cellio).
 * STRICTLY excludes customer price and Cellio's gross spread!
 */
export function buildTechnicianSubcontractInvoiceHtml(job, tech = {}) {
  const payout = Number(job.technicianPayout || 0);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Partner Service Invoice — ${esc(job.id)}</title>
<style>
  @page { size: A4 portrait; margin: 12mm; }
  body { font-family: Arial, Helvetica, sans-serif; color: #0F172A; background: #FFF; margin: 0; padding: 14px; font-size: 12px; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; }
  th, td { border: 1px solid #CBD5E1; padding: 8px; }
  th { background: #F1F5F9; font-size: 11px; }
</style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;border-bottom:2px solid #0F172A;padding-bottom:10px;">
    <div>
      <div style="font-size:18px;font-weight:800;">${esc(tech.internalName || 'Fulfilment Partner')}</div>
      <div style="font-size:11px;color:#475569;">Subcontracted Repair Service Invoice to Cellio</div>
    </div>
    <div style="text-align:right;font-size:11px;">
      <div>Job Ref: <strong>${esc(job.id)}</strong></div>
      <div>Partner Inv #: <strong>${esc(job.techInvoiceId || `TECHINV-${job.id}`)}</strong></div>
      <div>Date: ${esc(job.completedDate || new Date().toISOString().slice(0, 10))}</div>
    </div>
  </div>
  <div style="margin-top:12px;font-size:11px;">
    <strong>Bill To:</strong> Cellio Electronics Service Desk (B2B Fulfilment Settlement)
  </div>
  <table>
    <thead><tr><th style="text-align:left">Completed Repair Fulfilment</th><th style="width:140px;text-align:right">Fixed Payout (₹)</th></tr></thead>
    <tbody>
      <tr>
        <td>${esc(job.brand)} ${esc(job.model)} — ${esc(job.repairType)} (Part sourced by partner)</td>
        <td style="text-align:right"><strong>${fmt(payout)}</strong></td>
      </tr>
    </tbody>
  </table>
  <div style="margin-top:10px;font-size:10px;color:#64748B;">
    Note: This subcontract invoice covers the agreed fixed partner payout only. Spare part B2B purchase invoices are maintained separately.
  </div>
</body>
</html>`;
}
