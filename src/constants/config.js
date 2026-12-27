// Core configuration for Cellio Business v2.0
// Strictly separates THREE concepts:
//   1. Business Capabilities -> determine relevant modules & workflows
//   2. User Roles (RBAC)     -> determine authorized actions & sensitive data access
//   3. Commercial Entitlements -> determine optional paid features / pilot quotas

export const BUSINESS_CAPABILITIES = [
  { id: 'sell_new', label: 'Sell new electronics', group: 'sell', desc: 'Smartphones, laptops, tablets, consoles & more' },
  { id: 'sell_used', label: 'Sell used / RePick electronics', group: 'sell', desc: 'Previously owned devices with honest condition grading' },
  { id: 'sell_accessories', label: 'Sell accessories & audio', group: 'sell', desc: 'Quantity-based chargers, cases, earbuds & cables' },
  { id: 'buy_used_c2b', label: 'Buy used devices from customers', group: 'acquire', desc: 'Receive consumer sell requests & submit private bids' },
  { id: 'accept_exchanges', label: 'Accept device exchanges', group: 'acquire', desc: 'Trade-in credit linked directly to RePick intake' },
  { id: 'repair_services', label: 'Provide repair services', group: 'repair', desc: 'Jobs, diagnosis, estimates, billing & warranties' },
  { id: 'device_inspections', label: 'Provide device inspections', group: 'repair', desc: 'Independent functional & cosmetic verification checks' },
  { id: 'source_spare_parts', label: 'Source & manage spare parts', group: 'buy', desc: 'Components inventory, compatibility & quality grades' },
  { id: 'buy_wholesale', label: 'Purchase wholesale inventory', group: 'buy', desc: 'B2B supplier discovery, RFQs, quotes & POs' },
  { id: 'sell_wholesale', label: 'Sell wholesale to businesses', group: 'buy', desc: 'Respond to B2B bulk enquiries & issue quotes' },
  { id: 'build_custom_pcs', label: 'Build custom PCs & gaming rigs', group: 'sell', desc: 'Processors, GPUs, storage, monitors & bundles' },
  { id: 'multi_branch', label: 'Manage multiple branches', group: 'manage', desc: 'Showrooms/workshops with in-transit stock transfers' },
  { id: 'partner_outlet', label: 'Cellio partner outlet (future)', group: 'manage', desc: 'Pickup, inspection & handover desk readiness' },
];

export const BUSINESS_MODES = {
  retail: {
    id: 'retail',
    label: 'Mobile & Electronics Shop',
    shortLabel: 'Retail Shop',
    description: 'Sell new & used electronics, accessories, accept exchanges, handle holds & quotes.',
    defaultCapabilities: ['sell_new', 'sell_used', 'sell_accessories', 'buy_used_c2b', 'accept_exchanges', 'buy_wholesale', 'multi_branch'],
    defaultModules: ['master_catalog', 'inventory', 'pos', 'purchases', 'repick', 'acquire', 'inquiries', 'wholesale', 'customers', 'staff', 'finance', 'schemes', 'marketplace', 'ads', 'entitlements', 'reports'],
  },
  repair: {
    id: 'repair',
    label: 'Repair & Technician',
    shortLabel: 'Repair Workshop',
    description: 'Diagnose, estimate, repair devices, manage spare parts, warranties & repair leads.',
    defaultCapabilities: ['repair_services', 'device_inspections', 'source_spare_parts', 'buy_wholesale'],
    defaultModules: ['master_catalog', 'repair_jobs', 'spare_parts', 'tools', 'services', 'leads', 'purchases', 'wholesale', 'customers', 'staff', 'finance', 'ads', 'entitlements', 'reports'],
  },
  both: {
    id: 'both',
    label: 'Retail + Repair + Trade',
    shortLabel: 'Combined Business',
    description: 'Unified retail, C2B recommerce, B2B procurement & repair workshop sharing one data core.',
    defaultCapabilities: ['sell_new', 'sell_used', 'sell_accessories', 'buy_used_c2b', 'accept_exchanges', 'repair_services', 'device_inspections', 'source_spare_parts', 'buy_wholesale', 'sell_wholesale', 'build_custom_pcs', 'multi_branch'],
    defaultModules: ['master_catalog', 'inventory', 'pos', 'purchases', 'repick', 'acquire', 'inquiries', 'wholesale', 'repair_jobs', 'spare_parts', 'tools', 'services', 'leads', 'customers', 'staff', 'finance', 'schemes', 'marketplace', 'ads', 'entitlements', 'reports'],
  },
};

