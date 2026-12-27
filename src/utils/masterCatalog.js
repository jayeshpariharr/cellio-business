// Cellio Business — Master Spare Parts & Accessories Catalogue Engine
// Pure JS utilities (shared between React UI and Node.js automated tests).
// Enforces data truth, verification states, cross-brand compatibility, shared stock pools,
// dynamic accessory schemas, and strict research-vs-published gating.

export const VERIFICATION_STATES = {
  manufacturer_confirmed: {
    id: 'manufacturer_confirmed',
    label: 'Manufacturer-confirmed',
    tone: 'green',
    allowInventory: true,
    allowPublicPublish: true,
    allowRepairUse: true,
  },
  technician_tested: {
    id: 'technician_tested',
    label: 'Technician-tested',
    tone: 'green',
    allowInventory: true,
    allowPublicPublish: true,
    allowRepairUse: true,
  },
  supplier_listed: {
    id: 'supplier_listed',
    label: 'Supplier-listed',
    tone: 'blue',
    allowInventory: true,
    allowPublicPublish: false, // Supplier claims require merchant/admin verification before public claim
    allowRepairUse: true,
  },
  verification_pending: {
    id: 'verification_pending',
    label: 'Verification pending',
    tone: 'amber',
    allowInventory: true,
    allowPublicPublish: false,
    allowRepairUse: false,
  },
  research_required: {
    id: 'research_required',
    label: 'Research required',
    tone: 'slate',
    allowInventory: false,
    allowPublicPublish: false,
    allowRepairUse: false,
  },
  compatibility_rejected: {
    id: 'compatibility_rejected',
    label: 'Compatibility rejected',
    tone: 'red',
    allowInventory: false,
    allowPublicPublish: false,
    allowRepairUse: false,
  },
  discontinued: {
    id: 'discontinued',
    label: 'Discontinued',
    tone: 'slate',
    allowInventory: false,
    allowPublicPublish: false,
    allowRepairUse: false,
  },
};

export const MATCH_CLASSIFICATIONS = {
  exact_model_match: { id: 'exact_model_match', label: 'Exact model / identifier match', tone: 'green' },
  supplier_listed_compat: { id: 'supplier_listed_compat', label: 'Supplier-listed compatibility', tone: 'blue' },
  possible_alternative: { id: 'possible_alternative', label: 'Possible alternative requiring verification', tone: 'amber' },
  research_target: { id: 'research_target', label: 'Internal research target (unverified)', tone: 'slate' },
  no_verified_match: { id: 'no_verified_match', label: 'No verified match found', tone: 'red' },
};

// Hierarchical spare parts taxonomy (aligned with workbook Part Type Dictionary & Section 6)
export const SPARE_PART_HIERARCHY = [
  { id: 'Display', label: 'Display & Touch', items: ['Display combo', 'LCD panel', 'OLED panel', 'AMOLED panel', 'Touch digitizer', 'Front glass', 'Display flex cable', 'Display connector', 'Display frame', 'Backlight components'] },
  { id: 'Power', label: 'Battery & Power', items: ['Battery', 'Battery connector', 'Battery flex cable', 'Power management IC', 'Charging IC', 'Battery protection components'] },
  { id: 'Camera', label: 'Camera', items: ['Rear main camera', 'Front camera', 'Ultrawide camera', 'Telephoto camera', 'Macro camera', 'Depth camera', 'Camera flex cable', 'Camera connector', 'Camera lens glass', 'Camera housing'] },
  { id: 'Charging', label: 'Charging', items: ['Charging port', 'Charging sub-board', 'Charging flex cable', 'USB-C connector', 'Micro USB connector', 'Lightning connector', 'Charging board components'] },
  { id: 'Audio', label: 'Audio', items: ['Loudspeaker', 'Earpiece speaker', 'Microphone', 'Speaker flex', 'Audio connectors', 'Audio IC'] },
  { id: 'Housing', label: 'Housing & Physical', items: ['Back panel', 'Midframe', 'Front frame', 'Full housing', 'SIM tray', 'Camera bezel', 'Power button', 'Volume buttons', 'Button flex', 'Screws', 'Brackets', 'Adhesives', 'Waterproof sealing materials'] },
  { id: 'SIM', label: 'SIM & Connectivity', items: ['SIM tray', 'SIM reader', 'Antenna', 'Antenna flex', 'Coaxial cable', 'Wi-Fi components', 'Bluetooth components', 'Network-related ICs'] },
  { id: 'Flex', label: 'Flex & Motherboard', items: ['Mainboard', 'Sub-board', 'Main flex', 'Side button flex', 'Connectors', 'Capacitors', 'Resistors', 'Diodes', 'Transistors', 'ICs'] },
  { id: 'Sensors', label: 'Sensors & Other', items: ['Fingerprint sensor', 'Proximity sensor', 'Ambient light sensor', 'Sensor flex', 'Thermal components'] },
  { id: 'Haptics', label: 'Haptics / Vibration', items: ['Vibration motor', 'Haptic engine', 'Linear actuator'] },
];

