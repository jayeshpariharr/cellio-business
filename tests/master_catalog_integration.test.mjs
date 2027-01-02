import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  getDevicesForPart,
  getPartsForDevice,
  getCrossCompatibleParts,
  searchMasterCatalog,
  canPublishMasterRecord,
  computeSharedStockForPart,
  applySharedLotMovement,
  isDirectImageUrl,
} from '../src/utils/masterCatalog.js';
import { parseCsvText, validateImportBatch } from '../src/utils/tabularImport.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '../public/data');
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8'));

const devicesData = readJson('master_devices.json');
const spareData = readJson('master_spare_parts.json');
const accData = readJson('master_accessories.json');
const rqData = {
  items: ['p1', 'p2', 'p3', 'p4'].flatMap((part) => readJson(`master_research_queue_${part}.json`).items || []),
};
const arData = readJson('master_accessory_fitment_queue.json');
const recData = readJson('master_import_reconciliation.json');

test('Exact Excel reconciliation counts match all expected metrics', () => {
  assert.equal(devicesData.brands.length, 23);
  assert.equal(devicesData.devices.length, 275);
  assert.equal(spareData.exactParts.length, 19);
  assert.equal(spareData.compatibilities.length, 46);
  assert.equal(spareData.supplierListings.length, 316);
  assert.equal(spareData.partTypeDictionary.length, 64);
  assert.equal(rqData.items.length, 4756);
  assert.equal(accData.namedProducts.length, 52);
  assert.equal(accData.accessoryTypes.length, 244);
  assert.equal(arData.items.length, 825);
  const typeCats = new Set(accData.accessoryTypes.map((a) => a.category));
  assert.equal(typeCats.size, 18);
  assert.equal(recData.duplicates.exactParts.length, 0);
  assert.equal(recData.duplicates.devices.length, 0);
  assert.equal(recData.unresolvedRelationships.compatMissingPartId.length, 0);
  assert.equal(recData.unresolvedRelationships.compatMissingDeviceId.length, 0);
  assert.equal(recData.unresolvedRelationships.supplierListingsUnmatchedDevice.length, 0);
  assert.equal(recData.unresolvedRelationships.researchQueueUnmatchedDeviceCount, 0);
  assert.equal(recData.unresolvedRelationships.fitmentQueueUnmatchedDeviceCount, 0);
});

test('Research Queue has complete partType fields across all 4,756 rows', () => {
  const emptyCount = rqData.items.filter((x) => !x.partType).length;
  assert.equal(emptyCount, 0);
  assert.equal(rqData.items[0].id, 'RQ-00001');
  assert.equal(rqData.items[0].publish, 'No publication');
});

test('SP-0001 preserves leading zero SKU, markings, direct image URL & cross-brand compat', () => {
  const sp1 = spareData.exactParts.find((p) => p.id === 'SP-0001');
  assert.ok(sp1);
  assert.equal(sp1.supplierSku, '0312386728'); // string leading zero preserved!
  assert.equal(sp1.mpnMarkingsRaw, '4170151; 1011100102; A64V04M');
  assert.equal(isDirectImageUrl(sp1.directPhotoUrl), true);

  const compat = getDevicesForPart('SP-0001', spareData.compatibilities, devicesData.devices);
  const codes = compat.map((c) => c.modelCode).sort();
  assert.deepEqual(codes, ['CPH2381', 'CPH2409', 'PGGM10']);
  const brands = Array.from(new Set(compat.map((c) => c.brand))).sort();
  assert.deepEqual(brands, ['OPPO', 'OnePlus']);

  // Only SP-0001 has a direct image URL in Exact Parts; Named Products have 0 direct images
  assert.equal(spareData.exactParts.filter((p) => isDirectImageUrl(p.directPhotoUrl)).length, 1);
  assert.equal(accData.namedProducts.filter((a) => isDirectImageUrl(a.directPhotoUrl)).length, 0);
});

test('SP-0002 cross-brand compatibility covers OPPO, OnePlus, and realme', () => {
  const compat = getDevicesForPart('SP-0002', spareData.compatibilities, devicesData.devices);
  const brands = Array.from(new Set(compat.map((c) => c.brand))).sort();
  assert.deepEqual(brands, ['OPPO', 'OnePlus', 'realme']);
  const cross = getCrossCompatibleParts(spareData.exactParts, spareData.compatibilities);
  assert.ok(cross.some((p) => p.id === 'SP-0001' && p.isCrossBrand));
  assert.ok(cross.some((p) => p.id === 'SP-0002' && p.isCrossBrand));
});

