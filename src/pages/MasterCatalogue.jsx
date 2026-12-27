import React, { useState, useEffect, useMemo } from 'react';
import {
  Search, Layers, Cpu, Smartphone, Package, ShieldAlert, CheckCircle2,
  Bookmark, Plus, ExternalLink, ArrowLeft, Upload, BookOpen, Wrench,
  Link2, AlertTriangle, Sparkles, Filter,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, Badge, SearchInput, EmptyState } from '../components/UI';
import {
  loadMasterCore,
  loadResearchQueue,
  loadAccessoryFitmentQueue,
  getPartsForDevice,
  getDevicesForPart,
  getCrossCompatibleParts,
  searchMasterCatalog,
  computeSharedStockForPart,
  SPARE_PART_HIERARCHY,
  ACCESSORY_SPEC_SCHEMAS,
  ACCESSORY_COMPATIBILITY_TYPES,
  MODEL_DETAIL_SECTIONS,
  canPublishMasterRecord,
} from '../utils/masterCatalog';
import {
  VerificationBadge,
  MatchBadge,
  MasterMediaPreview,
  SparePartDetailModal,
  AddToInventoryModal,
  CatalogRequestModal,
} from '../components/master/MasterSharedUI';
import { VerificationQueueTab, ImportCentreTab } from '../components/master/MasterQueueAndImport';

const SMART_EXAMPLES = [
  'A64V04M',
  '0312386728',
  'iPhone 12 battery',
  'OnePlus Nord CE 2 Lite',
  'CPH2381',
  'OPPO27870',
  'Samsung Galaxy A56',
  '60W USB-C',
];