// Dynamic category-specific technical specification schemas for Accessories (Section 12)
export const ACCESSORY_SPEC_SCHEMAS = {
  'Wall chargers': [
    { key: 'inputVoltage', label: 'Input Voltage' },
    { key: 'outputVoltage', label: 'Output Voltage / Current' },
    { key: 'maxWattage', label: 'Maximum Wattage (W)' },
    { key: 'ports', label: 'Number of Ports' },
    { key: 'usbA', label: 'USB-A' },
    { key: 'usbC', label: 'USB-C' },
    { key: 'pd', label: 'USB Power Delivery (PD)' },
    { key: 'pps', label: 'PPS' },
    { key: 'qc', label: 'QC Support' },
    { key: 'gan', label: 'GaN Technology' },
    { key: 'plugType', label: 'Plug Type' },
    { key: 'safetyCert', label: 'Safety Certification' },
  ],
  'Cables': [
    { key: 'connectorType', label: 'Connector Type' },
    { key: 'length', label: 'Cable Length' },
    { key: 'wattage', label: 'Charging Wattage (W)' },
    { key: 'maxCurrent', label: 'Maximum Current (A)' },
    { key: 'dataSpeed', label: 'Data Transfer Speed' },
    { key: 'material', label: 'Material' },
    { key: 'protocols', label: 'Supported Protocols' },
  ],
  'Power banks': [
    { key: 'batteryCapacity', label: 'Battery Capacity (mAh)' },
    { key: 'ratedCapacity', label: 'Rated Output Capacity' },
    { key: 'inputWattage', label: 'Input Wattage (W)' },
    { key: 'outputWattage', label: 'Output Wattage (W)' },
    { key: 'ports', label: 'Ports' },
    { key: 'wireless', label: 'Wireless Charging' },
    { key: 'protocols', label: 'Supported Protocols' },
  ],
  'Protection': [
    { key: 'compatibleModel', label: 'Compatible Phone Model' },
    { key: 'dimensions', label: 'Dimensions' },
    { key: 'material', label: 'Material' },
    { key: 'color', label: 'Colour' },
    { key: 'cameraCutout', label: 'Camera Cutout' },
    { key: 'buttonLayout', label: 'Button Layout' },
    { key: 'magnetic', label: 'Magnetic Compatibility' },
    { key: 'protectionClaim', label: 'Documented Protection Claim' },
  ],
  'Screen protection': [
    { key: 'exactFitment', label: 'Exact Device Fitment' },
    { key: 'material', label: 'Material' },
    { key: 'thickness', label: 'Thickness' },
    { key: 'coverage', label: 'Full / Partial Coverage' },
    { key: 'privacy', label: 'Privacy Feature' },
    { key: 'fingerprintCompat', label: 'Fingerprint Compatibility' },
    { key: 'surfaceType', label: 'Curved / Flat Fitment' },
  ],
  'Audio': [
    { key: 'connectivity', label: 'Connectivity' },
    { key: 'btVersion', label: 'Bluetooth Version' },
    { key: 'driverSize', label: 'Driver Size' },
    { key: 'batteryLife', label: 'Battery Life' },
    { key: 'chargingMethod', label: 'Charging Method' },
    { key: 'anc', label: 'ANC Support' },
    { key: 'mic', label: 'Microphone' },
    { key: 'waterResistance', label: 'Water Resistance (if documented)' },
    { key: 'codecs', label: 'Supported Codecs' },
  ],
};

