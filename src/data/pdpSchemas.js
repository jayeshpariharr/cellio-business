// Cellio — Universal New Device & RePick Product Detail Page (PDP) Schemas
// Covers all 12 electronic device categories with dynamic specs, highlights,
// battery rules, hygiene caveats, RePick inspection checklists, and PII-safe Device Passport.

export const DEVICE_CONDITIONS = {
  factory_sealed: { id: 'factory_sealed', label: 'Brand New — Factory Sealed', short: 'Factory Sealed', tone: 'green', isNew: true },
  open_box: { id: 'open_box', label: 'Brand New — Open Box', short: 'Open Box', tone: 'blue', isNew: true },
  display_unit: { id: 'display_unit', label: 'Display Unit (Store Demo)', short: 'Display Unit', tone: 'amber', isNew: false },
  repick: { id: 'repick', label: 'RePick — Previously Owned', short: 'RePick', tone: 'amber', isNew: false },
  refurbished_doc: { id: 'refurbished_doc', label: 'Refurbished (Documented)', short: 'Refurbished', tone: 'slate', isNew: false },
};

export const INSPECTION_STATES = ['Passed', 'Failed', 'Partially Working', 'Not Tested', 'Not Applicable'];

export const PART_ORIGIN_TYPES = [
  'Original manufacturer part (verified)',
  'Compatible replacement part',
  'Refurbished component',
  'Unknown component origin',
];

export const REPAIR_HISTORY_MODES = [
  'No documented repairs',
  'Documented repair history',
  'Repair history unknown',
];

