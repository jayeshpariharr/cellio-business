import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus, Upload, Download, Store, ChevronDown, ChevronRight, ArrowLeftRight,
  AlertTriangle, History, Barcode, CheckCircle2, ShieldAlert, ScanBarcode, ShieldCheck,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import {
  PageHeader, Card, Button, Badge, StatusPill, SearchInput, Tabs, Modal, EmptyState,
  formatINR, downloadCSV,
} from '../components/UI';
import { PRODUCT_CATEGORIES, CATEGORY_SCHEMAS, STOCK_STATE_TRANSITIONS } from '../constants/config';
import {
  DEFAULT_POLICY_TEMPLATES,
  lookupCatalogueByBarcodeOrQuery,
  generateInternalBarcode,
  validatePolicyAssignment,
} from '../utils/policyEngine';

// RFC-4180 aware single-line CSV splitter (handles quoted commas cleanly)
function parseCSVLine(line) {
  const out = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; }
    else if (ch === '"') inQ = !inQ;
    else if (ch === ',' && !inQ) { out.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

export function RetailInventory() {
  const {
    state, addRetailProduct, addUnitToVariant, togglePublishVariant, confirmVariantStock,
    updateUnitStatus, updateState, can, canViewPurchasePrice, canViewMargins, routeIntent, clearRouteIntent, toast,
  } = useBusiness();

  const [tab, setTab] = useState('catalog'); // catalog | imei | ageing | movements
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [expanded, setExpanded] = useState({ p1: true, p2: false });
  const [showAdd, setShowAdd] = useState(false);
  const [unitModal, setUnitModal] = useState(null); // { product, variant }
  const [transferModal, setTransferModal] = useState(null); // { productId, variantId, unit }
  const [csvModal, setCsvModal] = useState(false);

  const [newForm, setNewForm] = useState({
    brand: '', model: '', category: 'Smartphone', serialized: true, serialType: 'imei',
    variantLabel: '', ram: '', storage: '', color: '', sku: '', barcode: '', internalBarcode: '', specs: {},
    mrp: '', purchasePrice: '', landedCost: '', sellingPrice: '', imei1: '', imei2: '', serial: '', bulkImeis: '',
    supplierId: '', purchaseInvoice: '', purchaseDate: new Date().toISOString().slice(0, 10), batchNo: '',
    hsn: '8517', warranty: '1 Year Brand Warranty', assignedPolicyIds: [],
    qty: 5, reorderLevel: 2, taxRate: 18, branchId: 'b1', location: 'Shelf A1', condition: 'Sealed New',
  });
  const [barcodeLookup, setBarcodeLookup] = useState('');
  const [lookupHits, setLookupHits] = useState([]);
  const [lookupMsg, setLookupMsg] = useState('');
  const [unitForm, setUnitForm] = useState({ imei1: '', imei2: '', serial: '', qty: 5, branchId: 'b1', location: 'Shelf A2', condition: 'Sealed New', cost: '' });
  const [transferBranch, setTransferBranch] = useState('b2');
  const [csvText, setCsvText] = useState('brand,model,category,variant,imei1,purchasePrice,sellingPrice\nRealme,Realme P3 5G,New Phone,8/128GB Green,865500001122334,14200,16499');

  useEffect(() => {
    if (routeIntent?.openAdd) {
      setShowAdd(true);
      clearRouteIntent();
    }
  }, [routeIntent, clearRouteIntent]);

  const branchMatch = (b) => state.activeBranchId === 'all' || !b || b === state.activeBranchId;

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.products.filter((p) => {
      if (catFilter !== 'All' && p.category !== catFilter) return false;
      // Brand promoter scoping: show only assigned brand
      if (state.activeRole === 'brand_promoter') {
        const emp = state.employees.find((e) => e.role === 'brand_promoter');
        if (emp?.assignedBrand && p.brand.toLowerCase() !== emp.assignedBrand.toLowerCase()) return false;
      }
      if (!q) return true;
      return p.variants.some(
        (v) =>
          `${p.brand} ${p.model} ${v.label} ${v.sku} ${v.barcode}`.toLowerCase().includes(q) ||
          (v.units || []).some((u) => `${u.imei1} ${u.imei2} ${u.serial}`.toLowerCase().includes(q))
      );
    });
  }, [state.products, search, catFilter, state.activeRole, state.employees]);

  const allUnits = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = [];
    state.products.forEach((p) => {
      if (!p.serialized) return;
      p.variants.forEach((v) => {
        (v.units || []).forEach((u) => {
          if (!branchMatch(u.branchId)) return;
          const row = { ...u, productId: p.id, variantId: v.id, brand: p.brand, model: p.model, variantLabel: v.label, sellingPrice: v.sellingPrice };
          if (!q || `${row.brand} ${row.model} ${row.imei1} ${row.imei2} ${row.serial} ${row.status}`.toLowerCase().includes(q)) {
            list.push(row);
          }
        });
      });
    });
    return list;
  }, [state.products, search, state.activeBranchId]);

  const agedUnits = useMemo(() => {
    return allUnits
      .filter((u) => u.status === 'Available')
      .map((u) => ({
        ...u,
        ageDays: Math.max(0, Math.round((Date.now() - new Date(u.purchaseDate).getTime()) / 86400000)),
      }))
      .sort((a, b) => b.ageDays - a.ageDays);
  }, [allUnits]);

  const handleCatalogueFetch = (rawQuery) => {
    const q = (rawQuery ?? barcodeLookup).trim();
    if (!q) {
      setLookupHits([]);
      setLookupMsg('');
      return;
    }
    const res = lookupCatalogueByBarcodeOrQuery(q, state.products, state.deviceModels || [], state.deviceVariants || []);
    setLookupHits(res.matches);
    if (res.found) {
      setLookupMsg(`Found ${res.matches.length} match(es) from ${res.source === 'merchant_inventory' ? 'your inventory' : 'Cellio Master Catalogue'}. Tap to autofill.`);
    } else {
      setLookupMsg('No matching barcode/model in local inventory or Master Catalogue — enter verified details manually.');
    }
  };

  const applyCatalogueMatch = (m) => {
    const nextSku = m.sku || `${(m.brand || 'ITM').slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
    const nextSpecs = { ...(m.specs || {}) };
    if (m.ram) nextSpecs.ram = m.ram;
    if (m.storage) nextSpecs.storage = m.storage;
    if (m.color) nextSpecs.color = m.color;
    const schema = CATEGORY_SCHEMAS[m.category] || CATEGORY_SCHEMAS.Smartphone;
    setNewForm((f) => ({
      ...f,
      brand: m.brand || f.brand,
      model: m.model || f.model,
      category: m.category || f.category,
      serialType: schema.serialType,
      serialized: schema.serialType !== 'none',
      variantLabel: m.variantLabel || f.variantLabel,
      ram: m.ram || f.ram,
      storage: m.storage || f.storage,
      color: m.color || f.color,
      sku: m.sku || f.sku,
      barcode: m.barcode || barcodeLookup.trim() || f.barcode,
      internalBarcode: m.internalBarcode || generateInternalBarcode(m.brand, m.model, nextSku),
      hsn: m.hsn || f.hsn,
      taxRate: m.taxRate ?? f.taxRate,
      mrp: m.mrp || f.mrp,
      purchasePrice: m.purchasePrice || f.purchasePrice,
      landedCost: m.purchasePrice || f.landedCost,
      sellingPrice: m.sellingPrice || f.sellingPrice,
      warranty: m.warranty || f.warranty,
      assignedPolicyIds: m.assignedPolicyIds || f.assignedPolicyIds,
      specs: nextSpecs,
    }));
    setLookupMsg(`Autofilled ${m.brand} ${m.model} (${m.variantLabel}). Now scan IMEI(s) & confirm landed cost.`);
  };

  const handleAddProduct = (e) => {
    e.preventDefault();
    if (!newForm.brand || !newForm.model || !newForm.sellingPrice) {
      toast('Brand, model & selling price are required.', 'error');
      return;
    }
    const mergedSpecs = {
      ...(newForm.specs || {}),
      ...(newForm.ram ? { ram: newForm.ram } : {}),
      ...(newForm.storage ? { storage: newForm.storage } : {}),
      ...(newForm.color ? { color: newForm.color } : {}),
    };
    const internalBarcode = newForm.internalBarcode || generateInternalBarcode(newForm.brand, newForm.model, newForm.sku);
    const bulkList = String(newForm.bulkImeis || '')
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const extraSeen = new Set();
    const res = addRetailProduct({
      ...newForm,
      specs: mergedSpecs,
      internalBarcode,
      landedCost: Number(newForm.landedCost) || Number(newForm.purchasePrice) || 0,
    }, extraSeen);
    if (res.ok) {
      if (bulkList.length > 0) {
        toast(`Saved primary unit + ${bulkList.length} bulk IMEI(s) into inventory.`, 'success');
      }
      setShowAdd(false);
      setBarcodeLookup('');
      setLookupHits([]);
      setLookupMsg('');
      setNewForm({
        brand: '', model: '', category: 'Smartphone', serialized: true, serialType: 'imei',
        variantLabel: '', ram: '', storage: '', color: '', sku: '', barcode: '', internalBarcode: '', specs: {},
        mrp: '', purchasePrice: '', landedCost: '', sellingPrice: '', imei1: '', imei2: '', serial: '', bulkImeis: '',
        supplierId: '', purchaseInvoice: '', purchaseDate: new Date().toISOString().slice(0, 10), batchNo: '',
        hsn: '8517', warranty: '1 Year Brand Warranty', assignedPolicyIds: [],
        qty: 5, reorderLevel: 2, taxRate: 18, branchId: 'b1', location: 'Shelf A1', condition: 'Sealed New',
      });
    }
  };

  const handleAddUnit = (e) => {
    e.preventDefault();
    if (!unitModal) return;
    if (unitModal.product.serialized && !unitForm.imei1.trim()) {
      toast('IMEI 1 is required for serialized devices.', 'error');
      return;
    }
    const res = addUnitToVariant(unitModal.product.id, unitModal.variant.id, {
      ...unitForm,
      label: `${unitModal.product.brand} ${unitModal.product.model} · ${unitModal.variant.label}`,
      sku: unitModal.variant.sku,
    });
    if (res.ok) {
      setUnitModal(null);
      setUnitForm({ imei1: '', imei2: '', serial: '', qty: 5, branchId: 'b1', location: 'Shelf A2', condition: 'Sealed New', cost: '' });
    }
  };

  const handleUpdateUnitStatus = (productId, variantId, unitId, status) => {
    updateUnitStatus(productId, variantId, unitId, status);
  };

  const handleTransferUnit = () => {
    if (!transferModal) return;
    updateState((prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        if (p.id !== transferModal.productId) return p;
        return {
          ...p,
          variants: p.variants.map((v) => {
            if (v.id !== transferModal.variantId) return v;
            return {
              ...v,
              units: v.units.map((u) => (u.id === transferModal.unit.id ? { ...u, branchId: transferBranch } : u)),
            };
          }),
        };
      }),
      stockMovements: [
        {
          id: `SM-${Date.now().toString().slice(-4)}`,
          date: new Date().toISOString().slice(0, 16).replace('T', ' '),
          item: `${transferModal.unit.brand} ${transferModal.unit.model} (IMEI ${transferModal.unit.imei1})`,
          sku: 'TRANSFER',
          qty: 0,
          reason: `Transferred to ${prev.branches.find((b) => b.id === transferBranch)?.name || transferBranch}`,
          branchId: transferBranch,
        },
        ...prev.stockMovements,
      ],
    }));
    toast('Stock transferred between branches.', 'success');
    setTransferModal(null);
  };

  const handleImportCSV = () => {
    const lines = csvText.trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return toast('Provide header + at least one row.', 'error');
    const headers = parseCSVLine(lines[0]);
    const seenIds = new Set();
    let imported = 0;
    let skipped = 0;
    for (let i = 1; i < lines.length; i += 1) {
      const cols = parseCSVLine(lines[i]);
      const row = {};
      headers.forEach((h, idx) => { row[h] = cols[idx] || ''; });
      if (row.brand && row.model && row.sellingPrice) {
        const schema = CATEGORY_SCHEMAS[row.category] || CATEGORY_SCHEMAS.Smartphone;
        const res = addRetailProduct({
          brand: row.brand, model: row.model, category: row.category || 'Smartphone',
          serialType: row.imei1 ? 'imei' : row.serial ? 'serial' : schema.serialType,
          serialized: !!(row.imei1 || row.serial || schema.serialType !== 'none'),
          variantLabel: row.variant || 'Standard',
          imei1: row.imei1 || '', serial: row.serial || '', purchasePrice: row.purchasePrice || 0,
          sellingPrice: row.sellingPrice || 0, qty: Number(row.qty) || 1,
        }, seenIds);
        if (res.ok) imported += 1;
        else skipped += 1;
      } else skipped += 1;
    }
    setCsvModal(false);
    toast(`CSV import finished: ${imported} added, ${skipped} skipped/duplicate.`, imported > 0 ? 'success' : 'warning');
  };

  const exportStockCSV = () => {
    const rows = [];
    state.products.forEach((p) => {
      p.variants.forEach((v) => {
        const qty = p.serialized
          ? v.units.filter((u) => u.status === 'Available').length
          : Object.values(v.qtyByBranch || {}).reduce((a, b) => a + Number(b), 0);
        rows.push({
          Brand: p.brand, Model: p.model, Category: p.category, Variant: v.label, SKU: v.sku,
          AvailableQty: qty, SellingPrice: v.sellingPrice,
          ...(canViewPurchasePrice ? { PurchasePrice: v.purchasePrice } : {}),
          PublishedOnCellio: v.published ? 'Yes' : 'No',
        });
      });
    });
    downloadCSV('cellio-retail-stock.csv', rows);
  };

  const getBranchName = (id) => state.branches.find((b) => b.id === id)?.name || id;

  return (
    <div>
      <PageHeader
        title="Product Inventory & IMEI"
        subtitle="3-level hierarchy: Product Model → Variant → Individual Serialized Unit (IMEI) or Quantity Stock."
        actions={
          <>
            <Button variant="secondary" size="sm" icon={Upload} onClick={() => setCsvModal(true)} disabled={!can('inventory', 'create')}>
              Import CSV
            </Button>
            <Button variant="secondary" size="sm" icon={Download} onClick={exportStockCSV}>
              Export CSV
            </Button>
            {can('inventory', 'create') && (
              <Button size="sm" icon={Plus} onClick={() => setShowAdd(true)}>
                Add Stock
              </Button>
            )}
          </>
        }
      />

      <div className="mb-4 flex flex-col sm:flex-row gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Search model, SKU, barcode or IMEI..." className="flex-1" />
        <select className="input-base sm:w-52" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="All">All Categories</option>
          {PRODUCT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <Tabs
        className="mb-4"
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'catalog', label: 'Models & Variants', count: filteredProducts.length },
          { id: 'imei', label: 'IMEI Unit Registry', count: allUnits.length, icon: Barcode },
          { id: 'ageing', label: 'Stock Ageing & Dead Stock', count: agedUnits.filter((u) => u.ageDays > 60).length, icon: AlertTriangle },
          { id: 'movements', label: 'Movement History', count: state.stockMovements.length, icon: History },
        ]}
      />

      {tab === 'catalog' && (
        <div className="space-y-3">
          {filteredProducts.length === 0 ? (
            <EmptyState title="No products match your filter" description="Try clearing your search or add new stock." />
          ) : (
            filteredProducts.map((p) => {
              const isOpen = !!expanded[p.id];
              const totalAvail = p.variants.reduce((sum, v) => {
                if (p.serialized) return sum + v.units.filter((u) => u.status === 'Available' && branchMatch(u.branchId)).length;
                const qty = state.activeBranchId === 'all'
                  ? Object.values(v.qtyByBranch || {}).reduce((a, b) => a + Number(b), 0)
                  : Number(v.qtyByBranch?.[state.activeBranchId] || 0);
                return sum + qty;
              }, 0);
              const isLow = totalAvail <= (p.reorderLevel || 2);

              return (
                <div key={p.id} className="card-base overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpanded((prev) => ({ ...prev, [p.id]: !isOpen }))}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#EFF5FF]/40 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isOpen ? <ChevronDown className="h-4 w-4 text-[#64748B]" /> : <ChevronRight className="h-4 w-4 text-[#64748B]" />}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-[#172033]">{p.brand} {p.model}</span>
                          <Badge tone="blue">{p.category}</Badge>
                          <Badge tone="slate">{p.serialized ? 'IMEI Serialized' : 'Quantity Based'}</Badge>
                          {isLow && <Badge tone="red">Low Stock</Badge>}
                        </div>
                        <div className="text-[11px] text-[#64748B] mt-0.5">
                          {p.variants.length} variant(s) · GST {p.taxRate}% · HSN {p.hsn} · {p.warranty}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold text-[#172033] tabular">{totalAvail} avail.</div>
                      <div className="text-[11px] text-[#64748B]">Reorder at {p.reorderLevel}</div>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-[#E2E8F0] divide-y divide-slate-100 bg-slate-50/40">
                      {p.variants.map((v) => {
                        const avail = p.serialized
                          ? v.units.filter((u) => u.status === 'Available' && branchMatch(u.branchId)).length
                          : state.activeBranchId === 'all'
                          ? Object.values(v.qtyByBranch || {}).reduce((a, b) => a + Number(b), 0)
                          : Number(v.qtyByBranch?.[state.activeBranchId] || 0);
                        const margin = v.sellingPrice - v.purchasePrice;
                        return (
                          <div key={v.id} className="p-4">
                            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs font-bold text-[#172033]">{v.label}</span>
                                  <span className="text-[11px] font-mono text-[#64748B]">SKU: {v.sku}</span>
                                  {v.published && (
                                    <Badge tone="green"><CheckCircle2 className="h-3 w-3" /> Live on Cellio ({v.publicQty})</Badge>
                                  )}
                                </div>
                                <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#475569] tabular">
                                  <span>MRP: <strong>{formatINR(v.mrp)}</strong></span>
                                  <span>Sell: <strong className="text-[#103FA3]">{formatINR(v.sellingPrice)}</strong></span>
                                  {canViewPurchasePrice && <span>Cost: <strong>{formatINR(v.purchasePrice)}</strong></span>}
                                  {canViewMargins && <span className="text-[#16865B]">Margin: <strong>{formatINR(margin)}</strong></span>}
                                  <span>Stock: <strong>{avail}</strong></span>
                                </div>
                                {v.specs && Object.keys(v.specs).length > 0 && (
                                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                                    {Object.entries(v.specs).filter(([, val]) => val && val !== '-').map(([k, val]) => (
                                      <span key={k} className="rounded bg-white border border-[#E2E8F0] px-1.5 py-0.5 text-[10px] text-[#475569]">
                                        <span className="capitalize text-[#94A3B8]">{k}:</span> {val}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                              <div className="flex flex-wrap gap-2 shrink-0">
                                <Button variant="ghost" size="xs" onClick={() => confirmVariantStock(p.id, v.id)}>
                                  Confirm Stock ({v.lastStockConfirmedAt?.slice(5) || '—'})
                                </Button>
                                {can('inventory', 'create') && (
                                  <Button variant="secondary" size="xs" icon={Plus} onClick={() => setUnitModal({ product: p, variant: v })}>
                                    {p.serialized ? (p.serialType === 'serial' ? 'Add Serial Unit' : 'Add IMEI Unit') : 'Add Qty'}
                                  </Button>
                                )}
                                {can('marketplace', 'edit') && (
                                  <Button
                                    variant={v.published ? 'ghost' : 'soft'}
                                    size="xs"
                                    icon={Store}
                                    onClick={() => togglePublishVariant(p.id, v.id, !v.published, v.sellingPrice)}
                                  >
                                    {v.published ? 'Unpublish' : 'List on Cellio'}
                                  </Button>
                                )}
                              </div>
                            </div>

                            {p.serialized && v.units.length > 0 && (
                              <div className="mt-3 overflow-x-auto rounded-lg border border-[#E2E8F0] bg-white">
                                <table className="w-full text-[11px]">
                                  <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                                    <tr>
                                      <th className="px-3 py-2 text-left font-semibold">IMEI 1 / 2</th>
                                      <th className="px-3 py-2 text-left font-semibold">Branch &amp; Location</th>
                                      <th className="px-3 py-2 text-left font-semibold">Condition</th>
                                      <th className="px-3 py-2 text-left font-semibold">Purchased</th>
                                      <th className="px-3 py-2 text-left font-semibold">Status</th>
                                      <th className="px-3 py-2 text-right font-semibold">Actions</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {v.units.filter((u) => branchMatch(u.branchId)).map((u) => (
                                      <tr key={u.id}>
                                        <td className="px-3 py-2 font-mono text-[#172033]">
                                          <div>{u.imei1}</div>
                                          {u.imei2 && <div className="text-[#94A3B8]">{u.imei2}</div>}
                                        </td>
                                        <td className="px-3 py-2 text-[#475569]">
                                          <div>{getBranchName(u.branchId)}</div>
                                          <div className="text-[#94A3B8]">{u.location}</div>
                                        </td>
                                        <td className="px-3 py-2 text-[#475569]">{u.condition}</td>
                                        <td className="px-3 py-2 text-[#64748B] tabular">{u.purchaseDate}</td>
                                        <td className="px-3 py-2">
                                          {can('inventory', 'edit') && (STOCK_STATE_TRANSITIONS[u.status] || []).length > 0 ? (
                                            <select
                                              className="rounded border border-[#E2E8F0] bg-white px-1.5 py-0.5 text-[11px] font-semibold"
                                              value={u.status}
                                              onChange={(e) => handleUpdateUnitStatus(p.id, v.id, u.id, e.target.value)}
                                            >
                                              <option value={u.status}>{u.status}</option>
                                              {(STOCK_STATE_TRANSITIONS[u.status] || []).map((st) => <option key={st} value={st}>→ {st}</option>)}
                                            </select>
                                          ) : (
                                            <StatusPill status={u.status} />
                                          )}
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                          {can('inventory', 'edit') && state.branches.length > 1 && u.status === 'Available' && (
                                            <Button variant="ghost" size="xs" icon={ArrowLeftRight} onClick={() => setTransferModal({ productId: p.id, variantId: v.id, unit: { ...u, brand: p.brand, model: p.model } })}>
                                              Transfer
                                            </Button>
                                          )}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'imei' && (
        <Card bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold">IMEI 1</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Device</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Branch</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Purchase Date</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allUnits.map((u) => (
                  <tr key={u.id} className="hover:bg-[#EFF5FF]/40">
                    <td className="px-4 py-2.5 font-mono font-semibold text-[#103FA3]">{u.imei1}</td>
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-[#172033]">{u.brand} {u.model}</div>
                      <div className="text-[11px] text-[#64748B]">{u.variantLabel}</div>
                    </td>
                    <td className="px-4 py-2.5 text-[#475569]">{getBranchName(u.branchId)}</td>
                    <td className="px-4 py-2.5 text-[#64748B] tabular">{u.purchaseDate}</td>
                    <td className="px-4 py-2.5"><StatusPill status={u.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'ageing' && (
        <Card title="Inventory Ageing (Available Serialized Units)" subtitle="Devices held over 60 days are flagged as dead stock risk." bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold">Device &amp; IMEI</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Purchased</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Age</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Bucket</th>
                  {canViewPurchasePrice && <th className="px-4 py-2.5 text-right font-semibold">Locked Capital</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {agedUnits.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-[#172033]">{u.brand} {u.model} · {u.variantLabel}</div>
                      <div className="font-mono text-[11px] text-[#64748B]">{u.imei1}</div>
                    </td>
                    <td className="px-4 py-2.5 tabular text-[#475569]">{u.purchaseDate}</td>
                    <td className="px-4 py-2.5 font-bold tabular">{u.ageDays} days</td>
                    <td className="px-4 py-2.5">
                      <Badge tone={u.ageDays > 60 ? 'red' : u.ageDays > 30 ? 'amber' : 'green'}>
                        {u.ageDays > 60 ? 'Dead Stock (60d+)' : u.ageDays > 30 ? 'Mid (31–60d)' : 'Fresh (0–30d)'}
                      </Badge>
                    </td>
                    {canViewPurchasePrice && <td className="px-4 py-2.5 text-right font-semibold tabular">{formatINR(u.cost)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'movements' && (
        <Card title="Stock Movement & Audit History" bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold">Date / Time</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Item</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Qty Delta</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.stockMovements.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-2.5 tabular text-[#64748B]">{m.date}</td>
                    <td className="px-4 py-2.5 font-semibold text-[#172033]">{m.item} <span className="font-mono text-[10px] text-[#94A3B8]">({m.sku})</span></td>
                    <td className={`px-4 py-2.5 font-bold tabular ${m.qty < 0 ? 'text-[#C93636]' : m.qty > 0 ? 'text-[#16865B]' : 'text-[#64748B]'}`}>{m.qty > 0 ? `+${m.qty}` : m.qty}</td>
                    <td className="px-4 py-2.5 text-[#475569]">{m.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Privacy reminder */}
      {!canViewPurchasePrice && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-2.5 text-xs text-[#103FA3]">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>Purchase prices &amp; profit margins are hidden for your current role (<strong>{state.activeRole.replace(/_/g, ' ')}</strong>).</span>
        </div>
      )}

      {/* Guided IMEI & Barcode-First Onboarding Modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add New Product / Stock (IMEI & Barcode First)" size="xl">
        <form onSubmit={handleAddProduct} className="space-y-4">
          {/* Step 1: Barcode / Model Lookup from Master Catalogue */}
          <div className="rounded-xl border-2 border-[#DCE8FF] bg-[#EFF5FF]/60 p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-[#103FA3]">
              <span className="flex items-center gap-1.5"><ScanBarcode className="h-4 w-4" /> Step 1: Scan Box Barcode / Search Cellio Master Catalogue</span>
              <span className="text-[10px] font-semibold text-[#64748B]">Box barcode = model/variant · IMEI = unique unit</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={barcodeLookup}
                onChange={(e) => { setBarcodeLookup(e.target.value); handleCatalogueFetch(e.target.value); }}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleCatalogueFetch(barcodeLookup); } }}
                placeholder="Scan box barcode, SKU, model code (e.g. A2633), or phone name..."
                className="input-base flex-1 bg-white"
              />
              <Button type="button" size="sm" variant="secondary" onClick={() => handleCatalogueFetch(barcodeLookup)}>Fetch</Button>
            </div>
            {lookupMsg && <div className="text-[11px] font-medium text-[#103FA3]">{lookupMsg}</div>}
            {lookupHits.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {lookupHits.map((m, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => applyCatalogueMatch(m)}
                    className="rounded-lg border border-[#1458DD]/40 bg-white px-2.5 py-1.5 text-left text-[11px] hover:bg-[#1458DD] hover:text-white transition cursor-pointer"
                  >
                    <strong>{m.brand} {m.model}</strong> · {m.variantLabel}
                    <span className="ml-1 opacity-75">({m.source === 'merchant_inventory' ? 'Your Stock' : 'Catalogue'})</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div><label className="label-base">Brand *</label><input className="input-base" required value={newForm.brand} onChange={(e) => setNewForm({ ...newForm, brand: e.target.value })} placeholder="e.g. Samsung" /></div>
            <div><label className="label-base">Model *</label><input className="input-base" required value={newForm.model} onChange={(e) => setNewForm({ ...newForm, model: e.target.value })} placeholder="e.g. Galaxy A36 5G" /></div>
            <div>
              <label className="label-base">Category (Extensible Schema)</label>
              <select className="input-base" value={newForm.category} onChange={(e) => {
                const c = e.target.value;
                const schema = CATEGORY_SCHEMAS[c] || CATEGORY_SCHEMAS.Smartphone;
                setNewForm({ ...newForm, category: c, serialType: schema.serialType, serialized: schema.serialType !== 'none', specs: {}, assignedPolicyIds: [] });
              }}>
                {PRODUCT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div><label className="label-base">Variant Label</label><input className="input-base" value={newForm.variantLabel} onChange={(e) => setNewForm({ ...newForm, variantLabel: e.target.value })} placeholder="e.g. 8/128GB · Awesome Lime" /></div>
            <div><label className="label-base">RAM</label><input className="input-base" value={newForm.ram} onChange={(e) => setNewForm({ ...newForm, ram: e.target.value })} placeholder="e.g. 8GB" /></div>
            <div><label className="label-base">Storage</label><input className="input-base" value={newForm.storage} onChange={(e) => setNewForm({ ...newForm, storage: e.target.value })} placeholder="e.g. 128GB" /></div>
            <div><label className="label-base">Colour</label><input className="input-base" value={newForm.color} onChange={(e) => setNewForm({ ...newForm, color: e.target.value })} placeholder="e.g. Midnight Blue" /></div>
            <div><label className="label-base">SKU</label><input className="input-base" value={newForm.sku} onChange={(e) => setNewForm({ ...newForm, sku: e.target.value })} placeholder="Auto-generated if blank" /></div>
            <div><label className="label-base">Product Box Barcode (Model)</label><input className="input-base font-mono" value={newForm.barcode} onChange={(e) => setNewForm({ ...newForm, barcode: e.target.value })} placeholder="EAN/UPC (not unique per unit)" /></div>
            <div><label className="label-base">Internal Cellio Barcode</label><input className="input-base font-mono" value={newForm.internalBarcode || generateInternalBarcode(newForm.brand, newForm.model, newForm.sku)} onChange={(e) => setNewForm({ ...newForm, internalBarcode: e.target.value })} /></div>
            <div><label className="label-base">HSN Code</label><input className="input-base font-mono" value={newForm.hsn} onChange={(e) => setNewForm({ ...newForm, hsn: e.target.value })} /></div>
            <div><label className="label-base">GST Rate (%)</label><input className="input-base tabular" type="number" min="0" max="28" value={newForm.taxRate} onChange={(e) => setNewForm({ ...newForm, taxRate: Number(e.target.value) })} /></div>
          </div>

          {/* Purchase, Landed Cost & Pricing */}
          <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-2.5 rounded-xl bg-slate-50 p-3 border border-[#E2E8F0]">
            <div>
              <label className="label-base">Supplier</label>
              <select className="input-base text-xs" value={newForm.supplierId} onChange={(e) => setNewForm({ ...newForm, supplierId: e.target.value })}>
                <option value="">Select Supplier</option>
                {state.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div><label className="label-base">Purchase Inv #</label><input className="input-base text-xs font-mono" value={newForm.purchaseInvoice} onChange={(e) => setNewForm({ ...newForm, purchaseInvoice: e.target.value })} placeholder="e.g. SUP-881" /></div>
            <div><label className="label-base">Purchase Date</label><input className="input-base text-xs" type="date" value={newForm.purchaseDate} onChange={(e) => setNewForm({ ...newForm, purchaseDate: e.target.value })} /></div>
            <div><label className="label-base">Purchase Price (₹)</label><input className="input-base text-xs tabular" type="number" value={newForm.purchasePrice} onChange={(e) => setNewForm({ ...newForm, purchasePrice: e.target.value, landedCost: newForm.landedCost || e.target.value })} /></div>
            <div><label className="label-base">Landed Cost (₹)</label><input className="input-base text-xs tabular" type="number" value={newForm.landedCost} onChange={(e) => setNewForm({ ...newForm, landedCost: e.target.value })} /></div>
            <div><label className="label-base">Selling Price (₹) *</label><input className="input-base text-xs tabular" type="number" required value={newForm.sellingPrice} onChange={(e) => setNewForm({ ...newForm, sellingPrice: e.target.value })} /></div>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-[#172033]">
            <input type="checkbox" checked={newForm.serialized} onChange={(e) => setNewForm({ ...newForm, serialized: e.target.checked, serialType: e.target.checked ? 'imei' : 'none' })} />
            Serialized IMEI tracking (disable for chargers, tempered glass, cases, etc.)
          </label>

          {/* Category-specific technical specs */}
          {CATEGORY_SCHEMAS[newForm.category]?.specFields?.length > 0 && (
            <div className="grid sm:grid-cols-3 gap-2.5 rounded-xl bg-[#EFF5FF]/40 p-3 border border-[#DCE8FF]">
              {CATEGORY_SCHEMAS[newForm.category].specFields.map((fk) => (
                <div key={fk}>
                  <label className="label-base">{CATEGORY_SCHEMAS[newForm.category].specLabels[fk] || fk}</label>
                  <input className="input-base text-xs py-1.5" value={newForm.specs?.[fk] || ''} onChange={(e) => setNewForm({ ...newForm, specs: { ...(newForm.specs || {}), [fk]: e.target.value } })} />
                </div>
              ))}
            </div>
          )}

          {newForm.serialType === 'imei' ? (
            <div className="space-y-2.5 rounded-xl bg-slate-50 p-3 border border-[#E2E8F0]">
              <div className="grid sm:grid-cols-3 gap-3">
                <div><label className="label-base">IMEI 1 (Unique Device ID)</label><input className="input-base font-mono" value={newForm.imei1} onChange={(e) => setNewForm({ ...newForm, imei1: e.target.value })} placeholder="15-digit IMEI" /></div>
                <div><label className="label-base">IMEI 2 (optional)</label><input className="input-base font-mono" value={newForm.imei2} onChange={(e) => setNewForm({ ...newForm, imei2: e.target.value })} /></div>
                <div><label className="label-base">Serial No. (optional)</label><input className="input-base font-mono" value={newForm.serial} onChange={(e) => setNewForm({ ...newForm, serial: e.target.value })} /></div>
              </div>
              <div>
                <label className="label-base">Bulk Scan Additional IMEIs (one per line or comma-separated — optional)</label>
                <textarea
                  className="input-base font-mono h-16 text-[11px]"
                  value={newForm.bulkImeis}
                  onChange={(e) => setNewForm({ ...newForm, bulkImeis: e.target.value })}
                  placeholder={'356789012345601\n356789012345602'}
                />
              </div>
              <div className="text-[11px] text-[#64748B]">Duplicates are blocked across this batch and all merchant stock.</div>
            </div>
          ) : newForm.serialType === 'serial' ? (
            <div className="grid sm:grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 border border-[#E2E8F0]">
              <div><label className="label-base">Serial / Service Tag (No IMEI needed)</label><input className="input-base font-mono" value={newForm.serial} onChange={(e) => setNewForm({ ...newForm, serial: e.target.value })} placeholder="e.g. C02MBA3M0019X" /></div>
              <div><label className="label-base">Storage Location</label><input className="input-base" value={newForm.location} onChange={(e) => setNewForm({ ...newForm, location: e.target.value })} /></div>
            </div>
          ) : (
            <div className="grid sm:grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3 border border-[#E2E8F0]">
              <div><label className="label-base">Opening Quantity</label><input className="input-base" type="number" min="1" value={newForm.qty} onChange={(e) => setNewForm({ ...newForm, qty: e.target.value })} /></div>
              <div><label className="label-base">Batch Number (optional)</label><input className="input-base font-mono" value={newForm.batchNo} onChange={(e) => setNewForm({ ...newForm, batchNo: e.target.value })} /></div>
              <div><label className="label-base">Reorder Level</label><input className="input-base" type="number" min="0" value={newForm.reorderLevel} onChange={(e) => setNewForm({ ...newForm, reorderLevel: e.target.value })} /></div>
            </div>
          )}

          {/* Product-Wise Policy Assignment (Strictly Category Validated!) */}
          <div className="rounded-xl border border-[#DCE8FF] bg-[#F8FAFD] p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-[#172033]">
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-[#16865B]" /> Assign Warranty &amp; Policies ({newForm.category})</span>
              <input
                className="input-base h-7 py-0.5 text-[11px] w-56"
                value={newForm.warranty}
                onChange={(e) => setNewForm({ ...newForm, warranty: e.target.value })}
                placeholder="Warranty summary label"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-1.5 text-[11px]">
              {(state.policies || DEFAULT_POLICY_TEMPLATES)
                .filter((pol) => validatePolicyAssignment(pol, newForm.category).allowed)
                .map((pol) => {
                  const checked = (newForm.assignedPolicyIds || []).includes(pol.id);
                  return (
                    <label key={pol.id} className={`flex items-start gap-2 rounded-lg border p-2 cursor-pointer ${checked ? 'border-[#1458DD] bg-[#EFF5FF]' : 'border-[#E2E8F0] bg-white'}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => setNewForm((f) => {
                          const cur = f.assignedPolicyIds || [];
                          return { ...f, assignedPolicyIds: cur.includes(pol.id) ? cur.filter((x) => x !== pol.id) : [...cur, pol.id] };
                        })}
                        className="mt-0.5 accent-[#1458DD]"
                      />
                      <div>
                        <div className="font-bold text-[#172033]">{pol.name}</div>
                        <div className="text-[10px] text-[#64748B]">{pol.provider} {pol.durationMonths > 0 ? `· ${pol.durationMonths} mo` : ''} {pol.windowDays > 0 ? `· ${pol.windowDays} days` : ''}</div>
                      </div>
                    </label>
                  );
                })}
            </div>
            <div className="text-[10px] text-[#64748B]">Only active policies compatible with <strong>{newForm.category}</strong> are shown (New vs Used policies stay isolated).</div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button type="submit">Save Product &amp; Policies to Stock</Button>
          </div>
        </form>
      </Modal>

      {/* Add Unit / Restock Modal */}
      <Modal open={!!unitModal} onClose={() => setUnitModal(null)} title={unitModal ? `Restock: ${unitModal.product.brand} ${unitModal.product.model}` : ''} size="sm">
        {unitModal && (
          <form onSubmit={handleAddUnit} className="space-y-3">
            <p className="text-xs text-[#64748B]">{unitModal.variant.label}</p>
            {unitModal.product.serialized ? (
              <>
                <div><label className="label-base">IMEI 1 *</label><input className="input-base font-mono" required value={unitForm.imei1} onChange={(e) => setUnitForm({ ...unitForm, imei1: e.target.value })} /></div>
                <div><label className="label-base">IMEI 2 (optional)</label><input className="input-base font-mono" value={unitForm.imei2} onChange={(e) => setUnitForm({ ...unitForm, imei2: e.target.value })} /></div>
                <div><label className="label-base">Storage Location</label><input className="input-base" value={unitForm.location} onChange={(e) => setUnitForm({ ...unitForm, location: e.target.value })} /></div>
              </>
            ) : (
              <div><label className="label-base">Quantity to Add *</label><input className="input-base" type="number" min="1" required value={unitForm.qty} onChange={(e) => setUnitForm({ ...unitForm, qty: e.target.value })} /></div>
            )}
            <div>
              <label className="label-base">Branch</label>
              <select className="input-base" value={unitForm.branchId} onChange={(e) => setUnitForm({ ...unitForm, branchId: e.target.value })}>
                {state.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setUnitModal(null)}>Cancel</Button>
              <Button type="submit">Add to Inventory</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Transfer Modal */}
      <Modal open={!!transferModal} onClose={() => setTransferModal(null)} title="Transfer Stock Unit" size="sm">
        {transferModal && (
          <div className="space-y-3 text-xs">
            <p>Moving <strong>{transferModal.unit.brand} {transferModal.unit.model}</strong> (<span className="font-mono">{transferModal.unit.imei1}</span>)</p>
            <div>
              <label className="label-base">Destination Branch</label>
              <select className="input-base" value={transferBranch} onChange={(e) => setTransferBranch(e.target.value)}>
                {state.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setTransferModal(null)}>Cancel</Button>
              <Button onClick={handleTransferUnit}>Confirm Transfer</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* CSV Import Modal */}
      <Modal open={csvModal} onClose={() => setCsvModal(false)} title="Bulk CSV Stock Import" size="md">
        <div className="space-y-3 text-xs">
          <p className="text-[#64748B]">Paste CSV rows below (columns: <code>brand,model,category,variant,imei1,purchasePrice,sellingPrice</code>). Duplicate IMEIs are automatically blocked.</p>
          <textarea className="input-base font-mono h-36" value={csvText} onChange={(e) => setCsvText(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCsvModal(false)}>Cancel</Button>
            <Button onClick={handleImportCSV}>Import Rows</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
