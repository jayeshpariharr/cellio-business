// Rich realistic demo dataset for Cellio Business v2.0 (Vapi / Silvassa / Daman / Valsad)
// Clearly labelled prototype/demo records — no real customer PII or real brand incentive programs.
// Note: 'clean' onboarding option creates an EMPTY operational workspace with ZERO fake sales!

import { BUSINESS_MODES, TAX_RULES_DEFAULT, DEFAULT_DIAGNOSIS_CHECKS } from './config';
import { DEFAULT_POLICY_TEMPLATES } from '../utils/policyEngine';
import {
  DEVICE_BRANDS, DEVICE_MODELS, DEVICE_VARIANTS, CANONICAL_PARTS,
  PART_COMPATIBILITIES, B2B_SERVICES_SEED, SUPPLIER_STOREFRONTS,
} from '../data/canonicalCatalog';

const todayStr = new Date().toISOString().slice(0, 10);
const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};
const daysAhead = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

export function createCleanState({ profile = {}, mode = 'both', size = 'small_shop', capabilities, enabledModules, onboardingMethod = 'fresh' }) {
  const modeCfg = BUSINESS_MODES[mode] || BUSINESS_MODES.both;
  const branchName = profile.address ? `Main Branch (${profile.name || 'Shop'})` : 'Main Branch';
  return {
    version: 2,
    isDemoWorkspace: false,
    authenticated: true,
    onboarded: true,
    businessProfile: {
      name: profile.name || 'My Cellio Business',
      ownerName: profile.ownerName || 'Owner',
      phone: profile.phone || '',
      email: profile.email || '',
      address: profile.address || '',
      serviceArea: profile.serviceArea || 'Vapi',
      hours: profile.hours || '10:00 AM – 9:00 PM',
      gstStatus: profile.gstStatus || 'Unregistered',
      employeeCount: Number(profile.employeeCount) || 1,
      branchCount: Number(profile.branchCount) || 1,
      mode,
      size,
      onboardingMethod,
      technicianAvailability: 'Available',
      taxEnabled: profile.gstStatus && !profile.gstStatus.startsWith('Unregistered'),
      defaultTaxRate: 18,
      invoicePrefix: 'INV',
      repairPrefix: 'JOB',
      lowStockDefault: 3,
    },
    capabilities: capabilities?.length ? capabilities : [...modeCfg.defaultCapabilities],
    enabledModules: enabledModules?.length ? enabledModules : [...modeCfg.defaultModules],
    entitlements: {
      activePlan: 'core_os',
      listingQuota: 10,
      commissionOptIn: false,
      repairZeroCommPlan: false,
      b2bTradeAccess: true,
    },
    verificationTier: 'unverified', // must verify before high-risk public publishing/bidding
    branches: [{ id: 'b1', name: branchName, city: profile.serviceArea || 'Vapi', type: 'Primary', address: profile.address || '' }],
    activeBranchId: 'all',
    dateFilter: 'month',
    language: 'en',
    activeRole: 'owner',
    isOffline: false,
    syncQueueCount: 0,
    lastSyncedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    setupChecklistDismissed: false,
    idCounters: { INV: 1001, QTN: 1001, JOB: 1001, RINV: 1001, CN: 1001, PUR: 1001, PO: 1001, RFQ: 1001, SM: 1, FIN: 1, AL: 1, RP: 101, WRN: 101, VM: 2000, REQ: 3000, RPR: 4000, CMP: 200 },
    suppliers: [],
    products: [],
    spareParts: [],
    customers: [],
    employees: [{ id: 'e1', name: profile.ownerName || 'Owner', role: 'owner', designation: 'Business Owner', department: 'Admin', branchId: 'b1', status: 'Active', joiningDate: todayStr, salary: 0, salesTarget: 0, repairTarget: 0, incentiveEarned: 0, advance: 0, external: false, phone: profile.phone || '' }],
    attendance: [],
    payrollRuns: [],
    repairJobs: [],
    warranties: [],
    tools: [],
    outsourcedRepairs: [],
    services: [],
    repairLeads: [],
    repickDevices: [],
    reservations: [],
    productInquiries: [],
    c2bRequests: [],
    wholesaleCatalog: [],
    wholesaleRfqs: [],
    b2bOrders: [],
    b2bCart: [],
    savedWholesaleIds: [],
    savedSupplierIds: [],
    deviceBrands: [...DEVICE_BRANDS],
    deviceModels: [...DEVICE_MODELS],
    deviceVariants: [...DEVICE_VARIANTS],
    canonicalParts: [...CANONICAL_PARTS],
    partCompatibilities: [],
    b2bServices: [],
    serviceOrders: [],
    partRequests: [],
    supplierStorefronts: [...SUPPLIER_STOREFRONTS],
    invoices: [],
    purchases: [],
    financeEntries: [],
    brandSchemes: [],
    stockMovements: [],
    adsCampaigns: [],
    notifications: [],
    auditLog: [{ id: 'AL-1', at: `${todayStr} 09:00`, actor: `${profile.ownerName || 'Owner'} (owner)`, action: 'Created clean Cellio Business workspace (no demo sales)' }],
    diagnosisTemplates: [...DEFAULT_DIAGNOSIS_CHECKS],
    taxRules: TAX_RULES_DEFAULT.map((t) => ({ ...t })),
    cashOpeningBalance: 0,
    cashClosedToday: false,
    rolePermissions: null,
    adminSimMode: false, // separates platform-admin ad review from merchant UI
    masterCatalogRequests: [],
    masterImportHistory: [],
    savedMasterIds: [],
    policies: DEFAULT_POLICY_TEMPLATES.map((p) => ({ ...p })),
    policySnapshots: [],
    cellioOrders: [],
    sellerSettlements: [],
    publishedMasterAccessories: [],
  };
}