export const DEVICE_CATEGORIES = [
  {
    id: 'smartphone', label: 'Smartphones', hasBattery: true, waterCaveat: true, hygieneNote: false,
    mediaAngles: ['Front View', 'Back View', 'Left Side', 'Right Side', 'Top Edge', 'Bottom / Port', 'Corners', 'Screen On', 'Screen Off', 'Defect Close-Up', 'Working Video'],
    highlights: ['Processor', 'Display', 'Camera', 'RAM & Storage', 'Battery', 'Charging'],
    specGroups: {
      General: ['Brand & Model', 'Model Number', 'Launch Date', 'Operating System', 'Software Support'],
      Performance: ['Processor', 'GPU', 'RAM', 'Internal Storage', 'Storage Technology', 'Expandable Storage'],
      Display: ['Display Size', 'Display Technology', 'Resolution', 'Refresh Rate', 'Brightness', 'Screen Protection'],
      Cameras: ['Rear Camera Configuration', 'Front Camera', 'Video Recording', 'Optical Stabilization'],
      Battery: ['Battery Capacity', 'Wired Charging', 'Wireless Charging', 'Reverse Charging', 'Charging Connector'],
      Connectivity: ['4G / 5G Support', 'Network Bands', 'SIM & eSIM', 'Wi-Fi', 'Bluetooth', 'NFC', 'GPS'],
      Design: ['Fingerprint Sensor', 'Face Unlock', 'Speakers', 'Microphones', 'Water / Dust Resistance', 'Dimensions', 'Weight', 'Build Materials'],
    },
    repickChecks: [
      'Battery health', 'Battery cycle count', 'Display & touch', 'Dead pixels', 'Display burn-in',
      'Screen scratches', 'Front camera', 'Rear cameras', 'Flash', 'Face ID / face unlock',
      'Fingerprint sensor', 'Speakers', 'Microphones', 'Vibration motor', 'Buttons',
      'SIM detection', 'Mobile network', 'Wi-Fi', 'Bluetooth', 'NFC',
      'Charging port', 'Wireless charging', 'Proximity sensor', 'Ambient light sensor',
      'Physical frame condition', 'Water damage observations', 'Repair history check',
      'Replacement parts check', 'Activation Lock / FRP status', 'MDM status', 'Ownership evidence',
    ],
  },
  {
    id: 'feature_phone', label: 'Feature Phones', hasBattery: true, waterCaveat: false, hygieneNote: false,
    mediaAngles: ['Front View', 'Back View', 'Keypad', 'Charging Port', 'Screen On', 'Working Video'],
    highlights: ['Network', 'Battery', 'Display', 'SIM Slots', 'Torch / Radio', 'Charging'],
    specGroups: {
      General: ['Brand & Model', 'Model Number', 'Form Factor'],
      Display: ['Display Size', 'Resolution'],
      Battery: ['Battery Capacity', 'Charging Connector', 'Removable Battery'],
      Connectivity: ['2G / 4G Support', 'SIM Slots', 'Bluetooth', 'FM Radio'],
      Design: ['Dimensions', 'Weight', 'Torch / SOS'],
    },
    repickChecks: [
      'Keypad buttons', 'Display clarity', 'Battery swelling check', 'Charging port',
      'Speaker & earpiece', 'Microphone', 'SIM slot detection', 'Mobile network',
      'Body condition', 'Ownership evidence',
    ],
  },
  {
    id: 'laptop', label: 'Laptops', hasBattery: true, waterCaveat: false, hygieneNote: false,
    mediaAngles: ['Display Open', 'Keyboard & Trackpad', 'Lid / Top', 'Bottom / Vents', 'Left Ports', 'Right Ports', 'Hinge Close-Up', 'Defect Close-Up', 'Charger & Cable', 'Working Video'],
    highlights: ['Processor (CPU)', 'Graphics (GPU)', 'RAM', 'SSD Storage', 'Display', 'Battery'],
    specGroups: {
      General: ['Brand', 'Model', 'Product Series', 'Operating System', 'Warranty'],
      Performance: ['Processor Manufacturer', 'Processor Model', 'Generation', 'CPU Cores & Threads', 'Integrated GPU', 'Dedicated GPU', 'Graphics Memory', 'RAM Capacity', 'RAM Type', 'RAM Speed', 'RAM Upgradeability', 'Max Supported RAM'],
      Storage: ['SSD Capacity', 'Storage Type', 'Additional Storage Slots'],
      Display: ['Display Size', 'Resolution', 'Panel Technology', 'Refresh Rate', 'Brightness', 'Colour Gamut', 'Touchscreen'],
      Battery: ['Battery Capacity', 'Rated Battery Runtime', 'Charger Wattage'],
      Ports: ['USB-A Ports', 'USB-C Ports', 'Thunderbolt', 'HDMI', 'DisplayPort', 'Ethernet', 'Audio Port', 'SD Card Reader'],
      Peripherals: ['Webcam', 'Microphone', 'Speakers', 'Keyboard', 'Backlit Keyboard', 'Wi-Fi', 'Bluetooth', 'Dimensions', 'Weight'],
    },
    repickChecks: [
      'Battery cycle count', 'Battery health', 'Design & full charge capacity', 'SSD / HDD health',
      'Storage errors', 'RAM functionality', 'CPU functionality', 'GPU functionality',
      'Temperature measurements', 'Cooling fan condition', 'Heating observations', 'Display condition',
      'Dead pixels', 'Backlight condition', 'Keyboard', 'Trackpad', 'Hinge condition', 'Body damage',
      'Webcam', 'Microphone', 'Speakers', 'USB ports', 'HDMI / display output', 'Wi-Fi',
      'Bluetooth', 'Charging', 'Charger condition', 'Repair history check',
      'BIOS / firmware lock status', 'Activation / MDM lock', 'OS activation status', 'Ownership evidence',
    ],
  },
  {
    id: 'tablet', label: 'Tablets', hasBattery: true, waterCaveat: false, hygieneNote: false,
    mediaAngles: ['Front View', 'Back View', 'All Edges', 'Screen On', 'Charging Port', 'Stylus / Keyboard (if incl.)', 'Defect Close-Up', 'Working Video'],
    highlights: ['Display', 'Processor', 'RAM & Storage', 'Battery', 'Connectivity', 'Stylus'],
    specGroups: {
      General: ['Brand & Model', 'Operating System', 'Dimensions', 'Weight'],
      Performance: ['Processor', 'GPU', 'RAM', 'Storage', 'Expandable Storage'],
      Display: ['Display Size', 'Display Technology', 'Resolution', 'Refresh Rate'],
      Media: ['Front Camera', 'Rear Camera', 'Speakers', 'Microphones'],
      Battery: ['Battery', 'Charging'],
      Connectivity: ['Wi-Fi', 'Cellular Connectivity', 'SIM / eSIM', 'Bluetooth', 'Stylus Compatibility', 'Keyboard Compatibility'],
    },
    repickChecks: [
      'Display condition', 'Touch response', 'Dead pixels', 'Screen marks', 'Pressure marks',
      'Display bending / deformation', 'Battery health', 'Charging functionality', 'Cameras',
      'Speakers', 'Microphone', 'Stylus functionality', 'Keyboard accessory functionality',
      'Wi-Fi', 'Cellular connectivity', 'Account lock status', 'Repair history check',
    ],
  },
  {
    id: 'smartwatch', label: 'Smartwatches', hasBattery: true, waterCaveat: true, hygieneNote: true,
    mediaAngles: ['Dial Front', 'Sensor Back', 'Crown / Buttons', 'Strap Condition', 'Charger Dock', 'Working Video'],
    highlights: ['Case Size', 'Display', 'Battery Life', 'Sensors', 'Connectivity', 'Water Rating'],
    specGroups: {
      General: ['Brand & Model', 'Case Size', 'Case Material', 'Operating System', 'Smartphone Compatibility'],
      Display: ['Display Technology', 'Display Resolution', 'Always-On Display'],
      Sensors: ['Heart Rate Sensor', 'SpO2 Sensor', 'ECG Support', 'Other Sensors'],
      Battery: ['Battery Capacity', 'Rated Battery Life', 'Charging Method'],
      Connectivity: ['Bluetooth', 'Wi-Fi', 'GPS', 'LTE Connectivity', 'Water Resistance Rating', 'Strap Compatibility'],
    },
    repickChecks: [
      'Display condition', 'Touch response', 'Battery condition', 'Charging',
      'Heart rate sensor', 'GPS functionality', 'Buttons', 'Digital crown',
      'Speaker', 'Microphone', 'Bluetooth pairing', 'Strap condition',
      'Body scratches', 'Account / pairing lock status', 'Repair history check',
    ],
  },
  {
    id: 'earbuds', label: 'Earbuds & Headphones', hasBattery: true, waterCaveat: false, hygieneNote: true,
    mediaAngles: ['Both Earbuds', 'Charging Case Open', 'Case Exterior', 'Charging Contacts', 'Ear Tips', 'Working Video'],
    highlights: ['Driver', 'ANC', 'Battery Life', 'Codecs', 'Bluetooth', 'Water Rating'],
    specGroups: {
      Audio: ['Product Type', 'Driver Size', 'Driver Technology', 'Frequency Response', 'Impedance', 'ANC', 'Transparency Mode', 'Microphone Configuration'],
      Connectivity: ['Bluetooth Version', 'Supported Codecs', 'Multipoint Support', 'Gaming Latency', 'Supported Devices'],
      Battery: ['Earbud Battery Life', 'Case Battery Life', 'Charging Connector', 'Wireless Charging', 'Water / Dust Resistance', 'Warranty'],
    },
    repickChecks: [
      'Left earbud functionality', 'Right earbud functionality', 'Audio balance', 'Sound distortion',
      'Microphone', 'Noise cancellation', 'Transparency mode', 'Touch controls',
      'Bluetooth pairing', 'Earbud battery condition', 'Charging case condition', 'Charging contacts',
      'Charging port', 'Physical damage', 'Cleaning & hygiene status', 'Ear tip condition', 'Included accessories',
    ],
  },
  {
    id: 'gaming_console', label: 'Gaming Consoles', hasBattery: false, waterCaveat: false, hygieneNote: false,
    mediaAngles: ['Console Front', 'Back Ports', 'Controller(s)', 'Disc Slot', 'Cables / Box', 'Boot Screen Video'],
    highlights: ['Storage', 'Output', 'Refresh Rate', 'Disc / Digital', 'Controller', 'Connectivity'],
    specGroups: {
      Performance: ['Generation', 'CPU', 'GPU', 'RAM', 'Storage', 'Storage Expansion'],
      Display: ['Output Resolution', 'Supported Refresh Rates'],
      Media: ['Physical Disc Support', 'Digital Game Support', 'Backward Compatibility'],
      Connectivity: ['Wi-Fi', 'Ethernet', 'Bluetooth', 'USB Ports', 'HDMI', 'Included Controller', 'Included Accessories'],
    },
    repickChecks: [
      'Boot functionality', 'Game loading', 'Disc drive', 'Storage health',
      'Controller drift', 'Controller buttons', 'Controller charging', 'HDMI output',
      'USB ports', 'Wi-Fi / Ethernet', 'Cooling fan noise', 'Overheating check',
      'Account lock / ban status', 'Physical body condition', 'Included cables', 'Repair history check',
    ],
  },
  {
    id: 'camera', label: 'Cameras', hasBattery: true, waterCaveat: false, hygieneNote: false,
    mediaAngles: ['Front / Lens', 'Sensor Area', 'Rear Screen', 'Top Dials', 'Battery & Ports', 'Lens Glass Close-Up'],
    highlights: ['Sensor', 'Resolution', 'Lens Mount', 'Video', 'Autofocus', 'Battery'],
    specGroups: {
      Imaging: ['Sensor Type', 'Resolution (MP)', 'Lens Mount', 'ISO Range', 'Stabilization'],
      Video: ['Video Recording', 'Frame Rates', 'Mic / Audio Input'],
      Body: ['Viewfinder', 'Rear Screen', 'Card Slots', 'Connectivity', 'Battery', 'Weight'],
    },
    repickChecks: [
      'Shutter count (if readable)', 'Sensor cleanliness', 'Lens glass scratches / fungus',
      'Autofocus accuracy', 'Buttons & dials', 'Rear LCD / EVF', 'Card slot(s)',
      'Battery health & charger', 'Ports (HDMI / USB / Mic)', 'Flash / hot shoe',
      'Body wear', 'Ownership evidence',
    ],
  },
  {
    id: 'monitor', label: 'Monitors', hasBattery: false, waterCaveat: false, hygieneNote: false,
    mediaAngles: ['Screen On (White/Color)', 'Screen Off', 'Rear Ports', 'Stand / Mount', 'Defect Close-Up'],
    highlights: ['Size', 'Resolution', 'Refresh Rate', 'Panel', 'Ports', 'Brightness'],
    specGroups: {
      Display: ['Screen Size', 'Resolution', 'Refresh Rate', 'Panel Type', 'Brightness', 'Response Time', 'Colour Gamut'],
      Connectivity: ['HDMI', 'DisplayPort', 'USB-C', 'USB Hub', 'Audio Out'],
      Design: ['Stand Adjustment', 'VESA Mount', 'Power Supply', 'Weight'],
    },
    repickChecks: [
      'Dead / stuck pixels', 'Backlight bleed', 'Color uniformity', 'Panel scratches / dents',
      'Brightness & OSD buttons', 'HDMI / DisplayPort inputs', 'Stand / tilt stability',
      'Power adapter / cable', 'Speakers (if built-in)', 'Physical frame condition',
    ],
  },
  {
    id: 'desktop_pc', label: 'Desktop PCs', hasBattery: false, waterCaveat: false, hygieneNote: false,
    mediaAngles: ['Cabinet Exterior', 'Inside Components', 'Rear I/O Ports', 'Boot / Specs Screen'],
    highlights: ['CPU', 'GPU', 'RAM', 'SSD / Storage', 'Motherboard', 'PSU'],
    specGroups: {
      Performance: ['CPU', 'GPU', 'Motherboard', 'RAM', 'SSD / HDD', 'PSU Wattage', 'Cooling'],
      Connectivity: ['Front Ports', 'Rear I/O', 'Wi-Fi / LAN', 'Operating System'],
      Design: ['Cabinet Form Factor', 'Upgrade Slots', 'Warranty'],
    },
    repickChecks: [
      'Boot & POST check', 'CPU temperature', 'GPU temperature & stress', 'RAM stability',
      'SSD / HDD health', 'Motherboard capacitors / ports', 'PSU fan & noise',
      'USB / Audio / LAN ports', 'Case condition', 'BIOS lock status',
      'OS activation', 'Ownership evidence',
    ],
  },
  {
    id: 'speaker', label: 'Speakers', hasBattery: true, waterCaveat: false, hygieneNote: false,
    mediaAngles: ['Front Grille', 'Side / Controls', 'Ports / Charging', 'Base / Condition'],
    highlights: ['Output Wattage', 'Drivers', 'Connectivity', 'Battery Life', 'Water Rating', 'Charging'],
    specGroups: {
      Audio: ['Output Wattage', 'Drivers', 'Frequency Response', 'Stereo Pairing'],
      Connectivity: ['Bluetooth Version', 'AUX / Optical / USB', 'Microphone / Calls'],
      Power: ['Battery Capacity', 'Battery Life', 'Charging Connector', 'Water Rating', 'Dimensions', 'Weight'],
    },
    repickChecks: [
      'Sound clarity at volume', 'Bass / distortion check', 'Bluetooth pairing',
      'AUX / USB / optical ports', 'Buttons & volume dial', 'Battery backup',
      'Charging port', 'Grille & body damage', 'Microphone (if present)', 'Included cable',
    ],
  },
  {
    id: 'other', label: 'Other Electronics', hasBattery: true, waterCaveat: false, hygieneNote: false,
    mediaAngles: ['Front View', 'Back View', 'Ports / Labels', 'Condition Close-Up'],
    highlights: ['Category', 'Key Spec', 'Power', 'Connectivity', 'Dimensions', 'Warranty'],
    specGroups: {
      General: ['Brand & Model', 'Category', 'Key Specifications', 'Power / Battery', 'Connectivity', 'Dimensions / Weight'],
    },
    repickChecks: [
      'Power on & basic function', 'Display / indicator check', 'Ports & connectors',
      'Battery / charger check', 'Physical condition', 'Known defects', 'Ownership evidence',
    ],
  },
];