test('Smart Finder classifies MPN/SKU, model codes, and device queries accurately', () => {
  const mpnHits = searchMasterCatalog({
    query: 'A64V04M',
    exactParts: spareData.exactParts,
    compatibilities: spareData.compatibilities,
    supplierListings: spareData.supplierListings,
    namedAccessories: accData.namedProducts,
    devices: devicesData.devices,
  });
  assert.equal(mpnHits[0].id, 'SP-0001');
  assert.equal(mpnHits[0].matchType, 'exact_model_match');

  const skuHits = searchMasterCatalog({
    query: '0312386728',
    exactParts: spareData.exactParts,
    compatibilities: spareData.compatibilities,
    supplierListings: spareData.supplierListings,
    namedAccessories: accData.namedProducts,
    devices: devicesData.devices,
  });
  assert.equal(skuHits[0].id, 'SP-0001');
  assert.equal(skuHits[0].matchType, 'exact_model_match');

  const ip12 = devicesData.devices.find((d) => d.brand === 'Apple' && d.model === 'iPhone 12');
  const ip12Parts = getPartsForDevice(ip12, spareData.exactParts, spareData.compatibilities, spareData.supplierListings);
  assert.ok(ip12Parts.exactMatches.some((m) => m.part.id === 'SP-0004'));
  assert.ok(ip12Parts.exactMatches.some((m) => m.part.id === 'SP-0005'));
});

test('Publish eligibility blocks research, templates, supplier listings & unverified parts', () => {
  assert.equal(canPublishMasterRecord({ id: 'RQ-00001' }, 'research_queue').allowed, false);
  assert.equal(canPublishMasterRecord({ id: 'AR-0001' }, 'fitment_queue').allowed, false);
  assert.equal(canPublishMasterRecord({ id: 'AT-0001' }, 'accessory_type').allowed, false);
  assert.equal(canPublishMasterRecord({ id: 'LP-0001' }, 'supplier_listing').allowed, false);
  assert.equal(canPublishMasterRecord(spareData.exactParts[0], 'exact_part').allowed, false); // supplier_listed only
  assert.equal(canPublishMasterRecord({ ...spareData.exactParts[0], verificationState: 'technician_tested' }, 'exact_part').allowed, true);
  assert.equal(canPublishMasterRecord(accData.namedProducts[0], 'named_accessory').allowed, false); // missing SKU
  assert.equal(canPublishMasterRecord({ ...accData.namedProducts[0], manufacturerSku: 'MQKJ3HN/A' }, 'named_accessory').allowed, true);
});

test('Shared inventory pool deducts once across ALL compatible models and prevents negative stock', () => {
  let lot = { id: 'lot-1', masterPartId: 'SP-0001', qty: 10, reservedQty: 0, damagedQty: 0, returnedQty: 0, consumedQty: 0, warrantyReplacedQty: 0 };
  const s0 = computeSharedStockForPart('SP-0001', [lot]);
  assert.equal(s0.availableQty, 10);

  const r1 = applySharedLotMovement(lot, { type: 'reserve', qty: 1 });
  assert.equal(r1.ok, true);
  lot = r1.lot;
  assert.equal(computeSharedStockForPart('SP-0001', [lot]).availableQty, 9);
  assert.equal(computeSharedStockForPart('SP-0001', [lot]).reservedQty, 1);

  const c1 = applySharedLotMovement(lot, { type: 'consume', qty: 1 });
  assert.equal(c1.ok, true);
  lot = c1.lot;
  const s2 = computeSharedStockForPart('SP-0001', [lot]);
  assert.equal(s2.physicalQty, 9);
  assert.equal(s2.reservedQty, 0);
  assert.equal(s2.consumedQty, 1);
  assert.equal(s2.availableQty, 9);

  const neg = applySharedLotMovement(lot, { type: 'consume', qty: 99 });
  assert.equal(neg.ok, false);
});

test('CSV import parser and idempotent validation preserve leading zeros & flag duplicates', () => {
  const csv = [
    'Part ID,Part name,Brand,Supplier SKU,Category',
    'SP-0001,64MP Camera,OnePlus,0312386728,Camera',
    'SP-0001,Duplicate Row,OnePlus,0312386728,Camera',
    'SP-9999,,Samsung,0001234,Display',
    'SP-0099,Test Flex,OPPO,009876,Flex',
  ].join('\n');
  const parsed = parseCsvText(csv);
  assert.equal(parsed.records.length, 4);
  const res = validateImportBatch(
    parsed.records,
    { id: 'Part ID', name: 'Part name', brand: 'Brand', sku: 'Supplier SKU', category: 'Category', mpn: '', compatible: '' },
    new Set(['SP-0001'])
  );
  assert.equal(res.valid.length, 2);
  assert.equal(res.valid[0].action, 'update');
  assert.equal(res.valid[0].sku, '0312386728');
  assert.equal(res.valid[1].action, 'insert');
  assert.equal(res.valid[1].sku, '009876');
  assert.equal(res.duplicates.length, 1);
  assert.equal(res.errors.length, 1);
});