export const BUSINESS_SIZES = [
  { id: 'solo', label: 'Individual / Self-employed', desc: 'Independent technician or solo seller (hides payroll & staff by default)' },
  { id: 'small_shop', label: 'Small shop', desc: '1 counter, owner + 1–3 helpers' },
  { id: 'workshop', label: 'Repair workshop', desc: 'Dedicated workbench team with parts inventory' },
  { id: 'multi_staff', label: 'Multiple employees', desc: '5+ staff across sales, billing, procurement & repair' },
  { id: 'multi_branch', label: 'Multiple branches', desc: '2+ showrooms or workshops with in-transit transfers' },
];

export const ALL_MODULES = [
  { id: 'master_catalog', label: 'Master Catalogue (Spare Parts & Accessories)', group: 'buy' },
  { id: 'inventory', label: 'Product Catalogue & Inventory', group: 'sell' },
  { id: 'marketplace', label: 'Marketplace Listings & Reservations', group: 'sell' },
  { id: 'inquiries', label: 'Customer Inquiries & Quotes (REQ)', group: 'sell' },
  { id: 'pos', label: 'Sales, Billing & Returns (POS)', group: 'sell' },
  { id: 'acquire', label: 'C2B Sell Requests & Bidding', group: 'acquire' },
  { id: 'repick', label: 'RePick & Used Inventory', group: 'acquire' },
  { id: 'wholesale', label: 'B2B Wholesale, RFQs & Quotes', group: 'buy' },
  { id: 'purchases', label: 'Purchase Orders & Suppliers', group: 'buy' },
  { id: 'spare_parts', label: 'Spare Parts Inventory', group: 'repair' },
  { id: 'leads', label: 'Repair Leads & Appointments', group: 'repair' },
  { id: 'repair_jobs', label: 'Repair Jobs, Diagnosis & Warranty', group: 'repair' },
  { id: 'services', label: 'Service Catalogue', group: 'repair' },
  { id: 'tools', label: 'Workshop Tools & Outsourced', group: 'repair' },
  { id: 'customers', label: 'Customers & Udhari', group: 'manage' },
  { id: 'finance', label: 'Operational Finance & Cashbook', group: 'manage' },
  { id: 'staff', label: 'Staff, Attendance & Payroll', group: 'manage' },
  { id: 'schemes', label: 'Brand Schemes & Incentives', group: 'grow' },
  { id: 'ads', label: 'Cellio Ads & Promotions', group: 'grow' },
  { id: 'entitlements', label: 'Plans & Entitlements', group: 'grow' },
  { id: 'reports', label: 'Reports & Audit Log', group: 'manage' },
];

export const ONBOARDING_METHODS = [
  { id: 'fresh', label: 'Start clean (no fake sales)', desc: 'Empty operational workspace with guided setup checklist' },
  { id: 'demo_sandbox', label: 'Explore with sample demo data', desc: 'Pre-loaded Vapi retail, repair, C2B & B2B records for testing' },
  { id: 'import', label: 'Import Excel or CSV data', desc: 'Start clean and import existing stock/parts spreadsheets' },
  { id: 'marketplace_only', label: 'Marketplace-only mode', desc: 'Publish listings, holds & quotes first before full billing' },
  { id: 'leads_only', label: 'Repair-leads-only mode', desc: 'Accept & estimate Cellio repair requests right away' },
];