export function getCategorySchema(catId) {
  return DEVICE_CATEGORIES.find((c) => c.id === catId) || DEVICE_CATEGORIES[0];
}

// Honest inspection summary — NEVER claims 100% tested when any applicable check is untested!
export function summarizeInspection(checks = {}, templateList = []) {
  const keys = templateList.length ? templateList : Object.keys(checks);
  let applicable = 0;
  let passed = 0;
  let failed = 0;
  let partiallyWorking = 0;
  let notTested = 0;
  let notApplicable = 0;

  keys.forEach((k) => {
    const val = checks[k] || 'Not Tested';
    if (val === 'Not Applicable') {
      notApplicable += 1;
      return;
    }
    applicable += 1;
    if (val === 'Passed') passed += 1;
    else if (val === 'Failed') failed += 1;
    else if (val === 'Partially Working') partiallyWorking += 1;
    else notTested += 1;
  });

  return {
    total: keys.length,
    applicable,
    passed,
    failed,
    partiallyWorking,
    notTested,
    notApplicable,
    isComplete: applicable > 0 && notTested === 0,
    summaryLabel:
      notTested > 0
        ? `${passed}/${applicable} applicable passed · ${notTested} untested`
        : `${passed}/${applicable} applicable passed`,
  };
}

// Strictly strips confidential fields (full IMEI, serial, purchase cost, supplier, previous owner PII)
export function buildPublicDevicePassport(unit = {}) {
  const schema = getCategorySchema(unit.category || 'smartphone');
  const rawImei = String(unit.imei || '');
  const maskedId = rawImei ? `••••${rawImei.slice(-4)}` : 'Masked (available at counter)';
  return {
    unitId: unit.id || 'RP-DRAFT',
    category: schema.label,
    brand: unit.brand || '',
    model: unit.model || '',
    modelNumber: unit.modelNumber || 'Confirm at counter',
    configuration: [unit.ram, unit.storage, unit.color].filter(Boolean).join(' · ') || 'Confirm variant',
    condition: 'RePick — Previously Owned',
    cosmeticGrade: unit.cosmeticGrade || 'Everyday',
    purchaseDate: unit.purchaseDate || 'Not disclosed',
    activationDate: unit.activationDate || 'Not disclosed',
    deviceAge: unit.deviceAge || 'Not disclosed',
    ownershipStatus: unit.ownershipDoc || 'Confirm invoice/declaration at pickup',
    inspectionDate: unit.inspectionDate || 'Not recorded',
    inspectedBy: unit.inspectorName || 'Merchant-reported (not independently certified)',
    inspectionMethod: unit.inspectionMethod || 'Counter physical & functional check',
    hasBattery: schema.hasBattery,
    battery: schema.hasBattery
      ? {
          healthPct: typeof unit.batteryHealth === 'number' && unit.batteryHealth > 0 ? `${unit.batteryHealth}%` : (unit.batteryStatus || 'Not measured'),
          cycles: unit.batteryCycles || 'Not supported / not measured',
          source: unit.batterySource || (unit.batteryHealth ? 'Reported by merchant' : 'Not disclosed'),
          date: unit.batteryMeasuredAt || unit.inspectionDate || 'Not recorded',
          replaced: unit.batteryReplaced || 'Unknown',
        }
      : null,
    repairHistoryMode: unit.repairHistoryMode || (unit.repairHistory ? 'Documented repair history' : 'Repair history unknown'),
    repairItems: Array.isArray(unit.repairItems) ? unit.repairItems : [],
    knownDefects: unit.knownDefects || 'None disclosed yet — inspect live before paying.',
    includedAccessories: unit.includedAccessories || 'Confirm charger, cable & box at pickup.',
    warranty: unit.warranty || 'Confirm seller warranty terms before billing',
    maskedIdentifier: maskedId,
    disclaimer: 'Device Passport is an information record based on documented entries — not an automatic certification. Inspect the actual device before paying.',
  };
}

