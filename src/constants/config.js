// Core configuration for Cellio Business — Modes, Sizes, Roles, RBAC Matrix & Domain Enums

export const BUSINESS_MODES = {
  retail: {
    id: 'retail',
    label: 'Mobile & Electronics Shop',
    shortLabel: 'Retail Shop',
    description: 'Sell smartphones, laptops, tablets, accessories, RePick & exchange devices.',
    defaultModules: ['inventory', 'pos', 'purchases', 'repick', 'customers', 'staff', 'finance', 'schemes', 'marketplace', 'ads', 'reports'],
  },
  repair: {
    id: 'repair',
    label: 'Repair & Technician',
    shortLabel: 'Repair Workshop',
    description: 'Diagnose, estimate, repair devices, manage spare parts, warranties & leads.',
    defaultModules: ['repair_jobs', 'spare_parts', 'tools', 'services', 'leads', 'purchases', 'customers', 'staff', 'finance', 'ads', 'reports'],
  },
  both: {
    id: 'both',
    label: 'Retail + Repair',
    shortLabel: 'Combined Business',
    description: 'Unified retail showroom and repair workshop sharing customers, finance & team.',
    defaultModules: ['inventory', 'pos', 'purchases', 'repick', 'repair_jobs', 'spare_parts', 'tools', 'services', 'leads', 'customers', 'staff', 'finance', 'schemes', 'marketplace', 'ads', 'reports'],
  },
};

export const BUSINESS_SIZES = [
  { id: 'solo', label: 'Individual / Self-employed', desc: 'Independent technician or solo seller (hides payroll & attendance by default)' },
  { id: 'small_shop', label: 'Small shop', desc: '1 counter, owner + 1–3 helpers' },
  { id: 'workshop', label: 'Repair workshop', desc: 'Dedicated workbench team with parts inventory' },
  { id: 'multi_staff', label: 'Multiple employees', desc: '5+ staff across sales, billing & repair roles' },
  { id: 'multi_branch', label: 'Multiple branches', desc: '2+ showrooms or workshops with stock transfers' },
];

export const ALL_MODULES = [
  { id: 'inventory', label: 'Product Inventory & IMEI', group: 'retail' },
  { id: 'pos', label: 'POS & Counter Billing', group: 'retail' },
  { id: 'repick', label: 'RePick & Exchange', group: 'retail' },
  { id: 'schemes', label: 'Brand Schemes & Incentives', group: 'retail' },
  { id: 'marketplace', label: 'Marketplace Listing Center', group: 'retail' },
  { id: 'repair_jobs', label: 'Repair Jobs, Diagnosis & Warranty', group: 'repair' },
  { id: 'spare_parts', label: 'Spare Parts Inventory', group: 'repair' },
  { id: 'tools', label: 'Workshop Tools & Outsourced Repairs', group: 'repair' },
  { id: 'services', label: 'Service Catalogue', group: 'repair' },
  { id: 'leads', label: 'Cellio Repair Leads & Appointments', group: 'repair' },
  { id: 'purchases', label: 'Purchases & Suppliers', group: 'shared' },
  { id: 'customers', label: 'Customers & Udhari', group: 'shared' },
  { id: 'staff', label: 'Staff, Attendance & Payroll', group: 'shared' },
  { id: 'finance', label: 'Finance & Cashbook', group: 'shared' },
  { id: 'ads', label: 'Cellio Ads', group: 'growth' },
  { id: 'reports', label: 'Reports & Analytics', group: 'admin' },
];

export const ONBOARDING_METHODS = [
  { id: 'fresh', label: 'Start fresh', desc: 'Clean setup with guided sample structure' },
  { id: 'import', label: 'Import Excel or CSV data', desc: 'Upload existing stock, parts, or customer sheets' },
  { id: 'marketplace_only', label: 'Marketplace-only mode', desc: 'List products on Cellio without full billing first' },
  { id: 'leads_only', label: 'Repair-leads-only mode', desc: 'Receive & respond to Cellio repair enquiries immediately' },
  { id: 'migrate', label: 'Migrate from another system', desc: 'Guided mapping from Tally, Vyapar, or spreadsheets' },
];