export const ACCESSORY_COMPATIBILITY_TYPES = [
  { id: 'exact_model', label: 'Exact model fitment' },
  { id: 'connector', label: 'Connector-based compatibility' },
  { id: 'protocol', label: 'Charging protocol compatibility' },
  { id: 'bluetooth', label: 'Bluetooth compatibility' },
  { id: 'os', label: 'Operating system compatibility' },
  { id: 'dimension', label: 'Dimension-based compatibility' },
  { id: 'conditional_universal', label: 'Conditional universal compatibility' },
  { id: 'manufacturer_supported', label: 'Manufacturer-supported compatibility' },
];

export const CATALOG_REQUEST_TYPES = [
  'Missing brand',
  'Missing phone model',
  'Missing spare part',
  'Missing accessory',
  'Missing compatibility mapping',
  'Incorrect specifications',
  'Incorrect product photograph',
  'Duplicate product correction',
];

export const CATALOG_REQUEST_STAGES = [
  'Requested',
  'Researching',
  'Evidence Added',
  'Under Review',
  'Verified',
  'Rejected',
  'Published',
];

export const MODEL_DETAIL_SECTIONS = [
  { id: 'device', label: 'Device Information', matchCats: [] },
  { id: 'display', label: 'Display & Touch', matchCats: ['Display'] },
  { id: 'power', label: 'Battery & Power', matchCats: ['Power'] },
  { id: 'camera', label: 'Cameras', matchCats: ['Camera'] },
  { id: 'charging', label: 'Charging Components', matchCats: ['Charging'] },
  { id: 'audio', label: 'Speakers & Microphones', matchCats: ['Audio'] },
  { id: 'motherboard', label: 'Motherboard Components', matchCats: ['Motherboard', 'ICs'] },
  { id: 'housing', label: 'Housing & Frame', matchCats: ['Housing', 'SIM'] },
  { id: 'flex', label: 'Buttons & Flex Cables', matchCats: ['Flex', 'Haptics'] },
  { id: 'sensors', label: 'Sensors', matchCats: ['Sensors'] },
];