// Separate Concept #2: User Roles (RBAC)
export const ROLES = [
  { id: 'owner', label: 'Business Owner', scope: 'All authorized business information' },
  { id: 'store_manager', label: 'Store Manager', scope: 'Retail operations, stock, staff & reports' },
  { id: 'workshop_manager', label: 'Workshop Manager', scope: 'Repair jobs, parts, technicians & leads' },
  { id: 'sales_exec', label: 'Sales Executive', scope: 'POS sales, stock lookup, holds & assigned customers' },
  { id: 'cashier', label: 'Cashier', scope: 'Billing, receipts & authorized payments' },
  { id: 'inventory_mgr', label: 'Inventory Manager', scope: 'Stock, IMEI/serials, spare parts & purchases' },
  { id: 'procurement_mgr', label: 'Procurement Manager', scope: 'B2B wholesale, RFQs, suppliers & POs' },
  { id: 'wholesale_exec', label: 'Wholesale Sales Staff', scope: 'Bulk enquiries & B2B quotations' },
  { id: 'technician', label: 'Technician', scope: 'Assigned repair jobs, diagnosis & needed parts' },
  { id: 'senior_tech', label: 'Senior Technician', scope: 'All repair jobs, estimates, QC & spare parts' },
  { id: 'receptionist', label: 'Receptionist', scope: 'Device intake, appointments, customers & leads' },
  { id: 'accountant', label: 'Accountant', scope: 'Operational finance, GST summary & exports' },
  { id: 'marketing_mgr', label: 'Marketing Manager', scope: 'Listings, services & Cellio Ads' },
  { id: 'brand_promoter', label: 'Brand Promoter', scope: 'Assigned brand stock & schemes only (external)' },
  { id: 'custom', label: 'Custom Employee Role', scope: 'Configurable per business policy' },
];

const ALL_ACTIONS = ['view', 'create', 'edit', 'approve', 'cancel', 'export', 'admin'];