// Separate concept from Business Type: User Role governs authorized actions & data access
export const ROLES = [
  { id: 'owner', label: 'Business Owner', scope: 'All authorized business information' },
  { id: 'store_manager', label: 'Store Manager', scope: 'Retail operations, stock, staff & reports' },
  { id: 'workshop_manager', label: 'Workshop Manager', scope: 'Repair jobs, parts, technicians & leads' },
  { id: 'sales_exec', label: 'Sales Executive', scope: 'POS sales, stock lookup & assigned customers' },
  { id: 'cashier', label: 'Cashier', scope: 'Billing, receipts & authorized payments' },
  { id: 'inventory_mgr', label: 'Inventory Manager', scope: 'Stock, IMEI, spare parts & purchases' },
  { id: 'technician', label: 'Technician', scope: 'Assigned repair jobs, diagnosis & needed parts' },
  { id: 'senior_tech', label: 'Senior Technician', scope: 'All repair jobs, estimates, QC & spare parts' },
  { id: 'receptionist', label: 'Receptionist', scope: 'Device intake, appointments, customers & leads' },
  { id: 'accountant', label: 'Accountant', scope: 'Finance, cashbook, GST summary & exports' },
  { id: 'marketing_mgr', label: 'Marketing Manager', scope: 'Listings, services & Cellio Ads' },
  { id: 'brand_promoter', label: 'Brand Promoter', scope: 'Assigned brand stock & schemes only (external)' },
  { id: 'custom', label: 'Custom Employee Role', scope: 'Configurable per business policy' },
];

// Actions: view, create, edit, approve, cancel, export, admin
const ALL_ACTIONS = ['view', 'create', 'edit', 'approve', 'cancel', 'export', 'admin'];