// Normalize string for resilient partial matching (preserves exact leading zeros on raw fields)
export function norm(str) {
  return String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function normTight(str) {
  return String(str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

// Strict gate deciding whether a master record can be published publicly on Cellio Marketplace
export function canPublishMasterRecord(record, recordKind = 'exact_part') {
  if (!record) return { allowed: false, reason: 'Missing record' };
  if (recordKind === 'research_queue' || recordKind === 'fitment_queue') {
    return { allowed: false, reason: 'Internal research target — cannot be publicly published.' };
  }
  if (recordKind === 'accessory_type') {
    return { allowed: false, reason: 'Generic accessory type template — enter a verified product SKU before publishing.' };
  }
  if (recordKind === 'supplier_listing') {
    return { allowed: false, reason: 'Supplier model-level reference lacks exact SKU/revision confirmation.' };
  }
  if (recordKind === 'named_accessory') {
    // Named branded products can be published ONLY if SKU or merchant confirmation is provided
    if (!record.manufacturerSku && record.verificationState !== 'technician_tested' && record.verificationState !== 'manufacturer_confirmed') {
      return { allowed: false, reason: 'Confirm manufacturer/supplier SKU before publishing this accessory.' };
    }
    return { allowed: true, reason: 'Eligible named accessory with verified SKU.' };
  }
  // exact_part
  const st = VERIFICATION_STATES[record.verificationState];
  if (!st || !st.allowPublicPublish) {
    return {
      allowed: false,
      reason: `Part is "${st?.label || 'Unverified'}" — technician bench testing or manufacturer confirmation required before public listing.`,
    };
  }
  return { allowed: true, reason: 'Verified spare part eligible for publishing.' };
}

// Reverse compatibility lookup: Part ID -> all compatible devices & variants
export function getDevicesForPart(partId, compatibilities = [], devices = []) {
  const devMap = new Map(devices.map((d) => [d.id, d]));
  return compatibilities
    .filter((c) => c.partId === partId)
    .map((c) => ({
      ...c,
      device: devMap.get(c.deviceId) || null,
    }));
}

// Forward compatibility lookup: Device ID (or Brand+Model) -> exact parts, compat mappings, supplier listings
export function getPartsForDevice(device, exactParts = [], compatibilities = [], supplierListings = []) {
  if (!device) return { exactMatches: [], compatRows: [], supplierListings: [] };
  const partMap = new Map(exactParts.map((p) => [p.id, p]));
  const compatRows = compatibilities.filter(
    (c) => c.deviceId === device.id || (c.brand?.toLowerCase() === device.brand?.toLowerCase() && c.model?.toLowerCase() === device.model?.toLowerCase())
  );
  const seen = new Set();
  const exactMatches = [];
  compatRows.forEach((c) => {
    const p = partMap.get(c.partId);
    if (p && !seen.has(p.id)) {
      seen.add(p.id);
      exactMatches.push({
        part: p,
        mappings: compatRows.filter((x) => x.partId === p.id),
      });
    }
  });
  const sListings = supplierListings.filter(
    (l) => l.deviceId === device.id || (l.brand?.toLowerCase() === device.brand?.toLowerCase() && l.model?.toLowerCase() === device.model?.toLowerCase())
  );
  return { exactMatches, compatRows, supplierListings: sListings };
}

// Cross-brand & multi-model summary list
export function getCrossCompatibleParts(exactParts = [], compatibilities = []) {
  return exactParts
    .map((p) => {
      const rows = compatibilities.filter((c) => c.partId === p.id);
      const brands = Array.from(new Set(rows.map((r) => r.brand).filter(Boolean)));
      const models = Array.from(new Set(rows.map((r) => `${r.brand} ${r.model}`).filter(Boolean)));
      const codes = Array.from(new Set(rows.map((r) => r.modelCode).filter(Boolean)));
      return {
        ...p,
        compatCount: rows.length,
        compatBrands: brands,
        compatModels: models,
        compatCodes: codes,
        isCrossBrand: brands.length > 1 || p.fitScope?.toLowerCase() === 'cross-brand',
        isMultiModel: models.length > 1 || p.fitScope?.toLowerCase() === 'multi-model',
      };
    })
    .filter((p) => p.compatModels.length > 1 || p.isCrossBrand)
    .sort((a, b) => Number(b.isCrossBrand) - Number(a.isCrossBrand) || b.compatModels.length - a.compatModels.length);
}

// Smart Spare Parts & Accessories Finder
// Distinguishes Exact match vs Supplier-listed compatibility vs Possible alternative vs Research target
export function searchMasterCatalog({
  query,
  exactParts = [],
  compatibilities = [],
  supplierListings = [],
  namedAccessories = [],
  devices = [],
}) {
  const raw = String(query || '').trim();
  const q = norm(raw);
  const qTight = normTight(raw);
  if (!q) return [];

  const tokens = q.split(/\s+/).filter(Boolean);
  const partMap = new Map(exactParts.map((p) => [p.id, p]));
  const results = [];

  // 1. Exact Spare Parts (check ID, MPN/markings, Supplier SKU, Name, Specs, AND compatible devices/codes)
  exactParts.forEach((p) => {
    const compatRows = compatibilities.filter((c) => c.partId === p.id);
    const idMatch = normTight(p.id) === qTight;
    const skuMatch = p.supplierSku && (normTight(p.supplierSku) === qTight || normTight(p.supplierSku).includes(qTight));
    const mpnMatch = p.mpnMarkings?.some((m) => normTight(m) === qTight || normTight(m).includes(qTight));
    const codeMatch = compatRows.some((c) => c.modelCode && normTight(c.modelCode).includes(qTight));
    const hay = norm(
      `${p.id} ${p.name} ${p.category} ${p.mpnMarkingsRaw} ${p.supplierSku} ${p.specs} ${p.modelsNamedRaw} ${compatRows.map((c) => `${c.brand} ${c.model} ${c.modelCode}`).join(' ')}`
    );
    const allTokensHit = tokens.every((t) => hay.includes(t) || hay.replace(/\s+/g, '').includes(t));

    if (idMatch || skuMatch || mpnMatch || codeMatch || allTokensHit) {
      let matchType = 'supplier_listed_compat';
      let score = 70;
      if (idMatch || (p.supplierSku && normTight(p.supplierSku) === qTight) || p.mpnMarkings?.some((m) => normTight(m) === qTight)) {
        matchType = 'exact_model_match';
        score = 100;
      } else if (skuMatch || mpnMatch) {
        matchType = 'exact_model_match';
        score = 95;
      } else if (codeMatch) {
        matchType = 'supplier_listed_compat';
        score = 88;
      } else if (compatRows.length > 1) {
        score = 78;
      }
      results.push({
        kind: 'exact_part',
        id: p.id,
        title: p.name,
        subtitle: `${p.id} · ${p.category}${p.supplierSku ? ` · SKU ${p.supplierSku}` : ''}`,
        matchType,
        score,
        record: p,
        compatRows,
        directPhotoUrl: p.directPhotoUrl,
      });
    }
  });

  // 2. Supplier Listings (LP-xxxx — model-level references, SKU unconfirmed)
  supplierListings.forEach((l) => {
    const hay = norm(`${l.id} ${l.brand} ${l.model} ${l.modelCodesRaw} ${l.partType} ${l.category} ${l.supplier} ${l.specsToCollect}`);
    const codeExact = l.modelCodes?.some((c) => normTight(c) === qTight);
    const allTokensHit = tokens.every((t) => hay.includes(t) || hay.replace(/\s+/g, '').includes(t));
    if (normTight(l.id) === qTight || codeExact || allTokensHit) {
      results.push({
        kind: 'supplier_listing',
        id: l.id,
        title: `${l.brand} ${l.model} — ${l.partType}`,
        subtitle: `${l.id} · ${l.supplier} · SKU/revision unconfirmed`,
        matchType: 'possible_alternative',
        score: codeExact ? 65 : 52,
        record: l,
        directPhotoUrl: l.directPhotoUrl,
      });
    }
  });

  // 3. Named Accessories (AC-xxxx)
  namedAccessories.forEach((a) => {
    const hay = norm(`${a.id} ${a.brand} ${a.name} ${a.category} ${a.manufacturerSku} ${a.specs} ${a.compatibility}`);
    const idOrSkuExact = normTight(a.id) === qTight || (a.manufacturerSku && normTight(a.manufacturerSku) === qTight);
    const allTokensHit = tokens.every((t) => hay.includes(t));
    if (idOrSkuExact || allTokensHit) {
      results.push({
        kind: 'named_accessory',
        id: a.id,
        title: `${a.brand} ${a.name}`,
        subtitle: `${a.id} · ${a.category}${a.manufacturerSku ? ` · Mfg SKU ${a.manufacturerSku}` : ' · SKU pending'}`,
        matchType: idOrSkuExact ? 'exact_model_match' : 'supplier_listed_compat',
        score: idOrSkuExact ? 92 : 60,
        record: a,
        directPhotoUrl: a.directPhotoUrl,
      });
    }
  });

  // 4. Device quick-hits (so searching "iPhone 12" or "CPH2381" surfaces device jump cards too)
  devices.forEach((d) => {
    const codeHit = d.knownCodes?.some((c) => normTight(c) === qTight || (qTight.length >= 4 && normTight(c).includes(qTight)));
    const nameHay = norm(`${d.id} ${d.brand} ${d.model} ${d.knownCodesRaw}`);
    const allTokensHit = tokens.every((t) => nameHay.includes(t));
    if (codeHit || allTokensHit) {
      results.push({
        kind: 'device',
        id: d.id,
        title: `${d.brand} ${d.model}`,
        subtitle: `${d.id}${d.knownCodesRaw ? ` · ${d.knownCodesRaw}` : ''} · ${d.evidence}`,
        matchType: codeHit ? 'exact_model_match' : 'supplier_listed_compat',
        score: codeHit ? 85 : 48,
        record: d,
        directPhotoUrl: '',
      });
    }
  });

  void partMap;
  return results.sort((a, b) => b.score - a.score);
}

// SHARED INVENTORY POOL LOGIC (Section 9)
// One canonical physical spare part lot shared across ALL compatible phone models.
export function computeSharedStockForPart(masterPartId, spareParts = []) {
  const lots = spareParts.filter((sp) => sp.masterPartId === masterPartId);
  const physicalQty = lots.reduce((s, l) => s + (Number(l.qty) || 0), 0);
  const reservedQty = lots.reduce((s, l) => s + (Number(l.reservedQty) || 0), 0);
  const damagedQty = lots.reduce((s, l) => s + (Number(l.damagedQty) || 0), 0);
  const returnedQty = lots.reduce((s, l) => s + (Number(l.returnedQty) || 0), 0);
  const consumedQty = lots.reduce((s, l) => s + (Number(l.consumedQty) || 0), 0);
  const warrantyReplacedQty = lots.reduce((s, l) => s + (Number(l.warrantyReplacedQty) || 0), 0);
  const availableQty = Math.max(0, physicalQty - reservedQty - damagedQty);
  return { lots, physicalQty, reservedQty, damagedQty, returnedQty, consumedQty, warrantyReplacedQty, availableQty };
}

export function applySharedLotMovement(lot, { type, qty }) {
  const n = Math.max(0, Math.floor(Number(qty) || 0));
  if (!lot || n <= 0) return { ok: false, error: 'Invalid lot or quantity' };
  const avail = Math.max(0, (lot.qty || 0) - (lot.reservedQty || 0) - (lot.damagedQty || 0));

  switch (type) {
    case 'receive':
      return { ok: true, lot: { ...lot, qty: (lot.qty || 0) + n }, delta: n, reason: 'Purchase / Stock In' };
    case 'reserve':
      if (n > avail) return { ok: false, error: `Insufficient available stock (${avail} left).` };
      return { ok: true, lot: { ...lot, reservedQty: (lot.reservedQty || 0) + n }, delta: 0, reason: 'Reserved for Repair Job' };
    case 'release': {
      const rel = Math.min(n, lot.reservedQty || 0);
      return { ok: true, lot: { ...lot, reservedQty: (lot.reservedQty || 0) - rel }, delta: 0, reason: 'Reservation Released' };
    }
    case 'consume': {
      // Single atomic deduction — prevents negative stock & double deduction
      if (n > (lot.qty || 0)) return { ok: false, error: `Cannot consume ${n}: only ${lot.qty || 0} physical units in lot.` };
      const rsvUsed = Math.min(n, lot.reservedQty || 0);
      return {
        ok: true,
        lot: {
          ...lot,
          qty: (lot.qty || 0) - n,
          reservedQty: (lot.reservedQty || 0) - rsvUsed,
          consumedQty: (lot.consumedQty || 0) + n,
        },
        delta: -n,
        reason: 'Consumed in Repair Job',
      };
    }
    case 'damage': {
      if (n > avail) return { ok: false, error: `Cannot mark ${n} damaged: only ${avail} unreserved units.` };
      return { ok: true, lot: { ...lot, damagedQty: (lot.damagedQty || 0) + n }, delta: 0, reason: 'Marked Damaged / Defective' };
    }
    case 'return_supplier': {
      const maxRet = Math.max(0, (lot.qty || 0) - (lot.reservedQty || 0));
      if (n > maxRet) return { ok: false, error: `Cannot return ${n}: only ${maxRet} unreserved units.` };
      return {
        ok: true,
        lot: {
          ...lot,
          qty: (lot.qty || 0) - n,
          returnedQty: (lot.returnedQty || 0) + n,
        },
        delta: -n,
        reason: 'Returned to Supplier',
      };
    }
    case 'warranty_replace':
      return {
        ok: true,
        lot: {
          ...lot,
          warrantyReplacedQty: (lot.warrantyReplacedQty || 0) + n,
          qty: (lot.qty || 0) + n,
        },
        delta: n,
        reason: 'Supplier Warranty Replacement Received',
      };
    default:
      return { ok: false, error: `Unknown movement type: ${type}` };
  }
}

// Lazy browser fetchers respecting Vite BASE_URL (works on localhost AND GitHub Pages subpath)
const _cache = new Map();

async function fetchJsonCached(relPath) {
  if (_cache.has(relPath)) return _cache.get(relPath);
  const base = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) ? import.meta.env.BASE_URL : '/';
  const url = `${base.replace(/\/$/, '')}/${relPath.replace(/^\//, '')}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${relPath} (HTTP ${res.status})`);
  const data = await res.json();
  _cache.set(relPath, data);
  return data;
}

export async function loadMasterCore() {
  const [devices, spare, accessories, reconciliation] = await Promise.all([
    fetchJsonCached('data/master_devices.json'),
    fetchJsonCached('data/master_spare_parts.json'),
    fetchJsonCached('data/master_accessories.json'),
    fetchJsonCached('data/master_import_reconciliation.json'),
  ]);
  return {
    brands: devices.brands || [],
    devices: devices.devices || [],
    exactParts: spare.exactParts || [],
    compatibilities: spare.compatibilities || [],
    supplierListings: spare.supplierListings || [],
    partTypeDictionary: spare.partTypeDictionary || [],
    accessoryCategories: accessories.categories || [],
    namedAccessories: accessories.namedProducts || [],
    accessoryTypes: accessories.accessoryTypes || [],
    reconciliation,
  };
}

export async function loadResearchQueue() {
  if (_cache.has('data/master_research_queue_merged')) {
    return _cache.get('data/master_research_queue_merged');
  }
  const parts = await Promise.all([
    fetchJsonCached('data/master_research_queue_p1.json'),
    fetchJsonCached('data/master_research_queue_p2.json'),
    fetchJsonCached('data/master_research_queue_p3.json'),
    fetchJsonCached('data/master_research_queue_p4.json'),
  ]);
  const merged = {
    headers: parts[0]?.headers || [],
    items: parts.flatMap((p) => p?.items || []),
  };
  _cache.set('data/master_research_queue_merged', merged);
  return merged;
}

export async function loadAccessoryFitmentQueue() {
  return fetchJsonCached('data/master_accessory_fitment_queue.json');
}

// Format safe display for URLs: never render webpage URLs as <img>
export function isDirectImageUrl(url) {
  const s = String(url || '').trim();
  if (!s || !(/^(https?:\/\/|\.\/|\/)/i.test(s))) return false;
  return /\.(jpe?g|png|webp|avif|gif)(\?|$)/i.test(s);
}