export const DEFAULT_PERMISSION_MATRIX = {
  owner: { '*': ALL_ACTIONS, viewPurchasePrice: true, viewMargins: true, viewFinancials: true, viewPayroll: true },
  store_manager: {
    dashboard: ['view'], inventory: ['view', 'create', 'edit', 'approve', 'export'],
    pos: ['view', 'create', 'edit', 'cancel', 'export'], purchases: ['view', 'create', 'edit', 'approve'],
    wholesale: ['view', 'create', 'edit'], inquiries: ['view', 'create', 'edit'],
    acquire: ['view', 'create', 'edit', 'approve'], repick: ['view', 'create', 'edit', 'approve'],
    customers: ['view', 'create', 'edit', 'export'], staff: ['view', 'create', 'edit', 'approve'],
    schemes: ['view', 'create', 'edit'], marketplace: ['view', 'create', 'edit', 'approve'],
    ads: ['view', 'create', 'edit'], entitlements: ['view'], reports: ['view', 'export'],
    finance: ['view'], repair_jobs: ['view'], spare_parts: ['view'],
    viewPurchasePrice: true, viewMargins: true, viewFinancials: true, viewPayroll: false,
  },
  workshop_manager: {
    dashboard: ['view'], repair_jobs: ALL_ACTIONS, spare_parts: ['view', 'create', 'edit', 'approve', 'export'],
    tools: ['view', 'create', 'edit'], services: ['view', 'create', 'edit', 'approve'],
    leads: ['view', 'create', 'edit', 'approve', 'cancel'], purchases: ['view', 'create', 'edit'],
    wholesale: ['view', 'create'], customers: ['view', 'create', 'edit'], staff: ['view', 'edit'],
    reports: ['view', 'export'],
    viewPurchasePrice: true, viewMargins: false, viewFinancials: false, viewPayroll: false,
  },
  sales_exec: {
    dashboard: ['view'], inventory: ['view'], pos: ['view', 'create'], inquiries: ['view', 'edit'],
    repick: ['view'], acquire: ['view'], customers: ['view', 'create', 'edit'],
    marketplace: ['view'], schemes: ['view'],
    viewPurchasePrice: false, viewMargins: false, viewFinancials: false, viewPayroll: false,
  },
  cashier: {
    dashboard: ['view'], pos: ['view', 'create', 'edit', 'export'], customers: ['view', 'create', 'edit'],
    finance: ['view', 'create'], inventory: ['view'], repair_jobs: ['view'],
    viewPurchasePrice: false, viewMargins: false, viewFinancials: false, viewPayroll: false,
  },
  inventory_mgr: {
    dashboard: ['view'], inventory: ALL_ACTIONS, spare_parts: ALL_ACTIONS,
    purchases: ['view', 'create', 'edit', 'export'], wholesale: ['view', 'create'],
    repick: ['view', 'create', 'edit'], marketplace: ['view', 'edit'], reports: ['view', 'export'],
    viewPurchasePrice: true, viewMargins: false, viewFinancials: false, viewPayroll: false,
  },
  procurement_mgr: {
    dashboard: ['view'], wholesale: ALL_ACTIONS, purchases: ALL_ACTIONS,
    spare_parts: ['view', 'create', 'edit'], inventory: ['view'], acquire: ['view', 'create', 'edit'],
    reports: ['view', 'export'],
    viewPurchasePrice: true, viewMargins: false, viewFinancials: false, viewPayroll: false,
  },
  wholesale_exec: {
    dashboard: ['view'], wholesale: ['view', 'create', 'edit'], inventory: ['view'],
    inquiries: ['view', 'edit'], customers: ['view', 'create'],
    viewPurchasePrice: false, viewMargins: false, viewFinancials: false, viewPayroll: false,
  },
  technician: {
    dashboard: ['view'], repair_jobs: ['view', 'edit'], spare_parts: ['view'],
    tools: ['view'], leads: ['view'],
    viewPurchasePrice: false, viewMargins: false, viewFinancials: false, viewPayroll: false,
  },
  senior_tech: {
    dashboard: ['view'], repair_jobs: ['view', 'create', 'edit', 'approve'],
    spare_parts: ['view', 'create', 'edit'], tools: ['view', 'create', 'edit'],
    services: ['view', 'edit'], leads: ['view', 'edit', 'approve'], customers: ['view'],
    viewPurchasePrice: false, viewMargins: false, viewFinancials: false, viewPayroll: false,
  },
  receptionist: {
    dashboard: ['view'], repair_jobs: ['view', 'create', 'edit'], leads: ['view', 'create', 'edit'],
    inquiries: ['view', 'edit'], customers: ['view', 'create', 'edit'], services: ['view'], pos: ['view'],
    viewPurchasePrice: false, viewMargins: false, viewFinancials: false, viewPayroll: false,
  },
  accountant: {
    dashboard: ['view'], finance: ALL_ACTIONS, purchases: ['view', 'export'],
    pos: ['view', 'export'], repair_jobs: ['view', 'export'], customers: ['view', 'export'],
    staff: ['view', 'export'], schemes: ['view', 'export'], entitlements: ['view'], reports: ['view', 'export'],
    viewPurchasePrice: true, viewMargins: true, viewFinancials: true, viewPayroll: true,
  },
  marketing_mgr: {
    dashboard: ['view'], marketplace: ALL_ACTIONS, services: ['view', 'create', 'edit', 'approve'],
    ads: ALL_ACTIONS, leads: ['view'], inquiries: ['view'], inventory: ['view'], reports: ['view', 'export'],
    viewPurchasePrice: false, viewMargins: false, viewFinancials: false, viewPayroll: false,
  },
  brand_promoter: {
    dashboard: ['view'], inventory: ['view'], schemes: ['view'],
    viewPurchasePrice: false, viewMargins: false, viewFinancials: false, viewPayroll: false,
  },
  custom: {
    dashboard: ['view'], inventory: ['view'], customers: ['view', 'create'],
    repair_jobs: ['view'], spare_parts: ['view'],
    viewPurchasePrice: false, viewMargins: false, viewFinancials: false, viewPayroll: false,
  },
};