// Honest sample universal devices for cross-category New & RePick PDP showcase (DEMO DATA)
export const UNIVERSAL_DEMO_DEVICES = [
  {
    id: 'uni-lap-m3', category: 'laptop', isNew: true, condition: 'factory_sealed',
    brand: 'Apple', name: 'MacBook Air 13" M3', modelNumber: 'MRXV3HN/A (Ref)',
    price: 94900, mrp: 114900, verifiedDiscount: true,
    img: 'https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-16.jpg', usePlaceholder: true,
    variants: [
      { id: 'v1', label: '8GB / 256GB · Midnight', price: 94900, mrp: 114900, stock: 3 },
      { id: 'v2', label: '16GB / 256GB · Starlight', price: 109900, mrp: 124900, stock: 2 },
      { id: 'v3', label: '16GB / 512GB · Space Grey', price: 129900, mrp: 144900, stock: 0 },
    ],
    highlights: { 'Processor (CPU)': 'Apple M3 8-Core', 'Graphics (GPU)': '8-Core / 10-Core', RAM: '8GB / 16GB Unified', 'SSD Storage': '256GB / 512GB', Display: '13.6" Liquid Retina', Battery: 'Up to 18 hrs (rated)' },
    specs: {
      General: { Brand: 'Apple', Model: 'MacBook Air 13" M3', 'Operating System': 'macOS', Warranty: '1 Year Manufacturer' },
      Performance: { 'Processor Model': 'Apple M3', 'Integrated GPU': 'Apple GPU', 'RAM Upgradeability': 'Not upgradeable' },
      Ports: { 'USB-C Ports': '2× Thunderbolt / USB 4', 'Audio Port': '3.5mm jack', 'Charging': 'MagSafe 3' },
      Display: { 'Display Size': '13.6"', Resolution: '2560×1664', Touchscreen: 'No' },
    },
    boxContents: ['MacBook Air 13"', '30W / 35W USB-C Power Adapter', 'USB-C to MagSafe 3 Cable (2m)'],
  },
  {
    id: 'uni-ear-pro', category: 'earbuds', isNew: false, condition: 'repick', unitId: 'RP-00214',
    brand: 'Apple', name: 'AirPods Pro (2nd Gen USB-C)', modelNumber: 'MTJV3HN/A (Ref)',
    price: 13900, mrp: 0, cosmeticGrade: 'Excellent',
    batteryHealth: null, batteryStatus: 'Not measured (case & buds tested at counter)',
    hygieneNote: 'Used audio accessory — inspect ear tips, request unused replacement tips before use. No lab sanitization claim made.',
    knownDefects: 'Light pocket scuffs on charging case lid. Original unused M/S/L silicone tips status to confirm at pickup.',
    repairHistoryMode: 'No documented repairs',
    highlights: { Driver: 'Custom Apple Driver', ANC: 'Active Noise Cancellation', 'Battery Life': 'Up to 6 hrs / 30 hrs', Codecs: 'AAC', Bluetooth: 'v5.3', 'Water Rating': 'IP54 (verify)' },
    inspection: {
      'Left earbud functionality': 'Passed', 'Right earbud functionality': 'Passed', 'Audio balance': 'Passed',
      'Sound distortion': 'Passed', 'Microphone': 'Passed', 'Noise cancellation': 'Passed',
      'Transparency mode': 'Passed', 'Touch controls': 'Not Tested', 'Bluetooth pairing': 'Passed',
      'Earbud battery condition': 'Not Tested', 'Charging case condition': 'Passed', 'Charging contacts': 'Passed',
      'Charging port': 'Passed', 'Physical damage': 'Partially Working', 'Cleaning & hygiene status': 'Partially Working',
      'Ear tip condition': 'Not Tested', 'Included accessories': 'Partially Working',
    },
  },
  {
    id: 'uni-mon-lg', category: 'monitor', isNew: false, condition: 'repick', unitId: 'RP-00308',
    brand: 'LG', name: '27" UltraGear QHD 165Hz Monitor', modelNumber: '27GR75Q-B (Ref)',
    price: 14500, mrp: 0, cosmeticGrade: 'Pristine',
    knownDefects: '1 faint micro-scuff on rear stand base. Panel uniform with zero stuck pixels observed at demo check.',
    repairHistoryMode: 'Repair history unknown',
    highlights: { Size: '27 inch', Resolution: '2560×1440 (QHD)', 'Refresh Rate': '165Hz', Panel: 'IPS', Ports: '2× HDMI, 1× DP', Brightness: '300 nits' },
    inspection: {
      'Dead / stuck pixels': 'Passed', 'Backlight bleed': 'Partially Working', 'Color uniformity': 'Passed',
      'Panel scratches / dents': 'Passed', 'Brightness & OSD buttons': 'Passed', 'HDMI / DisplayPort inputs': 'Passed',
      'Stand / tilt stability': 'Passed', 'Power adapter / cable': 'Passed', 'Speakers (if built-in)': 'Not Applicable',
      'Physical frame condition': 'Passed',
    },
  },
  {
    id: 'uni-con-ps5', category: 'gaming_console', isNew: true, condition: 'factory_sealed',
    brand: 'Sony', name: 'PlayStation 5 Slim (Disc Edition)', modelNumber: 'CFI-2008A',
    price: 49990, mrp: 54990, verifiedDiscount: true,
    variants: [
      { id: 'c1', label: '1TB Disc Edition', price: 49990, mrp: 54990, stock: 2 },
      { id: 'c2', label: '1TB Digital Edition', price: 44990, mrp: 49990, stock: 1 },
    ],
    highlights: { Storage: '1TB Custom SSD', Output: 'Up to 4K HDR', 'Refresh Rate': 'Up to 120Hz', 'Disc / Digital': 'Ultra HD Blu-ray / Digital', Controller: '1× DualSense', Connectivity: 'Wi-Fi 6, HDMI 2.1' },
    boxContents: ['PS5 Slim Console', '1× DualSense Wireless Controller', 'HDMI Cable', 'AC Power Cord', 'USB Cable'],
  },
  {
    id: 'uni-cam-a64', category: 'camera', isNew: false, condition: 'repick', unitId: 'RP-00401',
    brand: 'Sony', name: 'Alpha A6400 + 16–50mm Kit Lens', modelNumber: 'ILCE-6400L',
    price: 54500, mrp: 0, cosmeticGrade: 'Excellent',
    batteryHealth: null, batteryStatus: 'Not disclosed (NP-FW50 cell powers on)',
    knownDefects: 'Light brassing on hot-shoe edge. Shutter count not yet read via diagnostic tool.',
    repairHistoryMode: 'Repair history unknown',
    highlights: { Sensor: 'APS-C Exmor CMOS', Resolution: '24.2 MP', 'Lens Mount': 'Sony E-Mount', Video: '4K 30fps', Autofocus: '425-point Eye AF', Battery: 'NP-FW50' },
    inspection: {
      'Shutter count (if readable)': 'Not Tested', 'Sensor cleanliness': 'Passed', 'Lens glass scratches / fungus': 'Passed',
      'Autofocus accuracy': 'Passed', 'Buttons & dials': 'Passed', 'Rear LCD / EVF': 'Passed',
      'Card slot(s)': 'Passed', 'Battery health & charger': 'Partially Working', 'Ports (HDMI / USB / Mic)': 'Passed',
      'Flash / hot shoe': 'Passed', 'Body wear': 'Passed', 'Ownership evidence': 'Passed',
    },
  },
  {
    id: 'uni-watch-9', category: 'smartwatch', isNew: false, condition: 'repick', unitId: 'RP-00509',
    brand: 'Apple', name: 'Apple Watch Series 9 GPS (45mm)', modelNumber: 'MR9A3HN/A (Ref)',
    price: 24900, mrp: 0, cosmeticGrade: 'Excellent',
    batteryHealth: 91, batterySource: 'watchOS Settings screenshot (merchant-reported)', batteryMeasuredAt: '2026-12-26',
    hygieneNote: 'Previously worn strap — clean before wearing or request a fresh strap at counter.',
    waterCaveatNote: 'Water resistance is NOT guaranteed on previously owned smartwatches unless pressure-tested.',
    knownDefects: 'Tiny hairline mark near crown edge; invisible with screen on.',
    repairHistoryMode: 'No documented repairs',
    highlights: { 'Case Size': '45mm Aluminium', Display: 'Always-On OLED', 'Battery Life': 'Up to 18 hrs', Sensors: 'HR, SpO2, Temp', Connectivity: 'BT 5.3, Wi-Fi, GPS', 'Water Rating': 'Not guaranteed on RePick' },
    inspection: {
      'Display condition': 'Passed', 'Touch response': 'Passed', 'Battery condition': 'Passed',
      'Charging': 'Passed', 'Heart rate sensor': 'Passed', 'GPS functionality': 'Not Tested',
      'Buttons': 'Passed', 'Digital crown': 'Passed', 'Speaker': 'Passed', 'Microphone': 'Passed',
      'Bluetooth pairing': 'Passed', 'Strap condition': 'Partially Working', 'Body scratches': 'Partially Working',
      'Account / pairing lock status': 'Passed', 'Repair history check': 'Passed',
    },
  },
  {
    id: 'uni-pc-rig', category: 'desktop_pc', isNew: true, condition: 'factory_sealed',
    brand: 'Custom', name: 'Creator & Gaming Desktop (i5-13400F / RTX 4060)', modelNumber: 'CUSTOM-VAPI-01',
    price: 68500, mrp: 0, verifiedDiscount: false,
    highlights: { CPU: 'Core i5-13400F', GPU: 'RTX 4060 8GB', RAM: '16GB DDR5', 'SSD / Storage': '1TB NVMe Gen4', Motherboard: 'B760M Wi-Fi', PSU: '650W 80+ Bronze' },
    boxContents: ['Assembled Desktop Tower', 'Power Cable', 'Wi-Fi Antennas', 'Individual component boxes & GST bills'],
  },
  {
    id: 'uni-spk-jbl', category: 'speaker', isNew: true, condition: 'open_box',
    brand: 'JBL', name: 'Charge 5 Portable Bluetooth Speaker', modelNumber: 'JBLCHARGE5BLK',
    price: 11999, mrp: 18999, verifiedDiscount: true,
    highlights: { 'Output Wattage': '40W RMS', Drivers: 'Woofer + Tweeter', Connectivity: 'Bluetooth 5.1', 'Battery Life': 'Up to 20 hrs', 'Water Rating': 'IP67 (new/sealed)', Charging: 'USB-C' },
    boxContents: ['JBL Charge 5 Speaker', 'USB-C Charging Cable', 'Quick Start Guide'],
  },
];