export const DEFAULT_PERMISSION_MATRIX = {
  owner: {
    '*': ALL_ACTIONS,
    viewPurchasePrice: true,
    viewMargins: true,
    viewFinancials: true,
    viewPayroll: true,
  },
  store_manager: {
    dashboard: ['view'], inventory: ['view', 'create', 'edit', 'approve', 'export'],
    pos: ['view', 'create', 'edit', 'cancel', 'export'], purchases: ['view', 'create', 'edit', 'approve'],
    repick: ['view', 'create', 'edit', 'approve'], customers: ['view', 'create', 'edit', 'export'],
    staff: ['view', 'create', 'edit', 'approve'], schemes: ['view', 'create', 'edit'],
    marketplace: ['view', 'create', 'edit', 'approve'], ads: ['view', 'create', 'edit'],
    reports: ['view', 'export'], finance: ['view'], repair_jobs: ['view'], spare_parts: ['view'],
    viewPurchasePrice: true, viewMargins: true, viewFinancials: true, viewPayroll: false,
  },
  workshop_manager: {
    dashboard: ['view'], repair_jobs: ALL_ACTIONS, spare_parts: ['view', 'create', 'edit', 'approve', 'export'],
    tools: ['view', 'create', 'edit'], services: ['view', 'create', 'edit', 'approve'],
    leads: ['view', 'create', 'edit', 'approve', 'cancel'], purchases: ['view', 'create', 'edit'],
    customers: ['view', 'create', 'edit'], staff: ['view', 'edit'], reports: ['view', 'export'],
    viewPurchasePrice: true, viewMargins: false, viewFinancials: false, viewPayroll: false,
  },
  sales_exec: {
    dashboard: ['view'], inventory: ['view'], pos: ['view', 'create'],
    repick: ['view', 'create'], customers: ['view', 'create', 'edit'],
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
    purchases: ['view', 'create', 'edit', 'export'], repick: ['view', 'create', 'edit'],
    marketplace: ['view', 'edit'], reports: ['view', 'export'],
    viewPurchasePrice: true, viewMargins: false, viewFinancials: false, viewPayroll: false,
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
    customers: ['view', 'create', 'edit'], services: ['view'], pos: ['view'],
    viewPurchasePrice: false, viewMargins: false, viewFinancials: false, viewPayroll: false,
  },
  accountant: {
    dashboard: ['view'], finance: ALL_ACTIONS, purchases: ['view', 'export'],
    pos: ['view', 'export'], repair_jobs: ['view', 'export'], customers: ['view', 'export'],
    staff: ['view', 'export'], schemes: ['view', 'export'], reports: ['view', 'export'],
    viewPurchasePrice: true, viewMargins: true, viewFinancials: true, viewPayroll: true,
  },
  marketing_mgr: {
    dashboard: ['view'], marketplace: ALL_ACTIONS, services: ['view', 'create', 'edit', 'approve'],
    ads: ALL_ACTIONS, leads: ['view'], inventory: ['view'], reports: ['view', 'export'],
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

export const INVENTORY_STATES = [
  'Available', 'Reserved', 'Sold', 'Display unit', 'In transit',
  'Damaged', 'Under repair', 'Returned', 'Quarantined',
];

export const PRODUCT_CATEGORIES = [
  'New Phone', 'RePick Phone', 'Feature Phone', 'Laptop', 'Tablet',
  'Accessory', 'Smartwatch', 'Audio', 'Charger', 'Spare Part',
];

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

export const REPICK_GRADES = [
  { id: 'Pristine', label: 'Pristine', desc: 'Zero visible scratches on screen/body; looks near-new cosmetically.' },
  { id: 'Excellent', label: 'Excellent', desc: 'Minor micro-marks visible only at close range; clean frame & glass.' },
  { id: 'Everyday', label: 'Everyday', desc: 'Visible normal wear or light scuffs; honest everyday-use look.' },
];

export const SERVICE_CATEGORIES = [
  'Screen replacement', 'Battery replacement', 'Charging repair', 'Speaker repair',
  'Camera repair', 'Software troubleshooting', 'Diagnostics', 'Motherboard repair',
  'Water damage assessment', 'Back panel replacement', 'Tablet repair', 'Laptop repair',
];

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

export const AD_PLACEMENTS = [
  { id: 'hero', placementId: 'HOME-HERO-01', label: 'Homepage Banner', slot: '2:1 desktop / 16:9 mobile', audience: 'both' },
  { id: 'cat', placementId: 'CAT-HEADER-01', label: 'Category Header Banner', slot: 'Category Top Banner', audience: 'both' },
  { id: 'mid', placementId: 'HOME-MID-01', label: 'Festive & Mid-Feed Poster', slot: 'Between Organic Sections (3:1)', audience: 'both' },
  { id: 'card', placementId: 'SEARCH-CTX-01', label: 'Sponsored Product / Service Card', slot: 'Search & In-Feed Contextual', audience: 'both' },
  { id: 'local', placementId: 'LOCAL-AREA-01', label: 'Local Area Promotion', slot: 'Gunjan / Chala / GIDC / Daman / Silvassa', audience: 'both' },
  { id: 'festive', placementId: 'FESTIVE-PKG-01', label: 'Festive Campaign Package', slot: 'Multi-Slot Seasonal Bundle', audience: 'both' },
];

export const EXPENSE_CATEGORIES = [
  'Shop Rent', 'Electricity & Utilities', 'Staff Salary', 'Spare Parts Purchase',
  'Cellio Advertising', 'Packaging & Consumables', 'Logistics & Transport',
  'Outsourced Repair Fee', 'Tea & Refreshments', 'Maintenance', 'Software / Internet', 'Other',
];

export const PAYMENT_MODES = ['Cash', 'UPI', 'Card', 'EMI', 'Bank Transfer', 'Credit'];

export const TAX_RULES_DEFAULT = [
  { id: 'tax_gst18', label: 'GST 18% (Standard Electronics/Repair)', rate: 18, enabled: true },
  { id: 'tax_gst12', label: 'GST 12% (Selected Accessories)', rate: 12, enabled: true },
  { id: 'tax_gst28', label: 'GST 28% (Luxury / Specified Items)', rate: 28, enabled: false },
  { id: 'tax_exempt', label: 'Exempt / Composition (0%)', rate: 0, enabled: true },
];

export const ADS_STORAGE_KEY = 'cellio_ad_campaigns_v1';
export const BUSINESS_STORAGE_KEY = 'cellio_business_state_v1';