// Separate Concept #3: Commercial Entitlements (configurable pilot options — NOT forced subscriptions!)
export const ENTITLEMENT_PLANS = [
  {
    id: 'core_os',
    name: 'Core Business OS',
    priceLabel: '₹0 / month',
    badge: 'Always Included',
    desc: 'Independent daily inventory, POS billing, repair jobs, spare parts, Udhari & operational cashbook — works even with zero marketplace leads.',
    features: ['Unlimited internal stock & IMEI/serials', 'POS billing & A4/thermal receipts', 'Repair lifecycle & warranties', 'Customers & Udhari ledger', 'Operational cashbook & CSV exports'],
  },
  {
    id: 'retail_pack',
    name: 'Marketplace Listing Pack (Pilot)',
    priceLabel: 'Proposed: ₹999 / 10 listings or % fee',
    badge: 'Optional',
    desc: 'Margin-safe listing pack alternative for local phone & electronics shops (matching Cellio Partner Portal pilot pricing).',
    features: ['Publish new & RePick listings', 'Fair shop rotation placement', 'VM-XXXX hold confirmation workflow', 'REQ-XXXX price-on-request quote replies'],
  },
  {
    id: 'repair_plan',
    name: 'Technician Visibility Plan (Pilot)',
    priceLabel: 'Proposed: ₹499–₹599 / month (0% comm.)',
    badge: 'Optional',
    desc: 'Flat predictable monthly plan with zero commission on repair jobs — designed for solo techs & workshops.',
    features: ['Zero commission on repairs', 'Published Cellio service catalogue', 'RPR-XXXX masked-relay repair leads', 'Appointment scheduling'],
  },
  {
    id: 'growth_ads',
    name: 'Hyperlocal Ads & B2B Trade',
    priceLabel: 'Configurable rate TBD (1d–1m)',
    badge: 'Pay-As-Used',
    desc: 'Optional targeted banner slots, festive posters, and future verified B2B wholesale promotion packages.',
    features: ['1-day, 3-day, 1-week, 15-day & 1-month slots', 'Area-targeted local reach (no personal data)', 'Anti-dominance fair rotation'],
  },
];

// Verification / KYB tiers (gates high-risk public marketplace actions independently from plan/role)
export const VERIFICATION_TIERS = {
  unverified: { id: 'unverified', label: 'Unverified Draft', canPublishPublic: false, canBidC2B: false, tone: 'amber' },
  basic_demo: { id: 'basic_demo', label: 'Demo Verified (Prototype)', canPublishPublic: true, canBidC2B: true, tone: 'blue' },
  kyb_verified: { id: 'kyb_verified', label: 'KYB Verified Partner', canPublishPublic: true, canBidC2B: true, tone: 'green' },
};

