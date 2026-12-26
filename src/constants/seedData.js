// Rich realistic demo dataset for Cellio Business (Vapi / Silvassa / Daman / Valsad)
// Clearly labeled prototype/demo records — no real customer PII or real brand incentive programs.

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

export function createSeedState(preset = 'both') {
  const isSolo = preset === 'solo_repair';
  const mode = isSolo ? 'repair' : preset;

  const businessProfile =
    mode === 'retail'
      ? {
          name: 'Mahavir Mobile Gallery (Demo)',
          ownerName: 'Rajesh Patel',
          phone: '+91 98250 00101',
          email: 'demo.retail@cellio-business.local',
          address: 'Shop 12, Gunjan Chokdi, Vapi, Gujarat 396195',
          serviceArea: 'Gunjan, Chala, GIDC, Vapi',
          hours: '10:00 AM – 9:30 PM',
          gstStatus: 'Registered (Demo GSTIN: 24DEMO0001A1Z5)',
          categories: ['Smartphones', 'Accessories', 'Audio', 'Laptops', 'RePick Phones'],
          repairSpecializations: [],
          employeeCount: 6,
          branchCount: 2,
          mode: 'retail',
          size: 'multi_branch',
          onboardingMethod: 'fresh',
          verified: true,
          technicianAvailability: 'Available',
          taxEnabled: true,
          defaultTaxRate: 18,
          invoicePrefix: 'INV',
          repairPrefix: 'JOB',
          lowStockDefault: 3,
        }
      : isSolo
      ? {
          name: 'Karan Mobile Fix — Doorstep & Lab (Demo)',
          ownerName: 'Karan Solanki',
          phone: '+91 98250 00202',
          email: 'demo.solo@cellio-business.local',
          address: 'Near Chala Circle, Vapi, Gujarat 396191',
          serviceArea: 'Chala, Gunjan, Silvassa Road',
          hours: '10:30 AM – 8:30 PM',
          gstStatus: 'Not Registered (Unregistered)',
          categories: ['Spare Parts'],
          repairSpecializations: ['Screen Replacement', 'Battery Replacement', 'Charging Port', 'Diagnostics'],
          employeeCount: 1,
          branchCount: 1,
          mode: 'repair',
          size: 'solo',
          onboardingMethod: 'leads_only',
          verified: true,
          technicianAvailability: 'Available',
          taxEnabled: false,
          defaultTaxRate: 0,
          invoicePrefix: 'RINV',
          repairPrefix: 'REP',
          lowStockDefault: 2,
        }
      : mode === 'repair'
      ? {
          name: 'Apex Chip-Level Repair Lab (Demo)',
          ownerName: 'Vikram Desai',
          phone: '+91 98250 00303',
          email: 'demo.repair@cellio-business.local',
          address: '1st Floor, Royal Plaza, Daman Road, Vapi 396191',
          serviceArea: 'Vapi, Daman, Silvassa, Valsad',
          hours: '10:00 AM – 8:30 PM',
          gstStatus: 'Registered (Demo GSTIN: 24DEMO0003C1Z2)',
          categories: ['Spare Parts', 'Consumables'],
          repairSpecializations: ['Displays', 'Motherboard Repair', 'Water Damage', 'Laptop Repair', 'Charging'],
          employeeCount: 4,
          branchCount: 2,
          mode: 'repair',
          size: 'workshop',
          onboardingMethod: 'fresh',
          verified: true,
          technicianAvailability: 'Available',
          taxEnabled: true,
          defaultTaxRate: 18,
          invoicePrefix: 'RINV',
          repairPrefix: 'JOB',
          lowStockDefault: 3,
        }
      : {
          name: 'CellPoint Mobile & Repair Hub (Demo)',
          ownerName: 'Amit Mehta',
          phone: '+91 98250 00404',
          email: 'demo.both@cellio-business.local',
          address: 'Main Market, Gunjan Road, Vapi, Gujarat 396195',
          serviceArea: 'Gunjan, Chala, GIDC, Daman, Silvassa',
          hours: '9:30 AM – 9:30 PM',
          gstStatus: 'Registered (Demo GSTIN: 24DEMO0004D1Z9)',
          categories: ['Smartphones', 'RePick Phones', 'Laptops', 'Tablets', 'Accessories', 'Audio'],
          repairSpecializations: ['Screen Replacement', 'Battery', 'Charging', 'Motherboard', 'Water Damage'],
          employeeCount: 7,
          branchCount: 2,
          mode: 'both',
          size: 'multi_branch',
          onboardingMethod: 'fresh',
          verified: true,
          technicianAvailability: 'Available',
          taxEnabled: true,
          defaultTaxRate: 18,
          invoicePrefix: 'INV',
          repairPrefix: 'JOB',
          lowStockDefault: 3,
        };

  const branches = isSolo
    ? [{ id: 'b1', name: 'Main Workbench — Chala', city: 'Vapi', type: 'Workshop', address: 'Chala Circle, Vapi' }]
    : [
        { id: 'b1', name: 'Gunjan Main Branch', city: 'Vapi', type: 'Retail + Repair', address: 'Gunjan Chokdi, Vapi 396195' },
        { id: 'b2', name: 'Chala Express Branch', city: 'Vapi', type: 'Retail + Service Desk', address: 'Chala Main Road, Vapi 396191' },
      ];

  const enabledModules = isSolo
    ? ['repair_jobs', 'spare_parts', 'tools', 'services', 'leads', 'purchases', 'customers', 'finance', 'ads', 'reports']
    : mode === 'retail'
    ? ['inventory', 'pos', 'purchases', 'repick', 'customers', 'staff', 'finance', 'schemes', 'marketplace', 'ads', 'reports']
    : mode === 'repair'
    ? ['repair_jobs', 'spare_parts', 'tools', 'services', 'leads', 'purchases', 'customers', 'staff', 'finance', 'ads', 'reports']
    : ['inventory', 'pos', 'purchases', 'repick', 'repair_jobs', 'spare_parts', 'tools', 'services', 'leads', 'customers', 'staff', 'finance', 'schemes', 'marketplace', 'ads', 'reports'];

  const suppliers = [
    { id: 'sup1', name: 'Shree Sai Telecom Distributors', type: 'Mobile Distributor', phone: '+91 98251 11220', city: 'Surat', gst: '24SUP001', balance: 148000, creditDays: 15, lastPurchase: daysAgo(4) },
    { id: 'sup2', name: 'Prime Mobile Accessories Co.', type: 'Accessories Supplier', phone: '+91 98251 33440', city: 'Vapi', gst: '24SUP002', balance: 24500, creditDays: 21, lastPurchase: daysAgo(7) },
    { id: 'sup3', name: 'Apex Spare Components', type: 'Spare Parts Supplier', phone: '+91 98251 55660', city: 'Ahmedabad', gst: '24SUP003', balance: 36800, creditDays: 10, lastPurchase: daysAgo(2) },
    { id: 'sup4', name: 'MicroBoard Lab Surat (Partner)', type: 'Service Partner', phone: '+91 98251 77880', city: 'Surat', gst: '24SUP004', balance: 4500, creditDays: 7, lastPurchase: daysAgo(5) },
  ];

  // 3-level retail inventory: Model → Variant → Individual IMEI units (or Qty for non-serialized)
  const products = [
    {
      id: 'p1', brand: 'Apple', model: 'iPhone 16', category: 'New Phone', serialized: true, taxRate: 18,
      hsn: '8517', reorderLevel: 2, supplierId: 'sup1', warranty: '1 Year Brand Warranty',
      img: 'https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-16.jpg',
      variants: [
        {
          id: 'v1a', label: '128GB · Black', ram: '8GB', storage: '128GB', color: 'Black', sku: 'APL-IP16-128-BLK',
          barcode: '890100100161', mrp: 79900, purchasePrice: 68500, sellingPrice: 74900,
          published: true, publicPrice: 74900, publicQty: 2,
          units: [
            { id: 'u1', imei1: '358910000161001', imei2: '358910000161002', serial: 'F2LIP16A01', status: 'Available', branchId: 'b1', location: 'Safe Shelf A1', condition: 'Sealed New', purchaseDate: daysAgo(12), purchaseInvoice: 'PUR-1001', cost: 68500 },
            { id: 'u2', imei1: '358910000161003', imei2: '358910000161004', serial: 'F2LIP16A02', status: 'Available', branchId: 'b2', location: 'Counter Glass B1', condition: 'Sealed New', purchaseDate: daysAgo(6), purchaseInvoice: 'PUR-1004', cost: 68500 },
            { id: 'u3', imei1: '358910000161005', imei2: '358910000161006', serial: 'F2LIP16A03', status: 'Reserved', branchId: 'b1', location: 'Hold Box 1', condition: 'Sealed New', purchaseDate: daysAgo(12), purchaseInvoice: 'PUR-1001', cost: 68500, reservedFor: 'RES-201' },
          ],
        },
        {
          id: 'v1b', label: '256GB · Ultramarine', ram: '8GB', storage: '256GB', color: 'Ultramarine', sku: 'APL-IP16-256-ULT',
          barcode: '890100100162', mrp: 89900, purchasePrice: 77200, sellingPrice: 83900,
          published: true, publicPrice: 83900, publicQty: 1,
          units: [
            { id: 'u4', imei1: '358910000162001', imei2: '358910000162002', serial: 'F2LIP16B01', status: 'Available', branchId: 'b1', location: 'Safe Shelf A2', condition: 'Sealed New', purchaseDate: daysAgo(18), purchaseInvoice: 'PUR-1001', cost: 77200 },
          ],
        },
      ],
    },
    {
      id: 'p2', brand: 'Samsung', model: 'Galaxy S25', category: 'New Phone', serialized: true, taxRate: 18,
      hsn: '8517', reorderLevel: 2, supplierId: 'sup1', warranty: '1 Year Brand Warranty',
      img: 'https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-s25-sm-s931.jpg',
      variants: [
        {
          id: 'v2a', label: '256GB · Silver Shadow', ram: '12GB', storage: '256GB', color: 'Silver Shadow', sku: 'SAM-S25-256-SLV',
          barcode: '890100200251', mrp: 80999, purchasePrice: 67800, sellingPrice: 75999,
          published: true, publicPrice: 75999, publicQty: 2,
          units: [
            { id: 'u5', imei1: '354420000251001', imei2: '354420000251002', serial: 'R5CS25A01', status: 'Available', branchId: 'b1', location: 'Display Cabinet 1', condition: 'Sealed New', purchaseDate: daysAgo(10), purchaseInvoice: 'PUR-1002', cost: 67800 },
            { id: 'u6', imei1: '354420000251003', imei2: '354420000251004', serial: 'R5CS25A02', status: 'Display unit', branchId: 'b1', location: 'Live Demo Table', condition: 'Open Display', purchaseDate: daysAgo(45), purchaseInvoice: 'PUR-0988', cost: 66000 },
          ],
        },
      ],
    },
    {
      id: 'p3', brand: 'OnePlus', model: '13R', category: 'New Phone', serialized: true, taxRate: 18,
      hsn: '8517', reorderLevel: 3, supplierId: 'sup1', warranty: '1 Year Brand Warranty',
      img: 'https://fdn2.gsmarena.com/vv/bigpic/oneplus-13r.jpg',
      variants: [
        {
          id: 'v3a', label: '12/256GB · Nebula Noir', ram: '12GB', storage: '256GB', color: 'Nebula Noir', sku: 'OP-13R-256-BLK',
          barcode: '890100300131', mrp: 42999, purchasePrice: 36900, sellingPrice: 40999,
          published: true, publicPrice: 40999, publicQty: 2,
          units: [
            { id: 'u7', imei1: '864210000131001', imei2: '864210000131002', serial: 'OP13RA01', status: 'Available', branchId: 'b1', location: 'Shelf B2', condition: 'Sealed New', purchaseDate: daysAgo(9), purchaseInvoice: 'PUR-1003', cost: 36900 },
            { id: 'u8', imei1: '864210000131003', imei2: '864210000131004', serial: 'OP13RA02', status: 'Available', branchId: 'b2', location: 'Shelf C1', condition: 'Sealed New', purchaseDate: daysAgo(72), purchaseInvoice: 'PUR-0940', cost: 36900 },
          ],
        },
      ],
    },
    {
      id: 'p4', brand: 'Redmi', model: 'Note 14 5G', category: 'New Phone', serialized: true, taxRate: 18,
      hsn: '8517', reorderLevel: 4, supplierId: 'sup1', warranty: '1 Year Brand Warranty',
      img: 'https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-14-5g.jpg',
      variants: [
        {
          id: 'v4a', label: '8/128GB · Mystique White', ram: '8GB', storage: '128GB', color: 'Mystique White', sku: 'RED-N14-128-WHT',
          barcode: '890100400141', mrp: 19999, purchasePrice: 16400, sellingPrice: 18499,
          published: true, publicPrice: 18499, publicQty: 1,
          units: [
            { id: 'u9', imei1: '867710000141001', imei2: '867710000141002', serial: 'RMN14A01', status: 'Available', branchId: 'b1', location: 'Rack C4', condition: 'Sealed New', purchaseDate: daysAgo(21), purchaseInvoice: 'PUR-1003', cost: 16400 },
          ],
        },
      ],
    },
    {
      id: 'p5', brand: 'Vivo', model: 'V50 5G', category: 'New Phone', serialized: true, taxRate: 18,
      hsn: '8517', reorderLevel: 2, supplierId: 'sup1', warranty: '1 Year Brand Warranty',
      img: 'https://fdn2.gsmarena.com/vv/bigpic/vivo-v50.jpg',
      variants: [
        {
          id: 'v5a', label: '8/256GB · Rose Red', ram: '8GB', storage: '256GB', color: 'Rose Red', sku: 'VIV-V50-256-RED',
          barcode: '890100500501', mrp: 36999, purchasePrice: 31200, sellingPrice: 34999,
          published: false, publicPrice: 34999, publicQty: 0,
          units: [
            { id: 'u10', imei1: '869910000501001', imei2: '869910000501002', serial: 'VV50A01', status: 'Available', branchId: 'b2', location: 'Shelf A3', condition: 'Sealed New', purchaseDate: daysAgo(88), purchaseInvoice: 'PUR-0912', cost: 31200 },
          ],
        },
      ],
    },
    {
      id: 'p6', brand: 'Nokia', model: '105 Classic', category: 'Feature Phone', serialized: true, taxRate: 18,
      hsn: '8517', reorderLevel: 3, supplierId: 'sup1', warranty: '1 Year Brand Warranty',
      variants: [
        {
          id: 'v6a', label: 'Single SIM · Charcoal', ram: '4MB', storage: '4MB', color: 'Charcoal', sku: 'NOK-105-CHR',
          barcode: '890100600105', mrp: 1299, purchasePrice: 920, sellingPrice: 1149,
          published: false, publicPrice: 1149, publicQty: 0,
          units: [
            { id: 'u11', imei1: '352200000105001', imei2: '', serial: 'NK105A1', status: 'Available', branchId: 'b1', location: 'Drawer D2', condition: 'Sealed New', purchaseDate: daysAgo(30), purchaseInvoice: 'PUR-0995', cost: 920 },
            { id: 'u12', imei1: '352200000105002', imei2: '', serial: 'NK105A2', status: 'Available', branchId: 'b1', location: 'Drawer D2', condition: 'Sealed New', purchaseDate: daysAgo(30), purchaseInvoice: 'PUR-0995', cost: 920 },
          ],
        },
      ],
    },
    // Non-serialized quantity-based items
    {
      id: 'p7', brand: 'Apple', model: '20W USB-C Power Adapter', category: 'Charger', serialized: false, taxRate: 18,
      hsn: '8504', reorderLevel: 8, supplierId: 'sup2', warranty: '1 Year Brand Warranty',
      variants: [
        {
          id: 'v7a', label: 'Standard White · Box Pack', ram: '-', storage: '-', color: 'White', sku: 'ACC-APL-20W',
          barcode: '890200100020', mrp: 1900, purchasePrice: 1320, sellingPrice: 1699,
          published: true, publicPrice: 1699, publicQty: 6, qtyByBranch: { b1: 4, b2: 2 }, lastPurchaseDate: daysAgo(14),
          units: [],
        },
      ],
    },
    {
      id: 'p8', brand: 'OnePlus', model: 'Nord Buds 3 Pro', category: 'Audio', serialized: false, taxRate: 18,
      hsn: '8518', reorderLevel: 5, supplierId: 'sup2', warranty: '1 Year Brand Warranty',
      variants: [
        {
          id: 'v8a', label: 'Starry Black', ram: '-', storage: '-', color: 'Black', sku: 'AUD-OP-NB3P',
          barcode: '890200200033', mrp: 3299, purchasePrice: 2350, sellingPrice: 2999,
          published: true, publicPrice: 2999, publicQty: 3, qtyByBranch: { b1: 2, b2: 1 }, lastPurchaseDate: daysAgo(19),
          units: [],
        },
      ],
    },
    {
      id: 'p9', brand: 'Cellio Select', model: 'Edge-to-Edge Tempered Glass', category: 'Accessory', serialized: false, taxRate: 12,
      hsn: '7007', reorderLevel: 20, supplierId: 'sup2', warranty: 'Counter check only',
      variants: [
        {
          id: 'v9a', label: 'Universal 6.1–6.7" Pack', ram: '-', storage: '-', color: 'Clear', sku: 'ACC-TG-UNI',
          barcode: '890200300099', mrp: 399, purchasePrice: 55, sellingPrice: 199,
          published: false, publicPrice: 199, publicQty: 0, qtyByBranch: { b1: 42, b2: 18 }, lastPurchaseDate: daysAgo(8),
          units: [],
        },
      ],
    },
  ];

  // Dedicated Repair Spare Parts Inventory
  const spareParts = [
    {
      id: 'sp1', name: 'iPhone 13 Soft OLED Display Assembly', category: 'Displays',
      compatible: ['Apple iPhone 13'], sku: 'PRT-IP13-OLED', supplierId: 'sup3',
      qty: 3, reservedQty: 1, reorderLevel: 2, purchaseCost: 4200, installPrice: 6800,
      quality: 'Compatible replacement', warranty: '90 days touch/display (no crack/liquid)',
      batch: 'BAT-2026-12A', location: 'Bin R1-A', branchId: 'b1',
    },
    {
      id: 'sp2', name: 'Samsung A54 Original-Grade Service Pack Screen', category: 'Displays',
      compatible: ['Samsung Galaxy A54 5G'], sku: 'PRT-A54-SPK', supplierId: 'sup3',
      qty: 1, reservedQty: 0, reorderLevel: 2, purchaseCost: 5400, installPrice: 7900,
      quality: 'Genuine manufacturer part (documented)', warranty: '180 days service pack warranty',
      batch: 'BAT-2026-11C', location: 'Bin R1-B', branchId: 'b1',
    },
    {
      id: 'sp3', name: 'Redmi Note 12 / 12 Pro 5000mAh Battery', category: 'Batteries',
      compatible: ['Redmi Note 12', 'Redmi Note 12 5G'], sku: 'PRT-RN12-BAT', supplierId: 'sup3',
      qty: 6, reservedQty: 0, reorderLevel: 3, purchaseCost: 580, installPrice: 1299,
      quality: 'Compatible replacement', warranty: '90 days backup/swelling warranty',
      batch: 'BAT-2026-12B', location: 'Bin B2-C', branchId: 'b1',
    },
    {
      id: 'sp4', name: 'OnePlus Nord CE 3 Type-C Charging Board', category: 'Charging boards',
      compatible: ['OnePlus Nord CE 3', 'Nord CE 3 Lite'], sku: 'PRT-OPCE3-CHG', supplierId: 'sup3',
      qty: 2, reservedQty: 1, reorderLevel: 3, purchaseCost: 340, installPrice: 950,
      quality: 'Compatible replacement', warranty: '30 days charging test warranty',
      batch: 'BAT-2026-10D', location: 'Bin C1-A', branchId: 'b1',
    },
    {
      id: 'sp5', name: 'iPhone 14 Rear Glass Back Panel (Midnight)', category: 'Back panels',
      compatible: ['Apple iPhone 14'], sku: 'PRT-IP14-BKP', supplierId: 'sup3',
      qty: 4, reservedQty: 0, reorderLevel: 2, purchaseCost: 950, installPrice: 2499,
      quality: 'Compatible replacement', warranty: 'No breakage warranty post handover',
      batch: 'BAT-2026-12E', location: 'Bin P3-A', branchId: 'b2',
    },
    {
      id: 'sp6', name: 'B-7000 Frame Adhesive Tube (110ml)', category: 'Adhesives',
      compatible: ['Universal Smartphones'], sku: 'CON-B7000', supplierId: 'sup3',
      qty: 2, reservedQty: 0, reorderLevel: 4, purchaseCost: 110, installPrice: 180,
      quality: 'Compatible replacement', warranty: 'N/A',
      batch: 'BAT-2026-12F', location: 'Bench Shelf 2', branchId: 'b1',
    },
    {
      id: 'sp7', name: 'iPhone 11 Tested Pulled Speaker Module', category: 'Speakers',
      compatible: ['Apple iPhone 11'], sku: 'PRT-IP11-SPK', supplierId: 'sup3',
      qty: 3, reservedQty: 0, reorderLevel: 1, purchaseCost: 260, installPrice: 850,
      quality: 'Salvaged part', warranty: '30 days testing warranty',
      batch: 'SAL-2026-09', location: 'Bin S4-D', branchId: 'b1',
    },
  ];

  // Shared Customers & Udhari
  const customers = [
    { id: 'c1', name: 'Sureshbhai Patel', phone: '98250 12345', area: 'Gunjan, Vapi', type: 'Both', udhari: 8500, dueDate: daysAhead(4), notes: 'Prefers GST invoice & WhatsApp reminders', consent: true, createdAt: daysAgo(90) },
    { id: 'c2', name: 'Meena Shah', phone: '98250 23456', area: 'Chala, Vapi', type: 'Retail', udhari: 0, dueDate: '', notes: 'Regular Apple accessories buyer', consent: true, createdAt: daysAgo(65) },
    { id: 'c3', name: 'Rohan Kulkarni', phone: '98250 34567', area: 'GIDC, Vapi', type: 'Repair', udhari: 2400, dueDate: daysAgo(2), notes: 'Balance pending on laptop hinge/screen repair', consent: true, createdAt: daysAgo(40) },
    { id: 'c4', name: 'Neha Joshi', phone: '98250 45678', area: 'Silvassa Road', type: 'Repair', udhari: 0, dueDate: '', notes: 'Walk-in repair customer', consent: false, createdAt: daysAgo(15) },
    { id: 'c5', name: 'Prakash Yadav', phone: '98250 56789', area: 'Daman', type: 'Retail', udhari: 14000, dueDate: daysAhead(7), notes: 'EMI downpayment balance', consent: true, createdAt: daysAgo(28) },
    { id: 'c6', name: 'Ankit Verma', phone: '98250 67890', area: 'Valsad', type: 'Both', udhari: 0, dueDate: '', notes: 'Corporate bulk buyer', consent: true, createdAt: daysAgo(110) },
  ];

  // Employees
  const employees = isSolo
    ? [
        { id: 'e1', name: 'Karan Solanki', role: 'owner', designation: 'Owner & Lead Technician', department: 'Repair', branchId: 'b1', status: 'Active', joiningDate: daysAgo(400), salary: 0, salesTarget: 0, repairTarget: 45, incentiveEarned: 0, advance: 0, external: false, phone: '+91 98250 00202' },
      ]
    : [
        { id: 'e1', name: 'Amit Mehta', role: 'owner', designation: 'Business Owner', department: 'Admin', branchId: 'b1', status: 'Active', joiningDate: daysAgo(900), salary: 0, salesTarget: 0, repairTarget: 0, incentiveEarned: 0, advance: 0, external: false, phone: '+91 98250 00404' },
        { id: 'e2', name: 'Hitesh Parmar', role: 'store_manager', designation: 'Store Manager', department: 'Retail', branchId: 'b1', status: 'Active', joiningDate: daysAgo(540), salary: 28000, salesTarget: 650000, repairTarget: 0, incentiveEarned: 4200, advance: 3000, external: false, phone: '+91 98252 10002' },
        { id: 'e3', name: 'Pooja Nair', role: 'cashier', designation: 'POS Cashier', department: 'Finance', branchId: 'b1', status: 'Active', joiningDate: daysAgo(290), salary: 16500, salesTarget: 200000, repairTarget: 0, incentiveEarned: 800, advance: 0, external: false, phone: '+91 98252 10003' },
        { id: 'e4', name: 'Rahul Rana', role: 'senior_tech', designation: 'Senior Technician', department: 'Repair', branchId: 'b1', status: 'Active', joiningDate: daysAgo(420), salary: 26000, salesTarget: 0, repairTarget: 60, incentiveEarned: 3600, advance: 2000, external: false, phone: '+91 98252 10004' },
        { id: 'e5', name: 'Deepak Gohil', role: 'technician', designation: 'Repair Technician', department: 'Repair', branchId: 'b2', status: 'Active', joiningDate: daysAgo(180), salary: 18500, salesTarget: 0, repairTarget: 45, incentiveEarned: 1500, advance: 0, external: false, phone: '+91 98252 10005' },
        { id: 'e6', name: 'Komal Patel', role: 'sales_exec', designation: 'Sales Executive', department: 'Retail', branchId: 'b2', status: 'Active', joiningDate: daysAgo(210), salary: 17000, salesTarget: 400000, repairTarget: 0, incentiveEarned: 2100, advance: 1000, external: false, phone: '+91 98252 10006' },
        { id: 'e7', name: 'Nikhil (Vivo Promoter)', role: 'brand_promoter', designation: 'External Brand Promoter', department: 'External', branchId: 'b1', status: 'Active', joiningDate: daysAgo(120), salary: 0, salesTarget: 250000, repairTarget: 0, incentiveEarned: 0, advance: 0, external: true, assignedBrand: 'Vivo', phone: '+91 98252 10007' },
      ];

  // Attendance records
  const attendance = isSolo
    ? []
    : [
        { id: 'att1', empId: 'e2', date: todayStr, status: 'Present', checkIn: '09:32', checkOut: '', overtimeHrs: 0, note: '' },
        { id: 'att2', empId: 'e3', date: todayStr, status: 'Present', checkIn: '09:41', checkOut: '', overtimeHrs: 0, note: 'Late 11 min' },
        { id: 'att3', empId: 'e4', date: todayStr, status: 'Present', checkIn: '10:00', checkOut: '', overtimeHrs: 1, note: 'Handling urgent motherboard' },
        { id: 'att4', empId: 'e5', date: todayStr, status: 'Present', checkIn: '09:55', checkOut: '', overtimeHrs: 0, note: '' },
        { id: 'att5', empId: 'e6', date: todayStr, status: 'Leave', checkIn: '', checkOut: '', overtimeHrs: 0, note: 'Approved casual leave' },
        { id: 'att6', empId: 'e2', date: daysAgo(1), status: 'Present', checkIn: '09:30', checkOut: '21:15', overtimeHrs: 0, note: '' },
        { id: 'att7', empId: 'e3', date: daysAgo(1), status: 'Present', checkIn: '09:35', checkOut: '20:30', overtimeHrs: 0, note: '' },
        { id: 'att8', empId: 'e4', date: daysAgo(1), status: 'Present', checkIn: '10:00', checkOut: '21:30', overtimeHrs: 1.5, note: '' },
      ];

  // Repair Jobs (Full Lifecycle)
  const repairJobs = [
    {
      id: 'JOB-1041', customerId: 'c3', customerName: 'Rohan Kulkarni', customerPhone: '98250 34567',
      brand: 'Apple', model: 'iPhone 13', imei: '356712340001122', source: 'Walk-in',
      issue: 'Cracked screen & intermittent touch after drop', condition: 'Frame dent top-right; back glass intact',
      accessories: 'Phone only (no SIM tray damage)', priority: 'High', status: 'Under Repair',
      assignedTechId: isSolo ? 'e1' : 'e4', branchId: 'b1', createdAt: daysAgo(1), promisedDate: todayStr,
      diagnosis: {
        Display: 'Fail', Touch: 'Fail', Battery: 'Pass', Charging: 'Pass', 'Front camera': 'Pass',
        'Rear camera': 'Pass', Speaker: 'Pass', Microphone: 'Not Tested', Buttons: 'Pass',
        'Wi-Fi': 'Pass', Bluetooth: 'Pass', 'Mobile network': 'Pass', SIM: 'Pass',
        'Face recognition': 'Pass', 'Fingerprint sensor': 'Not Applicable', 'Water damage': 'Pass',
        'Motherboard issues': 'Pass', 'Physical condition': 'Fail',
      },
      qcChecklist: { Display: 'Not Tested', Touch: 'Not Tested', 'Face recognition': 'Not Tested' },
      estimate: {
        version: 1, status: 'Approved', diagnosisFee: 0, labour: 900, discount: 200, taxRate: isSolo ? 0 : 18,
        duration: 'Same day (4 hrs)', warrantyTerms: '90 days on display/touch (excludes crack/liquid)',
        notes: 'Customer approved compatible Soft OLED assembly.',
      },
      allocatedParts: [
        { partId: 'sp1', name: 'iPhone 13 Soft OLED Display Assembly', qty: 1, unitCost: 4200, unitPrice: 6800, consumed: true, billed: false },
      ],
      outsourcedCost: 0, techIncentive: 350, advancePaid: 2000, totalBilled: 0, paidAmount: 2000, invoiced: false,
      notes: 'Display fitted, testing touch sensitivity & True Tone.',
      timeline: [
        { at: daysAgo(1) + ' 11:20', text: 'Device received at Gunjan desk. Intake photos captured.' },
        { at: daysAgo(1) + ' 12:15', text: 'Diagnosis completed — OLED & digitizer cracked.' },
        { at: daysAgo(1) + ' 12:40', text: 'Estimate v1 (₹7,500 before tax) approved by customer.' },
        { at: todayStr + ' 10:15', text: 'Part PRT-IP13-OLED consumed from inventory (1 unit deducted).' },
      ],
    },
    {
      id: 'JOB-1042', customerId: 'c4', customerName: 'Neha Joshi', customerPhone: '98250 45678',
      brand: 'OnePlus', model: 'Nord CE 3', imei: '864412340004455', source: 'Cellio Lead',
      issue: 'Not charging unless cable held at an angle', condition: 'Clean screen, minor back scratches',
      accessories: 'Phone + protective case', priority: 'Normal', status: 'Awaiting Parts',
      assignedTechId: isSolo ? 'e1' : 'e5', branchId: 'b1', createdAt: daysAgo(2), promisedDate: daysAgo(1), // intentionally overdue!
      diagnosis: {
        Display: 'Pass', Touch: 'Pass', Battery: 'Pass', Charging: 'Fail', 'Front camera': 'Pass',
        'Rear camera': 'Pass', Speaker: 'Pass', Microphone: 'Pass', Buttons: 'Pass',
        'Wi-Fi': 'Pass', Bluetooth: 'Pass', 'Mobile network': 'Pass', SIM: 'Pass',
        'Face recognition': 'Not Applicable', 'Fingerprint sensor': 'Pass', 'Water damage': 'Pass',
        'Motherboard issues': 'Not Tested', 'Physical condition': 'Pass',
      },
      qcChecklist: {},
      estimate: {
        version: 1, status: 'Approved', diagnosisFee: 0, labour: 450, discount: 0, taxRate: isSolo ? 0 : 18,
        duration: '1 day', warrantyTerms: '30 days charging port warranty',
        notes: 'Charging sub-board replacement required.',
      },
      allocatedParts: [
        { partId: 'sp4', name: 'OnePlus Nord CE 3 Type-C Charging Board', qty: 1, unitCost: 340, unitPrice: 950, consumed: false, billed: false },
      ],
      outsourcedCost: 0, techIncentive: 150, advancePaid: 500, totalBilled: 0, paidAmount: 500, invoiced: false,
      notes: 'Reserved charging board; awaiting technician bench slot.',
      timeline: [
        { at: daysAgo(2) + ' 16:05', text: 'Converted from Cellio Lead LD-801.' },
        { at: daysAgo(2) + ' 17:30', text: 'Estimate approved. Part reserved.' },
      ],
    },
    {
      id: 'JOB-1043', customerId: 'c1', customerName: 'Sureshbhai Patel', customerPhone: '98250 12345',
      brand: 'Samsung', model: 'Galaxy A54 5G', imei: '354498760003344', source: 'Walk-in',
      issue: 'Green line on OLED display, no drop', condition: 'Pristine body',
      accessories: 'Phone only', priority: 'Normal', status: 'Awaiting Customer Approval',
      assignedTechId: isSolo ? 'e1' : 'e4', branchId: 'b1', createdAt: todayStr, promisedDate: daysAhead(2),
      diagnosis: {
        Display: 'Fail', Touch: 'Pass', Battery: 'Pass', Charging: 'Pass', 'Water damage': 'Pass',
      },
      qcChecklist: {},
      estimate: {
        version: 1, status: 'Pending', diagnosisFee: 200, labour: 800, discount: 0, taxRate: isSolo ? 0 : 18,
        duration: '1–2 days', warrantyTerms: '180 days documented service pack warranty',
        notes: 'Quoted documented service pack OLED replacement.',
      },
      allocatedParts: [],
      outsourcedCost: 0, techIncentive: 300, advancePaid: 0, totalBilled: 0, paidAmount: 0, invoiced: false,
      notes: 'Waiting for customer confirmation on estimate.',
      timeline: [
        { at: todayStr + ' 10:30', text: 'Received at counter.' },
        { at: todayStr + ' 11:10', text: 'Estimate v1 created & shared (demo).' },
      ],
    },
    {
      id: 'JOB-1044', customerId: 'c6', customerName: 'Ankit Verma', customerPhone: '98250 67890',
      brand: 'Redmi', model: 'Note 12', imei: '867788990001199', source: 'Pickup',
      issue: 'Battery drains rapidly, shuts down at 30%', condition: 'Normal everyday wear',
      accessories: 'Phone + box', priority: 'Normal', status: 'Ready for Pickup',
      assignedTechId: isSolo ? 'e1' : 'e5', branchId: 'b2', createdAt: daysAgo(1), promisedDate: todayStr,
      diagnosis: { Display: 'Pass', Touch: 'Pass', Battery: 'Fail', Charging: 'Pass' },
      qcChecklist: { Display: 'Pass', Touch: 'Pass', Battery: 'Pass', Charging: 'Pass' },
      estimate: {
        version: 1, status: 'Approved', diagnosisFee: 0, labour: 400, discount: 100, taxRate: isSolo ? 0 : 18,
        duration: '3 hrs', warrantyTerms: '90 days battery warranty',
        notes: 'Fast battery swap.',
      },
      allocatedParts: [
        { partId: 'sp3', name: 'Redmi Note 12 / 12 Pro 5000mAh Battery', qty: 1, unitCost: 580, unitPrice: 1299, consumed: true, billed: false },
      ],
      outsourcedCost: 0, techIncentive: 150, advancePaid: 0, totalBilled: 0, paidAmount: 0, invoiced: false,
      notes: 'Charged to 95%, passed 1-hour drain check. Ready to hand over.',
      timeline: [
        { at: daysAgo(1) + ' 14:00', text: 'Received via pickup.' },
        { at: todayStr + ' 11:00', text: 'Battery replaced & consumed from stock.' },
        { at: todayStr + ' 13:30', text: 'Quality check passed. Marked Ready for Pickup.' },
      ],
    },
    {
      id: 'JOB-1045', customerId: 'c2', customerName: 'Meena Shah', customerPhone: '98250 23456',
      brand: 'Apple', model: 'iPhone 14', imei: '358911220007788', source: 'Walk-in',
      issue: 'Shattered rear glass back panel', condition: 'Front screen intact, back cracked',
      accessories: 'Phone only', priority: 'Low', status: 'Delivered',
      assignedTechId: isSolo ? 'e1' : 'e4', branchId: 'b1', createdAt: daysAgo(6), promisedDate: daysAgo(4),
      diagnosis: { Display: 'Pass', Touch: 'Pass', Battery: 'Pass', Charging: 'Pass', 'Physical condition': 'Fail' },
      qcChecklist: { Display: 'Pass', Touch: 'Pass', Charging: 'Pass', 'Physical condition': 'Pass' },
      estimate: {
        version: 1, status: 'Approved', diagnosisFee: 0, labour: 1000, discount: 200, taxRate: isSolo ? 0 : 18,
        duration: '1 day', warrantyTerms: '30 days adhesive seal only (excludes physical damage)',
        notes: 'Laser back glass replacement.',
      },
      allocatedParts: [
        { partId: 'sp5', name: 'iPhone 14 Rear Glass Back Panel (Midnight)', qty: 1, unitCost: 950, unitPrice: 2499, consumed: true, billed: true },
      ],
      outsourcedCost: 0, techIncentive: 300, advancePaid: 1000, totalBilled: 3299, paidAmount: 3299, invoiced: true, invoiceId: 'RINV-501',
      notes: 'Delivered cleanly.',
      timeline: [
        { at: daysAgo(6) + ' 12:00', text: 'Received.' },
        { at: daysAgo(4) + ' 18:10', text: 'Completed, billed (RINV-501) and delivered.' },
      ],
    },
    {
      id: 'JOB-1046', customerId: 'c5', customerName: 'Prakash Yadav', customerPhone: '98250 56789',
      brand: 'Samsung', model: 'Galaxy S22', imei: '354400112233445', source: 'Doorstep',
      issue: 'No power after water splash', condition: 'Moisture in SIM tray indicator',
      accessories: 'Phone only', priority: 'High', status: 'Diagnosis',
      assignedTechId: isSolo ? 'e1' : 'e4', branchId: 'b1', createdAt: todayStr, promisedDate: daysAhead(3),
      diagnosis: { 'Water damage': 'Fail', 'Motherboard issues': 'Not Tested' },
      qcChecklist: {},
      estimate: { version: 0, status: 'Pending', diagnosisFee: 300, labour: 0, discount: 0, taxRate: isSolo ? 0 : 18, duration: '2–3 days', warrantyTerms: 'No liquid-damage warranty', notes: '' },
      allocatedParts: [],
      outsourcedCost: 0, techIncentive: 0, advancePaid: 300, totalBilled: 0, paidAmount: 300, invoiced: false,
      notes: 'Opening board for ultrasonic cleaning inspection.',
      timeline: [{ at: todayStr + ' 12:40', text: 'Device collected for water damage assessment.' }],
    },
  ];

  // Repair Warranties
  const warranties = [
    {
      id: 'WRN-301', jobId: 'JOB-1045', invoiceId: 'RINV-501', customerName: 'Meena Shah',
      device: 'Apple iPhone 14', covered: 'Rear glass adhesive seal', parts: 'Back Panel PRT-IP14-BKP',
      startDate: daysAgo(4), durationDays: 30, endDate: daysAhead(26),
      exclusions: 'Physical impact, cracks, liquid ingress', status: 'Active', claimHistory: [],
    },
    {
      id: 'WRN-298', jobId: 'JOB-1029', invoiceId: 'RINV-482', customerName: 'Rohan Kulkarni',
      device: 'OnePlus 11R', covered: 'Display & Touch Assembly', parts: 'Compatible OLED',
      startDate: daysAgo(35), durationDays: 90, endDate: daysAhead(55),
      exclusions: 'Cracks, pressure spots, liquid damage', status: 'Claim Under Review',
      claimHistory: [{ date: daysAgo(1), issue: 'Occasional ghost touch on bottom edge', status: 'Under Review' }],
    },
  ];

  // Workshop Tools & Equipment (separate from saleable spare parts!)
  const tools = [
    { id: 't1', name: 'Quick 861DW Hot Air Rework Station', category: 'Hot Air Station', purchaseDate: daysAgo(420), cost: 16500, assignedTo: isSolo ? 'Karan Solanki' : 'Rahul Rana', condition: 'Good', maintenanceDue: daysAhead(45), calibration: 'Calibrated (350°C verified)', branchId: 'b1' },
    { id: 't2', name: 'JBC-Compatible Micro Soldering Station', category: 'Soldering Station', purchaseDate: daysAgo(310), cost: 9800, assignedTo: isSolo ? 'Karan Solanki' : 'Rahul Rana', condition: 'Good', maintenanceDue: daysAhead(30), calibration: 'Tip replacement due', branchId: 'b1' },
    { id: 't3', name: 'Trinocular Stereo Microscope (7X–45X)', category: 'Microscope', purchaseDate: daysAgo(500), cost: 24500, assignedTo: isSolo ? 'Karan Solanki' : 'Rahul Rana', condition: 'Excellent', maintenanceDue: daysAhead(120), calibration: 'Optics cleaned', branchId: 'b1' },
    { id: 't4', name: 'Fluke-Grade Digital Multimeter', category: 'Multimeter', purchaseDate: daysAgo(620), cost: 4200, assignedTo: isSolo ? 'Karan Solanki' : 'Deepak Gohil', condition: 'Needs Attention', maintenanceDue: daysAgo(5), calibration: 'Annual check overdue', branchId: 'b2' },
    { id: 't5', name: 'DC Regulated Power Supply (30V/5A)', category: 'Power Supply', purchaseDate: daysAgo(270), cost: 6400, assignedTo: isSolo ? 'Karan Solanki' : 'Deepak Gohil', condition: 'Good', maintenanceDue: daysAhead(90), calibration: 'Verified', branchId: 'b2' },
  ];

  // Outsourced Repairs (partner custody tracking — no customer PII exposed!)
  const outsourcedRepairs = [
    {
      id: 'OUT-901', jobId: 'JOB-1039', deviceLabel: 'iPhone 14 Pro (Ref #1039)', partnerId: 'sup4',
      partnerName: 'MicroBoard Lab Surat', handoverDate: daysAgo(3), expectedReturn: daysAhead(1),
      workRequested: 'CPU reballing & PMIC short removal', partnerCharge: 3200, transportCost: 250,
      customerCharge: 5800, status: 'With Partner', returnCondition: 'Pending', paymentStatus: 'Unpaid',
    },
    {
      id: 'OUT-894', jobId: 'JOB-1021', deviceLabel: 'MacBook Air M1 (Ref #1021)', partnerId: 'sup4',
      partnerName: 'MicroBoard Lab Surat', handoverDate: daysAgo(12), expectedReturn: daysAgo(8),
      workRequested: 'USB-C controller IC replacement', partnerCharge: 1900, transportCost: 200,
      customerCharge: 4200, status: 'Returned & Tested', returnCondition: 'Clean, charging 65W verified', paymentStatus: 'Paid',
    },
  ];

  // Service Catalogue (for Cellio Marketplace Service Listings — NO internal costs/margins published!)
  const services = [
    {
      id: 'svc1', name: 'iPhone Screen Replacement (OLED)', category: 'Screen replacement',
      brands: 'Apple', models: 'iPhone 11, 12, 13, 14, 15', startingPrice: 3999,
      duration: '2–4 hours', warranty: '90 days touch/display warranty (terms apply)',
      modes: ['Walk-in', 'Pickup'], area: 'Gunjan, Chala, GIDC, Vapi', hours: '10:00 AM – 8:30 PM',
      description: 'Clean dust-free display assembly replacement with pre- and post-repair checklist.',
      published: true, status: 'Published', enquiries: 14,
    },
    {
      id: 'svc2', name: 'Fast Battery Replacement', category: 'Battery replacement',
      brands: 'Apple, Samsung, OnePlus, Redmi, Vivo', models: 'Most 2019–2025 smartphones', startingPrice: 999,
      duration: '60–90 mins', warranty: '90 days battery warranty',
      modes: ['Walk-in', 'Doorstep'], area: 'Vapi, Silvassa, Daman', hours: '10:00 AM – 8:30 PM',
      description: 'Tested replacement battery with adhesive resealing & charging cycle check.',
      published: true, status: 'Published', enquiries: 19,
    },
    {
      id: 'svc3', name: 'Charging Port & Board Repair', category: 'Charging repair',
      brands: 'All Android & iOS', models: 'USB-C & Lightning models', startingPrice: 599,
      duration: '2–3 hours', warranty: '30 days charging warranty',
      modes: ['Walk-in'], area: 'Gunjan, Chala, Vapi', hours: '10:00 AM – 8:30 PM',
      description: 'Cleaning, port replacement or sub-board swap with ampere draw verification.',
      published: true, status: 'Published', enquiries: 9,
    },
    {
      id: 'svc4', name: 'Water Damage Inspection & Recovery', category: 'Water damage assessment',
      brands: 'All Smartphones', models: 'All models', startingPrice: 399,
      duration: '24–48 hours', warranty: 'Assessment only; no liquid guarantee',
      modes: ['Walk-in', 'Pickup'], area: 'Vapi, Daman, Silvassa', hours: '10:00 AM – 8:30 PM',
      description: 'Board opening, ultrasonic cleaning & honest repairability report before chargeable work.',
      published: false, status: 'Paused', enquiries: 5,
    },
  ];

  // Cellio Repair Leads (Privacy-protected — phone masked until accepted & authorized!)
  const repairLeads = [
    {
      id: 'LD-804', device: 'Apple iPhone 13', issue: 'Battery health at 71%, drains fast',
      approxArea: 'Gunjan, Vapi (~1.4 km)', serviceType: 'Battery replacement',
      preferredAppt: daysAhead(1) + ' 11:30 AM', requestedAt: todayStr + ' 09:40',
      status: 'New', estimatedPrice: '', contactUnlocked: false, maskedPhone: '+91 ••••• ••419',
      customerAlias: 'Cellio User #419', linkedJobId: '', notes: 'Prefers same-day service.',
    },
    {
      id: 'LD-803', device: 'Samsung Galaxy S23', issue: 'Rear glass cracked; camera works',
      approxArea: 'Chala, Vapi (~2.2 km)', serviceType: 'Back panel replacement',
      preferredAppt: daysAhead(1) + ' 04:00 PM', requestedAt: todayStr + ' 08:15',
      status: 'Estimate Sent', estimatedPrice: '₹2,600 – ₹3,200', contactUnlocked: false, maskedPhone: '+91 ••••• ••882',
      customerAlias: 'Cellio User #882', linkedJobId: '', notes: 'Awaiting customer response via Cellio private chat.',
    },
    {
      id: 'LD-802', device: 'Vivo V29 Pro', issue: 'Speaker muffled after rain',
      approxArea: 'GIDC, Vapi (~3.8 km)', serviceType: 'Speaker repair',
      preferredAppt: todayStr + ' 05:30 PM', requestedAt: daysAgo(1),
      status: 'Accepted', estimatedPrice: '₹950 – ₹1,400', contactUnlocked: true, maskedPhone: '+91 98259 ••710',
      customerAlias: 'Harsh P.', linkedJobId: '', notes: 'Appointment scheduled for today 5:30 PM.',
    },
    {
      id: 'LD-801', device: 'OnePlus Nord CE 3', issue: 'Charging port loose',
      approxArea: 'Silvassa Road (~4.1 km)', serviceType: 'Charging repair',
      preferredAppt: daysAgo(2) + ' 03:00 PM', requestedAt: daysAgo(2),
      status: 'Converted to Job', estimatedPrice: '₹1,400', contactUnlocked: true, maskedPhone: '+91 98250 45678',
      customerAlias: 'Neha Joshi', linkedJobId: 'JOB-1042', notes: 'Converted cleanly to JOB-1042.',
    },
  ];

  // RePick & Exchange devices
  const repickDevices = [
    {
      id: 'RP-501', source: 'Customer Exchange', brand: 'Apple', model: 'iPhone 14', storage: '128GB', color: 'Blue',
      imei: '358977660011223', batteryHealth: 88, cosmeticGrade: 'Excellent', functionalStatus: 'All checks passed',
      repairHistory: 'Original display; no prior board work', knownDefects: 'Minor micro-scuff near charging port',
      ownershipDoc: 'Customer bill + signed declaration verified (demo)', purchaseCost: 34500, refurbCost: 600,
      expectedResale: 42900, status: 'Ready for Sale', published: true, photos: 4, hasVideo: true, branchId: 'b1',
      intakeDate: daysAgo(7),
    },
    {
      id: 'RP-502', source: 'Cellio Exchange Request', brand: 'OnePlus', model: '12R', storage: '256GB', color: 'Iron Gray',
      imei: '864455660022334', batteryHealth: 93, cosmeticGrade: 'Pristine', functionalStatus: 'All checks passed',
      repairHistory: 'None reported', knownDefects: 'None visible',
      ownershipDoc: 'Original invoice uploaded (demo)', purchaseCost: 26500, refurbCost: 0,
      expectedResale: 32500, status: 'Ready for Sale', published: true, photos: 5, hasVideo: true, branchId: 'b1',
      intakeDate: daysAgo(4),
    },
    {
      id: 'RP-503', source: 'Direct Buyback', brand: 'Samsung', model: 'Galaxy S23 FE', storage: '128GB', color: 'Mint',
      imei: '354433220044556', batteryHealth: 82, cosmeticGrade: 'Everyday', functionalStatus: 'Battery replacement recommended',
      repairHistory: 'Back glass previously replaced', knownDefects: 'Light scuffs on bezel corners',
      ownershipDoc: 'Declaration signed; invoice missing', purchaseCost: 19000, refurbCost: 1800,
      expectedResale: 25500, status: 'Under Inspection', published: false, photos: 2, hasVideo: false, branchId: 'b2',
      intakeDate: daysAgo(2),
    },
  ];

  // Marketplace Reservations (Retail Holds)
  const reservations = [
    { id: 'RES-201', productId: 'p1', variantId: 'v1a', unitId: 'u3', itemLabel: 'Apple iPhone 16 · 128GB Black', customerAlias: 'Cellio Buyer #201', qty: 1, offeredPrice: 74900, status: 'Confirmed', createdAt: todayStr + ' 10:05', expiresAt: todayStr + ' 18:00', note: 'Hold allocated unit u3 until 6 PM.' },
    { id: 'RES-202', productId: 'p2', variantId: 'v2a', unitId: '', itemLabel: 'Samsung Galaxy S25 · 256GB Silver', customerAlias: 'Cellio Buyer #318', qty: 1, offeredPrice: 74500, status: 'Pending', createdAt: todayStr + ' 11:20', expiresAt: daysAhead(1) + ' 14:00', note: 'Customer offered ₹74,500 counter pickup.' },
  ];

  // Sales Invoices (POS history)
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
      items: [
        { name: 'Apple iPhone 16 · 128GB Black', sku: 'APL-IP16-128-BLK', imei: '358910000161888', qty: 1, unitPrice: 74900, cost: 68500, taxRate: 18 },
      ],
      subtotal: 74900, discount: 900, taxAmount: 0, total: 74000, paidAmount: 60000, udhariAmount: 14000,
      payments: [{ mode: 'EMI', amount: 50000 }, { mode: 'Card', amount: 10000 }, { mode: 'Credit', amount: 14000 }],
      status: 'Completed', grossProfit: 5500,
    },
  ];

  // Purchases
  const purchases = [
    { id: 'PUR-1004', date: daysAgo(6), supplierId: 'sup1', supplierName: 'Shree Sai Telecom Distributors', branchId: 'b2', type: 'Retail Devices', itemsSummary: 'iPhone 16 (128GB Black) × 2', total: 137000, paid: 90000, status: 'Partial', dueDate: daysAhead(9) },
    { id: 'PUR-1003', date: daysAgo(9), supplierId: 'sup1', supplierName: 'Shree Sai Telecom Distributors', branchId: 'b1', type: 'Retail Devices', itemsSummary: 'OnePlus 13R × 2, Redmi Note 14 × 1', total: 90200, paid: 50000, status: 'Partial', dueDate: daysAhead(6) },
    { id: 'PUR-1002', date: daysAgo(2), supplierId: 'sup3', supplierName: 'Apex Spare Components', branchId: 'b1', type: 'Spare Parts', itemsSummary: 'iPhone 13 OLED × 3, RN12 Batteries × 6, Adhesives × 2', total: 16300, paid: 16300, status: 'Paid', dueDate: '' },
    { id: 'PUR-1001', date: daysAgo(14), supplierId: 'sup2', supplierName: 'Prime Mobile Accessories Co.', branchId: 'b1', type: 'Accessories', itemsSummary: 'Apple 20W Adapters × 10, Nord Buds 3 Pro × 6', total: 27300, paid: 2800, status: 'Partial', dueDate: daysAhead(7) },
  ];

  // Operational Finance Ledger
  const financeEntries = [
    { id: 'FIN-901', date: todayStr, type: 'Income', category: 'Retail Sales', mode: 'UPI', amount: 29500, branchId: 'b1', ref: 'INV-2041, INV-2040', note: 'Counter UPI collections' },
    { id: 'FIN-902', date: todayStr, type: 'Income', category: 'Retail Sales', mode: 'Cash', amount: 7200, branchId: 'b1', ref: 'INV-2041', note: 'Counter cash receipt' },
    { id: 'FIN-903', date: todayStr, type: 'Income', category: 'Repair Income', mode: 'UPI', amount: 300, branchId: 'b1', ref: 'JOB-1046', note: 'Water damage inspection advance' },
    { id: 'FIN-904', date: todayStr, type: 'Expense', category: 'Cellio Advertising', mode: 'UPI', amount: 1500, branchId: 'b1', ref: 'CMP-101', note: 'Local promo campaign allocation (demo)' },
    { id: 'FIN-905', date: daysAgo(1), type: 'Expense', category: 'Electricity & Utilities', mode: 'Bank Transfer', amount: 4200, branchId: 'b1', ref: 'UTIL-DEC', note: 'Monthly shop electricity bill' },
    { id: 'FIN-906', date: daysAgo(2), type: 'Income', category: 'Retail Sales', mode: 'EMI', amount: 50000, branchId: 'b2', ref: 'INV-2039', note: 'EMI settlement receivable' },
    { id: 'FIN-907', date: daysAgo(2), type: 'Expense', category: 'Spare Parts Purchase', mode: 'Bank Transfer', amount: 16300, branchId: 'b1', ref: 'PUR-1002', note: 'Apex Spare Components invoice' },
    { id: 'FIN-908', date: daysAgo(4), type: 'Income', category: 'Repair Income', mode: 'Card', amount: 3299, branchId: 'b1', ref: 'RINV-501', note: 'iPhone 14 rear glass replacement' },
    { id: 'FIN-909', date: daysAgo(5), type: 'Expense', category: 'Tea & Refreshments', mode: 'Cash', amount: 380, branchId: 'b1', ref: 'PETTY-12', note: 'Customer & bench refreshments' },
  ];

  // Brand Schemes & Incentives (Merchant-configured rules — not real brand programs!)
  const brandSchemes = [
    { id: 'SCH-01', brand: 'Samsung', title: 'S-Series Monthly Target (Demo Rule)', targetUnits: 12, achievedUnits: 8, slabReward: 18000, eligibleSales: 8, status: 'In Progress', expiryDate: daysAhead(5), claimType: 'Volume Target' },
    { id: 'SCH-02', brand: 'OnePlus', title: '13R Launch Exchange Bonus (Demo)', targetUnits: 5, achievedUnits: 5, slabReward: 7500, eligibleSales: 5, status: 'Claim Pending', expiryDate: daysAhead(14), claimType: 'Exchange Incentive' },
    { id: 'SCH-03', brand: 'Vivo', title: 'V-Series Festive Cashback (Demo)', targetUnits: 8, achievedUnits: 8, slabReward: 12000, eligibleSales: 8, status: 'Approved', expiryDate: daysAhead(20), claimType: 'Model-wise Scheme' },
  ];

  // Stock Movement History (audit trail)
  const stockMovements = [
    { id: 'SM-1', date: todayStr + ' 11:15', item: 'OnePlus 13R · 12/256GB', sku: 'OP-13R-256-BLK', qty: -1, reason: 'Sold via INV-2041', branchId: 'b1' },
    { id: 'SM-2', date: todayStr + ' 10:15', item: 'iPhone 13 Soft OLED Display', sku: 'PRT-IP13-OLED', qty: -1, reason: 'Consumed on JOB-1041', branchId: 'b1' },
    { id: 'SM-3', date: todayStr + ' 10:05', item: 'iPhone 16 · 128GB Black', sku: 'APL-IP16-128-BLK', qty: 0, reason: 'Reserved u3 for RES-201', branchId: 'b1' },
    { id: 'SM-4', date: daysAgo(2) + ' 15:40', item: 'iPhone 13 Soft OLED Display', sku: 'PRT-IP13-OLED', qty: +3, reason: 'Received via PUR-1002', branchId: 'b1' },
  ];

  // Cellio Ads campaigns (mirrors `cellio_ad_campaigns_v1` schema in customer prototype)
  const adsCampaigns = [
    {
      id: 'CMP-B01', placementId: 'HOME-HERO-01', shop: businessProfile.name, type: 'New Phone Launch',
      placement: 'hero', area: 'gunjan', category: 'new', title: 'iPhone 16 & S25 — Inspect Live in Vapi',
      sub: 'Reserve locally before paying. Transparent pricing & exchange evaluation at counter.',
      cta: 'Explore New Phones', targetTab: 'new', theme: 'royal',
      startDate: daysAgo(3), endDate: daysAhead(11), budget: 4500, spend: 1350, impressions: 4280, clicks: 196,
      status: 'Active', audience: 'retail',
      history: [{ at: daysAgo(3), text: 'Submitted & approved (demo)' }],
    },
    {
      id: 'CMP-B02', placementId: 'LOCAL-AREA-01', shop: businessProfile.name, type: 'Screen Replacement Campaign',
      placement: 'local', area: 'chala', category: 'repair', title: 'Same-Day iPhone & Android Screen Repair',
      sub: 'Transparent diagnosis before repair. 90-day screen warranty terms at counter.',
      cta: 'Book Repair Check', targetTab: 'repair', theme: 'amber',
      startDate: daysAgo(2), endDate: daysAhead(12), budget: 2000, spend: 420, impressions: 1840, clicks: 94,
      status: 'Active', audience: 'repair',
      history: [{ at: daysAgo(2), text: 'Campaign activated (demo)' }],
    },
    {
      id: 'CMP-B03', placementId: 'SEARCH-CTX-01', shop: businessProfile.name, type: 'RePick Promotion',
      placement: 'card', area: 'vapi', category: 'used', title: 'Pristine OnePlus 12R & iPhone 14 RePick',
      sub: 'Battery health & functional check shared transparently before purchase.',
      cta: 'View RePick Units', targetTab: 'used', theme: 'soft-blue',
      startDate: todayStr, endDate: daysAhead(7), budget: 1800, spend: 0, impressions: 0, clicks: 0,
      status: 'Draft', audience: 'retail',
      history: [{ at: todayStr, text: 'Draft created' }],
    },
  ];

  // Notifications
  const notifications = [
    { id: 'n1', title: 'Repair job overdue: JOB-1042', desc: 'OnePlus Nord CE 3 charging repair passed promised date.', time: '10m ago', read: false, route: 'repair_jobs', tone: 'error' },
    { id: 'n2', title: 'New Cellio Repair Lead: LD-804', desc: 'iPhone 13 battery replacement near Gunjan (~1.4 km).', time: '25m ago', read: false, route: 'leads', tone: 'info' },
    { id: 'n3', title: 'Low stock alert: Samsung A54 OLED', desc: 'Only 1 unit left (reorder level: 2).', time: '1h ago', read: false, route: 'spare_parts', tone: 'warning' },
    { id: 'n4', title: 'Pending Marketplace Offer: RES-202', desc: 'Galaxy S25 offer ₹74,500 awaiting reply.', time: '2h ago', read: true, route: 'marketplace', tone: 'info' },
  ];

  // Audit Log
  const auditLog = [
    { id: 'al1', at: todayStr + ' 11:15', actor: 'Amit Mehta (owner)', action: 'Created invoice INV-2041 (₹40,700)' },
    { id: 'al2', at: todayStr + ' 10:15', actor: 'Rahul Rana (senior_tech)', action: 'Consumed 1 × PRT-IP13-OLED on JOB-1041' },
    { id: 'al3', at: todayStr + ' 10:05', actor: 'System (Marketplace Sync)', action: 'Allocated u3 for reservation RES-201' },
  ];

  return {
    version: 1,
    authenticated: true,
    onboarded: true,
    businessProfile,
    enabledModules,
    branches,
    activeBranchId: 'all',
    dateFilter: 'month',
    language: 'en',
    activeRole: 'owner',
    isOffline: false,
    syncQueueCount: 0,
    lastSyncedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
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
    invoices,
    purchases,
    financeEntries,
    brandSchemes,
    stockMovements,
    adsCampaigns,
    notifications,
    auditLog,
    diagnosisTemplates: [
      'Display', 'Touch', 'Battery', 'Charging', 'Front camera', 'Rear camera',
      'Speaker', 'Microphone', 'Buttons', 'Wi-Fi', 'Bluetooth', 'Mobile network',
      'SIM', 'Face recognition', 'Fingerprint sensor', 'Water damage',
      'Motherboard issues', 'Physical condition',
    ],
    taxRules: [
      { id: 'gst18', label: 'GST 18% (Standard Electronics / Repair)', rate: 18, enabled: true },
      { id: 'gst12', label: 'GST 12% (Selected Accessories)', rate: 12, enabled: true },
      { id: 'gst28', label: 'GST 28% (Specified Items)', rate: 28, enabled: false },
      { id: 'exempt', label: 'Exempt / Unregistered (0%)', rate: 0, enabled: true },
    ],
    cashOpeningBalance: 18500,
    cashClosedToday: false,
    rolePermissions: null, // uses defaults unless customized
  };
}