export function createSeedState(preset = 'both') {
  const isSolo = preset === 'solo_repair';
  const mode = isSolo ? 'repair' : preset;
  const modeCfg = BUSINESS_MODES[mode] || BUSINESS_MODES.both;

  const businessProfile =
    mode === 'retail'
      ? {
          name: 'Mahavir Mobile Gallery (Demo)', ownerName: 'Rajesh Patel', phone: '+91 98250 00101',
          email: 'demo.retail@cellio-business.local', address: 'Shop 12, Gunjan Chokdi, Vapi, Gujarat 396195',
          serviceArea: 'Gunjan, Chala, GIDC, Vapi', hours: '10:00 AM – 9:30 PM',
          gstStatus: 'Registered (Demo GSTIN: 24DEMO0001A1Z5)', employeeCount: 6, branchCount: 2,
          mode: 'retail', size: 'multi_branch', onboardingMethod: 'demo_sandbox',
          technicianAvailability: 'Available', taxEnabled: true, defaultTaxRate: 18,
          invoicePrefix: 'INV', repairPrefix: 'JOB', lowStockDefault: 3,
        }
      : isSolo
      ? {
          name: 'Karan Mobile Fix — Doorstep & Lab (Demo)', ownerName: 'Karan Solanki', phone: '+91 98250 00202',
          email: 'demo.solo@cellio-business.local', address: 'Near Chala Circle, Vapi, Gujarat 396191',
          serviceArea: 'Chala, Gunjan, Silvassa Road', hours: '10:30 AM – 8:30 PM',
          gstStatus: 'Not Registered (Unregistered)', employeeCount: 1, branchCount: 1,
          mode: 'repair', size: 'solo', onboardingMethod: 'leads_only',
          technicianAvailability: 'Available', taxEnabled: false, defaultTaxRate: 0,
          invoicePrefix: 'RINV', repairPrefix: 'REP', lowStockDefault: 2,
        }
      : mode === 'repair'
      ? {
          name: 'Apex Chip-Level Repair Lab (Demo)', ownerName: 'Vikram Desai', phone: '+91 98250 00303',
          email: 'demo.repair@cellio-business.local', address: '1st Floor, Royal Plaza, Daman Road, Vapi 396191',
          serviceArea: 'Vapi, Daman, Silvassa, Valsad', hours: '10:00 AM – 8:30 PM',
          gstStatus: 'Registered (Demo GSTIN: 24DEMO0003C1Z2)', employeeCount: 4, branchCount: 2,
          mode: 'repair', size: 'workshop', onboardingMethod: 'demo_sandbox',
          technicianAvailability: 'Available', taxEnabled: true, defaultTaxRate: 18,
          invoicePrefix: 'RINV', repairPrefix: 'JOB', lowStockDefault: 3,
        }
      : {
          name: 'CellPoint Electronics & Repair Hub (Demo)', ownerName: 'Amit Mehta', phone: '+91 98250 00404',
          email: 'demo.both@cellio-business.local', address: 'Main Market, Gunjan Road, Vapi, Gujarat 396195',
          serviceArea: 'Gunjan, Chala, GIDC, Daman, Silvassa', hours: '9:30 AM – 9:30 PM',
          gstStatus: 'Registered (Demo GSTIN: 24DEMO0004D1Z9)', employeeCount: 7, branchCount: 2,
          mode: 'both', size: 'multi_branch', onboardingMethod: 'demo_sandbox',
          technicianAvailability: 'Available', taxEnabled: true, defaultTaxRate: 18,
          invoicePrefix: 'INV', repairPrefix: 'JOB', lowStockDefault: 3,
        };

  const branches = isSolo
    ? [{ id: 'b1', name: 'Main Workbench — Chala', city: 'Vapi', type: 'Workshop', address: 'Chala Circle, Vapi' }]
    : [
        { id: 'b1', name: 'Gunjan Main Branch', city: 'Vapi', type: 'Retail + Repair', address: 'Gunjan Chokdi, Vapi 396195' },
        { id: 'b2', name: 'Chala Express Branch', city: 'Vapi', type: 'Retail + Service Desk', address: 'Chala Main Road, Vapi 396191' },
      ];

  const capabilities = isSolo
    ? ['repair_services', 'device_inspections', 'source_spare_parts']
    : [...modeCfg.defaultCapabilities];

  const enabledModules = isSolo
    ? ['repair_jobs', 'spare_parts', 'tools', 'services', 'leads', 'purchases', 'customers', 'finance', 'ads', 'entitlements', 'reports']
    : [...modeCfg.defaultModules];

  const suppliers = [
    { id: 'sup1', name: 'Shree Sai Telecom Distributors', type: 'Mobile Distributor', phone: '+91 98251 11220', city: 'Surat', gst: '24SUP001', balance: 148000, creditDays: 15, lastPurchase: daysAgo(4) },
    { id: 'sup2', name: 'Prime Mobile Accessories Co.', type: 'Accessories Supplier', phone: '+91 98251 33440', city: 'Vapi', gst: '24SUP002', balance: 24500, creditDays: 21, lastPurchase: daysAgo(7) },
    { id: 'sup3', name: 'Apex Spare Components', type: 'Spare Parts Supplier', phone: '+91 98251 55660', city: 'Ahmedabad', gst: '24SUP003', balance: 36800, creditDays: 10, lastPurchase: daysAgo(2) },
    { id: 'sup4', name: 'MicroBoard Lab Surat (Partner)', type: 'Service Partner', phone: '+91 98251 77880', city: 'Surat', gst: '24SUP004', balance: 4500, creditDays: 7, lastPurchase: daysAgo(5) },
    { id: 'sup5', name: 'Western IT & Gaming Wholesale', type: 'IT / Laptop Distributor', phone: '+91 98251 99001', city: 'Mumbai', gst: '27SUP005', balance: 0, creditDays: 14, lastPurchase: daysAgo(15) },
  ];

  // Extensible Electronics Catalogue — Smartphones, Laptops, Tablets, Gaming Consoles, Accessories, Audio!
  const products = [
    {
      id: 'p1', brand: 'Apple', model: 'iPhone 16', category: 'Smartphone', serialized: true, serialType: 'imei', taxRate: 18,
      hsn: '8517', reorderLevel: 2, supplierId: 'sup1', warranty: '1 Year Brand Warranty',
      img: 'https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-16.jpg',
      variants: [
        {
          id: 'v1a', label: '128GB · Black', sku: 'APL-IP16-128-BLK', barcode: '890100100161',
          specs: { ram: '8GB', storage: '128GB', color: 'Black', network: '5G', batteryHealth: '100% (Sealed)' },
          mrp: 79900, purchasePrice: 68500, sellingPrice: 74900,
          published: true, publicPrice: 74900, publicQty: 2, listingStatus: 'active', lastStockConfirmedAt: todayStr,
          units: [
            { id: 'u1', imei1: '358910000161001', imei2: '358910000161002', serial: 'F2LIP16A01', status: 'Available', branchId: 'b1', location: 'Safe Shelf A1', condition: 'Sealed New', purchaseDate: daysAgo(12), purchaseInvoice: 'PUR-1001', cost: 68500 },
            { id: 'u2', imei1: '358910000161003', imei2: '358910000161004', serial: 'F2LIP16A02', status: 'Available', branchId: 'b2', location: 'Counter Glass B1', condition: 'Sealed New', purchaseDate: daysAgo(6), purchaseInvoice: 'PUR-1004', cost: 68500 },
            { id: 'u3', imei1: '358910000161005', imei2: '358910000161006', serial: 'F2LIP16A03', status: 'Reserved', branchId: 'b1', location: 'Hold Box 1', condition: 'Sealed New', purchaseDate: daysAgo(12), purchaseInvoice: 'PUR-1001', cost: 68500, reservedFor: 'VM-2401' },
          ],
        },
        {
          id: 'v1b', label: '256GB · Ultramarine', sku: 'APL-IP16-256-ULT', barcode: '890100100162',
          specs: { ram: '8GB', storage: '256GB', color: 'Ultramarine', network: '5G', batteryHealth: '100% (Sealed)' },
          mrp: 89900, purchasePrice: 77200, sellingPrice: 83900,
          published: true, publicPrice: 83900, publicQty: 1, listingStatus: 'active', lastStockConfirmedAt: daysAgo(3),
          units: [
            { id: 'u4', imei1: '358910000162001', imei2: '358910000162002', serial: 'F2LIP16B01', status: 'Available', branchId: 'b1', location: 'Safe Shelf A2', condition: 'Sealed New', purchaseDate: daysAgo(18), purchaseInvoice: 'PUR-1001', cost: 77200 },
          ],
        },
      ],
    },
    {
      id: 'p2', brand: 'Samsung', model: 'Galaxy S25', category: 'Smartphone', serialized: true, serialType: 'imei', taxRate: 18,
      hsn: '8517', reorderLevel: 2, supplierId: 'sup1', warranty: '1 Year Brand Warranty',
      img: 'https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-s25-sm-s931.jpg',
      variants: [
        {
          id: 'v2a', label: '256GB · Silver Shadow', sku: 'SAM-S25-256-SLV', barcode: '890100200251',
          specs: { ram: '12GB', storage: '256GB', color: 'Silver Shadow', network: '5G', batteryHealth: '100% (Sealed)' },
          mrp: 80999, purchasePrice: 67800, sellingPrice: 75999,
          published: true, publicPrice: 75999, publicQty: 1, listingStatus: 'active', lastStockConfirmedAt: daysAgo(1),
          units: [
            { id: 'u5', imei1: '354420000251001', imei2: '354420000251002', serial: 'R5CS25A01', status: 'Available', branchId: 'b1', location: 'Display Cabinet 1', condition: 'Sealed New', purchaseDate: daysAgo(10), purchaseInvoice: 'PUR-1002', cost: 67800 },
            { id: 'u6', imei1: '354420000251003', imei2: '354420000251004', serial: 'R5CS25A02', status: 'Display unit', branchId: 'b1', location: 'Live Demo Table', condition: 'Open Display', purchaseDate: daysAgo(45), purchaseInvoice: 'PUR-0988', cost: 66000 },
          ],
        },
      ],
    },
    {
      id: 'p3', brand: 'OnePlus', model: '13R', category: 'Smartphone', serialized: true, serialType: 'imei', taxRate: 18,
      hsn: '8517', reorderLevel: 3, supplierId: 'sup1', warranty: '1 Year Brand Warranty',
      img: 'https://fdn2.gsmarena.com/vv/bigpic/oneplus-13r.jpg',
      variants: [
        {
          id: 'v3a', label: '12/256GB · Nebula Noir', sku: 'OP-13R-256-BLK', barcode: '890100300131',
          specs: { ram: '12GB', storage: '256GB', color: 'Nebula Noir', network: '5G', batteryHealth: '100% (Sealed)' },
          mrp: 42999, purchasePrice: 36900, sellingPrice: 40999,
          published: true, publicPrice: 40999, publicQty: 2, listingStatus: 'active', lastStockConfirmedAt: daysAgo(5),
          units: [
            { id: 'u7', imei1: '864210000131001', imei2: '864210000131002', serial: 'OP13RA01', status: 'Available', branchId: 'b1', location: 'Shelf B2', condition: 'Sealed New', purchaseDate: daysAgo(9), purchaseInvoice: 'PUR-1003', cost: 36900 },
            { id: 'u8', imei1: '864210000131003', imei2: '864210000131004', serial: 'OP13RA02', status: 'Available', branchId: 'b2', location: 'Shelf C1', condition: 'Sealed New', purchaseDate: daysAgo(72), purchaseInvoice: 'PUR-0940', cost: 36900 },
          ],
        },
      ],
    },
    // Non-smartphone serialized electronics (Laptop — uses Serial/Service Tag, NOT IMEI!)
    {
      id: 'p10', brand: 'Apple', model: 'MacBook Air M3', category: 'Laptop', serialized: true, serialType: 'serial', taxRate: 18,
      hsn: '8471', reorderLevel: 1, supplierId: 'sup5', warranty: '1 Year Brand Warranty',
      variants: [
        {
          id: 'v10a', label: '13.6" · 16GB / 256GB · Midnight', sku: 'APL-MBA-M3-16-256', barcode: '890101000301',
          specs: { processor: 'Apple M3 (8-core)', ram: '16GB Unified', storage: '256GB SSD', graphics: 'Integrated 8-core GPU', screenSize: '13.6" Liquid Retina', batteryCondition: 'New (0 cycles)' },
          mrp: 114900, purchasePrice: 96500, sellingPrice: 105900,
          published: true, publicPrice: 105900, publicQty: 1, listingStatus: 'active', lastStockConfirmedAt: todayStr,
          units: [
            { id: 'u13', imei1: '', imei2: '', serial: 'C02MBA3M0019X', status: 'Available', branchId: 'b1', location: 'Laptop Vault L1', condition: 'Sealed New', purchaseDate: daysAgo(8), purchaseInvoice: 'PUR-1005', cost: 96500 },
          ],
        },
      ],
    },
    // Gaming Console (Serial tracked, NOT IMEI!)
    {
      id: 'p11', brand: 'Sony', model: 'PlayStation 5 Slim', category: 'Gaming Console', serialized: true, serialType: 'serial', taxRate: 18,
      hsn: '9504', reorderLevel: 1, supplierId: 'sup5', warranty: '1 Year Sony India Warranty',
      variants: [
        {
          id: 'v11a', label: '1TB Disc Edition', sku: 'SNY-PS5-SLIM-1TB', barcode: '890101100501',
          specs: { edition: 'Disc Edition', storage: '1TB SSD', controllers: '1 DualSense', color: 'White' },
          mrp: 54990, purchasePrice: 46800, sellingPrice: 51990,
          published: false, publicPrice: 51990, publicQty: 0, listingStatus: 'draft', lastStockConfirmedAt: todayStr,
          units: [
            { id: 'u14', imei1: '', imei2: '', serial: 'PS5IN2026X882', status: 'Available', branchId: 'b1', location: 'Gaming Zone G1', condition: 'Sealed New', purchaseDate: daysAgo(15), purchaseInvoice: 'PUR-1005', cost: 46800 },
          ],
        },
      ],
    },
    // Non-serialized Accessories & Audio
    {
      id: 'p7', brand: 'Apple', model: '20W USB-C Power Adapter', category: 'Electronics Accessory', serialized: false, serialType: 'none', taxRate: 18,
      hsn: '8504', reorderLevel: 8, supplierId: 'sup2', warranty: '1 Year Brand Warranty',
      variants: [
        {
          id: 'v7a', label: 'Standard White · Box Pack', sku: 'ACC-APL-20W', barcode: '890200100020',
          specs: { subType: 'Charger', wattage: '20W PD', compatibility: 'iPhone / iPad USB-C', color: 'White' },
          mrp: 1900, purchasePrice: 1320, sellingPrice: 1699,
          published: true, publicPrice: 1699, publicQty: 6, listingStatus: 'active', lastStockConfirmedAt: todayStr,
          qtyByBranch: { b1: 4, b2: 2 }, lastPurchaseDate: daysAgo(14), units: [],
        },
      ],
    },
    {
      id: 'p8', brand: 'OnePlus', model: 'Nord Buds 3 Pro', category: 'Audio', serialized: false, serialType: 'none', taxRate: 18,
      hsn: '8518', reorderLevel: 5, supplierId: 'sup2', warranty: '1 Year Brand Warranty',
      variants: [
        {
          id: 'v8a', label: 'Starry Black', sku: 'AUD-OP-NB3P', barcode: '890200200033',
          specs: { formFactor: 'TWS', anc: '49dB Active Noise Cancellation', batteryHrs: '44 hrs w/ case', color: 'Black' },
          mrp: 3299, purchasePrice: 2350, sellingPrice: 2999,
          published: true, publicPrice: 2999, publicQty: 3, listingStatus: 'active', lastStockConfirmedAt: daysAgo(2),
          qtyByBranch: { b1: 2, b2: 1 }, lastPurchaseDate: daysAgo(19), units: [],
        },
      ],
    },
    {
      id: 'p9', brand: 'Cellio Select', model: 'Edge-to-Edge Tempered Glass', category: 'Electronics Accessory', serialized: false, serialType: 'none', taxRate: 12,
      hsn: '7007', reorderLevel: 20, supplierId: 'sup2', warranty: 'Counter check only',
      variants: [
        {
          id: 'v9a', label: 'Universal 6.1–6.7" Pack', sku: 'ACC-TG-UNI', barcode: '890200300099',
          specs: { subType: 'Screen Guard', wattage: 'N/A', compatibility: '6.1–6.7 inch phones', color: 'Clear' },
          mrp: 399, purchasePrice: 55, sellingPrice: 199,
          published: false, publicPrice: 199, publicQty: 0, listingStatus: 'draft', lastStockConfirmedAt: todayStr,
          qtyByBranch: { b1: 42, b2: 18 }, lastPurchaseDate: daysAgo(8), units: [],
        },
      ],
    },
  ];

  const spareParts = [
    { id: 'sp1', name: 'iPhone 13 Soft OLED Display Assembly', category: 'Displays', compatible: ['Apple iPhone 13'], sku: 'PRT-IP13-OLED', supplierId: 'sup3', qty: 3, reservedQty: 1, reorderLevel: 2, purchaseCost: 4200, installPrice: 6800, quality: 'Compatible replacement', warranty: '90 days touch/display (no crack/liquid)', batch: 'BAT-2026-12A', location: 'Bin R1-A', branchId: 'b1' },
    { id: 'sp2', name: 'Samsung A54 Service Pack OLED Screen', category: 'Displays', compatible: ['Samsung Galaxy A54 5G'], sku: 'PRT-A54-SPK', supplierId: 'sup3', qty: 1, reservedQty: 0, reorderLevel: 2, purchaseCost: 5400, installPrice: 7900, quality: 'Genuine manufacturer part (documented)', warranty: '180 days service pack warranty', batch: 'BAT-2026-11C', location: 'Bin R1-B', branchId: 'b1' },
    { id: 'sp3', name: 'Redmi Note 12 5000mAh Battery', category: 'Batteries', compatible: ['Redmi Note 12', 'Redmi Note 12 5G'], sku: 'PRT-RN12-BAT', supplierId: 'sup3', qty: 6, reservedQty: 0, reorderLevel: 3, purchaseCost: 580, installPrice: 1299, quality: 'Compatible replacement', warranty: '90 days backup/swelling warranty', batch: 'BAT-2026-12B', location: 'Bin B2-C', branchId: 'b1' },
    { id: 'sp4', name: 'OnePlus Nord CE 3 Type-C Charging Board', category: 'Charging boards', compatible: ['OnePlus Nord CE 3', 'Nord CE 3 Lite'], sku: 'PRT-OPCE3-CHG', supplierId: 'sup3', qty: 2, reservedQty: 1, reorderLevel: 3, purchaseCost: 340, installPrice: 950, quality: 'Compatible replacement', warranty: '30 days charging test warranty', batch: 'BAT-2026-10D', location: 'Bin C1-A', branchId: 'b1' },
    { id: 'sp5', name: 'iPhone 14 Rear Glass Back Panel (Midnight)', category: 'Back panels', compatible: ['Apple iPhone 14'], sku: 'PRT-IP14-BKP', supplierId: 'sup3', qty: 4, reservedQty: 0, reorderLevel: 2, purchaseCost: 950, installPrice: 2499, quality: 'Compatible replacement', warranty: 'No breakage warranty post handover', batch: 'BAT-2026-12E', location: 'Bin P3-A', branchId: 'b2' },
    { id: 'sp6', name: 'B-7000 Frame Adhesive Tube (110ml)', category: 'Adhesives', compatible: ['Universal Smartphones'], sku: 'CON-B7000', supplierId: 'sup3', qty: 2, reservedQty: 0, reorderLevel: 4, purchaseCost: 110, installPrice: 180, quality: 'Compatible replacement', warranty: 'N/A', batch: 'BAT-2026-12F', location: 'Bench Shelf 2', branchId: 'b1' },
    { id: 'sp7', name: 'iPhone 11 Tested Pulled Speaker Module', category: 'Speakers', compatible: ['Apple iPhone 11'], sku: 'PRT-IP11-SPK', supplierId: 'sup3', qty: 3, reservedQty: 0, reorderLevel: 1, purchaseCost: 260, installPrice: 850, quality: 'Salvaged part', warranty: '30 days testing warranty', batch: 'SAL-2026-09', location: 'Bin S4-D', branchId: 'b1' },
  ];

  const customers = [
    { id: 'c1', name: 'Sureshbhai Patel', phone: '98250 12345', area: 'Gunjan, Vapi', type: 'Both', udhari: 8500, dueDate: daysAhead(4), notes: 'Prefers GST invoice & WhatsApp reminders', consent: true, createdAt: daysAgo(90) },
    { id: 'c2', name: 'Meena Shah', phone: '98250 23456', area: 'Chala, Vapi', type: 'Retail', udhari: 0, dueDate: '', notes: 'Regular Apple accessories buyer', consent: true, createdAt: daysAgo(65) },
    { id: 'c3', name: 'Rohan Kulkarni', phone: '98250 34567', area: 'GIDC, Vapi', type: 'Repair', udhari: 2400, dueDate: daysAgo(2), notes: 'Balance pending on laptop hinge/screen repair', consent: true, createdAt: daysAgo(40) },
    { id: 'c4', name: 'Neha Joshi', phone: '98250 45678', area: 'Silvassa Road', type: 'Repair', udhari: 0, dueDate: '', notes: 'Walk-in repair customer', consent: false, createdAt: daysAgo(15) },
    { id: 'c5', name: 'Prakash Yadav', phone: '98250 56789', area: 'Daman', type: 'Retail', udhari: 14000, dueDate: daysAhead(7), notes: 'EMI downpayment balance', consent: true, createdAt: daysAgo(28) },
    { id: 'c6', name: 'Ankit Verma', phone: '98250 67890', area: 'Valsad', type: 'Both', udhari: 0, dueDate: '', notes: 'Corporate bulk buyer', consent: true, createdAt: daysAgo(110) },
  ];

  const employees = isSolo
    ? [{ id: 'e1', name: 'Karan Solanki', role: 'owner', designation: 'Owner & Lead Technician', department: 'Repair', branchId: 'b1', status: 'Active', joiningDate: daysAgo(400), salary: 0, salesTarget: 0, repairTarget: 45, incentiveEarned: 0, advance: 0, external: false, phone: '+91 98250 00202' }]
    : [
        { id: 'e1', name: 'Amit Mehta', role: 'owner', designation: 'Business Owner', department: 'Admin', branchId: 'b1', status: 'Active', joiningDate: daysAgo(900), salary: 0, salesTarget: 0, repairTarget: 0, incentiveEarned: 0, advance: 0, external: false, phone: '+91 98250 00404' },
        { id: 'e2', name: 'Hitesh Parmar', role: 'store_manager', designation: 'Store Manager', department: 'Retail', branchId: 'b1', status: 'Active', joiningDate: daysAgo(540), salary: 28000, salesTarget: 650000, repairTarget: 0, incentiveEarned: 4200, advance: 3000, external: false, phone: '+91 98252 10002' },
        { id: 'e3', name: 'Pooja Nair', role: 'cashier', designation: 'POS Cashier', department: 'Finance', branchId: 'b1', status: 'Active', joiningDate: daysAgo(290), salary: 16500, salesTarget: 200000, repairTarget: 0, incentiveEarned: 800, advance: 0, external: false, phone: '+91 98252 10003' },
        { id: 'e4', name: 'Rahul Rana', role: 'senior_tech', designation: 'Senior Technician', department: 'Repair', branchId: 'b1', status: 'Active', joiningDate: daysAgo(420), salary: 26000, salesTarget: 0, repairTarget: 60, incentiveEarned: 3600, advance: 2000, external: false, phone: '+91 98252 10004' },
        { id: 'e5', name: 'Deepak Gohil', role: 'technician', designation: 'Repair Technician', department: 'Repair', branchId: 'b2', status: 'Active', joiningDate: daysAgo(180), salary: 18500, salesTarget: 0, repairTarget: 45, incentiveEarned: 1500, advance: 0, external: false, phone: '+91 98252 10005' },
        { id: 'e6', name: 'Komal Patel', role: 'sales_exec', designation: 'Sales Executive', department: 'Retail', branchId: 'b2', status: 'Active', joiningDate: daysAgo(210), salary: 17000, salesTarget: 400000, repairTarget: 0, incentiveEarned: 2100, advance: 1000, external: false, phone: '+91 98252 10006' },
        { id: 'e7', name: 'Nikhil (Vivo Promoter)', role: 'brand_promoter', designation: 'External Brand Promoter', department: 'External', branchId: 'b1', status: 'Active', joiningDate: daysAgo(120), salary: 0, salesTarget: 250000, repairTarget: 0, incentiveEarned: 0, advance: 0, external: true, assignedBrand: 'Vivo', phone: '+91 98252 10007' },
      ];

  const attendance = isSolo ? [] : [
    { id: 'att1', empId: 'e2', date: todayStr, status: 'Present', checkIn: '09:32', checkOut: '', overtimeHrs: 0, note: '' },
    { id: 'att2', empId: 'e3', date: todayStr, status: 'Present', checkIn: '09:41', checkOut: '', overtimeHrs: 0, note: 'Late 11 min' },
    { id: 'att3', empId: 'e4', date: todayStr, status: 'Present', checkIn: '10:00', checkOut: '', overtimeHrs: 1, note: 'Handling urgent motherboard' },
    { id: 'att4', empId: 'e5', date: todayStr, status: 'Present', checkIn: '09:55', checkOut: '', overtimeHrs: 0, note: '' },
    { id: 'att5', empId: 'e6', date: todayStr, status: 'Leave', checkIn: '', checkOut: '', overtimeHrs: 0, note: 'Approved casual leave' },
  ];

  // NEW: Consumer-aligned C2B Sell Requests & Blind Bidding (matches local-electronics-prototype Sell & Upgrade!)
  const c2bRequests = [
    {
      id: 'VM-S412', category: 'Smartphone', brand: 'Apple', model: 'iPhone 15', variant: '128GB · Blue',
      approxArea: 'Gunjan, Vapi (~1.2 km)', ageMonths: 11, originalPrice: 79900,
      condition: 'Flawless', repairHistory: 'Sealed / Never Opened', battery: '90%+',
      hasBill: true, hasBox: true, hasCharger: true, photos: 4,
      imeiHidden: true, estimatedBase: 47500, bidRange: '₹44,000 – ₹49,500',
      myBid: null, status: 'Needs Bid', sellerAlias: 'Seller #412', contactUnlocked: false,
      maskedPhone: '+91 ••••• ••412', inspectionDate: '', requestedAt: todayStr + ' 10:15',
      notes: 'Clean device with bill & box; prefers counter handover this week.',
    },
    {
      id: 'VM-S398', category: 'Laptop', brand: 'Apple', model: 'MacBook Air M2', variant: '8GB / 256GB · Starlight',
      approxArea: 'Chala, Vapi (~2.4 km)', ageMonths: 18, originalPrice: 99900,
      condition: 'Good', repairHistory: 'Sealed / Never Opened', battery: '85% (Normal)',
      hasBill: true, hasBox: true, hasCharger: true, photos: 4,
      imeiHidden: true, estimatedBase: 54000, bidRange: '₹50,000 – ₹57,000',
      myBid: 52500, status: 'Bid Submitted', sellerAlias: 'Seller #398', contactUnlocked: false,
      maskedPhone: '+91 ••••• ••398', inspectionDate: '', requestedAt: daysAgo(1) + ' 14:30',
      notes: 'Light palm-rest mark; original MagSafe cable included.',
    },
    {
      id: 'VM-S385', category: 'Smartphone', brand: 'Samsung', model: 'Galaxy S24', variant: '8/256GB · Cobalt Violet',
      approxArea: 'Daman (~11 km)', ageMonths: 6, originalPrice: 79999,
      condition: 'Good', repairHistory: 'Sealed / Never Opened', battery: '92%',
      hasBill: true, hasBox: false, hasCharger: false, photos: 4,
      imeiHidden: true, estimatedBase: 48000, bidRange: '₹45,000 – ₹51,000',
      myBid: 47200, status: 'Offer Accepted', sellerAlias: 'Ritu P. (Accepted)', contactUnlocked: true,
      maskedPhone: '+91 98258 ••219', inspectionDate: todayStr + ' 05:00 PM', requestedAt: daysAgo(2),
      notes: 'Seller accepted your ₹47,200 bid. Verify bill + ID + live check at handover.',
    },
  ];

  // NEW: Consumer Product Inquiries & Price-on-Request Quotes (REQ-XXXX — mirrors index.html!)
  const productInquiries = [
    {
      id: 'REQ-4108', type: 'Price on Request', category: 'Smartphone',
      model: 'Apple iPhone 17 · 256GB', approxArea: 'Gunjan, Vapi', requestedAt: todayStr + ' 10:50',
      customerAlias: 'Buyer #108', maskedPhone: '+91 ••••• ••108', contactUnlocked: false,
      notes: 'Need sealed GST bill unit & EMI options if available.',
      status: 'Needs Quote', quotedPrice: '', availabilityNote: '',
    },
    {
      id: 'REQ-4102', type: 'Pilot Model Request', category: 'Laptop',
      model: 'Lenovo IdeaPad Slim 5 (16GB/512GB)', approxArea: 'GIDC, Vapi', requestedAt: daysAgo(1) + ' 16:20',
      customerAlias: 'Buyer #102', maskedPhone: '+91 ••••• ••102', contactUnlocked: false,
      notes: 'Checking local delivery timeline within 2 days.',
      status: 'Quoted', quotedPrice: '₹61,500 (GST Incl.)', availabilityNote: 'Can arrange from Surat distributor in 24 hrs.',
    },
  ];

  // Rich Two-Sided B2B Wholesale Catalogue linked to Canonical Parts & Variants (SYNTHETIC DEMO DATA)
  const wholesaleCatalog = [
    {
      id: 'ws-chg-500', canonicalPartId: 'cp-chg-20w-pd', mpn: 'DEMO-ACC-20W-PD-USBC', merchantSku: 'SLV-CHG-20W',
      pillar: 'accessories', subCategory: 'Chargers', componentType: 'charger', condition: 'New Sealed',
      supplierId: 'sup2', supplierName: 'Business B — Silvassa Wholesale (Demo)', supplierCity: 'Silvassa',
      category: 'Chargers & Cables', title: '20W USB-C Fast Charger Adapter (Master Pack)',
      spec: 'PD 3.0 • BIS Marked • Boxed Retail Pack', compatibility: ['Universal USB-C', 'iPhone 13', 'iPhone 14', 'Galaxy S22'],
      qualityGrade: 'Compatible replacement (merchant declared)', img: 'https://image01-in.oneplus.net/media/202605/09/964bfb5c99da7adf3389a342a4f2db6a.png',
      totalStock: 500, publishedQty: 300, offlineReserved: 200, moq: 10, qtyIncrement: 5, packSize: '10 pcs / inner box', uom: 'unit',
      baseUnitPrice: 120, unitPrice: 110, mrp: 299, gstRate: 18, taxInclusive: false,
      slabs: [
        { minQty: 10, maxQty: 19, unitPrice: 110 },
        { minQty: 20, maxQty: 49, unitPrice: 100 },
        { minQty: 50, maxQty: 99, unitPrice: 90 },
        { minQty: 100, maxQty: null, unitPrice: 85 },
      ],
      deliveryCoverage: 'Vapi, Gunjan, Chala, GIDC, Daman, Silvassa, Valsad', leadTime: 'Same day / 24 hrs',
      warranty: '6 months counter replacement (manufacturer defects)', replacementTerms: 'DOA swap within 7 days with box',
      creditAvailable: 'Prepaid / Agreed net terms', verified: true, published: true, sellerOwned: true, isDemoData: true,
    },
    {
      id: 'ws-disp-ip13', canonicalPartId: 'cp-ip13-oled', mpn: 'DEMO-APL-IP13-OLED-ASM', merchantSku: 'APX-IP13-OLED-A',
      pillar: 'spare_parts', subCategory: 'Displays & Touch Assemblies', componentType: 'complete_display_assembly', condition: 'New Replacement',
      supplierId: 'sup3', supplierName: 'Business B — Apex Spare Components (Demo)', supplierCity: 'Vapi / Surat',
      category: 'Mobile Displays', title: 'iPhone 13 Soft OLED Display Assembly (Complete)',
      spec: '6.1" OLED • Touch Digitizer Integrated • True Tone IC transferable', compatibility: ['Apple iPhone 13', 'A2633', 'A2482'],
      qualityGrade: 'Compatible replacement (Soft OLED)', img: '',
      totalStock: 20, publishedQty: 20, offlineReserved: 0, moq: 1, qtyIncrement: 1, packSize: '1 pc ESD tray', uom: 'assembly',
      baseUnitPrice: 3950, unitPrice: 3850, mrp: 6800, gstRate: 18, taxInclusive: false,
      slabs: [
        { minQty: 1, maxQty: 4, unitPrice: 3850 },
        { minQty: 5, maxQty: 9, unitPrice: 3650 },
        { minQty: 10, maxQty: null, unitPrice: 3450 },
      ],
      deliveryCoverage: 'Vapi, Daman, Silvassa, Valsad', leadTime: '24 hrs dispatch',
      warranty: '90 days testing warranty before paste', replacementTerms: 'Film intact, no flex tear',
      creditAvailable: '10 days agreed credit (demo)', verified: true, published: true, sellerOwned: true, isDemoData: true,
    },
    {
      id: 'ws-disp-ip13-p2', canonicalPartId: 'cp-ip13-oled', mpn: 'DEMO-APL-IP13-OLED-ASM', merchantSku: 'SST-IP13-PULLED',
      pillar: 'spare_parts', subCategory: 'Displays & Touch Assemblies', componentType: 'complete_display_assembly', condition: 'Refurbished / Pulled',
      supplierId: 'sup1', supplierName: 'Shree Sai Telecom Distributors (Demo)', supplierCity: 'Surat / Vapi',
      category: 'Mobile Displays', title: 'iPhone 13 OLED Assembly — Premium Pulled Grade',
      spec: '6.1" OLED • Re-glassed original IC • Checked dead-pixel free', compatibility: ['Apple iPhone 13', 'A2633'],
      qualityGrade: 'Premium pulled / re-glassed (distinct grade)', img: '',
      totalStock: 8, publishedQty: 6, offlineReserved: 2, moq: 1, qtyIncrement: 1, packSize: '1 pc protective box', uom: 'assembly',
      baseUnitPrice: 5400, unitPrice: 5250, mrp: 8900, gstRate: 18, taxInclusive: false,
      slabs: [
        { minQty: 1, maxQty: 2, unitPrice: 5250 },
        { minQty: 3, maxQty: null, unitPrice: 4950 },
      ],
      deliveryCoverage: 'Vapi, Daman, Silvassa', leadTime: 'Same day (Surat → Vapi)',
      warranty: '120 days testing & touch warranty', replacementTerms: 'Original seal intact before installation',
      creditAvailable: 'Prepaid / 7 days credit', verified: true, published: true, sellerOwned: false, isDemoData: true,
    },
    {
      id: 'ws-ip13-glass', canonicalPartId: 'cp-ip13-glass', mpn: 'DEMO-APL-IP13-GLS-ONLY', merchantSku: 'APX-IP13-GLS',
      pillar: 'spare_parts', subCategory: 'Display Glass Only', componentType: 'glass_only', condition: 'New',
      supplierId: 'sup3', supplierName: 'Apex Spare Components (Demo)', supplierCity: 'Vapi',
      category: 'Display Glass Only', title: 'iPhone 13 Front Outer Glass Lens Only (No OLED/Touch)',
      spec: 'Cover glass + OCA sheet only • Requires laminating machine', compatibility: ['Apple iPhone 13', 'A2633'],
      qualityGrade: 'Consumable replacement glass', img: '',
      totalStock: 80, publishedQty: 60, offlineReserved: 20, moq: 2, qtyIncrement: 1, packSize: '5 pcs foam tray', uom: 'piece',
      baseUnitPrice: 180, unitPrice: 165, mrp: 450, gstRate: 18, taxInclusive: false,
      slabs: [
        { minQty: 2, maxQty: 9, unitPrice: 165 },
        { minQty: 10, maxQty: null, unitPrice: 135 },
      ],
      deliveryCoverage: 'Vapi, Daman, Silvassa, Valsad', leadTime: 'Same day',
      warranty: 'Transit crack replacement on unboxing video', replacementTerms: 'Before OCA lamination only',
      creditAvailable: 'Prepaid / UPI', verified: true, published: true, sellerOwned: false, isDemoData: true,
    },
    {
      id: 'ws-bat-ip13-oos', canonicalPartId: 'cp-ip13-batt', mpn: 'DEMO-APL-IP13-BAT-3227', merchantSku: 'APX-IP13-BAT-32',
      pillar: 'spare_parts', subCategory: 'Batteries', componentType: 'battery', condition: 'New',
      supplierId: 'sup3', supplierName: 'Apex Spare Components (Demo)', supplierCity: 'Vapi',
      category: 'Mobile Batteries', title: 'iPhone 13 Replacement Battery Cell (3227mAh)',
      spec: 'Li-ion polymer • Pull tab strips (temporarily out of stock)', compatibility: ['Apple iPhone 13', 'A2633'],
      qualityGrade: 'Compatible replacement', img: '',
      totalStock: 0, publishedQty: 0, offlineReserved: 0, moq: 1, qtyIncrement: 1, packSize: '1 pc ESD pouch', uom: 'piece',
      baseUnitPrice: 790, unitPrice: 750, mrp: 1600, gstRate: 18, taxInclusive: false,
      slabs: [{ minQty: 1, maxQty: null, unitPrice: 750 }],
      deliveryCoverage: 'Vapi, Daman, Silvassa', leadTime: 'Restocking (ETA 3 days — demo)',
      warranty: '90 days swelling defect', replacementTerms: 'No puncture or bend',
      creditAvailable: 'Prepaid', verified: true, published: true, sellerOwned: false, isDemoData: true,
    },
    {
      id: 'ws1', canonicalPartId: 'cp-dev-rn14', mpn: 'DEMO-XMI-RN14-128', merchantSku: 'SST-RN14-LOT',
      pillar: 'wholesale_devices', subCategory: 'New Smartphones', componentType: 'smartphone', condition: 'New Sealed',
      supplierId: 'sup1', supplierName: 'Shree Sai Telecom Distributors (Demo)', supplierCity: 'Surat / Vapi',
      category: 'Bulk Smartphones', title: 'Redmi Note 14 5G (8/128GB) — Dealer Lot',
      spec: 'Sealed Indian Unit • GST Bill • 5G Dual SIM', compatibility: ['Bulk Smartphones'],
      qualityGrade: 'Genuine manufacturer sealed', img: 'https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-14-5g.jpg',
      totalStock: 40, publishedQty: 30, offlineReserved: 10, moq: 2, qtyIncrement: 1, packSize: '10 pcs master carton', uom: 'unit',
      baseUnitPrice: 16200, unitPrice: 15850, mrp: 19999, gstRate: 18, taxInclusive: true,
      slabs: [
        { minQty: 2, maxQty: 4, unitPrice: 15850 },
        { minQty: 5, maxQty: 9, unitPrice: 15550 },
        { minQty: 10, maxQty: null, unitPrice: 15250 },
      ],
      deliveryCoverage: 'Vapi, Daman, Silvassa, Valsad, Navsari', leadTime: 'Same day (Surat → Vapi)',
      warranty: '1 year brand warranty', replacementTerms: 'Brand service center DOA policy',
      creditAvailable: '15 days agreed credit (demo)', verified: true, published: true, sellerOwned: false, isDemoData: true,
    },
    {
      id: 'ws-dev-lot-used', canonicalPartId: 'cp-dev-lot-used', mpn: 'DEMO-LOT-MIX5-PREOWNED', merchantSku: 'SST-LOT-MIX5',
      pillar: 'wholesale_devices', subCategory: 'Used-Device Lots', componentType: 'device_lot', condition: 'Pre-Owned Graded B',
      supplierId: 'sup1', supplierName: 'Shree Sai Telecom Distributors (Demo)', supplierCity: 'Surat / Vapi',
      category: 'Used-Device Lots', title: 'Mixed Pre-Owned Smartphone Dealer Lot (5 Units Graded B)',
      spec: '5 tested handsets • IMEI sheet & battery % attached (demo)', compatibility: ['Pre-Owned Dealer Lots'],
      qualityGrade: 'Graded B pre-owned (cosmetic wear)', img: 'https://fdn2.gsmarena.com/vv/bigpic/oneplus-12r.jpg',
      totalStock: 6, publishedQty: 4, offlineReserved: 2, moq: 1, qtyIncrement: 1, packSize: '1 lot (5 handsets)', uom: 'lot',
      baseUnitPrice: 46500, unitPrice: 45000, mrp: 68000, gstRate: 18, taxInclusive: false,
      slabs: [
        { minQty: 1, maxQty: 1, unitPrice: 45000 },
        { minQty: 2, maxQty: null, unitPrice: 43200 },
      ],
      deliveryCoverage: 'Vapi, Surat, Daman, Valsad', leadTime: '24 hrs insured pickup/courier',
      warranty: '7 days functional DOA swap per unit', replacementTerms: 'Verify IMEI checklist on delivery',
      creditAvailable: 'Prepaid / Escrow (future)', verified: true, published: true, sellerOwned: false, isDemoData: true,
    },
    {
      id: 'ws-bat-s22', canonicalPartId: 'cp-s22-batt', mpn: 'DEMO-SAM-S901-BAT-EB', merchantSku: 'APX-S22-BAT',
      pillar: 'spare_parts', subCategory: 'Batteries', componentType: 'battery', condition: 'New',
      supplierId: 'sup3', supplierName: 'Apex Spare Components (Demo)', supplierCity: 'Vapi',
      category: 'Mobile Batteries', title: 'Galaxy S22 Replacement Li-Ion Battery (EB-BS901)',
      spec: '3700 mAh • Zero cycle • Pre-cut adhesive', compatibility: ['Samsung Galaxy S22', 'SM-S901E'],
      qualityGrade: 'Compatible replacement', img: '',
      totalStock: 45, publishedQty: 35, offlineReserved: 10, moq: 1, qtyIncrement: 1, packSize: '1 pc ESD pouch', uom: 'piece',
      baseUnitPrice: 920, unitPrice: 890, mrp: 1800, gstRate: 18, taxInclusive: false,
      slabs: [
        { minQty: 1, maxQty: 9, unitPrice: 890 },
        { minQty: 10, maxQty: 24, unitPrice: 820 },
        { minQty: 25, maxQty: null, unitPrice: 760 },
      ],
      deliveryCoverage: 'Vapi, Gunjan, Chala, GIDC, Daman', leadTime: 'Same day local runner',
      warranty: '90 days swelling / backup defect', replacementTerms: 'No physical puncture',
      creditAvailable: 'Prepaid / UPI', verified: true, published: true, sellerOwned: false, isDemoData: true,
    },
    {
      id: 'ws-chg-nord', canonicalPartId: 'cp-nord-ce3-chg', mpn: 'DEMO-OP-CPH2467-SUBCHG', merchantSku: 'APX-CE3-SUB',
      pillar: 'spare_parts', subCategory: 'Charging Ports & Boards', componentType: 'charging_board', condition: 'New',
      supplierId: 'sup3', supplierName: 'Apex Spare Components (Demo)', supplierCity: 'Vapi',
      category: 'Charging Boards', title: 'OnePlus Nord CE 3 Type-C Charging Sub-Board',
      spec: 'Complete mic + USB-C port IC board (CPH2467)', compatibility: ['OnePlus Nord CE 3', 'CPH2467'],
      qualityGrade: 'Compatible replacement', img: '',
      totalStock: 60, publishedQty: 50, offlineReserved: 10, moq: 1, qtyIncrement: 1, packSize: '1 pc anti-static bag', uom: 'piece',
      baseUnitPrice: 360, unitPrice: 340, mrp: 950, gstRate: 18, taxInclusive: false,
      slabs: [
        { minQty: 1, maxQty: 9, unitPrice: 340 },
        { minQty: 10, maxQty: null, unitPrice: 295 },
      ],
      deliveryCoverage: 'Vapi, Daman, Silvassa', leadTime: 'Same day',
      warranty: '30 days board defect', replacementTerms: 'Untested return blocked after solder',
      creditAvailable: '10 days agreed credit', verified: true, published: true, sellerOwned: false, isDemoData: true,
    },
    {
      id: 'ws-bat-rn12', canonicalPartId: 'cp-rn12-batt', mpn: 'DEMO-XMI-BN5H-5000', merchantSku: 'APX-RN12-BN5H',
      pillar: 'spare_parts', subCategory: 'Batteries', componentType: 'battery', condition: 'New',
      supplierId: 'sup3', supplierName: 'Apex Spare Components (Demo)', supplierCity: 'Vapi',
      category: 'Mobile Batteries', title: 'Redmi Note 12 4G Battery (5000mAh BN5H Demo)',
      spec: '5000 mAh • Check 4G vs 5G variant (22111317I)', compatibility: ['Redmi Note 12', '22111317I'],
      qualityGrade: 'Compatible replacement', img: '',
      totalStock: 30, publishedQty: 22, offlineReserved: 8, moq: 1, qtyIncrement: 1, packSize: '1 pc pouch', uom: 'piece',
      baseUnitPrice: 610, unitPrice: 580, mrp: 1350, gstRate: 18, taxInclusive: false,
      slabs: [
        { minQty: 1, maxQty: 4, unitPrice: 580 },
        { minQty: 5, maxQty: null, unitPrice: 520 },
      ],
      deliveryCoverage: 'Vapi, Daman, Silvassa, Valsad', leadTime: 'Same day',
      warranty: '90 days battery warranty', replacementTerms: 'Seal intact',
      creditAvailable: 'Prepaid / UPI', verified: true, published: true, sellerOwned: false, isDemoData: true,
    },
    {
      id: 'ws-audio-buds', canonicalPartId: 'cp-buds-nord3', mpn: 'DEMO-OP-NB3-TWS', merchantSku: 'PRM-OP-NB3',
      pillar: 'accessories', subCategory: 'Earphones & Headphones', componentType: 'audio', condition: 'New Sealed',
      supplierId: 'sup2', supplierName: 'Prime Mobile Accessories Co. (Demo)', supplierCity: 'Mumbai / Vapi',
      category: 'Audio & Earphones', title: 'OnePlus Nord Buds 3 TWS (Dealer Carton)',
      spec: 'ANC • 43-hr Playback • Sealed retail box', compatibility: ['Bluetooth Audio', 'Universal'],
      qualityGrade: 'Genuine manufacturer sealed', img: 'https://image01-in.oneplus.net/media/202409/02/94234eb859fb2c66e39137e1d000eb89.png?x-amz-process=image/format,webp/quality,Q_80',
      totalStock: 35, publishedQty: 25, offlineReserved: 10, moq: 3, qtyIncrement: 1, packSize: '5 pcs outer box', uom: 'unit',
      baseUnitPrice: 1790, unitPrice: 1740, mrp: 2299, gstRate: 18, taxInclusive: true,
      slabs: [
        { minQty: 3, maxQty: 9, unitPrice: 1740 },
        { minQty: 10, maxQty: null, unitPrice: 1650 },
      ],
      deliveryCoverage: 'Pan-Gujarat / Vapi 24 hrs', leadTime: '24 hrs',
      warranty: '1 year brand warranty', replacementTerms: 'Sealed box only',
      creditAvailable: '14 days agreed credit', verified: true, published: true, sellerOwned: false, isDemoData: true,
    },
    {
      id: 'ws4', canonicalPartId: 'cp-victus15', mpn: 'DEMO-HP-VICTUS15-3050', merchantSku: 'WIT-HP-VIC15',
      pillar: 'wholesale_devices', subCategory: 'Laptops', componentType: 'laptop', condition: 'New Sealed',
      supplierId: 'sup5', supplierName: 'Western IT & Gaming Wholesale (Demo)', supplierCity: 'Mumbai / Vapi',
      category: 'Laptops & Components', title: 'HP Victus 15 (RTX 3050 / 16GB / 512GB)',
      spec: '15.6" 144Hz • Win 11 • GST Invoice', compatibility: ['Laptops', 'Gaming Hardware'],
      qualityGrade: 'Genuine manufacturer sealed', img: 'https://hp.widen.net/content/njsgcb4hp9/webp/njsgcb4hp9.png',
      totalStock: 12, publishedQty: 10, offlineReserved: 2, moq: 1, qtyIncrement: 1, packSize: '1 pc sealed carton', uom: 'unit',
      baseUnitPrice: 62500, unitPrice: 61200, mrp: 78990, gstRate: 18, taxInclusive: true,
      slabs: [
        { minQty: 1, maxQty: 2, unitPrice: 61200 },
        { minQty: 3, maxQty: null, unitPrice: 59500 },
      ],
      deliveryCoverage: 'Vapi, Daman, Silvassa, Valsad (2 days)', leadTime: '2 days (Mumbai)',
      warranty: '1 year onsite brand warranty', replacementTerms: 'HP DOA certificate required',
      creditAvailable: '14 days agreed credit', verified: true, published: true, sellerOwned: false, isDemoData: true,
    },
    {
      id: 'ws-pc-nvme1tb', canonicalPartId: 'cp-pc-nvme1tb', mpn: 'DEMO-SSD-NVME-1TB-G4', merchantSku: 'WIT-NVME-1TB',
      pillar: 'pc_gaming', subCategory: 'RAM & Storage', componentType: 'storage', condition: 'New Sealed',
      supplierId: 'sup5', supplierName: 'Western IT & Gaming Wholesale (Demo)', supplierCity: 'Mumbai / Vapi',
      category: 'RAM & Storage', title: '1TB PCIe Gen4 M.2 NVMe SSD (Dealer Bulk)',
      spec: 'M.2 2280 • Laptop & Desktop upgrade • 5000 MB/s (demo)', compatibility: ['HP Victus 15', '15-fa0000', 'Desktops'],
      qualityGrade: 'Genuine manufacturer sealed', img: '',
      totalStock: 50, publishedQty: 40, offlineReserved: 10, moq: 1, qtyIncrement: 1, packSize: '1 pc blister pack', uom: 'unit',
      baseUnitPrice: 5650, unitPrice: 5450, mrp: 8999, gstRate: 18, taxInclusive: false,
      slabs: [
        { minQty: 1, maxQty: 4, unitPrice: 5450 },
        { minQty: 5, maxQty: null, unitPrice: 5150 },
      ],
      deliveryCoverage: 'Pan-Gujarat / Mumbai 24–48 hrs', leadTime: '24–48 hrs',
      warranty: '3 yrs limited warranty (demo)', replacementTerms: 'Box & serial match required',
      creditAvailable: '14 days agreed credit', verified: true, published: true, sellerOwned: false, isDemoData: true,
    },
    {
      id: 'ws-tool-861dw', canonicalPartId: 'cp-tool-861dw', mpn: 'DEMO-TOOL-HOTAIR-861', merchantSku: 'APX-TOOL-861',
      pillar: 'tools_consumables', subCategory: 'Workshop Stations', componentType: 'workshop_tool', condition: 'New',
      supplierId: 'sup3', supplierName: 'Apex Spare Components (Demo)', supplierCity: 'Vapi',
      category: 'Repair Tools', title: 'Digital Hot Air Rework Station (1000W Class)',
      spec: '100–500°C • Brushless fan • 3 curved/straight nozzles', compatibility: ['Repair Workshops', 'Board-Level Labs'],
      qualityGrade: 'Workshop equipment', img: '',
      totalStock: 9, publishedQty: 7, offlineReserved: 2, moq: 1, qtyIncrement: 1, packSize: '1 box complete kit', uom: 'unit',
      baseUnitPrice: 14800, unitPrice: 14200, mrp: 19500, gstRate: 18, taxInclusive: false,
      slabs: [
        { minQty: 1, maxQty: 1, unitPrice: 14200 },
        { minQty: 2, maxQty: null, unitPrice: 13500 },
      ],
      deliveryCoverage: 'Vapi, Daman, Silvassa, Valsad, Surat', leadTime: '24 hrs',
      warranty: '6 months heating element check', replacementTerms: 'DOA swap within 5 days',
      creditAvailable: 'Prepaid / UPI', verified: true, published: true, sellerOwned: false, isDemoData: true,
    },
    {
      id: 'ws-tool-t7000', canonicalPartId: 'cp-tool-t7000', mpn: 'DEMO-ADH-T7000-50ML', merchantSku: 'APX-ADH-T7000',
      pillar: 'tools_consumables', subCategory: 'Adhesives & Tapes', componentType: 'consumable', condition: 'New',
      supplierId: 'sup3', supplierName: 'Apex Spare Components (Demo)', supplierCity: 'Vapi',
      category: 'Adhesives & Consumables', title: 'Frame Sealant Adhesive 50ml (Pack of 10)',
      spec: 'Black medium-viscosity • Precision needle tip • Screen/back glass', compatibility: ['Universal Repairs'],
      qualityGrade: 'Standard workshop consumable', img: '',
      totalStock: 100, publishedQty: 80, offlineReserved: 20, moq: 1, qtyIncrement: 1, packSize: '10 tubes / box', uom: 'pack',
      baseUnitPrice: 520, unitPrice: 480, mrp: 900, gstRate: 18, taxInclusive: false,
      slabs: [
        { minQty: 1, maxQty: 4, unitPrice: 480 },
        { minQty: 5, maxQty: null, unitPrice: 430 },
      ],
      deliveryCoverage: 'Vapi, Daman, Silvassa, Valsad', leadTime: 'Same day',
      warranty: 'Batch expiry checked before dispatch', replacementTerms: 'Unopened tubes only',
      creditAvailable: 'Prepaid / UPI', verified: true, published: true, sellerOwned: false, isDemoData: true,
    },
    {
      id: 'ws-disp-a54', canonicalPartId: 'cp-a54-oled', mpn: 'DEMO-SAM-A546-SVC-OLED', merchantSku: 'APX-A54-SVC',
      pillar: 'spare_parts', subCategory: 'Displays & Touch Assemblies', componentType: 'complete_display_assembly', condition: 'New Service Pack',
      supplierId: 'sup3', supplierName: 'Apex Spare Components (Demo)', supplierCity: 'Vapi',
      category: 'Mobile Displays', title: 'Samsung Galaxy A54 5G Service Pack OLED (With Frame)',
      spec: '6.4" AMOLED 120Hz • Pre-installed frame & adhesive', compatibility: ['Samsung Galaxy A54 5G', 'SM-A546E'],
      qualityGrade: 'Genuine manufacturer part (documented)', img: '',
      totalStock: 14, publishedQty: 12, offlineReserved: 2, moq: 1, qtyIncrement: 1, packSize: '1 pc service box', uom: 'assembly',
      baseUnitPrice: 5250, unitPrice: 5150, mrp: 7900, gstRate: 18, taxInclusive: false,
      slabs: [
        { minQty: 1, maxQty: 4, unitPrice: 5150 },
        { minQty: 5, maxQty: null, unitPrice: 4850 },
      ],
      deliveryCoverage: 'Vapi, Daman, Silvassa, Valsad', leadTime: '24 hrs',
      warranty: '180 days documented part warranty', replacementTerms: 'Unused frame & seal intact',
      creditAvailable: '10 days agreed credit', verified: true, published: true, sellerOwned: false, isDemoData: true,
    },
  ];

  const b2bOrders = [
    {
      id: 'B2B-801', date: daysAgo(2), direction: 'purchase',
      buyerName: businessProfile.name, supplierId: 'sup2', supplierName: 'Prime Mobile Accessories Co. (Demo)', supplierCity: 'Mumbai / Vapi',
      items: [{ listingId: 'ws-audio-buds', title: 'OnePlus Nord Buds 3 TWS (Dealer Carton)', qty: 5, unitPrice: 1740, subtotal: 8700, taxAmount: 1327, total: 8700, gstRate: 18, taxInclusive: true }],
      subtotal: 8700, taxAmount: 1327, grandTotal: 8700, status: 'dispatched',
      grnReceived: false, invoiced: false, paidAmount: 0, linkedRepairJobId: '',
      history: [
        { at: daysAgo(2) + ' 11:00', status: 'placed', note: 'Order request submitted (no accounting liability yet).' },
        { at: daysAgo(2) + ' 14:20', status: 'confirmed', note: 'Supplier accepted & locked ₹1,740/unit snapshot.' },
        { at: daysAgo(1) + ' 16:40', status: 'dispatched', note: 'Dispatched via local transporter (demo).' },
      ],
    },
    {
      id: 'B2B-802', date: daysAgo(1), direction: 'sale',
      buyerName: 'Daman Mobile Point (Demo Buyer)', supplierId: 'self', supplierName: businessProfile.name, supplierCity: 'Vapi',
      items: [{ listingId: 'ws-chg-500', title: '20W USB-C Fast Charger Adapter (Master Pack)', qty: 20, unitPrice: 100, subtotal: 2000, taxAmount: 360, total: 2360, gstRate: 18, taxInclusive: false }],
      subtotal: 2000, taxAmount: 360, grandTotal: 2360, status: 'placed',
      grnReceived: false, invoiced: false, paidAmount: 0, linkedRepairJobId: '',
      history: [
        { at: daysAgo(1) + ' 15:10', status: 'placed', note: 'Incoming wholesale order request (20–49 slab: ₹100/unit).' },
      ],
    },
  ];

  const wholesaleRfqs = [
    {
      id: 'RFQ-701', title: '5× Samsung Galaxy A54 OLED Service Pack Displays', category: 'Spare Parts',
      qty: 5, createdAt: daysAgo(1), neededBy: daysAhead(3), status: 'Quotes Received',
      selectedQuoteId: '', linkedPoId: '',
      quotes: [
        { id: 'qt1', supplierId: 'sup3', supplierName: 'Apex Spare Components', unitPrice: 5150, gstRate: 18, moq: 5, creditDays: 10, leadTime: '24 hrs', quality: 'Genuine manufacturer part (documented)', note: 'Includes adhesive strips' },
        { id: 'qt2', supplierId: 'sup2', supplierName: 'Prime Mobile Accessories Co.', unitPrice: 4400, gstRate: 18, moq: 3, creditDays: 21, leadTime: '2 days', quality: 'Compatible replacement', note: '90-day testing warranty' },
      ],
    },
    {
      id: 'RFQ-702', title: '10× Apple 20W USB-C Power Adapters (Sealed)', category: 'Electronics Accessory',
      qty: 10, createdAt: todayStr, neededBy: daysAhead(4), status: 'Awaiting Quotes',
      selectedQuoteId: '', linkedPoId: '', quotes: [],
    },
  ];

  const repairJobs = [
    {
      id: 'JOB-1041', customerId: 'c3', customerName: 'Rohan Kulkarni', customerPhone: '98250 34567',
      brand: 'Apple', model: 'iPhone 13', variantId: 'dv-ip13-a2633', variantCode: 'A2633', imei: '356712340001122', source: 'Walk-in',
      issue: 'Cracked screen & intermittent touch after drop', condition: 'Frame dent top-right; back glass intact',
      accessories: 'Phone only (no SIM tray damage)', priority: 'High', status: 'Under Repair',
      assignedTechId: isSolo ? 'e1' : 'e4', branchId: 'b1', createdAt: daysAgo(1), promisedDate: todayStr,
      diagnosis: { Display: 'Fail', Touch: 'Fail', Battery: 'Pass', Charging: 'Pass', 'Front camera': 'Pass', 'Rear camera': 'Pass', Speaker: 'Pass', Microphone: 'Not Tested', Buttons: 'Pass', 'Wi-Fi': 'Pass', Bluetooth: 'Pass', 'Mobile network': 'Pass', SIM: 'Pass', 'Face recognition': 'Pass', 'Fingerprint sensor': 'Not Applicable', 'Water damage': 'Pass', 'Motherboard issues': 'Pass', 'Physical condition': 'Fail' },
      qcChecklist: { Display: 'Not Tested', Touch: 'Not Tested', Charging: 'Not Tested', 'Face recognition': 'Not Tested' },
      estimate: { version: 1, status: 'Approved', diagnosisFee: 0, labour: 900, discount: 200, taxRate: isSolo ? 0 : 18, duration: 'Same day (4 hrs)', warrantyTerms: '90 days on display/touch (excludes crack/liquid)', notes: 'Customer approved compatible Soft OLED assembly.' },
      allocatedParts: [{ partId: 'sp1', name: 'iPhone 13 Soft OLED Display Assembly', qty: 1, unitCost: 4200, unitPrice: 6800, consumed: true, billed: false }],
      outsourcedCost: 0, techIncentive: 350, advancePaid: 2000, totalBilled: 0, paidAmount: 2000, invoiced: false,
      notes: 'Display fitted, testing touch sensitivity & True Tone.',
      timeline: [
        { at: daysAgo(1) + ' 11:20', text: 'Device received at Gunjan desk. Intake photos captured.' },
        { at: daysAgo(1) + ' 12:40', text: 'Estimate v1 approved by customer.' },
        { at: todayStr + ' 10:15', text: 'Part PRT-IP13-OLED consumed from inventory (1 unit deducted once).' },
      ],
    },
    {
      id: 'JOB-1042', customerId: 'c4', customerName: 'Neha Joshi', customerPhone: '98250 45678',
      brand: 'OnePlus', model: 'Nord CE 3', variantId: 'dv-nord-ce3-cph2467', variantCode: 'CPH2467', imei: '864412340004455', source: 'Cellio Lead (RPR)',
      issue: 'Not charging unless cable held at an angle', condition: 'Clean screen, minor back scratches',
      accessories: 'Phone + protective case', priority: 'Normal', status: 'Awaiting Parts',
      assignedTechId: isSolo ? 'e1' : 'e5', branchId: 'b1', createdAt: daysAgo(2), promisedDate: daysAgo(1),
      diagnosis: { Display: 'Pass', Touch: 'Pass', Battery: 'Pass', Charging: 'Fail', 'Water damage': 'Pass' },
      qcChecklist: {},
      estimate: { version: 1, status: 'Approved', diagnosisFee: 0, labour: 450, discount: 0, taxRate: isSolo ? 0 : 18, duration: '1 day', warrantyTerms: '30 days charging port warranty', notes: 'Charging sub-board replacement required.' },
      allocatedParts: [{ partId: 'sp4', name: 'OnePlus Nord CE 3 Type-C Charging Board', qty: 1, unitCost: 340, unitPrice: 950, consumed: false, billed: false }],
      outsourcedCost: 0, techIncentive: 150, advancePaid: 500, totalBilled: 0, paidAmount: 500, invoiced: false,
      notes: 'Reserved charging board; awaiting bench slot.',
      timeline: [{ at: daysAgo(2) + ' 16:05', text: 'Converted from Cellio Repair Lead RPR-801.' }],
    },
    {
      id: 'JOB-1043', customerId: 'c1', customerName: 'Sureshbhai Patel', customerPhone: '98250 12345',
      brand: 'Samsung', model: 'Galaxy A54 5G', variantId: 'dv-a54-a546e', variantCode: 'SM-A546E', imei: '354498760003344', source: 'Walk-in',
      issue: 'Green line on OLED display, no drop', condition: 'Pristine body',
      accessories: 'Phone only', priority: 'Normal', status: 'Awaiting Customer Approval',
      assignedTechId: isSolo ? 'e1' : 'e4', branchId: 'b1', createdAt: todayStr, promisedDate: daysAhead(2),
      diagnosis: { Display: 'Fail', Touch: 'Pass', Battery: 'Pass', Charging: 'Pass', 'Water damage': 'Pass' },
      qcChecklist: {},
      estimate: { version: 1, status: 'Pending', diagnosisFee: 200, labour: 800, discount: 0, taxRate: isSolo ? 0 : 18, duration: '1–2 days', warrantyTerms: '180 days documented service pack warranty', notes: 'Quoted documented service pack OLED replacement.' },
      allocatedParts: [], outsourcedCost: 0, techIncentive: 300, advancePaid: 0, totalBilled: 0, paidAmount: 0, invoiced: false,
      notes: 'Waiting for customer confirmation on estimate.',
      timeline: [{ at: todayStr + ' 10:30', text: 'Received at counter.' }],
    },
    {
      id: 'JOB-1044', customerId: 'c6', customerName: 'Ankit Verma', customerPhone: '98250 67890',
      brand: 'Redmi', model: 'Note 12', imei: '867788990001199', source: 'Pickup',
      issue: 'Battery drains rapidly, shuts down at 30%', condition: 'Normal everyday wear',
      accessories: 'Phone + box', priority: 'Normal', status: 'Ready for Pickup',
      assignedTechId: isSolo ? 'e1' : 'e5', branchId: 'b2', createdAt: daysAgo(1), promisedDate: todayStr,
      diagnosis: { Display: 'Pass', Touch: 'Pass', Battery: 'Fail', Charging: 'Pass' },
      qcChecklist: { Display: 'Pass', Touch: 'Pass', Battery: 'Pass', Charging: 'Pass' },
      estimate: { version: 1, status: 'Approved', diagnosisFee: 0, labour: 400, discount: 100, taxRate: isSolo ? 0 : 18, duration: '3 hrs', warrantyTerms: '90 days battery warranty', notes: 'Fast battery swap.' },
      allocatedParts: [{ partId: 'sp3', name: 'Redmi Note 12 5000mAh Battery', qty: 1, unitCost: 580, unitPrice: 1299, consumed: true, billed: false }],
      outsourcedCost: 0, techIncentive: 150, advancePaid: 0, totalBilled: 0, paidAmount: 0, invoiced: false,
      notes: 'Passed 1-hour drain check. Ready to hand over.',
      timeline: [{ at: todayStr + ' 13:30', text: 'Quality check passed. Marked Ready for Pickup.' }],
    },
    {
      id: 'JOB-1045', customerId: 'c2', customerName: 'Meena Shah', customerPhone: '98250 23456',
      brand: 'Apple', model: 'iPhone 14', imei: '358911220007788', source: 'Walk-in',
      issue: 'Shattered rear glass back panel', condition: 'Front screen intact, back cracked',
      accessories: 'Phone only', priority: 'Low', status: 'Delivered',
      assignedTechId: isSolo ? 'e1' : 'e4', branchId: 'b1', createdAt: daysAgo(6), promisedDate: daysAgo(4),
      diagnosis: { Display: 'Pass', Touch: 'Pass', Battery: 'Pass', Charging: 'Pass', 'Physical condition': 'Fail' },
      qcChecklist: { Display: 'Pass', Touch: 'Pass', Charging: 'Pass', 'Physical condition': 'Pass' },
      estimate: { version: 1, status: 'Approved', diagnosisFee: 0, labour: 1000, discount: 200, taxRate: isSolo ? 0 : 18, duration: '1 day', warrantyTerms: '30 days adhesive seal only', notes: 'Laser back glass replacement.' },
      allocatedParts: [{ partId: 'sp5', name: 'iPhone 14 Rear Glass Back Panel (Midnight)', qty: 1, unitCost: 950, unitPrice: 2499, consumed: true, billed: true }],
      outsourcedCost: 0, techIncentive: 300, advancePaid: 1000, totalBilled: 3299, paidAmount: 3299, invoiced: true, invoiceId: 'RINV-501',
      notes: 'Delivered cleanly.',
      timeline: [{ at: daysAgo(4) + ' 18:10', text: 'Completed, billed (RINV-501) and delivered.' }],
    },
    {
      id: 'JOB-1046', customerId: 'c5', customerName: 'Prakash Yadav', customerPhone: '98250 56789',
      brand: 'Samsung', model: 'Galaxy S22', variantId: 'dv-s22-s901e', variantCode: 'SM-S901E', imei: '354400112233445', source: 'Doorstep',
      issue: 'No power after water splash', condition: 'Moisture in SIM tray indicator',
      accessories: 'Phone only', priority: 'High', status: 'Diagnosis',
      assignedTechId: isSolo ? 'e1' : 'e4', branchId: 'b1', createdAt: todayStr, promisedDate: daysAhead(3),
      diagnosis: { 'Water damage': 'Fail', 'Motherboard issues': 'Not Tested' },
      qcChecklist: {},
      estimate: { version: 0, status: 'Pending', diagnosisFee: 300, labour: 0, discount: 0, taxRate: isSolo ? 0 : 18, duration: '2–3 days', warrantyTerms: 'No liquid-damage warranty', notes: '' },
      allocatedParts: [], outsourcedCost: 0, techIncentive: 0, advancePaid: 300, totalBilled: 0, paidAmount: 300, invoiced: false,
      notes: 'Opening board for ultrasonic cleaning inspection.',
      timeline: [{ at: todayStr + ' 12:40', text: 'Device collected for water damage assessment.' }],
    },
  ];

  const warranties = [
    { id: 'WRN-301', jobId: 'JOB-1045', invoiceId: 'RINV-501', customerName: 'Meena Shah', device: 'Apple iPhone 14', covered: 'Rear glass adhesive seal', parts: 'Back Panel PRT-IP14-BKP', startDate: daysAgo(4), durationDays: 30, endDate: daysAhead(26), exclusions: 'Physical impact, cracks, liquid ingress', status: 'Active', claimHistory: [] },
    { id: 'WRN-298', jobId: 'JOB-1029', invoiceId: 'RINV-482', customerName: 'Rohan Kulkarni', device: 'OnePlus 11R', covered: 'Display & Touch Assembly', parts: 'Compatible OLED', startDate: daysAgo(35), durationDays: 90, endDate: daysAhead(55), exclusions: 'Cracks, pressure spots, liquid damage', status: 'Claim Under Review', claimHistory: [{ date: daysAgo(1), issue: 'Occasional ghost touch on bottom edge', status: 'Under Review' }] },
  ];

  const tools = [
    { id: 't1', name: 'Quick 861DW Hot Air Rework Station', category: 'Hot Air Station', purchaseDate: daysAgo(420), cost: 16500, assignedTo: isSolo ? 'Karan Solanki' : 'Rahul Rana', condition: 'Good', maintenanceDue: daysAhead(45), calibration: 'Calibrated (350°C verified)', branchId: 'b1' },
    { id: 't2', name: 'JBC-Compatible Micro Soldering Station', category: 'Soldering Station', purchaseDate: daysAgo(310), cost: 9800, assignedTo: isSolo ? 'Karan Solanki' : 'Rahul Rana', condition: 'Good', maintenanceDue: daysAhead(30), calibration: 'Tip replacement due', branchId: 'b1' },
    { id: 't3', name: 'Trinocular Stereo Microscope (7X–45X)', category: 'Microscope', purchaseDate: daysAgo(500), cost: 24500, assignedTo: isSolo ? 'Karan Solanki' : 'Rahul Rana', condition: 'Excellent', maintenanceDue: daysAhead(120), calibration: 'Optics cleaned', branchId: 'b1' },
    { id: 't4', name: 'Fluke-Grade Digital Multimeter', category: 'Multimeter', purchaseDate: daysAgo(620), cost: 4200, assignedTo: isSolo ? 'Karan Solanki' : 'Deepak Gohil', condition: 'Needs Attention', maintenanceDue: daysAgo(5), calibration: 'Annual check overdue', branchId: 'b2' },
  ];

  const outsourcedRepairs = [
    { id: 'OUT-901', jobId: 'JOB-1039', deviceLabel: 'iPhone 14 Pro (Ref #1039)', partnerId: 'sup4', partnerName: 'MicroBoard Lab Surat', handoverDate: daysAgo(3), expectedReturn: daysAhead(1), workRequested: 'CPU reballing & PMIC short removal', partnerCharge: 3200, transportCost: 250, customerCharge: 5800, status: 'With Partner', returnCondition: 'Pending', paymentStatus: 'Unpaid' },
    { id: 'OUT-894', jobId: 'JOB-1021', deviceLabel: 'MacBook Air M1 (Ref #1021)', partnerId: 'sup4', partnerName: 'MicroBoard Lab Surat', handoverDate: daysAgo(12), expectedReturn: daysAgo(8), workRequested: 'USB-C controller IC replacement', partnerCharge: 1900, transportCost: 200, customerCharge: 4200, status: 'Returned & Tested', returnCondition: 'Clean, charging 65W verified', paymentStatus: 'Paid' },
  ];

  const services = [
    { id: 'svc1', name: 'iPhone Screen Replacement (OLED)', category: 'Screen replacement', brands: 'Apple', models: 'iPhone 11, 12, 13, 14, 15', startingPrice: 3999, duration: '2–4 hours', warranty: '90 days touch/display warranty (terms apply)', modes: ['Walk-in', 'Pickup'], area: 'Gunjan, Chala, GIDC, Vapi', hours: '10:00 AM – 8:30 PM', description: 'Clean dust-free display assembly replacement with pre- and post-repair checklist.', published: true, status: 'Published', enquiries: 14 },
    { id: 'svc2', name: 'Fast Battery Replacement', category: 'Battery replacement', brands: 'Apple, Samsung, OnePlus, Redmi, Vivo', models: 'Most 2019–2025 smartphones', startingPrice: 999, duration: '60–90 mins', warranty: '90 days battery warranty', modes: ['Walk-in', 'Doorstep'], area: 'Vapi, Silvassa, Daman', hours: '10:00 AM – 8:30 PM', description: 'Tested replacement battery with adhesive resealing & charging cycle check.', published: true, status: 'Published', enquiries: 19 },
    { id: 'svc3', name: 'Charging Port & Board Repair', category: 'Charging repair', brands: 'All Android & iOS', models: 'USB-C & Lightning models', startingPrice: 599, duration: '2–3 hours', warranty: '30 days charging warranty', modes: ['Walk-in'], area: 'Gunjan, Chala, Vapi', hours: '10:00 AM – 8:30 PM', description: 'Cleaning, port replacement or sub-board swap with ampere draw verification.', published: true, status: 'Published', enquiries: 9 },
  ];

  // Mirrors consumer RPR-XXXX IDs & masked IVR relay model!
  const repairLeads = [
    { id: 'RPR-804', device: 'Apple iPhone 13', issue: 'Battery health at 71%, drains fast', approxArea: 'Gunjan, Vapi (~1.4 km)', serviceType: 'Battery replacement', preferredAppt: daysAhead(1) + ' 11:30 AM', requestedAt: todayStr + ' 09:40', status: 'New', estimatedPrice: '', contactUnlocked: false, maskedPhone: '+91 80-4710-4419 (IVR Relay)', customerAlias: 'Cellio User #419', linkedJobId: '', notes: 'Prefers same-day service.' },
    { id: 'RPR-803', device: 'Samsung Galaxy S23', issue: 'Rear glass cracked; camera works', approxArea: 'Chala, Vapi (~2.2 km)', serviceType: 'Back panel replacement', preferredAppt: daysAhead(1) + ' 04:00 PM', requestedAt: todayStr + ' 08:15', status: 'Estimate Sent', estimatedPrice: '₹2,600 – ₹3,200', contactUnlocked: false, maskedPhone: '+91 80-4710-8820 (IVR Relay)', customerAlias: 'Cellio User #882', linkedJobId: '', notes: 'Awaiting customer response via Cellio private chat.' },
    { id: 'RPR-802', device: 'Vivo V29 Pro', issue: 'Speaker muffled after rain', approxArea: 'GIDC, Vapi (~3.8 km)', serviceType: 'Speaker repair', preferredAppt: todayStr + ' 05:30 PM', requestedAt: daysAgo(1), status: 'Accepted', estimatedPrice: '₹950 – ₹1,400', contactUnlocked: true, maskedPhone: '+91 80-4710-7710 (Recorded Relay)', customerAlias: 'Harsh P.', linkedJobId: '', notes: 'Appointment scheduled for today 5:30 PM.' },
    { id: 'RPR-801', device: 'OnePlus Nord CE 3', issue: 'Charging port loose', approxArea: 'Silvassa Road (~4.1 km)', serviceType: 'Charging repair', preferredAppt: daysAgo(2) + ' 03:00 PM', requestedAt: daysAgo(2), status: 'Converted to Job', estimatedPrice: '₹1,400', contactUnlocked: true, maskedPhone: '+91 98250 45678', customerAlias: 'Neha Joshi', linkedJobId: 'JOB-1042', notes: 'Converted cleanly to JOB-1042.' },
  ];

  // RePick with honest video metadata (`isSampleVideo` vs actual unit video!)
  const repickDevices = [
    { id: 'RP-501', source: 'Customer Exchange', brand: 'Apple', model: 'iPhone 14', storage: '128GB', color: 'Blue', imei: '358977660011223', batteryHealth: 88, cosmeticGrade: 'Excellent', functionalStatus: 'All checks passed', repairHistory: 'Original display; no prior board work', knownDefects: 'Minor micro-scuff near charging port', ownershipDoc: 'Customer bill + signed declaration verified (demo)', purchaseCost: 34500, refurbCost: 600, expectedResale: 42900, status: 'Ready for Sale', published: true, photos: 4, hasVideo: true, isSampleVideo: false, branchId: 'b1', intakeDate: daysAgo(7) },
    { id: 'RP-502', source: 'Cellio Exchange Request', brand: 'OnePlus', model: '12R', storage: '256GB', color: 'Iron Gray', imei: '864455660022334', batteryHealth: 93, cosmeticGrade: 'Pristine', functionalStatus: 'All checks passed', repairHistory: 'None reported', knownDefects: 'None visible', ownershipDoc: 'Original invoice uploaded (demo)', purchaseCost: 26500, refurbCost: 0, expectedResale: 32500, status: 'Ready for Sale', published: true, photos: 5, hasVideo: true, isSampleVideo: false, branchId: 'b1', intakeDate: daysAgo(4) },
    { id: 'RP-503', source: 'Direct Buyback', brand: 'Samsung', model: 'Galaxy S23 FE', storage: '128GB', color: 'Mint', imei: '354433220044556', batteryHealth: 82, cosmeticGrade: 'Everyday', functionalStatus: 'Battery replacement recommended', repairHistory: 'Back glass previously replaced', knownDefects: 'Light scuffs on bezel corners', ownershipDoc: 'Declaration signed; invoice missing', purchaseCost: 19000, refurbCost: 1800, expectedResale: 25500, status: 'Under Inspection', published: false, photos: 2, hasVideo: false, isSampleVideo: true, branchId: 'b2', intakeDate: daysAgo(2) },
  ];

  // Mirrors consumer VM-XXXX hold IDs — no lowest-price haggling on new phones!
  const reservations = [
    { id: 'VM-2401', productId: 'p1', variantId: 'v1a', unitId: 'u3', itemLabel: 'Apple iPhone 16 · 128GB Black', customerAlias: 'Cellio Buyer #201', qty: 1, listedPrice: 74900, status: 'Confirmed', createdAt: todayStr + ' 10:05', expiresAt: todayStr + ' 18:00', note: 'Hold allocated unit u3 until 6 PM. Verify VM-2401 at counter (₹0 charged online).' },
    { id: 'VM-2408', productId: 'p2', variantId: 'v2a', unitId: '', itemLabel: 'Samsung Galaxy S25 · 256GB Silver', customerAlias: 'Cellio Buyer #318', qty: 1, listedPrice: 75999, status: 'Pending', createdAt: todayStr + ' 11:20', expiresAt: daysAhead(1) + ' 14:00', note: '24h inspect-at-shop hold request awaiting stock confirmation.' },
  ];

  const invoices = [
    {
      id: 'INV-2041', type: 'Sale', date: todayStr, time: '11:15', branchId: 'b1', customerId: 'c1', customerName: 'Sureshbhai Patel',
      items: [
        { name: 'OnePlus 13R · 12/256GB Nebula Noir', sku: 'OP-13R-256-BLK', imei: '864210000131900', qty: 1, unitPrice: 40999, cost: 36900, taxRate: 18 },
        { name: 'Edge-to-Edge Tempered Glass', sku: 'ACC-TG-UNI', imei: '', qty: 1, unitPrice: 199, cost: 55, taxRate: 12 },
      ],
      subtotal: 41198, discount: 498, taxAmount: 0, total: 40700, paidAmount: 32200, udhariAmount: 8500,
      payments: [{ mode: 'UPI', amount: 25000 }, { mode: 'Cash', amount: 7200 }, { mode: 'Credit', amount: 8500 }],
      status: 'Completed', grossProfit: 3745,
    },
    {
      id: 'INV-2040', type: 'Sale', date: todayStr, time: '12:50', branchId: 'b1', customerId: 'c2', customerName: 'Meena Shah',
      items: [
        { name: 'Apple 20W USB-C Power Adapter', sku: 'ACC-APL-20W', imei: '', qty: 1, unitPrice: 1699, cost: 1320, taxRate: 18 },
        { name: 'OnePlus Nord Buds 3 Pro', sku: 'AUD-OP-NB3P', imei: '', qty: 1, unitPrice: 2999, cost: 2350, taxRate: 18 },
      ],
      subtotal: 4698, discount: 198, taxAmount: 0, total: 4500, paidAmount: 4500, udhariAmount: 0,
      payments: [{ mode: 'UPI', amount: 4500 }],
      status: 'Completed', grossProfit: 830,
    },
    {
      id: 'INV-2039', type: 'Sale', date: daysAgo(2), time: '17:30', branchId: 'b2', customerId: 'c5', customerName: 'Prakash Yadav',
      items: [{ name: 'Apple iPhone 16 · 128GB Black', sku: 'APL-IP16-128-BLK', imei: '358910000161888', qty: 1, unitPrice: 74900, cost: 68500, taxRate: 18 }],
      subtotal: 74900, discount: 900, taxAmount: 0, total: 74000, paidAmount: 60000, udhariAmount: 14000,
      payments: [{ mode: 'EMI', amount: 50000 }, { mode: 'Card', amount: 10000 }, { mode: 'Credit', amount: 14000 }],
      status: 'Completed', grossProfit: 5500,
    },
  ];

  const purchases = [
    { id: 'PUR-1004', date: daysAgo(6), supplierId: 'sup1', supplierName: 'Shree Sai Telecom Distributors', branchId: 'b2', type: 'Retail Devices', itemsSummary: 'iPhone 16 (128GB Black) × 2', total: 137000, paid: 90000, status: 'Partial', dueDate: daysAhead(9) },
    { id: 'PUR-1003', date: daysAgo(9), supplierId: 'sup1', supplierName: 'Shree Sai Telecom Distributors', branchId: 'b1', type: 'Retail Devices', itemsSummary: 'OnePlus 13R × 2, Redmi Note 14 × 1', total: 90200, paid: 50000, status: 'Partial', dueDate: daysAhead(6) },
    { id: 'PUR-1002', date: daysAgo(2), supplierId: 'sup3', supplierName: 'Apex Spare Components', branchId: 'b1', type: 'Spare Parts', itemsSummary: 'iPhone 13 OLED × 3, RN12 Batteries × 6, Adhesives × 2', total: 16300, paid: 16300, status: 'Paid', dueDate: '' },
    { id: 'PUR-1001', date: daysAgo(14), supplierId: 'sup2', supplierName: 'Prime Mobile Accessories Co.', branchId: 'b1', type: 'Accessories', itemsSummary: 'Apple 20W Adapters × 10, Nord Buds 3 Pro × 6', total: 27300, paid: 2800, status: 'Partial', dueDate: daysAhead(7) },
  ];

  const financeEntries = [
    { id: 'FIN-901', date: todayStr, type: 'Income', category: 'Retail Sales', mode: 'UPI', amount: 29500, branchId: 'b1', ref: 'INV-2041, INV-2040', note: 'Counter UPI collections' },
    { id: 'FIN-902', date: todayStr, type: 'Income', category: 'Retail Sales', mode: 'Cash', amount: 7200, branchId: 'b1', ref: 'INV-2041', note: 'Counter cash receipt' },
    { id: 'FIN-903', date: todayStr, type: 'Income', category: 'Repair Income', mode: 'UPI', amount: 300, branchId: 'b1', ref: 'JOB-1046', note: 'Water damage inspection advance' },
    { id: 'FIN-904', date: todayStr, type: 'Expense', category: 'Cellio Advertising', mode: 'UPI', amount: 1500, branchId: 'b1', ref: 'CMP-B01', note: 'Local promo campaign allocation (demo)' },
    { id: 'FIN-905', date: daysAgo(1), type: 'Expense', category: 'Electricity & Utilities', mode: 'Bank Transfer', amount: 4200, branchId: 'b1', ref: 'UTIL-DEC', note: 'Monthly shop electricity bill' },
    { id: 'FIN-906', date: daysAgo(2), type: 'Income', category: 'Retail Sales', mode: 'EMI', amount: 50000, branchId: 'b2', ref: 'INV-2039', note: 'EMI settlement receivable' },
    { id: 'FIN-907', date: daysAgo(2), type: 'Expense', category: 'Spare Parts Purchase', mode: 'Bank Transfer', amount: 16300, branchId: 'b1', ref: 'PUR-1002', note: 'Apex Spare Components invoice' },
    { id: 'FIN-908', date: daysAgo(4), type: 'Income', category: 'Repair Income', mode: 'Card', amount: 3299, branchId: 'b1', ref: 'RINV-501', note: 'iPhone 14 rear glass replacement' },
    { id: 'FIN-909', date: daysAgo(5), type: 'Expense', category: 'Tea & Refreshments', mode: 'Cash', amount: 380, branchId: 'b1', ref: 'PETTY-12', note: 'Customer & bench refreshments' },
  ];

  const brandSchemes = [
    { id: 'SCH-01', brand: 'Samsung', title: 'S-Series Monthly Target (Demo Rule)', targetUnits: 12, achievedUnits: 8, slabReward: 18000, eligibleSales: 8, status: 'In Progress', expiryDate: daysAhead(5), claimType: 'Volume Target' },
    { id: 'SCH-02', brand: 'OnePlus', title: '13R Launch Exchange Bonus (Demo)', targetUnits: 5, achievedUnits: 5, slabReward: 7500, eligibleSales: 5, status: 'Claim Pending', expiryDate: daysAhead(14), claimType: 'Exchange Incentive' },
    { id: 'SCH-03', brand: 'Vivo', title: 'V-Series Festive Cashback (Demo)', targetUnits: 8, achievedUnits: 8, slabReward: 12000, eligibleSales: 8, status: 'Approved', expiryDate: daysAhead(20), claimType: 'Model-wise Scheme' },
  ];

  const stockMovements = [
    { id: 'SM-1', date: todayStr + ' 11:15', item: 'OnePlus 13R · 12/256GB', sku: 'OP-13R-256-BLK', qty: -1, reason: 'Sold via INV-2041', branchId: 'b1' },
    { id: 'SM-2', date: todayStr + ' 10:15', item: 'iPhone 13 Soft OLED Display', sku: 'PRT-IP13-OLED', qty: -1, reason: 'Consumed on JOB-1041', branchId: 'b1' },
    { id: 'SM-3', date: todayStr + ' 10:05', item: 'iPhone 16 · 128GB Black', sku: 'APL-IP16-128-BLK', qty: 0, reason: 'Reserved u3 for VM-2401', branchId: 'b1' },
    { id: 'SM-4', date: daysAgo(2) + ' 15:40', item: 'iPhone 13 Soft OLED Display', sku: 'PRT-IP13-OLED', qty: +3, reason: 'Received via PUR-1002', branchId: 'b1' },
  ];

  // LOWERCASE statuses matching consumer ads-engine.js contract!
  const adsCampaigns = [
    {
      id: 'CMP-B01', placementId: 'HOME-HERO-01', shop: businessProfile.name, type: 'New Phone Launch',
      placement: 'hero', area: 'gunjan', category: 'new', title: 'iPhone 16 & S25 — Inspect Live in Vapi',
      sub: 'Reserve locally before paying. Transparent pricing & exchange evaluation at counter.',
      cta: 'Explore New Phones', targetTab: 'new', theme: 'royal',
      img: 'https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-16.jpg', img2: 'https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-s25-sm-s931.jpg',
      freqCap: 3, startDate: daysAgo(3), endDate: daysAhead(11), budget: 4500, spend: null, impressions: 4280, clicks: 196,
      status: 'active', audience: 'retail',
      history: [{ at: daysAgo(3), status: 'active', note: 'Approved (demo)' }],
    },
    {
      id: 'CMP-B02', placementId: 'LOCAL-AREA-01', shop: businessProfile.name, type: 'Screen Replacement Campaign',
      placement: 'local', area: 'chala', category: 'repair', title: 'Same-Day iPhone & Android Screen Repair',
      sub: 'Transparent diagnosis before repair. 90-day screen warranty terms at counter.',
      cta: 'Book Repair Check', targetTab: 'repair', theme: 'amber',
      img: '', img2: '', freqCap: 3,
      startDate: daysAgo(2), endDate: daysAhead(12), budget: 2000, spend: null, impressions: 1840, clicks: 94,
      status: 'active', audience: 'repair',
      history: [{ at: daysAgo(2), status: 'active', note: 'Activated (demo)' }],
    },
    {
      id: 'CMP-B03', placementId: 'SEARCH-CTX-01', shop: businessProfile.name, type: 'RePick Promotion',
      placement: 'card', area: 'vapi', category: 'used', title: 'Pristine OnePlus 12R & iPhone 14 RePick',
      sub: 'Battery health & functional check shared transparently before purchase.',
      cta: 'View RePick Units', targetTab: 'used', theme: 'soft-blue',
      img: 'https://fdn2.gsmarena.com/vv/bigpic/oneplus-12r.jpg', img2: '', freqCap: 3,
      startDate: todayStr, endDate: daysAhead(7), budget: 1800, spend: null, impressions: 0, clicks: 0,
      status: 'draft', audience: 'retail',
      history: [{ at: todayStr, status: 'draft', note: 'Draft saved' }],
    },
  ];

  const notifications = [
    { id: 'n1', title: 'Repair job overdue: JOB-1042', desc: 'OnePlus Nord CE 3 charging repair passed promised date.', time: '10m ago', read: false, route: 'repair_jobs', tone: 'error' },
    { id: 'n2', title: 'New C2B sell request: VM-S412', desc: 'Apple iPhone 15 128GB awaiting your private bid.', time: '15m ago', read: false, route: 'acquire', tone: 'info' },
    { id: 'n3', title: 'Price-on-request quote: REQ-4108', desc: 'iPhone 17 256GB buyer waiting for local price quote.', time: '22m ago', read: false, route: 'inquiries', tone: 'warning' },
    { id: 'n4', title: 'New Repair Lead: RPR-804', desc: 'iPhone 13 battery replacement near Gunjan (~1.4 km).', time: '25m ago', read: false, route: 'leads', tone: 'info' },
    { id: 'n5', title: 'RFQ Quotes Received: RFQ-701', desc: '2 supplier quotes ready to compare for A54 OLEDs.', time: '1h ago', read: false, route: 'wholesale', tone: 'info' },
  ];

  const auditLog = [
    { id: 'AL-1', at: todayStr + ' 11:15', actor: 'Amit Mehta (owner)', action: 'Created invoice INV-2041 (₹40,700)' },
    { id: 'AL-2', at: todayStr + ' 10:15', actor: 'Rahul Rana (senior_tech)', action: 'Consumed 1 × PRT-IP13-OLED on JOB-1041 (deducted once)' },
    { id: 'AL-3', at: todayStr + ' 10:05', actor: 'System (Marketplace Sync)', action: 'Allocated u3 for hold VM-2401' },
  ];

  return {
    version: 2,
    isDemoWorkspace: true,
    authenticated: true,
    onboarded: true,
    businessProfile,
    capabilities,
    enabledModules,
    entitlements: {
      activePlan: 'core_os',
      listingQuota: 10,
      commissionOptIn: false,
      repairZeroCommPlan: mode === 'repair' || mode === 'both',
      b2bTradeAccess: true,
    },
    verificationTier: 'basic_demo',
    branches,
    activeBranchId: 'all',
    dateFilter: 'month',
    language: 'en',
    activeRole: 'owner',
    isOffline: false,
    syncQueueCount: 0,
    lastSyncedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    setupChecklistDismissed: true,
    idCounters: { INV: 2042, QTN: 1001, JOB: 1047, RINV: 502, CN: 101, PUR: 1005, PO: 805, RFQ: 703, SM: 5, FIN: 910, AL: 4, RP: 504, WRN: 302, VM: 2410, REQ: 4110, RPR: 805, CMP: 204 },
    suppliers,
    products,
    spareParts,
    customers,
    employees,
    attendance,
    payrollRuns: [],
    repairJobs,
    warranties,
    tools,
    outsourcedRepairs,
    services,
    repairLeads,
    repickDevices,
    reservations,
    productInquiries,
    c2bRequests,
    wholesaleCatalog,
    wholesaleRfqs,
    b2bOrders,
    b2bCart: [],
    savedWholesaleIds: ['ws-disp-ip13'],
    savedSupplierIds: ['sup3'],
    deviceBrands: [...DEVICE_BRANDS],
    deviceModels: [...DEVICE_MODELS],
    deviceVariants: [...DEVICE_VARIANTS],
    canonicalParts: [...CANONICAL_PARTS],
    partCompatibilities: [...PART_COMPATIBILITIES],
    b2bServices: [...B2B_SERVICES_SEED],
    supplierStorefronts: [...SUPPLIER_STOREFRONTS],
    serviceOrders: [
      {
        id: 'SRV-901', date: daysAgo(2), serviceId: 'bsvc-01', serviceTitle: 'iPhone & Android CPU Reballing / PMIC Short Removal',
        providerId: 'sup4', providerName: 'MicroBoard Lab Surat (Demo Partner)', category: 'Board-Level Micro-Soldering',
        linkedRepairJobId: 'JOB-1046', deviceLabel: 'Samsung Galaxy S22 (SM-S901E) — Masked Ref #1046',
        issueSummary: 'No power after liquid splash; suspected PMIC rail short.', status: 'quoted',
        quoteAmount: 2800, turnaround: '2–3 business days', invoiced: false, paidAmount: 0,
        history: [
          { at: daysAgo(2) + ' 11:00', status: 'requested', note: 'Outsourced service quotation requested (no customer phone shared).' },
          { at: daysAgo(1) + ' 15:30', status: 'quoted', note: 'Provider quoted ₹2,800 (excludes logic board replacement).' },
        ],
      },
    ],
    partRequests: [
      {
        id: 'PRQ-201', date: daysAgo(1), variantLabel: 'Apple iPhone 13 (A2633)', partCategory: 'Batteries',
        notes: 'Need 2× verified 3227mAh cells with BMS transfer kit.', linkedRepairJobId: 'JOB-1041', status: 'Open',
      },
    ],
    invoices,
    purchases,
    financeEntries,
    brandSchemes,
    stockMovements,
    adsCampaigns,
    notifications,
    auditLog,
    diagnosisTemplates: [...DEFAULT_DIAGNOSIS_CHECKS],
    taxRules: TAX_RULES_DEFAULT.map((t) => ({ ...t })),
    cashOpeningBalance: 18500,
    cashClosedToday: false,
    rolePermissions: null,
    adminSimMode: false,
    masterCatalogRequests: [
      {
        id: 'CREQ-101',
        date: daysAgo(1),
        type: 'Missing compatibility mapping',
        targetId: 'SP-0001',
        brand: 'OnePlus',
        model: 'Nord CE 2 Lite 5G (CPH2381)',
        partName: '64MP rear main camera (A64V04M)',
        notes: 'Requesting bench verification note for Indian CPH2381 board revision before public listing.',
        sourceUrl: 'https://fixpart.co.uk/product/oneplus-4170151-camera',
        evidence: 'Product page reviewed',
        stage: 'Under Review',
        requestedBy: 'Workshop Team (Demo)',
        history: [
          { at: `${daysAgo(1)} 10:15`, stage: 'Requested', note: 'Submitted from Master Catalogue detail page.' },
          { at: `${daysAgo(1)} 14:40`, stage: 'Under Review', note: 'Queued for technician bench verification.' },
        ],
      },
    ],
    masterImportHistory: [
      {
        id: 'IMP-INIT-01',
        at: '2026-12-27 18:30',
        fileName: 'Cellio_Mobile_Spare_Parts_Master.xlsx',
        sheet: 'All 7 Worksheets',
        inserted: 5476,
        updated: 0,
        duplicates: 0,
        errors: 0,
        summary: '23 brands · 275 devices · 19 exact parts · 46 compat · 316 supplier listings · 4,756 research rows · 64 part types',
      },
      {
        id: 'IMP-INIT-02',
        at: '2026-12-27 18:30',
        fileName: 'Cellio_Mobile_Accessories_Master.xlsx',
        sheet: 'All 5 Worksheets',
        inserted: 1121,
        updated: 0,
        duplicates: 0,
        errors: 0,
        summary: '52 named accessories · 244 accessory types · 825 model fitment queue rows · 18 type categories',
      },
    ],
    savedMasterIds: ['SP-0001', 'SP-0004', 'AC-0001'],
    publishedMasterAccessories: [],
  };
}