// Extensible Electronics Product Catalogue Schemas (NOT smartphone-only!)
export const CATEGORY_SCHEMAS = {
  'Smartphone': {
    serialType: 'imei', consumerCat: 'new',
    specFields: ['ram', 'storage', 'color', 'network', 'batteryHealth'],
    specLabels: { ram: 'RAM', storage: 'Storage', color: 'Color', network: 'Network (4G/5G)', batteryHealth: 'Battery Health %' },
  },
  'RePick Smartphone': {
    serialType: 'imei', consumerCat: 'used',
    specFields: ['ram', 'storage', 'color', 'batteryHealth', 'cosmeticGrade'],
    specLabels: { ram: 'RAM', storage: 'Storage', color: 'Color', batteryHealth: 'Battery Health %', cosmeticGrade: 'Cosmetic Grade' },
  },
  'Feature Phone': {
    serialType: 'imei', consumerCat: 'new',
    specFields: ['color', 'simSlots', 'batteryMah'],
    specLabels: { color: 'Color', simSlots: 'SIM Slots', batteryMah: 'Battery (mAh)' },
  },
  'Tablet': {
    serialType: 'serial', consumerCat: 'tablets',
    specFields: ['ram', 'storage', 'screenSize', 'connectivity', 'color'],
    specLabels: { ram: 'RAM', storage: 'Storage', screenSize: 'Screen Size', connectivity: 'Wi-Fi / Cellular', color: 'Color' },
  },
  'Laptop': {
    serialType: 'serial', consumerCat: 'laptops',
    specFields: ['processor', 'ram', 'storage', 'graphics', 'screenSize', 'batteryCondition'],
    specLabels: { processor: 'Processor (CPU)', ram: 'RAM', storage: 'Storage (SSD)', graphics: 'Graphics (GPU)', screenSize: 'Screen Size', batteryCondition: 'Battery Condition' },
  },
  'Desktop Computer': {
    serialType: 'serial', consumerCat: 'laptops',
    specFields: ['processor', 'ram', 'storage', 'graphics', 'os'],
    specLabels: { processor: 'Processor', ram: 'RAM', storage: 'Storage', graphics: 'Graphics', os: 'OS' },
  },
  'Gaming PC': {
    serialType: 'serial', consumerCat: 'laptops',
    specFields: ['processor', 'graphics', 'ram', 'storage', 'psu', 'cooling'],
    specLabels: { processor: 'CPU', graphics: 'GPU', ram: 'RAM', storage: 'NVMe/SSD', psu: 'PSU Wattage', cooling: 'Cooling' },
  },
  'Gaming Console': {
    serialType: 'serial', consumerCat: 'accessories',
    specFields: ['edition', 'storage', 'controllers', 'color'],
    specLabels: { edition: 'Edition (Disc/Digital)', storage: 'Storage', controllers: 'Included Controllers', color: 'Color' },
  },
  'Graphics Card': {
    serialType: 'serial', consumerCat: 'accessories',
    specFields: ['chipset', 'vram', 'brandEdition', 'warranty'],
    specLabels: { chipset: 'Chipset', vram: 'VRAM', brandEdition: 'Board Partner', warranty: 'Warranty' },
  },
  'Processor': {
    serialType: 'serial', consumerCat: 'accessories',
    specFields: ['socket', 'cores', 'clockSpeed', 'coolerIncluded'],
    specLabels: { socket: 'Socket', cores: 'Cores / Threads', clockSpeed: 'Boost Clock', coolerIncluded: 'Cooler Included' },
  },
  'Storage Device': {
    serialType: 'none', consumerCat: 'accessories',
    specFields: ['storageType', 'capacity', 'interface'],
    specLabels: { storageType: 'SSD / HDD / Card', capacity: 'Capacity', interface: 'NVMe / SATA / USB' },
  },
  'Monitor': {
    serialType: 'serial', consumerCat: 'laptops',
    specFields: ['screenSize', 'resolution', 'refreshRate', 'panelType'],
    specLabels: { screenSize: 'Screen Size', resolution: 'Resolution', refreshRate: 'Refresh Rate (Hz)', panelType: 'Panel (IPS/OLED/VA)' },
  },
  'Smartwatch': {
    serialType: 'serial', consumerCat: 'accessories',
    specFields: ['dialSize', 'connectivity', 'color', 'strap'],
    specLabels: { dialSize: 'Dial Size (mm)', connectivity: 'BT / LTE', color: 'Color', strap: 'Strap Type' },
  },
  'Electronics Accessory': {
    serialType: 'none', consumerCat: 'accessories',
    specFields: ['subType', 'wattage', 'compatibility', 'color'],
    specLabels: { subType: 'Type (Charger/Audio/Case/Cable)', wattage: 'Wattage / Rating', compatibility: 'Compatible With', color: 'Color' },
  },
  'Audio': {
    serialType: 'none', consumerCat: 'audio',
    specFields: ['formFactor', 'anc', 'batteryHrs', 'color'],
    specLabels: { formFactor: 'TWS / Neckband / Over-ear', anc: 'ANC Support', batteryHrs: 'Battery (hrs)', color: 'Color' },
  },
  'Repair Equipment': {
    serialType: 'serial', consumerCat: 'repair',
    specFields: ['wattage', 'calibration', 'brand'],
    specLabels: { wattage: 'Power Rating', calibration: 'Calibration Status', brand: 'Manufacturer' },
  },
};

export const PRODUCT_CATEGORIES = Object.keys(CATEGORY_SCHEMAS);