export function MasterCatalogue() {
  const {
    state, navigate, routeIntent, clearRouteIntent, toast, canViewPurchasePrice,
    addMasterItemToInventory, applyMasterLotMovement, toggleSaveMasterItem,
    submitMasterCatalogRequest, advanceMasterCatalogRequest, publishMasterEligibleItem, recordMasterImport,
  } = useBusiness();

  const mode = state.businessProfile.mode;
  const defaultTab = mode === 'retail' ? 'accessories' : mode === 'repair' ? 'spare_parts' : 'overview';

  const [tab, setTab] = useState(defaultTab);
  const [core, setCore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState('');

  // Brands & Models drilldown
  const [selectedBrand, setSelectedBrand] = useState(null);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [brandSearch, setBrandSearch] = useState('');
  const [modelSearch, setModelSearch] = useState('');
  const [deviceRqItems, setDeviceRqItems] = useState([]);
  const [deviceArItems, setDeviceArItems] = useState([]);

  // Smart Finder
  const [finderQuery, setFinderQuery] = useState('');

  // Spare Parts tab
  const [partSub, setPartSub] = useState('exact'); // exact | supplier | dictionary
  const [partCatFilter, setPartCatFilter] = useState('All');
  const [partSearch, setPartSearch] = useState('');
  const [lpLimit, setLpLimit] = useState(40);

  // Accessories tab
  const [accSub, setAccSub] = useState('named'); // named | types
  const [accCatFilter, setAccCatFilter] = useState('All');
  const [accSearch, setAccSearch] = useState('');
  const [atLimit, setAtLimit] = useState(40);

  // Modals
  const [activePart, setActivePart] = useState(null);
  const [addModal, setAddModal] = useState(null); // { item, kind, compatRows }
  const [requestModal, setRequestModal] = useState(null); // initial obj

  useEffect(() => {
    let alive = true;
    setLoading(true);
    loadMasterCore()
      .then((d) => {
        if (alive) setCore(d);
      })
      .catch((e) => {
        if (alive) setLoadErr(e.message || 'Failed to load Master Catalogue datasets.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => { alive = false; };
  }, []);

  // Support deep-link from Repair Jobs / Spare Parts
  useEffect(() => {
    if (!routeIntent || !core) return;
    if (routeIntent.query) {
      setFinderQuery(routeIntent.query);
      setTab('finder');
    } else if (routeIntent.tab) {
      setTab(routeIntent.tab);
    }
    if (routeIntent.deviceQuery) {
      const q = routeIntent.deviceQuery.toLowerCase();
      const found = core.devices.find((d) => `${d.brand} ${d.model}`.toLowerCase().includes(q));
      if (found) {
        setSelectedBrand(found.brand);
        setSelectedDevice(found);
        setTab('brands');
      }
    }
    clearRouteIntent();
  }, [routeIntent, core, clearRouteIntent]);

  // Lazy-fetch RQ & AR entries for selected device model page
  useEffect(() => {
    if (!selectedDevice) {
      setDeviceRqItems([]);
      setDeviceArItems([]);
      return;
    }
    loadResearchQueue()
      .then((d) => setDeviceRqItems((d.items || []).filter((r) => r.deviceId === selectedDevice.id)))
      .catch(() => {});
    loadAccessoryFitmentQueue()
      .then((d) => setDeviceArItems((d.items || []).filter((r) => r.deviceId === selectedDevice.id)))
      .catch(() => {});
  }, [selectedDevice]);

  const crossParts = useMemo(
    () => (core ? getCrossCompatibleParts(core.exactParts, core.compatibilities) : []),
    [core]
  );

  const finderResults = useMemo(() => {
    if (!core || !finderQuery.trim()) return [];
    return searchMasterCatalog({
      query: finderQuery,
      exactParts: core.exactParts,
      compatibilities: core.compatibilities,
      supplierListings: core.supplierListings,
      namedAccessories: core.namedAccessories,
      devices: core.devices,
    });
  }, [core, finderQuery]);

  const existingIds = useMemo(() => {
    if (!core) return new Set();
    const s = new Set();
    core.devices.forEach((d) => s.add(d.id));
    core.exactParts.forEach((p) => s.add(p.id));
    core.supplierListings.forEach((l) => s.add(l.id));
    core.namedAccessories.forEach((a) => s.add(a.id));
    core.accessoryTypes.forEach((t) => s.add(t.id));
    return s;
  }, [core]);

  const TABS = [
    { id: 'overview', label: 'Overview', icon: BookOpen },
    { id: 'finder', label: 'Smart Finder', icon: Search },
    { id: 'brands', label: 'Brands & Models', icon: Smartphone },
    { id: 'spare_parts', label: 'Spare Parts', icon: Cpu },
    { id: 'cross', label: 'Cross-Compatible', icon: Layers },
    { id: 'accessories', label: 'Accessories', icon: Package },
    { id: 'queue', label: 'Verification Queue', icon: ShieldAlert },
    { id: 'import', label: 'Import Centre', icon: Upload },
  ];

  const openPartDetail = (part) => setActivePart(part);

  const openDevicePage = (device) => {
    setSelectedBrand(device.brand);
    setSelectedDevice(device);
    setTab('brands');
  };

  if (loading) {
    return (
      <div className="p-8 text-center">
        <PageHeader title="Master Catalogue" subtitle="Loading reconciled Spare Parts & Accessories workbooks..." />
        <div className="card-base p-10 text-sm text-[#64748B]">Loading 23 brands · 275 models · 19 exact parts · 316 supplier listings · 52 named accessories · 244 accessory types...</div>
      </div>
    );
  }

  if (loadErr || !core) {
    return (
      <Card title="Unable to Load Master Catalogue">
        <p className="text-xs text-[#C93636]">{loadErr || 'Unknown error'}</p>
      </Card>
    );
  }

  const devicePartsInfo = selectedDevice
    ? getPartsForDevice(selectedDevice, core.exactParts, core.compatibilities, core.supplierListings)
    : null;

  const filteredBrands = core.brands.filter((b) =>
    b.name.toLowerCase().includes(brandSearch.trim().toLowerCase())
  );

  const brandDevices = selectedBrand
    ? core.devices.filter((d) => {
        if (d.brand !== selectedBrand) return false;
        const q = modelSearch.trim().toLowerCase();
        if (!q) return true;
        return `${d.model} ${d.id} ${d.knownCodesRaw}`.toLowerCase().includes(q);
      })
    : [];

  const filteredExactParts = core.exactParts.filter((p) => {
    if (partCatFilter !== 'All' && p.category !== partCatFilter) return false;
    const q = partSearch.trim().toLowerCase();
    if (!q) return true;
    return `${p.id} ${p.name} ${p.mpnMarkingsRaw} ${p.supplierSku} ${p.modelsNamedRaw} ${p.specs}`.toLowerCase().includes(q);
  });

  const filteredLp = core.supplierListings.filter((l) => {
    if (partCatFilter !== 'All' && l.category !== partCatFilter) return false;
    const q = partSearch.trim().toLowerCase();
    if (!q) return true;
    return `${l.id} ${l.brand} ${l.model} ${l.modelCodesRaw} ${l.partType} ${l.supplier}`.toLowerCase().includes(q);
  });

  const filteredDict = core.partTypeDictionary.filter((d) => {
    if (partCatFilter !== 'All' && d.category !== partCatFilter) return false;
    const q = partSearch.trim().toLowerCase();
    if (!q) return true;
    return `${d.partType} ${d.category} ${d.description}`.toLowerCase().includes(q);
  });

  const filteredNamedAcc = core.namedAccessories.filter((a) => {
    if (accCatFilter !== 'All' && a.category !== accCatFilter) return false;
    const q = accSearch.trim().toLowerCase();
    if (!q) return true;
    return `${a.id} ${a.brand} ${a.name} ${a.manufacturerSku} ${a.specs} ${a.compatibility}`.toLowerCase().includes(q);
  });

  const filteredTypesAcc = core.accessoryTypes.filter((a) => {
    if (accCatFilter !== 'All' && a.category !== accCatFilter) return false;
    const q = accSearch.trim().toLowerCase();
    if (!q) return true;
    return `${a.id} ${a.category} ${a.name} ${a.specsToCollect}`.toLowerCase().includes(q);
  });

  const activePartCompat = activePart
    ? getDevicesForPart(activePart.id, core.compatibilities, core.devices)
    : [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Master Spare Parts & Accessories Catalogue"
        subtitle={`Reconciled from Cellio Excel workbooks · Tailored for ${mode === 'retail' ? 'Mobile Shop (Accessories focus)' : mode === 'repair' ? 'Repair Technician (Spare Parts focus)' : 'Retail + Repair (Full Catalogue)'}.`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" icon={Search} onClick={() => setTab('finder')}>Smart Finder</Button>
            <Button size="sm" icon={Plus} onClick={() => setRequestModal({})}>Request Missing Product</Button>
          </div>
        }
      />

      {/* Primary Catalogue Sub-Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-print" role="tablist" aria-label="Master catalogue sections">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl border text-xs font-bold whitespace-nowrap transition ${
                active ? 'bg-[#1458DD] text-white border-[#1458DD] shadow-sm' : 'bg-white text-[#475569] border-[#E2E8F0] hover:border-[#1458DD]'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#FFB800]' : ''}`} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* === TAB 1: OVERVIEW & RECONCILIATION === */}
      {tab === 'overview' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-3 text-xs text-[#103FA3] flex items-start gap-2.5">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-[#1458DD]" />
            <div>
              <strong>Data Governance &amp; Honesty Notice:</strong> Exact Parts (19) and Compatibility mappings (46) are <em>supplier-supported references</em> — not manufacturer-certified or bench-tested. Supplier Listings (316) lack SKU/revision confirmation. Research Queue (4,756) &amp; Model Fitment Queue (825) remain internal research targets and are never auto-published or auto-stocked.
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            {[
              { label: 'Brands', value: core.brands.length, sub: 'Device Master', onClick: () => setTab('brands'), tone: 'blue' },
              { label: 'Mobile Models', value: core.devices.length, sub: '69 w/ evidence', onClick: () => setTab('brands'), tone: 'blue' },
              { label: 'Exact Parts', value: core.exactParts.length, sub: `${crossParts.filter((p) => p.isCrossBrand).length} cross-brand`, onClick: () => setTab('spare_parts'), tone: 'green' },
              { label: 'Compat Mappings', value: core.compatibilities.length, sub: 'Variant-level', onClick: () => setTab('cross'), tone: 'amber' },
              { label: 'Named Accessories', value: core.namedAccessories.length, sub: '244 templates', onClick: () => setTab('accessories'), tone: 'blue' },
              { label: 'Research Queue', value: '4,756', sub: '+825 acc. fitment', onClick: () => setTab('queue'), tone: 'slate' },
            ].map((k) => (
              <button
                key={k.label}
                type="button"
                onClick={k.onClick}
                className="card-base p-3.5 text-left hover:border-[#1458DD] transition"
              >
                <div className="text-[11px] font-semibold text-[#64748B]">{k.label}</div>
                <div className="text-2xl font-extrabold text-[#172033] tabular mt-0.5">{k.value}</div>
                <div className="text-[10px] font-semibold text-[#1458DD] mt-0.5">{k.sub} →</div>
              </button>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <Card title="Workbook Reconciliation Summary" subtitle={`Imported ${core.reconciliation.importedAt?.slice(0, 10)} · Zero duplicates · Zero unresolved links`} bodyClass="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                    <tr>
                      <th className="px-4 py-2 text-left font-semibold">Metric</th>
                      <th className="px-3 py-2 text-center font-semibold">Expected</th>
                      <th className="px-3 py-2 text-center font-semibold">Actual</th>
                      <th className="px-3 py-2 text-right font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {core.reconciliation.counts.map((c) => (
                      <tr key={c.metric}>
                        <td className="px-4 py-2 font-medium text-[#172033]">{c.metric}</td>
                        <td className="px-3 py-2 text-center tabular text-[#64748B]">{c.expected ?? '—'}</td>
                        <td className="px-3 py-2 text-center tabular font-bold text-[#172033]">{c.actual}</td>
                        <td className="px-3 py-2 text-right">
                          <Badge tone={c.match ? 'green' : 'red'}>{c.match ? 'Matched' : 'Mismatch'}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card title="Honest Data Quality Audit" subtitle="Exact missing fields & image gaps from source Excel files">
              <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
                {[
                  { label: 'Exact Parts w/ Direct Photo URL', val: `${core.reconciliation.dataQuality.exactPartsWithDirectImage} / 19 (SP-0001 only)` },
                  { label: 'Exact Parts Missing Direct Photo', val: `${core.reconciliation.dataQuality.exactPartsMissingDirectImage} (page link only)` },
                  { label: 'Exact Parts Missing MPN/Markings', val: `${core.reconciliation.dataQuality.exactPartsMissingMpnMarkings} / 19` },
                  { label: 'Exact Parts Missing Supplier SKU', val: `${core.reconciliation.dataQuality.exactPartsMissingSupplierSku} / 19` },
                  { label: 'Named Accessories w/ Direct Photo', val: `${core.reconciliation.dataQuality.namedAccessoriesWithDirectImage} / 52 (page link only)` },
                  { label: 'Named Accessories Missing Mfg SKU', val: `${core.reconciliation.dataQuality.namedAccessoriesMissingMfgSku} / 52` },
                  { label: 'Devices w/ Known Model Codes', val: `${core.reconciliation.dataQuality.devicesWithKnownCodes} / 275` },
                  { label: 'Devices w/ Supplier Evidence', val: `${core.reconciliation.dataQuality.devicesWithSupplierEvidence} (206 research-only)` },
                  { label: 'Duplicate Records Detected', val: '0 across all 8 sheets' },
                  { label: 'Unresolved ID Relationships', val: '0 across all 4 tables' },
                ].map((row) => (
                  <div key={row.label} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFD] p-2.5">
                    <div className="text-[10px] font-semibold text-[#64748B]">{row.label}</div>
                    <div className="font-bold text-[#172033] mt-0.5">{row.val}</div>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex flex-wrap gap-2">
                <Button size="sm" icon={Layers} onClick={() => setTab('cross')}>View Cross-Brand Shared Parts</Button>
                <Button size="sm" variant="secondary" icon={Smartphone} onClick={() => {
                  const ip12 = core.devices.find((d) => d.brand === 'Apple' && d.model === 'iPhone 12');
                  if (ip12) openDevicePage(ip12);
                }}>Inspect Apple → iPhone 12</Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* === TAB 2: SMART FINDER === */}
      {tab === 'finder' && (
        <div className="space-y-4">
          <Card title="Smart Spare Parts & Accessories Finder" subtitle="Search by brand, phone model, model code (CPH2381), part number / marking (A64V04M, 4170151), supplier SKU (0312386728), or specs.">
            <div className="space-y-3">
              <SearchInput
                value={finderQuery}
                onChange={setFinderQuery}
                placeholder="Try: A64V04M · 0312386728 · CPH2381 · iPhone 12 battery · OPPO27870 · 60W USB-C..."
              />
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-[#64748B] font-semibold">Quick searches:</span>
                {SMART_EXAMPLES.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => setFinderQuery(ex)}
                    className="rounded-full border border-[#DCE8FF] bg-[#EFF5FF] px-2.5 py-0.5 font-semibold text-[#103FA3] hover:bg-[#1458DD] hover:text-white transition"
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          {!finderQuery.trim() ? (
            <EmptyState
              title="Search across 275 models, 19 exact parts, 316 supplier listings & 52 accessories"
              description="Distinguishes exact model/SKU matches vs supplier-listed compatibility vs unverified alternatives."
            />
          ) : finderResults.length === 0 ? (
            <Card>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <MatchBadge matchType="no_verified_match" />
                  <p className="mt-1.5 text-[#475569]">No verified match found for <strong>"{finderQuery}"</strong> in the starter catalogue.</p>
                </div>
                <Button size="sm" icon={Plus} onClick={() => setRequestModal({ partName: finderQuery, type: 'Missing spare part' })}>Request This Product</Button>
              </div>
            </Card>
          ) : (
            <div className="space-y-2.5">
              <div className="text-xs text-[#64748B] font-semibold">Found <strong>{finderResults.length}</strong> match(es) — sorted by evidence strength</div>
              {finderResults.slice(0, 50).map((hit) => {
                const stock = hit.kind === 'exact_part' ? computeSharedStockForPart(hit.id, state.spareParts) : null;
                return (
                  <div key={`${hit.kind}-${hit.id}`} className="card-base p-3.5 flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="shrink-0">
                      <MasterMediaPreview
                        directPhotoUrl={hit.directPhotoUrl}
                        sourceUrl={hit.record?.sourceUrl}
                        category={hit.record?.category || hit.kind}
                        size="sm"
                      />
                    </div>
                    <div className="flex-1 min-w-0 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <MatchBadge matchType={hit.matchType} />
                        <Badge tone="slate">{hit.kind.replace('_', ' ')}</Badge>
                        {hit.kind === 'exact_part' && stock && (
                          <Badge tone={stock.availableQty > 0 ? 'green' : 'slate'}>
                            My Stock: {stock.availableQty} shared
                          </Badge>
                        )}
                      </div>
                      <div className="font-bold text-sm text-[#172033]">{hit.title}</div>
                      <div className="text-[#64748B] font-mono text-[11px]">{hit.subtitle}</div>
                      {hit.compatRows?.length > 0 && (
                        <div className="mt-1 text-[11px] text-[#334155]">
                          Fits: {Array.from(new Set(hit.compatRows.map((c) => `${c.brand} ${c.model}${c.modelCode ? ` (${c.modelCode})` : ''}`))).slice(0, 4).join(' · ')}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5 shrink-0">
                      {hit.kind === 'exact_part' && (
                        <>
                          <Button size="xs" variant="soft" onClick={() => openPartDetail(hit.record)}>Details &amp; Compat</Button>
                          <Button size="xs" icon={Plus} onClick={() => setAddModal({ item: hit.record, kind: 'exact_part', compatRows: hit.compatRows || [] })}>Add Stock</Button>
                        </>
                      )}
                      {hit.kind === 'named_accessory' && (
                        <Button size="xs" icon={Plus} onClick={() => setAddModal({ item: hit.record, kind: 'named_accessory', compatRows: [] })}>Add Stock</Button>
                      )}
                      {hit.kind === 'supplier_listing' && (
                        <Button size="xs" variant="secondary" onClick={() => setRequestModal({ type: 'Missing spare part', brand: hit.record.brand, model: hit.record.model, partName: hit.record.partType, sourceUrl: hit.record.sourceUrl, targetId: hit.id })}>Verify SKU</Button>
                      )}
                      {hit.kind === 'device' && (
                        <Button size="xs" variant="soft" onClick={() => openDevicePage(hit.record)}>Open Model Page →</Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* === TAB 3: BRANDS & MODELS DIRECTORY (incl. Apple -> iPhone 12 Model Page!) === */}
      {tab === 'brands' && (
        <div className="space-y-4">
          {selectedDevice ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <Button size="xs" variant="secondary" icon={ArrowLeft} onClick={() => setSelectedDevice(null)}>All {selectedDevice.brand} Models</Button>
                  <span className="text-[#64748B]">
                    <button type="button" onClick={() => { setSelectedDevice(null); setSelectedBrand(null); }} className="hover:underline font-semibold">Brands</button>
                    {' → '}
                    <button type="button" onClick={() => setSelectedDevice(null)} className="hover:underline font-semibold">{selectedDevice.brand}</button>
                    {' → '}
                    <strong className="text-[#172033]">{selectedDevice.model}</strong>
                  </span>
                </div>
                <Button size="xs" icon={Wrench} onClick={() => navigate('repair_jobs')}>Open Repair Jobs</Button>
              </div>

              <Card title={`${selectedDevice.brand} ${selectedDevice.model} — Spare Parts & Accessories`} subtitle={`Device ID: ${selectedDevice.id} · ${selectedDevice.evidence}`}>
                <div className="grid sm:grid-cols-3 gap-3 text-xs">
                  <div className="rounded-lg border border-[#E2E8F0] p-3 bg-[#F8FAFD]">
                    <div className="text-[10px] font-bold uppercase text-[#64748B]">Known Model Codes</div>
                    <div className="font-mono font-bold text-[#103FA3] mt-0.5">{selectedDevice.knownCodesRaw || 'Not specified — confirm before ordering'}</div>
                  </div>
                  <div className="rounded-lg border border-[#E2E8F0] p-3 bg-[#F8FAFD]">
                    <div className="text-[10px] font-bold uppercase text-[#64748B]">Catalogue References</div>
                    <div className="font-bold text-[#172033] mt-0.5">
                      {devicePartsInfo.exactMatches.length} Exact · {devicePartsInfo.supplierListings.length} Supplier Listings · {deviceRqItems.length} Research Targets
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#E2E8F0] p-3 bg-[#F8FAFD]">
                    <div className="text-[10px] font-bold uppercase text-[#64748B]">Verification Note</div>
                    <div className="text-[#475569] mt-0.5">{selectedDevice.notes}</div>
                  </div>
                </div>
              </Card>

              {/* Categorized Model Sections */}
              <div className="grid lg:grid-cols-2 gap-3">
                {MODEL_DETAIL_SECTIONS.filter((s) => s.id !== 'device').map((sec) => {
                  const exactInSec = devicePartsInfo.exactMatches.filter((m) => sec.matchCats.includes(m.part.category));
                  const lpInSec = devicePartsInfo.supplierListings.filter((l) => sec.matchCats.includes(l.category));
                  const rqInSec = deviceRqItems.filter((r) => sec.matchCats.includes(r.category));
                  return (
                    <Card key={sec.id} title={sec.label} subtitle={`${exactInSec.length} exact · ${lpInSec.length} supplier refs · ${rqInSec.length} research`} className="text-xs">
                      {exactInSec.length === 0 && lpInSec.length === 0 && rqInSec.length === 0 ? (
                        <div className="text-[11px] text-[#94A3B8]">No records in this section yet.</div>
                      ) : (
                        <div className="space-y-2">
                          {exactInSec.map(({ part, mappings }) => {
                            const stock = computeSharedStockForPart(part.id, state.spareParts);
                            return (
                              <div key={part.id} className="rounded-lg border border-[#DCE8FF] bg-[#EFF5FF]/60 p-2.5 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <div className="font-bold text-[#172033]">{part.name}</div>
                                  <div className="text-[10px] text-[#475569] font-mono">
                                    {part.id}{part.supplierSku ? ` · SKU ${part.supplierSku}` : ''}{part.mpnMarkingsRaw ? ` · ${part.mpnMarkingsRaw}` : ''}
                                  </div>
                                  <div className="mt-1 flex flex-wrap gap-1">
                                    <VerificationBadge stateId={part.verificationState} />
                                    <Badge tone={stock.availableQty > 0 ? 'green' : 'slate'}>My Stock: {stock.availableQty}</Badge>
                                    {mappings.some((m) => m.modelCode) && (
                                      <Badge tone="blue">{mappings.map((m) => m.modelCode).filter(Boolean).join(', ')}</Badge>
                                    )}
                                  </div>
                                </div>
                                <div className="flex gap-1">
                                  <Button size="xs" variant="soft" onClick={() => openPartDetail(part)}>View</Button>
                                  <Button size="xs" onClick={() => setAddModal({ item: part, kind: 'exact_part', compatRows: getDevicesForPart(part.id, core.compatibilities, core.devices) })}>+ Stock</Button>
                                </div>
                              </div>
                            );
                          })}
                          {lpInSec.slice(0, 4).map((l) => (
                            <div key={l.id} className="rounded-lg border border-[#E2E8F0] p-2 flex items-center justify-between gap-2">
                              <div>
                                <div className="font-semibold text-[#172033]">{l.partType} <span className="text-[10px] font-mono text-[#64748B]">({l.id})</span></div>
                                <div className="text-[10px] text-[#64748B]">{l.supplier} · {l.exactSkuStatus}</div>
                              </div>
                              <Badge tone="amber">Pending SKU</Badge>
                            </div>
                          ))}
                          {lpInSec.length > 4 && <div className="text-[10px] text-[#64748B]">+ {lpInSec.length - 4} more supplier listing(s) in Spare Parts tab</div>}
                          {rqInSec.length > 0 && exactInSec.length === 0 && lpInSec.length === 0 && (
                            <div className="text-[11px] text-[#64748B]">
                              Research Required ({rqInSec.length}): {rqInSec.slice(0, 3).map((r) => r.partType).join(', ')}{rqInSec.length > 3 ? '...' : ''}
                            </div>
                          )}
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>

              {/* Accessories Fitment Queue for this Device */}
              <Card title={`Accessories Research Targets (${deviceArItems.length})`} subtitle="Internal Model Fitment Queue — verify exact dimensions & cutouts before publishing.">
                {deviceArItems.length === 0 ? (
                  <p className="text-xs text-[#64748B]">No model-specific accessory research targets queued for {selectedDevice.model}.</p>
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                    {deviceArItems.map((ar) => (
                      <div key={ar.id} className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFD] p-2.5">
                        <div className="font-bold text-[#172033]">{ar.accessoryType}</div>
                        <div className="text-[10px] font-mono text-[#64748B]">{ar.id} · {ar.status}</div>
                        <div className="text-[10px] text-[#475569] mt-1">{ar.verificationRequirement}</div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          ) : selectedBrand ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button size="xs" variant="secondary" icon={ArrowLeft} onClick={() => setSelectedBrand(null)}>All 23 Brands</Button>
                <SearchInput value={modelSearch} onChange={setModelSearch} placeholder={`Search ${selectedBrand} models or codes...`} className="w-full sm:w-72" />
              </div>
              <Card title={`${selectedBrand} — ${brandDevices.length} Model(s)`} subtitle="Select a model to inspect exact spare parts, supplier listings, compatible codes, and research requirements.">
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                  {brandDevices.map((d) => {
                    const exactCnt = core.compatibilities.filter((c) => c.deviceId === d.id).length;
                    const lpCnt = core.supplierListings.filter((l) => l.deviceId === d.id).length;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setSelectedDevice(d)}
                        className="rounded-xl border border-[#E2E8F0] bg-white hover:border-[#1458DD] p-3 text-left transition"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-bold text-[#172033]">{d.model}</div>
                          <span className="text-[10px] font-mono text-[#64748B]">{d.id}</span>
                        </div>
                        <div className="text-[10px] font-mono text-[#103FA3] mt-0.5 truncate">{d.knownCodesRaw || 'Model code pending'}</div>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {exactCnt > 0 && <Badge tone="green">{exactCnt} exact mapping{exactCnt > 1 ? 's' : ''}</Badge>}
                          {lpCnt > 0 && <Badge tone="blue">{lpCnt} supplier ref{lpCnt > 1 ? 's' : ''}</Badge>}
                          {exactCnt === 0 && lpCnt === 0 && <Badge tone="slate">Research only</Badge>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </Card>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <SearchInput value={brandSearch} onChange={setBrandSearch} placeholder="Search 23 brands (Apple, OnePlus, Samsung, OPPO, realme...)" className="sm:w-80" />
                <div className="text-xs text-[#64748B]"><strong>{core.brands.length}</strong> brand labels · <strong>{core.devices.length}</strong> total mobile models</div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {filteredBrands.map((b) => {
                  const exactCount = new Set(core.compatibilities.filter((c) => c.brand === b.name).map((c) => c.partId)).size;
                  return (
                    <button
                      key={b.name}
                      type="button"
                      onClick={() => { setSelectedBrand(b.name); setModelSearch(''); }}
                      className="card-base p-4 text-left hover:border-[#1458DD] transition"
                    >
                      <div className="text-sm font-extrabold text-[#172033]">{b.name}</div>
                      <div className="text-xs text-[#64748B] mt-0.5">{b.deviceCount} model{b.deviceCount === 1 ? '' : 's'}</div>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {exactCount > 0 ? <Badge tone="green">{exactCount} exact part{exactCount > 1 ? 's' : ''}</Badge> : <Badge tone="slate">Research scope</Badge>}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* === TAB 4: SPARE PARTS (Exact + Supplier Listings + Dictionary) === */}
      {tab === 'spare_parts' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => setPartSub('exact')} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${partSub === 'exact' ? 'bg-[#1458DD] text-white border-[#1458DD]' : 'bg-white border-[#E2E8F0] text-[#475569]'}`}>Exact Parts ({core.exactParts.length})</button>
              <button type="button" onClick={() => setPartSub('supplier')} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${partSub === 'supplier' ? 'bg-[#1458DD] text-white border-[#1458DD]' : 'bg-white border-[#E2E8F0] text-[#475569]'}`}>Supplier Listings ({core.supplierListings.length})</button>
              <button type="button" onClick={() => setPartSub('dictionary')} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${partSub === 'dictionary' ? 'bg-[#1458DD] text-white border-[#1458DD]' : 'bg-white border-[#E2E8F0] text-[#475569]'}`}>Part Type Dictionary ({core.partTypeDictionary.length})</button>
            </div>
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              <SearchInput value={partSearch} onChange={setPartSearch} placeholder="Filter SKU, MPN, model..." className="flex-1 sm:w-56" />
              <select className="input-base sm:w-44" value={partCatFilter} onChange={(e) => setPartCatFilter(e.target.value)}>
                <option value="All">All Categories</option>
                {SPARE_PART_HIERARCHY.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}
              </select>
            </div>
          </div>

          {partSub === 'exact' && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredExactParts.map((p) => {
                const stock = computeSharedStockForPart(p.id, state.spareParts);
                const compat = getDevicesForPart(p.id, core.compatibilities, core.devices);
                const saved = (state.savedMasterIds || []).includes(p.id);
                return (
                  <div key={p.id} className="card-base p-3.5 flex flex-col gap-2.5 text-xs">
                    <MasterMediaPreview directPhotoUrl={p.directPhotoUrl} sourceUrl={p.sourceUrl} category={p.category} title={p.name} />
                    <div className="flex flex-wrap items-center gap-1">
                      <Badge tone="slate">{p.id}</Badge>
                      <VerificationBadge stateId={p.verificationState} />
                      <Badge tone={p.fitScope?.toLowerCase() === 'cross-brand' ? 'amber' : 'blue'}>{p.fitScope}</Badge>
                    </div>
                    <div className="font-bold text-sm text-[#172033]">{p.name}</div>
                    <div className="text-[11px] text-[#64748B] font-mono space-y-0.5">
                      <div>SKU: <strong className="text-[#172033]">{p.supplierSku || '—'}</strong></div>
                      {p.mpnMarkingsRaw && <div>MPN: <strong className="text-[#172033]">{p.mpnMarkingsRaw}</strong></div>}
                    </div>
                    <div className="text-[11px] text-[#475569] line-clamp-2">{p.modelsNamedRaw}</div>
                    <div className="flex items-center justify-between pt-2 mt-auto border-t border-slate-100">
                      <Badge tone={stock.availableQty > 0 ? 'green' : 'slate'}>My Stock: {stock.availableQty}</Badge>
                      <div className="flex gap-1">
                        <button type="button" onClick={() => toggleSaveMasterItem(p.id)} className={`rounded-lg p-1.5 border ${saved ? 'border-[#FFB800] bg-[#FFF3D1] text-[#8A5A00]' : 'border-[#E2E8F0] text-[#64748B]'}`} aria-label="Save part">
                          <Bookmark className="h-3.5 w-3.5" />
                        </button>
                        <Button size="xs" variant="soft" onClick={() => openPartDetail(p)}>Details</Button>
                        <Button size="xs" onClick={() => setAddModal({ item: p, kind: 'exact_part', compatRows: compat })}>+ Stock</Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {partSub === 'supplier' && (
            <Card title="Model-Level Supplier Listings (LP-0001..LP-0316)" subtitle="Lacks exact SKU/revision confirmation — verify supplier product page before stocking or fitting." bodyClass="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold">ID</th>
                      <th className="px-3 py-2 text-left font-semibold">Device</th>
                      <th className="px-3 py-2 text-left font-semibold">Part Type</th>
                      <th className="px-3 py-2 text-left font-semibold">Supplier</th>
                      <th className="px-3 py-2 text-left font-semibold">Status</th>
                      <th className="px-3 py-2 text-right font-semibold">Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredLp.slice(0, lpLimit).map((l) => (
                      <tr key={l.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-mono font-semibold text-[#475569]">{l.id}</td>
                        <td className="px-3 py-2">
                          <div className="font-bold text-[#172033]">{l.brand} {l.model}</div>
                          <div className="text-[10px] font-mono text-[#64748B]">{l.modelCodesRaw || 'Code pending'}</div>
                        </td>
                        <td className="px-3 py-2 font-medium text-[#172033]">{l.partType} <span className="text-[10px] text-[#64748B]">({l.category})</span></td>
                        <td className="px-3 py-2 text-[#475569]">{l.supplier}</td>
                        <td className="px-3 py-2"><Badge tone="amber">{l.exactSkuStatus}</Badge></td>
                        <td className="px-3 py-2 text-right">
                          {l.sourceUrl && (
                            <a href={l.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#1458DD] font-semibold hover:underline">
                              Page <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {filteredLp.length > lpLimit && (
                <div className="p-3 border-t border-[#E2E8F0] text-center">
                  <Button size="xs" variant="secondary" onClick={() => setLpLimit((n) => n + 60)}>Load More ({filteredLp.length - lpLimit} remaining)</Button>
                </div>
              )}
            </Card>
          )}

          {partSub === 'dictionary' && (
            <Card title="Hierarchical Part Type Dictionary (64 Types)" subtitle="Category types only — not a claim that every part exists separately for every phone model.">
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                {filteredDict.map((d) => (
                  <div key={`${d.category}-${d.partType}`} className="rounded-lg border border-[#E2E8F0] p-3 bg-[#F8FAFD]">
                    <Badge tone="blue">{d.category}</Badge>
                    <div className="font-bold text-[#172033] mt-1">{d.partType}</div>
                    <div className="text-[11px] text-[#475569] mt-0.5">{d.description}</div>
                    <div className="text-[10px] text-[#64748B] mt-1.5">Verify: {d.verificationFields}</div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* === TAB 5: CROSS-COMPATIBLE SHARED PARTS === */}
      {tab === 'cross' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-3 text-xs text-[#103FA3] flex items-start gap-2">
            <Layers className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <strong>One Physical Inventory Pool Across Compatible Devices:</strong> Add <strong>10 units</strong> of <strong>SP-0001</strong> once — it displays <strong>10</strong> for both <em>OnePlus Nord CE 2 Lite 5G (CPH2381 / CPH2409)</em> and <em>OPPO K10x 5G (PGGM10)</em>. Consuming 1 unit leaves <strong>9</strong> across all compatible models automatically.
            </div>
          </div>
          <div className="space-y-3">
            {crossParts.map((p) => {
              const stock = computeSharedStockForPart(p.id, state.spareParts);
              const compat = getDevicesForPart(p.id, core.compatibilities, core.devices);
              return (
                <Card key={p.id} className="text-xs">
                  <div className="flex flex-col md:flex-row gap-4">
                    <div className="md:w-44 shrink-0">
                      <MasterMediaPreview directPhotoUrl={p.directPhotoUrl} sourceUrl={p.sourceUrl} category={p.category} title={p.name} />
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="slate">{p.id}</Badge>
                        <Badge tone={p.isCrossBrand ? 'amber' : 'blue'}>{p.isCrossBrand ? 'Cross-Brand Shared' : 'Multi-Model Shared'}</Badge>
                        <VerificationBadge stateId={p.verificationState} />
                        <Badge tone={stock.availableQty > 0 ? 'green' : 'slate'}>Shared Stock: {stock.availableQty} / {stock.physicalQty}</Badge>
                      </div>
                      <div className="text-base font-extrabold text-[#172033]">{p.name}</div>
                      <div className="text-[11px] font-mono text-[#475569]">
                        SKU: <strong>{p.supplierSku || '—'}</strong>{p.mpnMarkingsRaw ? ` · Markings: ${p.mpnMarkingsRaw}` : ''}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {p.compatModels.map((m) => (
                          <span key={m} className="rounded-lg border border-[#DCE8FF] bg-[#EFF5FF] px-2 py-1 font-semibold text-[#103FA3]">{m}</span>
                        ))}
                        {p.compatCodes.length > 0 && (
                          <span className="rounded-lg border border-[#E2E8F0] bg-slate-50 px-2 py-1 font-mono text-[10px] text-[#475569]">
                            Codes: {p.compatCodes.join(', ')}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 pt-2">
                        <Button size="xs" icon={Plus} onClick={() => setAddModal({ item: p, kind: 'exact_part', compatRows: compat })}>Add Shared Lot</Button>
                        <Button size="xs" variant="soft" onClick={() => openPartDetail(p)}>Open Full Matrix &amp; Test Deduction</Button>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* === TAB 6: ACCESSORIES MASTER CATALOGUE === */}
      {tab === 'accessories' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => setAccSub('named')} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${accSub === 'named' ? 'bg-[#1458DD] text-white border-[#1458DD]' : 'bg-white border-[#E2E8F0] text-[#475569]'}`}>Named Products ({core.namedAccessories.length})</button>
              <button type="button" onClick={() => setAccSub('types')} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${accSub === 'types' ? 'bg-[#1458DD] text-white border-[#1458DD]' : 'bg-white border-[#E2E8F0] text-[#475569]'}`}>Generic Templates ({core.accessoryTypes.length})</button>
            </div>
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              <SearchInput value={accSearch} onChange={setAccSearch} placeholder="Search charger, cable, power bank..." className="flex-1 sm:w-56" />
              <select className="input-base sm:w-52" value={accCatFilter} onChange={(e) => setAccCatFilter(e.target.value)}>
                <option value="All">All Categories ({core.accessoryCategories.length})</option>
                {core.accessoryCategories.map((c) => <option key={c.name} value={c.name}>{c.name} ({c.namedCount} named / {c.typeCount} types)</option>)}
              </select>
            </div>
          </div>

          {accCatFilter !== 'All' && ACCESSORY_SPEC_SCHEMAS[accCatFilter] && (
            <div className="rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] p-3 text-xs">
              <div className="font-bold text-[#103FA3] mb-1">Dynamic Spec Schema — {accCatFilter}</div>
              <div className="flex flex-wrap gap-1.5">
                {ACCESSORY_SPEC_SCHEMAS[accCatFilter].map((f) => (
                  <span key={f.key} className="rounded-md bg-white border border-[#DCE8FF] px-2 py-0.5 text-[10px] font-semibold text-[#172033]">{f.label}</span>
                ))}
              </div>
            </div>
          )}

          {accSub === 'named' ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {filteredNamedAcc.map((a) => {
                const pub = canPublishMasterRecord(a, 'named_accessory');
                return (
                  <div key={a.id} className="card-base p-3.5 flex flex-col gap-2">
                    <MasterMediaPreview directPhotoUrl={a.directPhotoUrl} sourceUrl={a.sourceUrl} category={a.category} title={a.name} />
                    <div className="flex flex-wrap items-center gap-1">
                      <Badge tone="slate">{a.id}</Badge>
                      <Badge tone="blue">{a.category}</Badge>
                      {a.manufacturerSku ? <Badge tone="green">SKU: {a.manufacturerSku}</Badge> : <Badge tone="amber">SKU pending</Badge>}
                    </div>
                    <div className="font-bold text-sm text-[#172033]">{a.brand} {a.name}</div>
                    <div className="text-[11px] text-[#475569]">{a.specs}</div>
                    <div className="text-[10px] text-[#64748B]">Fitment: {a.compatibility}</div>
                    <div className="mt-auto pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5">
                      {a.sourceUrl && (
                        <a href={a.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] font-bold text-[#1458DD] hover:underline">
                          Source <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      <div className="flex gap-1 ml-auto">
                        <Button size="xs" variant="ghost" onClick={() => publishMasterEligibleItem(a, 'named_accessory', 0)} title={pub.reason}>Publish?</Button>
                        <Button size="xs" icon={Plus} onClick={() => setAddModal({ item: a, kind: 'named_accessory', compatRows: [] })}>+ Stock</Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <Card title="Generic Accessory Type Templates (AT-0001..AT-0244)" subtitle="Catalogue templates only — NOT verified SKUs or branded products. Enter supplier SKU before publishing." bodyClass="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold">Type ID</th>
                      <th className="px-3 py-2 text-left font-semibold">Category &amp; Accessory Type</th>
                      <th className="px-3 py-2 text-left font-semibold">Specs to Collect</th>
                      <th className="px-3 py-2 text-left font-semibold">Compatibility Checks</th>
                      <th className="px-3 py-2 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTypesAcc.slice(0, atLimit).map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-mono text-[#64748B]">{t.id}</td>
                        <td className="px-3 py-2">
                          <div className="font-bold text-[#172033]">{t.name}</div>
                          <div className="text-[10px] text-[#64748B]">{t.category}</div>
                        </td>
                        <td className="px-3 py-2 text-[#475569] max-w-xs">{t.specsToCollect}</td>
                        <td className="px-3 py-2 text-[#475569] max-w-xs">{t.compatibilityChecks}</td>
                        <td className="px-3 py-2 text-right">
                          <Button size="xs" variant="secondary" onClick={() => setRequestModal({ type: 'Missing accessory', partName: t.name, targetId: t.id, notes: `Template ${t.id} (${t.category}) — add verified brand/SKU.` })}>Add SKU Request</Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {filteredTypesAcc.length > atLimit && (
                <div className="p-3 border-t border-[#E2E8F0] text-center">
                  <Button size="xs" variant="secondary" onClick={() => setAtLimit((n) => n + 60)}>Load More ({filteredTypesAcc.length - atLimit} remaining)</Button>
                </div>
              )}
            </Card>
          )}

          <Card title="Accessory Compatibility Types Reference">
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {ACCESSORY_COMPATIBILITY_TYPES.map((ct) => (
                <Badge key={ct.id} tone="blue">{ct.label}</Badge>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* === TAB 7: VERIFICATION & RESEARCH QUEUE === */}
      {tab === 'queue' && (
        <VerificationQueueTab
          requests={state.masterCatalogRequests || []}
          onOpenRequest={() => setRequestModal({})}
          onAdvanceRequest={advanceMasterCatalogRequest}
        />
      )}

      {/* === TAB 8: IMPORT CENTRE === */}
      {tab === 'import' && (
        <ImportCentreTab
          existingIds={existingIds}
          importHistory={state.masterImportHistory || []}
          onRecordImport={recordMasterImport}
          toast={toast}
        />
      )}

      {/* Detail, Inventory & Request Modals */}
      <SparePartDetailModal
        open={!!activePart}
        onClose={() => setActivePart(null)}
        part={activePart}
        compatRows={activePartCompat}
        spareParts={state.spareParts}
        saved={(state.savedMasterIds || []).includes(activePart?.id)}
        canViewPurchasePrice={canViewPurchasePrice}
        onToggleSave={() => activePart && toggleSaveMasterItem(activePart.id)}
        onAddToInventory={() => activePart && setAddModal({ item: activePart, kind: 'exact_part', compatRows: activePartCompat })}
        onLotMovement={applyMasterLotMovement}
        onAllocateToRepair={() => { setActivePart(null); navigate('repair_jobs'); }}
        onRequestVerification={() => activePart && setRequestModal({ title: `Request Verification — ${activePart.id}`, type: 'Missing compatibility mapping', targetId: activePart.id, partName: activePart.name, sourceUrl: activePart.sourceUrl })}
        onReportIncorrect={() => activePart && setRequestModal({ title: `Report Incorrect Compatibility — ${activePart.id}`, type: 'Incorrect specifications', targetId: activePart.id, partName: activePart.name, sourceUrl: activePart.sourceUrl })}
        onPublishCheck={() => activePart && publishMasterEligibleItem(activePart, 'exact_part', 0)}
      />

      <AddToInventoryModal
        open={!!addModal}
        onClose={() => setAddModal(null)}
        item={addModal?.item}
        kind={addModal?.kind}
        compatRows={addModal?.compatRows}
        suppliers={state.suppliers}
        branches={state.branches}
        onSave={(payload) => addModal?.item && addMasterItemToInventory(addModal.item, payload)}
      />

      <CatalogRequestModal
        open={!!requestModal}
        onClose={() => setRequestModal(null)}
        initial={requestModal || {}}
        onSubmit={submitMasterCatalogRequest}
      />
    </div>
  );
}