export const INVENTORY_STATES = [
  'Available', 'Reserved', 'Sold', 'Display unit', 'In transit',
  'Damaged', 'Under repair', 'Returned', 'Quarantined',
];

// Explicit Stock State Transition FSM — prevents illegal sell/reserve/transfer conflicts!
export const STOCK_STATE_TRANSITIONS = {
  Available: ['Reserved', 'Display unit', 'In transit', 'Damaged', 'Under repair', 'Quarantined'],
  Reserved: ['Available', 'Quarantined'], // Sold only via POS fulfilling reservation
  Sold: [], // Reversed ONLY via Credit Note / reverseInvoice
  'Display unit': ['Available', 'Damaged', 'Under repair', 'Quarantined'],
  'In transit': ['Available', 'Damaged', 'Quarantined'],
  Damaged: ['Under repair', 'Quarantined'],
  'Under repair': ['Available', 'Damaged', 'Quarantined'],
  Returned: ['Available', 'Damaged', 'Under repair', 'Quarantined'],
  Quarantined: ['Available', 'Damaged'],
};

export const SPARE_PART_CATEGORIES = [
  'Displays', 'Touch panels', 'Batteries', 'Charging ports', 'Charging boards',
  'Cameras', 'Speakers', 'Microphones', 'Back panels', 'Frames', 'Flex cables',
  'Connectors', 'Buttons', 'Motherboards', 'ICs', 'Adhesives', 'Screws', 'Repair consumables',
];

export const PART_QUALITY_CATEGORIES = [
  'Genuine manufacturer part (documented)',
  'Compatible replacement',
  'Refurbished part',
  'Salvaged part',
];

export const REPAIR_WORKFLOW_STAGES = [
  'Received', 'Diagnosis', 'Estimate Created', 'Awaiting Customer Approval',
  'Approved', 'Awaiting Parts', 'Under Repair', 'Quality Check',
  'Ready for Pickup', 'Delivered',
];

export const REPAIR_EXCEPTION_STATES = [
  'On Hold', 'Rejected Estimate', 'Cancelled', 'Unrepairable',
  'Outsourced', 'Warranty Return', 'Reopened',
];

export const DEFAULT_DIAGNOSIS_CHECKS = [
  'Display', 'Touch', 'Battery', 'Charging', 'Front camera', 'Rear camera',
  'Speaker', 'Microphone', 'Buttons', 'Wi-Fi', 'Bluetooth', 'Mobile network',
  'SIM', 'Face recognition', 'Fingerprint sensor', 'Water damage',
  'Motherboard issues', 'Physical condition',
];

// Matches consumer prototype (local-electronics-prototype) RePick cosmetic grades exactly
export const REPICK_GRADES = [
  { id: 'Pristine', label: 'Pristine', desc: 'Zero/hardly any visible marks at arm’s length.' },
  { id: 'Excellent', label: 'Excellent', desc: 'Very light signs of careful use up close.' },
  { id: 'Everyday', label: 'Everyday', desc: 'Noticeable everyday wear or minor frame marks.' },
];

export const SERVICE_CATEGORIES = [
  'Screen replacement', 'Battery replacement', 'Charging repair', 'Speaker repair',
  'Camera repair', 'Software troubleshooting', 'Diagnostics', 'Motherboard repair',
  'Water damage assessment', 'Back panel replacement', 'Tablet repair', 'Laptop repair',
];

// Exact match to consumer ads-engine.js AREAS
export const CELLIO_AREAS = [
  { id: 'all', label: 'All Areas' },
  { id: 'gunjan', label: 'Gunjan' },
  { id: 'chala', label: 'Chala' },
  { id: 'gidc', label: 'GIDC' },
  { id: 'vapi', label: 'Vapi (Full City)' },
  { id: 'daman', label: 'Daman' },
  { id: 'silvassa', label: 'Silvassa' },
  { id: 'valsad', label: 'Valsad' },
];

// Exact match to consumer ads-engine.js CATEGORIES
export const CELLIO_AD_CATEGORIES = [
  { id: 'all', label: 'All Categories' },
  { id: 'new', label: 'New Phones' },
  { id: 'used', label: 'RePick' },
  { id: 'sell', label: 'Sell & Upgrade' },
  { id: 'accessories', label: 'Accessories' },
  { id: 'audio', label: 'Audio' },
  { id: 'laptops', label: 'Laptops' },
  { id: 'tablets', label: 'Tablets' },
  { id: 'repair', label: 'Repair' },
];

// Exact match to consumer ads-engine.js placement IDs
export const AD_PLACEMENTS = [
  { id: 'hero', placementId: 'HOME-HERO-01', label: 'Homepage Banner', slot: '2:1 desktop / 16:9 mobile' },
  { id: 'cat', placementId: 'CAT-HEADER-01', label: 'Category Header Banner', slot: 'Category Top Banner' },
  { id: 'mid', placementId: 'HOME-MID-01', label: 'Festive & Mid-Feed Poster', slot: 'Between Organic Sections (3:1)' },
  { id: 'card', placementId: 'SEARCH-CTX-01', label: 'Sponsored Product / Service Card', slot: 'Search & In-Feed Contextual' },
  { id: 'local', placementId: 'LOCAL-AREA-01', label: 'Local Area Promotion', slot: 'Gunjan / Chala / GIDC / Daman / Silvassa' },
  { id: 'festive', placementId: 'FESTIVE-PKG-01', label: 'Festive Campaign Package', slot: 'Multi-Slot Seasonal Bundle' },
];

export const CATEGORY_PLACEMENT_IDS = {
  all: 'CAT-HEADER-01',
  new: 'CAT-NEW-01',
  used: 'CAT-REPICK-01',
  sell: 'CAT-SELL-01',
  accessories: 'CAT-ACC-01',
  audio: 'CAT-AUDIO-01',
  laptops: 'CAT-LAPTOP-01',
  tablets: 'CAT-TABLET-01',
  repair: 'CAT-REPAIR-01',
};

export const EXPENSE_CATEGORIES = [
  'Shop Rent', 'Electricity & Utilities', 'Staff Salary', 'Spare Parts Purchase',
  'Cellio Advertising', 'Packaging & Consumables', 'Logistics & Transport',
  'Outsourced Repair Fee', 'Tea & Refreshments', 'Maintenance', 'Software / Internet', 'Other',
];

export const PAYMENT_MODES = ['Cash', 'UPI', 'Card', 'EMI', 'Bank Transfer', 'Credit'];

// Single source of truth for Tax Rules (no duplicate TAX_RULES_DEFAULT drift!)
export const TAX_RULES_DEFAULT = [
  { id: 'gst18', label: 'GST 18% (Standard Electronics / Repair)', rate: 18, enabled: true },
  { id: 'gst12', label: 'GST 12% (Selected Accessories)', rate: 12, enabled: true },
  { id: 'gst28', label: 'GST 28% (Specified Items)', rate: 28, enabled: false },
  { id: 'exempt', label: 'Exempt / Unregistered (0%)', rate: 0, enabled: true },
];

// Anti-bypass contact leak detector (mirrors consumer prototype rule!)
// Allows pure 15-digit IMEIs while blocking phones, emails, WhatsApp/Telegram handles.
export function hasContactLeak(text) {
  const s = String(text || '').trim();
  if (!s) return false;
  if (/^\d{15}$/.test(s)) return false; // pure IMEI allowed
  if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(s)) return true;
  if (/\b(whatsapp|wa\.me|call me|contact me|telegram|insta id|dm me|reach me)\b/i.test(s)) return true;
  if (/(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/.test(s)) return true;
  const digits = s.replace(/\D/g, '');
  if (digits.length >= 8 && digits.length !== 15) return true;
  return false;
}

export const ADS_STORAGE_KEY = 'cellio_ad_campaigns_v1';
export const CONSUMER_DEMO_STORAGE_KEY = 'vapi_market_demo_v1';
export const BUSINESS_STORAGE_KEY = 'cellio_business_state_v2';
export const ONBOARDING_DRAFT_KEY = 'cellio_onboarding_draft_v1';
