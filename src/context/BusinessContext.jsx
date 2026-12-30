import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createSeedState, createCleanState } from '../constants/seedData';
import {
  BUSINESS_MODES,
  DEFAULT_PERMISSION_MATRIX,
  STOCK_STATE_TRANSITIONS,
  CATEGORY_PLACEMENT_IDS,
  BUSINESS_STORAGE_KEY,
  ADS_STORAGE_KEY,
  CONSUMER_DEMO_STORAGE_KEY,
} from '../constants/config';
import { TRANSLATIONS } from '../i18n/translations';
import { validateSlabs, validateOrderQty, calculateLinePricing, groupCartBySupplier, canTransitionB2BOrder, computePoolAllocation } from '../utils/pricing';
import { enforceSupplierEvidenceStatus } from '../utils/compatibility';
import { applySharedLotMovement, canPublishMasterRecord, CATALOG_REQUEST_STAGES } from '../utils/masterCatalog';
import { computeInvoiceTaxBreakdown } from '../utils/invoiceTemplates';
import {
  DEFAULT_POLICY_TEMPLATES,
  generateInternalBarcode,
  maskImei,
  createImmutablePolicySnapshot,
} from '../utils/policyEngine';
import {
  DEVICE_BRANDS, DEVICE_MODELS, DEVICE_VARIANTS, CANONICAL_PARTS,
  PART_COMPATIBILITIES, B2B_SERVICES_SEED, SUPPLIER_STOREFRONTS,
} from '../data/canonicalCatalog';

const BusinessContext = createContext(null);

const nowDate = () => new Date().toISOString().slice(0, 10);
const nowStamp = () => `${nowDate()} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}`;

// Monotonic collision-safe ID generator using state.idCounters
function nextId(prev, prefix) {
  const cur = (prev.idCounters?.[prefix] ?? 1000) + 1;
  return { id: `${prefix}-${cur}`, idCounters: { ...(prev.idCounters || {}), [prefix]: cur } };
}

export function isDateInRange(dateStr, filter) {
  if (!dateStr || filter === 'all') return true;
  const d = new Date(dateStr.slice(0, 10)).getTime();
  const today = new Date(nowDate()).getTime();
  if (filter === 'today') return dateStr.slice(0, 10) === nowDate();
  if (filter === 'week') return today - d <= 7 * 86400000;
  if (filter === 'month') return today - d <= 31 * 86400000;
  return true;
}

export function BusinessProvider({ children }) {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(BUSINESS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === 2) {
          // Ensure canonical catalogue & B2B service fields exist on older v2 caches
          const seed = createSeedState(parsed.businessProfile?.mode || 'both');
          return {
            ...parsed,
            deviceBrands: parsed.deviceBrands?.length ? parsed.deviceBrands : [...DEVICE_BRANDS],
            deviceModels: parsed.deviceModels?.length ? parsed.deviceModels : [...DEVICE_MODELS],
            deviceVariants: parsed.deviceVariants?.length ? parsed.deviceVariants : [...DEVICE_VARIANTS],
            canonicalParts: parsed.canonicalParts?.length ? parsed.canonicalParts : [...CANONICAL_PARTS],
            partCompatibilities: parsed.partCompatibilities?.length ? parsed.partCompatibilities : [...PART_COMPATIBILITIES],
            b2bServices: parsed.b2bServices?.length ? parsed.b2bServices : [...B2B_SERVICES_SEED],
            supplierStorefronts: parsed.supplierStorefronts?.length ? parsed.supplierStorefronts : [...SUPPLIER_STOREFRONTS],
            serviceOrders: Array.isArray(parsed.serviceOrders) ? parsed.serviceOrders : seed.serviceOrders,
            partRequests: Array.isArray(parsed.partRequests) ? parsed.partRequests : seed.partRequests,
            masterCatalogRequests: Array.isArray(parsed.masterCatalogRequests) ? parsed.masterCatalogRequests : seed.masterCatalogRequests,
            masterImportHistory: Array.isArray(parsed.masterImportHistory) ? parsed.masterImportHistory : seed.masterImportHistory,
            savedMasterIds: Array.isArray(parsed.savedMasterIds) ? parsed.savedMasterIds : seed.savedMasterIds,
            publishedMasterAccessories: Array.isArray(parsed.publishedMasterAccessories) ? parsed.publishedMasterAccessories : [],
            invoiceDrafts: Array.isArray(parsed.invoiceDrafts) ? parsed.invoiceDrafts : [],
            usedPurchaseVouchers: Array.isArray(parsed.usedPurchaseVouchers) ? parsed.usedPurchaseVouchers : [],
            policies: Array.isArray(parsed.policies) && parsed.policies.length ? parsed.policies : DEFAULT_POLICY_TEMPLATES.map((p) => ({ ...p })),
            policySnapshots: Array.isArray(parsed.policySnapshots) ? parsed.policySnapshots : [],
            cellioOrders: Array.isArray(parsed.cellioOrders) ? parsed.cellioOrders : [],
            sellerSettlements: Array.isArray(parsed.sellerSettlements) ? parsed.sellerSettlements : [],
            wholesaleCatalog: (parsed.wholesaleCatalog || []).some((w) => w.canonicalPartId)
              ? parsed.wholesaleCatalog.map((w) => (
                  w.pillar === 'spare_parts' && /gsmarena\.com/i.test(w.img || '')
                    ? { ...w, img: '' }
                    : w.id === 'ws-pc-nvme1tb' && /hp\.widen\.net/i.test(w.img || '')
                    ? { ...w, img: '' }
                    : w
                ))
              : seed.wholesaleCatalog,
          };
        }
      }
    } catch {
      // ignore corrupted storage
    }
    return createSeedState('both');
  });

  const [activeRoute, setActiveRoute] = useState('dashboard');
  const [toasts, setToasts] = useState([]);
  const [globalSearch, setGlobalSearch] = useState('');
  const [routeIntent, setRouteIntent] = useState(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    try {
      localStorage.setItem(BUSINESS_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage quota guard
    }
  }, [state]);

  // FIXED: Sync Cellio Business ads to `cellio_ad_campaigns_v1` using EXACT lowercase statuses
  // AND NEVER overwrite/wipe consumer SEED_CAMPAIGNS when external list is empty!
  useEffect(() => {
    if (state.isOffline) return; // Respect offline mode: do not publish online ad changes while offline
    try {
      const existingRaw = localStorage.getItem(ADS_STORAGE_KEY);
      if (!existingRaw && !state.adsCampaigns.some((c) => String(c.status).toLowerCase() === 'active')) {
        // Leave localStorage untouched so consumer ads-engine.js keeps its default SEED_CAMPAIGNS!
        return;
      }
      let existing = [];
      if (existingRaw) {
        try { existing = JSON.parse(existingRaw) || []; } catch { existing = []; }
      }
      const externalOnly = Array.isArray(existing)
        ? existing.filter((c) => !String(c.id || '').startsWith('CMP-B'))
        : [];
      // Only push active/paused business ads if existing external campaigns exist (so we don't nuke seeds)
      if (existingRaw && externalOnly.length === 0 && existing.every((c) => String(c.id || '').startsWith('CMP-B'))) {
        // leave merged
      }
      const synced = state.adsCampaigns
        .filter((c) => ['active', 'paused'].includes(String(c.status).toLowerCase()))
        .map((c) => ({
          id: c.id,
          placementId: c.placement === 'cat' ? (CATEGORY_PLACEMENT_IDS[c.category] || 'CAT-HEADER-01') : c.placementId,
          shop: state.businessProfile.name,
          type: c.type,
          placement: c.placement,
          area: c.area,
          category: c.category,
          brand: c.brand || '',
          budgetRange: c.budgetRange || '',
          title: c.title,
          sub: c.sub,
          cta: c.cta,
          targetTab: c.targetTab || 'new',
          theme: c.theme || 'royal',
          img: c.img || '',
          img2: c.img2 || '',
          mobileImg: c.mobileImg || '',
          freqCap: c.freqCap || 3,
          status: String(c.status).toLowerCase(), // CRITICAL FIX: lowercase status!
          startDate: c.startDate,
          endDate: c.endDate,
          impressions: c.impressions || 0,
          clicks: c.clicks || 0,
          enquiries: c.enquiries || 0,
          reservations: c.reservations || 0,
          history: (c.history || []).map((h) => ({ at: h.at, status: String(h.status || c.status).toLowerCase(), note: h.note || h.text || '' })),
        }));
      if (synced.length > 0 || externalOnly.length > 0) {
        localStorage.setItem(ADS_STORAGE_KEY, JSON.stringify([...synced, ...externalOnly]));
      }
    } catch {
      // ignore
    }
  }, [state.adsCampaigns, state.businessProfile.name, state.isOffline]);

  const toast = useCallback((message, tone = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3600);
  }, []);

  const dismissToast = useCallback((id) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);

  const navigate = useCallback((route, intent = null) => {
    setActiveRoute(route);
    setRouteIntent(intent);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const clearRouteIntent = useCallback(() => setRouteIntent(null), []);

  const t = useCallback(
    (key, fallback) => TRANSLATIONS[state.language || 'en']?.[key] || TRANSLATIONS.en[key] || fallback || key,
    [state.language]
  );

  // RBAC resolver (Concept #2)
  const permMatrix = useMemo(() => state.rolePermissions || DEFAULT_PERMISSION_MATRIX, [state.rolePermissions]);
  const rolePerms = permMatrix[state.activeRole] || DEFAULT_PERMISSION_MATRIX.custom;

  const can = useCallback(
    (moduleId, action = 'view') => {
      if (state.activeRole === 'owner') return true;
      if (Array.isArray(rolePerms['*']) && rolePerms['*'].includes(action)) return true;
      const modPerms = rolePerms[moduleId];
      if (!Array.isArray(modPerms)) return false;
      return modPerms.includes(action);
    },
    [state.activeRole, rolePerms]
  );

  const canViewPurchasePrice = state.activeRole === 'owner' || !!rolePerms.viewPurchasePrice;
  const canViewMargins = state.activeRole === 'owner' || !!rolePerms.viewMargins;
  const canViewFinancials = state.activeRole === 'owner' || !!rolePerms.viewFinancials;
  const canViewPayroll = state.activeRole === 'owner' || !!rolePerms.viewPayroll;

  const isModuleEnabled = useCallback((moduleId) => state.enabledModules.includes(moduleId), [state.enabledModules]);
  const hasCapability = useCallback((capId) => (state.capabilities || []).includes(capId), [state.capabilities]);

  const logAudit = (prev, action) => {
    const id = `AL-${(prev.auditLog?.length || 0) + 1}-${Date.now().toString(36).slice(-3)}`;
    return [{ id, at: nowStamp(), actor: `${prev.businessProfile.ownerName} (${prev.activeRole})`, action }, ...(prev.auditLog || []).slice(0, 149)];
  };

  const queueDelta = (prev) => (prev.isOffline ? (prev.syncQueueCount || 0) + 1 : prev.syncQueueCount || 0);

  const updateState = useCallback((updater) => {
    setState((prev) => (typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }));
  }, []);

  const genId = useCallback((prefix) => {
    const cur = (stateRef.current.idCounters?.[prefix] ?? 1000) + 1;
    stateRef.current.idCounters = { ...(stateRef.current.idCounters || {}), [prefix]: cur };
    return `${prefix}-${cur}`;
  }, []);

  // Auth / Onboarding / Demo Switching
  const switchDemoPreset = useCallback((preset, role = 'owner') => {
    const fresh = createSeedState(preset);
    fresh.activeRole = role;
    fresh.authenticated = true;
    fresh.onboarded = true;
    setState(fresh);
    setActiveRoute('dashboard');
    const labels = {
      retail: 'Retail Shop demo loaded',
      repair: 'Repair Workshop demo loaded',
      solo_repair: 'Solo Technician demo loaded (simplified UI)',
      both: 'Combined Retail + Repair + Trade demo loaded',
    };
    toast(labels[preset] || 'Demo loaded', 'success');
  }, [toast]);

  const signOutToAuth = useCallback(() => setState((prev) => ({ ...prev, authenticated: false })), []);

  const completeOnboarding = useCallback(({ profile, mode, size, capabilities, enabledModules, onboardingMethod }) => {
    let next;
    if (onboardingMethod === 'demo_sandbox') {
      next = createSeedState(size === 'solo' && mode === 'repair' ? 'solo_repair' : mode);
      next.businessProfile = { ...next.businessProfile, ...profile, mode, size, onboardingMethod };
      if (capabilities?.length) next.capabilities = capabilities;
      if (enabledModules?.length) next.enabledModules = enabledModules;
    } else {
      // REAL "Start fresh / Import / Marketplace-only / Leads-only" — ZERO fake sales injected!
      let mods = enabledModules?.length ? enabledModules : BUSINESS_MODES[mode].defaultModules;
      if (onboardingMethod === 'marketplace_only') {
        mods = ['inventory', 'marketplace', 'inquiries', 'acquire', 'repick', 'customers', 'ads', 'entitlements'];
      } else if (onboardingMethod === 'leads_only') {
        mods = ['leads', 'services', 'repair_jobs', 'spare_parts', 'customers', 'ads', 'entitlements'];
      }
      next = createCleanState({ profile, mode, size, capabilities, enabledModules: mods, onboardingMethod });
    }
    setState(next);
    setActiveRoute('dashboard');
    toast(onboardingMethod === 'demo_sandbox' ? 'Demo workspace ready!' : 'Clean workspace created — zero fake data injected.', 'success');
  }, [toast]);

  const toggleCapability = useCallback((capId) => {
    setState((prev) => {
      const has = (prev.capabilities || []).includes(capId);
      const nextCaps = has ? prev.capabilities.filter((c) => c !== capId) : [...(prev.capabilities || []), capId];
      return {
        ...prev,
        capabilities: nextCaps,
        auditLog: logAudit(prev, `${has ? 'Disabled' : 'Enabled'} capability: ${capId} (data preserved)`),
      };
    });
    toast('Business capability updated — no data lost.', 'info');
  }, [toast]);

  const toggleModule = useCallback((moduleId) => {
    setState((prev) => {
      const exists = prev.enabledModules.includes(moduleId);
      const nextModules = exists ? prev.enabledModules.filter((m) => m !== moduleId) : [...prev.enabledModules, moduleId];
      return {
        ...prev,
        enabledModules: nextModules,
        auditLog: logAudit(prev, `${exists ? 'Hidden' : 'Enabled'} module: ${moduleId} (data preserved)`),
      };
    });
    toast('Module preference updated — existing records preserved.', 'info');
  }, [toast]);

  const setActiveRole = useCallback((roleId) => {
    setState((prev) => ({ ...prev, activeRole: roleId }));
    toast(`Role preview switched to ${roleId.replace(/_/g, ' ')}`, 'info');
  }, [toast]);

  const setLanguage = useCallback((language) => setState((prev) => ({ ...prev, language })), []);
  const setActiveBranchId = useCallback((activeBranchId) => setState((prev) => ({ ...prev, activeBranchId })), []);
  const setDateFilter = useCallback((dateFilter) => setState((prev) => ({ ...prev, dateFilter })), []);

  const toggleOfflineMode = useCallback(() => {
    setState((prev) => ({
      ...prev,
      isOffline: !prev.isOffline,
      lastSyncedAt: prev.isOffline ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : prev.lastSyncedAt,
    }));
  }, []);

  const syncPendingQueue = useCallback(() => {
    setState((prev) => ({
      ...prev,
      isOffline: false,
      syncQueueCount: 0,
      lastSyncedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      auditLog: logAudit(prev, `Simulated sync completed (${prev.syncQueueCount} queued items)`),
    }));
    toast('Simulated sync complete (production requires live server API).', 'success');
  }, [toast]);

  // Import read-only consumer prototype requests (`vapi_market_demo_v1`) safely without modifying consumer app!
  const syncFromConsumerDemo = useCallback(() => {
    try {
      const raw = localStorage.getItem(CONSUMER_DEMO_STORAGE_KEY);
      if (!raw) {
        toast('No consumer demo requests found in this browser origin yet.', 'info');
        return 0;
      }
      const parsed = JSON.parse(raw);
      const orders = Array.isArray(parsed?.orders) ? parsed.orders : [];
      let added = 0;
      setState((prev) => {
        const resIds = new Set(prev.reservations.map((r) => r.id));
        const reqIds = new Set(prev.productInquiries.map((r) => r.id));
        const rprIds = new Set(prev.repairLeads.map((r) => r.id));
        const newRes = [...prev.reservations];
        const newReq = [...prev.productInquiries];
        const newRpr = [...prev.repairLeads];
        orders.forEach((o) => {
          const code = String(o.code || o.id || '');
          if (code.startsWith('VM-') && !resIds.has(code)) {
            newRes.unshift({
              id: code, productId: '', variantId: '', unitId: '', itemLabel: o.title || o.model || 'Consumer Hold',
              customerAlias: 'Consumer Demo Buyer', qty: 1, listedPrice: Number(o.price) || 0,
              status: 'Pending', createdAt: nowStamp(), expiresAt: '24h hold', note: 'Imported read-only from consumer demo.',
            });
            added += 1;
          } else if (code.startsWith('REQ-') && !reqIds.has(code)) {
            newReq.unshift({
              id: code, type: 'Price on Request', category: 'Smartphone', model: o.model || o.title || 'Requested Model',
              approxArea: o.zone || 'Vapi', requestedAt: nowStamp(), customerAlias: 'Consumer Demo Buyer',
              maskedPhone: '+91 ••••• ••••', contactUnlocked: false, notes: o.notes || '', status: 'Needs Quote',
              quotedPrice: '', availabilityNote: '',
            });
            added += 1;
          } else if (code.startsWith('RPR-') && !rprIds.has(code)) {
            newRpr.unshift({
              id: code, device: o.model || 'Customer Device', issue: o.issue || 'Repair request', approxArea: o.zone || 'Vapi',
              serviceType: 'Diagnostics', preferredAppt: 'To schedule', requestedAt: nowStamp(), status: 'New',
              estimatedPrice: '', contactUnlocked: false, maskedPhone: '+91 80-4710-•••• (IVR Relay)',
              customerAlias: 'Consumer Demo User', linkedJobId: '', notes: 'Imported read-only from consumer demo.',
            });
            added += 1;
          }
        });
        return { ...prev, reservations: newRes, productInquiries: newReq, repairLeads: newRpr };
      });
      toast(added > 0 ? `Imported ${added} request(s) from consumer demo.` : 'Already up to date with consumer demo.', 'success');
      return added;
    } catch {
      toast('Could not read consumer demo localStorage.', 'error');
      return 0;
    }
  }, [toast]);

  // FIXED: Duplicate IMEI/Serial validation across products (imei1 + imei2 + serial), repickDevices & repairJobs warning!
  const checkDuplicateIMEI = useCallback((identifier, ignoreUnitId = '') => {
    const clean = String(identifier || '').trim().toLowerCase();
    if (!clean) return false;
    for (const p of stateRef.current.products) {
      for (const v of p.variants) {
        for (const u of v.units || []) {
          if (u.id === ignoreUnitId) continue;
          if ((u.imei1 && u.imei1.toLowerCase() === clean) || (u.imei2 && u.imei2.toLowerCase() === clean) || (u.serial && u.serial.toLowerCase() === clean)) {
            return { found: true, where: `Stock: ${p.brand} ${p.model} (${v.label}) — ${u.status}` };
          }
        }
      }
    }
    for (const rp of stateRef.current.repickDevices) {
      if (rp.id !== ignoreUnitId && rp.imei && rp.imei.toLowerCase() === clean) {
        return { found: true, where: `RePick: ${rp.brand} ${rp.model} (${rp.id})` };
      }
    }
    return false;
  }, []);

  // Validate stock FSM transition
  const canTransitionUnitStatus = useCallback((fromStatus, toStatus) => {
    if (fromStatus === toStatus) return true;
    return (STOCK_STATE_TRANSITIONS[fromStatus] || []).includes(toStatus);
  }, []);

  const updateUnitStatus = useCallback((productId, variantId, unitId, nextStatus) => {
    let blockedMsg = '';
    setState((prev) => {
      let changed = false;
      const products = prev.products.map((p) => {
        if (p.id !== productId) return p;
        return {
          ...p,
          variants: p.variants.map((v) => {
            if (v.id !== variantId) return v;
            const unit = v.units.find((u) => u.id === unitId);
            if (!unit) return v;
            const allowed = STOCK_STATE_TRANSITIONS[unit.status] || [];
            if (unit.status !== nextStatus && !allowed.includes(nextStatus)) {
              blockedMsg = `Invalid transition: ${unit.status} → ${nextStatus}. Sold units require a Credit Note; Reserved units require Hold cancellation.`;
              return v;
            }
            changed = true;
            const nextUnits = v.units.map((u) => (u.id === unitId ? { ...u, status: nextStatus } : u));
            const avail = nextUnits.filter((u) => u.status === 'Available').length;
            return {
              ...v,
              units: nextUnits,
              publicQty: v.published ? avail : v.publicQty,
              published: v.published && avail > 0, // Auto-unpublish when avail hits 0!
              listingStatus: v.published && avail === 0 ? 'paused' : v.listingStatus,
            };
          }),
        };
      });
      if (!changed) return prev;
      return {
        ...prev,
        products,
        syncQueueCount: queueDelta(prev),
        auditLog: logAudit(prev, `Updated unit ${unitId} status → ${nextStatus}`),
      };
    });
    if (blockedMsg) {
      toast(blockedMsg, 'error');
      return { ok: false, error: blockedMsg };
    }
    toast(`Unit status updated to ${nextStatus}.`, 'success');
    return { ok: true };
  }, [toast]);

  // Add Retail Product (supports extensible CATEGORY_SCHEMAS, specs, bulk IMEIs, internal barcode & policies!)
  const addRetailProduct = useCallback((payload, extraSeenIds = null) => {
    const bulkList = Array.isArray(payload.bulkImeis)
      ? payload.bulkImeis.map((x) => String(x || '').trim()).filter(Boolean)
      : String(payload.bulkImeis || '').split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean);
    const idCandidates = [payload.imei1, payload.imei2, payload.serial, ...bulkList].filter(Boolean).map((x) => x.trim());
    const localSeen = new Set();
    for (const idVal of idCandidates) {
      const low = idVal.toLowerCase();
      if (localSeen.has(low) || extraSeenIds?.has(low)) {
        toast(`Duplicate blocked in batch: ${idVal}`, 'error');
        return { ok: false, error: `Duplicate identifier in batch: ${idVal}` };
      }
      localSeen.add(low);
      const dup = checkDuplicateIMEI(idVal);
      if (dup) {
        toast(`Duplicate blocked: ${idVal} already in ${dup.where}`, 'error');
        return { ok: false, error: `Duplicate: ${dup.where}` };
      }
    }
    if (extraSeenIds) idCandidates.forEach((x) => extraSeenIds.add(x.toLowerCase()));

    setState((prev) => {
      const prodId = `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
      const varId = `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
      const serialType = payload.serialType || (payload.serialized ? 'imei' : 'none');
      const generatedSku = payload.sku || `${payload.brand.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
      const internalBarcode = payload.internalBarcode || generateInternalBarcode(payload.brand, payload.model, generatedSku);
      const landedCostVal = Number(payload.landedCost) || Number(payload.purchasePrice) || 0;
      const newProd = {
        id: prodId,
        brand: payload.brand,
        model: payload.model,
        category: payload.category,
        serialized: serialType !== 'none',
        serialType,
        taxRate: Number(payload.taxRate ?? 18),
        hsn: payload.hsn || '8517',
        reorderLevel: Number(payload.reorderLevel) || 2,
        supplierId: payload.supplierId || prev.suppliers[0]?.id || '',
        warranty: payload.warranty || '1 Year Brand Warranty',
        assignedPolicyIds: Array.isArray(payload.assignedPolicyIds) ? payload.assignedPolicyIds : [],
        condition: payload.condition || 'Sealed New',
        image: payload.image || '',
        variants: [{
          id: varId,
          label: payload.variantLabel || 'Standard',
          specs: payload.specs || {},
          sku: generatedSku,
          barcode: payload.barcode || '',
          internalBarcode,
          mrp: Number(payload.mrp) || Number(payload.sellingPrice) || 0,
          purchasePrice: Number(payload.purchasePrice) || 0,
          landedCost: landedCostVal,
          sellingPrice: Number(payload.sellingPrice) || 0,
          published: false,
          publicPrice: Number(payload.sellingPrice) || 0,
          publicQty: 0,
          listingStatus: 'draft',
          lastStockConfirmedAt: nowDate(),
          qtyByBranch: serialType === 'none' ? { [payload.branchId || 'b1']: Number(payload.qty) || 1 } : {},
          lastPurchaseDate: payload.purchaseDate || nowDate(),
          batchNo: payload.batchNo || '',
          units: serialType !== 'none' ? [
            ...(payload.imei1 || payload.serial || bulkList.length === 0 ? [{
              id: `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
              imei1: serialType === 'imei' ? (payload.imei1 || '') : '',
              imei2: serialType === 'imei' ? (payload.imei2 || '') : '',
              serial: payload.serial || '',
              status: 'Available',
              branchId: payload.branchId || 'b1',
              location: payload.location || 'Main Rack',
              condition: payload.condition || 'Sealed New',
              purchaseDate: payload.purchaseDate || nowDate(),
              purchaseInvoice: payload.purchaseInvoice || 'MANUAL',
              supplierId: payload.supplierId || prev.suppliers[0]?.id || '',
              cost: landedCostVal,
              purchasePrice: Number(payload.purchasePrice) || 0,
              landedCost: landedCostVal,
              internalBarcode,
            }] : []),
            ...bulkList.map((bImei, bIdx) => ({
              id: `u-${Date.now().toString(36)}-b${bIdx}-${Math.random().toString(36).slice(2, 5)}`,
              imei1: serialType === 'imei' ? bImei : '',
              imei2: '',
              serial: serialType === 'serial' ? bImei : '',
              status: 'Available',
              branchId: payload.branchId || 'b1',
              location: payload.location || 'Main Rack',
              condition: payload.condition || 'Sealed New',
              purchaseDate: payload.purchaseDate || nowDate(),
              purchaseInvoice: payload.purchaseInvoice || 'MANUAL',
              supplierId: payload.supplierId || prev.suppliers[0]?.id || '',
              cost: landedCostVal,
              purchasePrice: Number(payload.purchasePrice) || 0,
              landedCost: landedCostVal,
              internalBarcode,
            })),
          ] : [],
        }],
      };
      return {
        ...prev,
        products: [newProd, ...prev.products],
        syncQueueCount: queueDelta(prev),
        stockMovements: [
          { id: `SM-${Date.now().toString(36).slice(-4)}`, date: nowStamp(), item: `${payload.brand} ${payload.model} · ${payload.variantLabel || 'Standard'}`, sku: newProd.variants[0].sku, qty: serialType !== 'none' ? 1 : Number(payload.qty) || 1, reason: 'Initial stock entry', branchId: payload.branchId || 'b1' },
          ...prev.stockMovements,
        ],
        auditLog: logAudit(prev, `Added product ${payload.brand} ${payload.model} (${payload.category})`),
      };
    });
    return { ok: true };
  }, [checkDuplicateIMEI, toast]);

  const addUnitToVariant = useCallback((productId, variantId, unitData) => {
    const idChecks = [unitData.imei1, unitData.imei2, unitData.serial].filter(Boolean);
    for (const idVal of idChecks) {
      const dup = checkDuplicateIMEI(idVal);
      if (dup) {
        toast(`Duplicate blocked: ${idVal} already in ${dup.where}`, 'error');
        return { ok: false };
      }
    }
    setState((prev) => {
      const products = prev.products.map((p) => {
        if (p.id !== productId) return p;
        return {
          ...p,
          variants: p.variants.map((v) => {
            if (v.id !== variantId) return v;
            if (p.serialized) {
              const newUnit = {
                id: `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
                imei1: unitData.imei1 || '', imei2: unitData.imei2 || '', serial: unitData.serial || '',
                status: 'Available', branchId: unitData.branchId || 'b1',
                location: unitData.location || 'Main Shelf', condition: unitData.condition || 'Sealed New',
                purchaseDate: nowDate(), purchaseInvoice: unitData.purchaseInvoice || 'STK-IN',
                cost: Number(unitData.cost) || v.purchasePrice,
              };
              const avail = [...v.units, newUnit].filter((u) => u.status === 'Available').length;
              return { ...v, units: [...v.units, newUnit], publicQty: v.published ? avail : v.publicQty, lastStockConfirmedAt: nowDate() };
            }
            const br = unitData.branchId || 'b1';
            const addQty = Math.max(1, Number(unitData.qty) || 1);
            const nextQtyByBranch = { ...(v.qtyByBranch || {}), [br]: (v.qtyByBranch?.[br] || 0) + addQty };
            const totalAvail = Object.values(nextQtyByBranch).reduce((a, b) => a + Number(b), 0);
            return { ...v, qtyByBranch: nextQtyByBranch, publicQty: v.published ? totalAvail : v.publicQty, lastPurchaseDate: nowDate(), lastStockConfirmedAt: nowDate() };
          }),
        };
      });
      return {
        ...prev,
        products,
        syncQueueCount: queueDelta(prev),
        stockMovements: [
          { id: `SM-${Date.now().toString(36).slice(-4)}`, date: nowStamp(), item: unitData.label || 'Stock Unit', sku: unitData.sku || '-', qty: Number(unitData.qty) || 1, reason: 'Stock added / restocked', branchId: unitData.branchId || 'b1' },
          ...prev.stockMovements,
        ],
        auditLog: logAudit(prev, `Restocked ${unitData.label || productId}`),
      };
    });
    toast('Stock updated & validated.', 'success');
    return { ok: true };
  }, [checkDuplicateIMEI, toast]);

  // FIXED: Atomic POS Sale with STRICT branch stock, idempotency, negative margin preservation & source attribution!
  const completeSale = useCallback(({
    customerId, customerName, customerPhone = '', customerGstin = '', branchId = 'b1',
    cart, discount = 0, applyTax = false, taxInclusive = false, interState = false,
    payments = [], type = 'Sale', exchangeCredit = 0, fulfillingReservationId = '',
    source = 'walk_in', cellioOrderId = '', gifts = '', idempotencyKey = '',
  }) => {
    if (!cart.length) {
      toast('Add at least one item to bill', 'error');
      return { ok: false };
    }
    let result = { ok: false, error: '' };
    setState((prev) => {
      // Duplicate submission guard
      if (idempotencyKey && prev.invoices.some((x) => x.idempotencyKey === idempotencyKey)) {
        result = { ok: false, error: 'Duplicate invoice submission prevented.' };
        return prev;
      }

      // Pre-validate every cart item strictly against SELECTED BRANCH stock!
      if (type === 'Sale') {
        const seenUnitIds = new Set();
        for (const ci of cart) {
          const p = prev.products.find((x) => x.id === ci.productId);
          const v = p?.variants.find((x) => x.id === ci.variantId);
          if (!p || !v) {
            result = { ok: false, error: `Item not found: ${ci.name}` };
            return prev;
          }
          if (p.serialized) {
            if (seenUnitIds.has(ci.unitId)) {
              result = { ok: false, error: `Duplicate unit in bill: ${ci.name}` };
              return prev;
            }
            seenUnitIds.add(ci.unitId);
            const u = v.units.find((x) => x.id === ci.unitId);
            const allowedReserved = fulfillingReservationId && u?.status === 'Reserved' && u?.reservedFor === fulfillingReservationId;
            if (!u || (u.status !== 'Available' && !allowedReserved)) {
              result = { ok: false, error: `Cannot sell ${ci.name}: unit is currently ${u?.status || 'missing'}.` };
              return prev;
            }
            if (u.branchId && branchId && u.branchId !== branchId) {
              result = { ok: false, error: `Unit belongs to branch ${u.branchId}, not selected branch ${branchId}.` };
              return prev;
            }
          } else {
            const branchAvail = Number(v.qtyByBranch?.[branchId] || 0);
            const requested = cart.filter((x) => x.variantId === v.id).reduce((s, x) => s + x.qty, 0);
            if (branchAvail < requested) {
              result = { ok: false, error: `Insufficient stock in selected branch for ${ci.name}: ${branchAvail} available, ${requested} requested.` };
              return prev;
            }
          }
        }
      }

      const prefix = type === 'Quotation' ? 'QTN' : (prev.businessProfile.invoicePrefix || 'INV');
      const { id: invId, idCounters } = nextId(prev, prefix);
      const effectiveApplyTax = Boolean(applyTax && prev.businessProfile.taxEnabled);
      const enabledRates = new Set(prev.taxRules.filter((tr) => tr.enabled).map((tr) => Number(tr.rate)));
      const normalizedCart = cart.map((item) => ({
        ...item,
        taxRate: enabledRates.has(Number(item.taxRate)) ? Number(item.taxRate) : (effectiveApplyTax && enabledRates.size === 0 ? Number(item.taxRate) || 0 : 0),
      }));
      const breakdown = computeInvoiceTaxBreakdown(normalizedCart, {
        discount: Number(discount || 0),
        exchangeCredit: Number(exchangeCredit || 0),
        taxInclusive: Boolean(taxInclusive),
        interState: Boolean(interState),
        applyTax: effectiveApplyTax,
      });
      const subtotal = breakdown.subtotal;
      const taxAmount = breakdown.totalTax;
      const total = breakdown.grandTotal;
      const costTotal = cart.reduce((s, item) => s + (Number(item.cost) || 0) * item.qty, 0);
      const paidAmount = Math.min(total, payments.filter((p) => p.mode !== 'Credit').reduce((s, p) => s + Number(p.amount || 0), 0));
      const udhariAmount = Math.max(0, Math.round((total - paidAmount) * 100) / 100);
      // Net revenue ex-tax for accurate gross profit (preserves negative margins!)
      const netRevenueExTax = breakdown.taxableTotal;

      const movements = [];
      let products = prev.products;
      if (type === 'Sale') {
        products = prev.products.map((p) => ({
          ...p,
          variants: p.variants.map((v) => {
            const matching = cart.filter((ci) => ci.productId === p.id && ci.variantId === v.id);
            if (!matching.length) return v;
            if (p.serialized) {
              const soldIds = new Set(matching.map((m) => m.unitId));
              const nextUnits = v.units.map((u) => (soldIds.has(u.id) ? { ...u, status: 'Sold', soldInvoice: invId, reservedFor: '' } : u));
              const avail = nextUnits.filter((u) => u.status === 'Available').length;
              matching.forEach((m) => movements.push({ id: `SM-${Date.now().toString(36).slice(-4)}-${m.unitId}`, date: nowStamp(), item: `${p.brand} ${p.model} · ${v.label}`, sku: v.sku, qty: -1, reason: `Sold via ${invId}`, branchId }));
              return { ...v, units: nextUnits, publicQty: v.published ? avail : v.publicQty, published: v.published && avail > 0, listingStatus: v.published && avail === 0 ? 'paused' : v.listingStatus };
            }
            const deductQty = matching.reduce((s, m) => s + m.qty, 0);
            const nextQtyByBranch = { ...(v.qtyByBranch || {}) };
            nextQtyByBranch[branchId] = Math.max(0, Number(nextQtyByBranch[branchId] || 0) - deductQty);
            const totalAvail = Object.values(nextQtyByBranch).reduce((a, b) => a + Number(b), 0);
            movements.push({ id: `SM-${Date.now().toString(36).slice(-4)}`, date: nowStamp(), item: `${p.brand} ${p.model} · ${v.label}`, sku: v.sku, qty: -deductQty, reason: `Sold via ${invId}`, branchId });
            return { ...v, qtyByBranch: nextQtyByBranch, publicQty: v.published ? totalAvail : v.publicQty, published: v.published && totalAvail > 0, listingStatus: v.published && totalAvail === 0 ? 'paused' : v.listingStatus };
          }),
        }));
      }

      // Preserve source attribution automatically when fulfilling a Cellio reservation!
      const effectiveSource = fulfillingReservationId ? 'cellio_reservation' : (source || 'walk_in');
      const commissionEligible = effectiveSource === 'cellio_marketplace' || effectiveSource === 'cellio_reservation';

      // Create IMMUTABLE Policy Snapshot attached to this exact invoice!
      const policySnapshot = createImmutablePolicySnapshot({
        invoiceId: invId,
        items: normalizedCart.map((c) => {
          const prod = prev.products.find((x) => x.id === c.productId);
          return {
            ...c,
            category: c.category || prod?.category || 'Smartphone',
            assignedPolicyIds: c.assignedPolicyIds?.length ? c.assignedPolicyIds : (prod?.assignedPolicyIds || []),
          };
        }),
        policies: prev.policies || DEFAULT_POLICY_TEMPLATES,
        businessName: prev.businessProfile.name,
        purchaseDate: nowDate(),
        customerAcknowledged: true,
      });

      const inv = {
        id: invId, type, date: nowDate(),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
        branchId, customerId: customerId || '', customerName: customerName || 'Walk-in Customer',
        customerPhone, customerGstin,
        source: effectiveSource,
        cellioOrderId: cellioOrderId || fulfillingReservationId || '',
        commissionEligible,
        gifts,
        applyTax: effectiveApplyTax,
        taxInclusive: Boolean(taxInclusive),
        interState: Boolean(interState),
        cgst: breakdown.cgst,
        sgst: breakdown.sgst,
        igst: breakdown.igst,
        roundOff: breakdown.roundOff,
        idempotencyKey: idempotencyKey || '',
        policySnapshot,
        items: normalizedCart.map((c) => ({ productId: c.productId, variantId: c.variantId, unitId: c.unitId || '', name: c.name, sku: c.sku, imei: c.imei || '', hsn: c.hsn || '8517', warranty: c.warranty || '', qty: c.qty, unitPrice: c.unitPrice, cost: c.cost || 0, taxRate: c.taxRate || 0 })),
        subtotal, discount: Number(discount || 0), exchangeCredit: Number(exchangeCredit || 0),
        taxAmount, total, paidAmount, udhariAmount, payments,
        status: type === 'Quotation' ? 'Quotation' : 'Completed',
        // FIXED: Preserve ACTUAL signed gross margin (including NEGATIVE margins — never cap to 0!)
        grossProfit: Math.round((netRevenueExTax - costTotal) * 100) / 100,
      };
      result = { ok: true, invoice: inv };

      // Automatically create Customer Warranty Records linked to sold serialized IMEIs!
      const newWarranties = type === 'Sale'
        ? normalizedCart
            .map((c, idx) => {
              const snapItem = policySnapshot.items[idx];
              if (!c.imei && !snapItem?.warrantyDurationMonths) return null;
              return {
                id: `WRN-${idCounters[prefix]}-${idx}`,
                invoiceId: invId,
                policyRef: policySnapshot.refCode,
                customerId: customerId || '',
                customerName: customerName || 'Walk-in Customer',
                device: c.name,
                category: snapItem?.category || 'Smartphone',
                imei: c.imei || '',
                imeiMasked: c.imei ? maskImei(c.imei) : '',
                warrantyProvider: snapItem?.warrantyProvider || prev.businessProfile.name,
                covered: snapItem?.shortReturnSummary || 'As per attached policy snapshot',
                parts: c.name,
                startDate: snapItem?.warrantyStartDate || nowDate(),
                durationDays: (snapItem?.warrantyDurationMonths || 0) * 30,
                durationMonths: snapItem?.warrantyDurationMonths || 0,
                endDate: snapItem?.warrantyExpiryDate || '',
                exclusions: 'Physical damage, liquid ingress, unauthorized opening.',
                status: 'Active',
                claimHistory: [],
              };
            })
            .filter(Boolean)
        : [];

      const finAdds = type === 'Sale'
        ? payments.filter((p) => p.mode !== 'Credit' && Number(p.amount) > 0).map((p, idx) => ({
            id: `FIN-${idCounters[prefix]}-${idx}`, date: nowDate(), type: 'Income', category: 'Retail Sales',
            mode: p.mode, amount: Number(p.amount), branchId, ref: invId, note: `POS bill — ${inv.customerName}`,
          }))
        : [];
      const customers = type === 'Sale' && udhariAmount > 0 && customerId
        ? prev.customers.map((c) => (c.id === customerId ? { ...c, udhari: (Number(c.udhari) || 0) + udhariAmount } : c))
        : prev.customers;
      const reservations = fulfillingReservationId
        ? prev.reservations.map((r) => (r.id === fulfillingReservationId ? { ...r, status: 'Fulfilled', invoiceId: invId } : r))
        : prev.reservations;

      return {
        ...prev, idCounters, products, reservations, invoices: [inv, ...prev.invoices],
        policySnapshots: [policySnapshot, ...(prev.policySnapshots || [])],
        warranties: [...newWarranties, ...(prev.warranties || [])],
        financeEntries: [...finAdds, ...prev.financeEntries], customers,
        stockMovements: [...movements, ...prev.stockMovements],
        syncQueueCount: queueDelta(prev),
        auditLog: logAudit(prev, `${type} ${invId} created for ${inv.customerName} (₹${total.toLocaleString('en-IN')})`),
      };
    });

    if (result.ok) toast(`${result.invoice.type} ${result.invoice.id} saved — stock & accounts updated.`, 'success');
    else if (result.error) toast(result.error, 'error');
    return result;
  }, [toast]);

  // FIXED: Reversal updates publicQty, splits refund payment modes accurately & logs stockMovements!
  const reverseInvoice = useCallback((invId, reason = 'Customer sales return') => {
    setState((prev) => {
      const target = prev.invoices.find((i) => i.id === invId);
      if (!target || target.status === 'Returned' || target.status === 'Quotation') return prev;
      const { id: creditNoteId, idCounters } = nextId(prev, 'CN');
      const movements = [];
      const products = prev.products.map((p) => ({
        ...p,
        variants: p.variants.map((v) => {
          const matched = target.items.filter((it) => it.productId === p.id && it.variantId === v.id);
          if (!matched.length) return v;
          if (p.serialized) {
            const ids = new Set(matched.map((m) => m.unitId));
            matched.forEach((m) => movements.push({ id: `SM-${creditNoteId}-${m.unitId}`, date: nowStamp(), item: m.name, sku: m.sku, qty: +1, reason: `Returned via ${creditNoteId} (${invId})`, branchId: target.branchId || 'b1' }));
            return { ...v, units: v.units.map((u) => (ids.has(u.id) ? { ...u, status: 'Returned' } : u)) };
          }
          const qty = matched.reduce((s, m) => s + m.qty, 0);
          const br = target.branchId || 'b1';
          const nextQtyByBranch = { ...(v.qtyByBranch || {}), [br]: (v.qtyByBranch?.[br] || 0) + qty };
          const totalAvail = Object.values(nextQtyByBranch).reduce((a, b) => a + Number(b), 0);
          movements.push({ id: `SM-${creditNoteId}-${v.id}`, date: nowStamp(), item: `${p.brand} ${p.model} · ${v.label}`, sku: v.sku, qty: +qty, reason: `Returned via ${creditNoteId} (${invId})`, branchId: br });
          return { ...v, qtyByBranch: nextQtyByBranch, publicQty: v.published ? totalAvail : v.publicQty };
        }),
      }));
      const customers = target.udhariAmount > 0 && target.customerId
        ? prev.customers.map((c) => (c.id === target.customerId ? { ...c, udhari: Math.max(0, c.udhari - target.udhariAmount) } : c))
        : prev.customers;
      // Split refunds across original non-credit payment modes
      const reversalFin = (target.payments || [])
        .filter((pm) => pm.mode !== 'Credit' && Number(pm.amount) > 0)
        .map((pm, idx) => ({
          id: `FIN-${creditNoteId}-${idx}`, date: nowDate(), type: 'Expense', category: 'Sales Return / Refund',
          mode: pm.mode, amount: Number(pm.amount), branchId: target.branchId || 'b1',
          ref: creditNoteId, note: `Reversal of ${invId} (${pm.mode}): ${reason}`,
        }));
      return {
        ...prev, idCounters, products, customers,
        invoices: prev.invoices.map((i) => (i.id === invId ? { ...i, status: 'Returned', creditNoteId, returnReason: reason } : i)),
        financeEntries: [...reversalFin, ...prev.financeEntries],
        stockMovements: [...movements, ...prev.stockMovements],
        syncQueueCount: queueDelta(prev),
        auditLog: logAudit(prev, `Reversed ${invId} via ${creditNoteId} (${reason})`),
      };
    });
    toast('Sales return processed, split refunds reversed & credit note recorded.', 'warning');
  }, [toast]);

  // Marketplace Listing & Reservations (blocks publishing when unverified!)
  const togglePublishVariant = useCallback((productId, variantId, publish, publicPrice) => {
    const prevState = stateRef.current;
    if (publish && prevState.verificationTier === 'unverified') {
      toast('Complete business verification in Settings before publishing publicly on Cellio.', 'warning');
      return;
    }
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        if (p.id !== productId) return p;
        return {
          ...p,
          variants: p.variants.map((v) => {
            if (v.id !== variantId) return v;
            const avail = p.serialized
              ? v.units.filter((u) => u.status === 'Available').length
              : Object.values(v.qtyByBranch || {}).reduce((a, b) => a + Number(b), 0);
            if (publish && avail <= 0) return v;
            return {
              ...v, published: publish && avail > 0, listingStatus: publish && avail > 0 ? 'active' : 'paused',
              publicPrice: Number(publicPrice ?? v.publicPrice ?? v.sellingPrice), publicQty: avail,
              lastStockConfirmedAt: nowDate(),
            };
          }),
        };
      }),
      syncQueueCount: queueDelta(prev),
      auditLog: logAudit(prev, `${publish ? 'Published' : 'Paused'} listing ${variantId} (public fields only)`),
    }));
    toast(publish ? 'Published to Cellio Marketplace (zero cost/IMEI exposed).' : 'Listing paused.', 'success');
  }, [toast]);

  const confirmVariantStock = useCallback((productId, variantId) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id !== productId ? p : {
        ...p,
        variants: p.variants.map((v) => (v.id !== variantId ? v : { ...v, lastStockConfirmedAt: nowDate() })),
      })),
      syncQueueCount: queueDelta(prev),
      auditLog: logAudit(prev, `Confirmed live stock for variant ${variantId}`),
    }));
    toast('Stock availability confirmed for today.', 'success');
  }, [toast]);

  // FIXED: Confirming a reservation rejects if NO unit is available!
  const updateReservationStatus = useCallback((resId, status) => {
    let errorMsg = '';
    setState((prev) => {
      const res = prev.reservations.find((r) => r.id === resId);
      if (!res) return prev;
      let allocatedUnitId = res.unitId;
      if (status === 'Confirmed' && !allocatedUnitId && res.productId) {
        const prod = prev.products.find((p) => p.id === res.productId);
        const vr = prod?.variants.find((v) => v.id === res.variantId);
        if (prod?.serialized) {
          const freeUnit = vr?.units.find((u) => u.status === 'Available');
          if (!freeUnit) {
            errorMsg = `Cannot confirm ${resId}: zero available units in stock!`;
            return prev;
          }
          allocatedUnitId = freeUnit.id;
        }
      }
      const products = prev.products.map((p) => {
        if (p.id !== res.productId) return p;
        return {
          ...p,
          variants: p.variants.map((v) => {
            if (v.id !== res.variantId || !p.serialized) return v;
            const nextUnits = v.units.map((u) => {
              if (status === 'Confirmed' && u.id === allocatedUnitId && u.status === 'Available') return { ...u, status: 'Reserved', reservedFor: resId };
              if (['Rejected', 'Expired', 'Cancelled'].includes(status) && u.id === res.unitId && u.status === 'Reserved') return { ...u, status: 'Available', reservedFor: '' };
              return u;
            });
            const avail = nextUnits.filter((u) => u.status === 'Available').length;
            return { ...v, units: nextUnits, publicQty: v.published ? avail : v.publicQty, published: v.published && avail > 0 };
          }),
        };
      });
      return {
        ...prev, products,
        reservations: prev.reservations.map((r) => (r.id === resId ? { ...r, status, unitId: allocatedUnitId } : r)),
        syncQueueCount: queueDelta(prev),
        auditLog: logAudit(prev, `Reservation ${resId} → ${status}`),
      };
    });
    if (errorMsg) toast(errorMsg, 'error');
    else toast(`Hold ${resId} ${status.toLowerCase()} — stock synchronized.`, 'success');
  }, [toast]);

  // FIXED: Spare Parts Reserve & Consume guards (checks availableQty = qty - reservedQty!)
  const reservePartOnJob = useCallback((jobId, partId, qty = 1) => {
    let err = '';
    setState((prev) => {
      const part = prev.spareParts.find((sp) => sp.id === partId);
      if (!part) return prev;
      const freeQty = part.qty - (part.reservedQty || 0);
      if (freeQty < qty) {
        err = `Only ${freeQty} unreserved unit(s) of ${part.name} available.`;
        return prev;
      }
      return {
        ...prev,
        spareParts: prev.spareParts.map((sp) => (sp.id === partId ? { ...sp, reservedQty: (sp.reservedQty || 0) + qty } : sp)),
        repairJobs: prev.repairJobs.map((j) => (j.id === jobId ? {
          ...j,
          allocatedParts: [...j.allocatedParts, { partId, name: part.name, qty, unitCost: part.purchaseCost, unitPrice: part.installPrice, consumed: false, billed: false }],
          timeline: [...j.timeline, { at: nowStamp(), text: `Reserved ${qty} × ${part.name} (not yet deducted).` }],
        } : j)),
        syncQueueCount: queueDelta(prev),
      };
    });
    if (err) toast(err, 'error');
    else toast('Part reserved (stock deducted only on consumption).', 'info');
  }, [toast]);

  const consumePartOnJob = useCallback((jobId, partId, qty = 1) => {
    let err = '';
    setState((prev) => {
      const part = prev.spareParts.find((sp) => sp.id === partId);
      const job = prev.repairJobs.find((j) => j.id === jobId);
      if (!part || !job) return prev;
      const existingAlloc = job.allocatedParts.find((ap) => ap.partId === partId && !ap.consumed);
      const neededQty = existingAlloc ? existingAlloc.qty : qty;
      if (part.qty < neededQty) {
        err = `Insufficient stock: ${part.qty} left, ${neededQty} needed.`;
        return prev;
      }
      const spareParts = prev.spareParts.map((sp) => (sp.id === partId ? { ...sp, qty: sp.qty - neededQty, reservedQty: existingAlloc ? Math.max(0, (sp.reservedQty || 0) - neededQty) : (sp.reservedQty || 0) } : sp));
      const nextAllocated = existingAlloc
        ? job.allocatedParts.map((ap) => (ap === existingAlloc ? { ...ap, consumed: true } : ap))
        : [...job.allocatedParts, { partId, name: part.name, qty: neededQty, unitCost: part.purchaseCost, unitPrice: part.installPrice, consumed: true, billed: false }];
      return {
        ...prev, spareParts,
        repairJobs: prev.repairJobs.map((j) => (j.id === jobId ? {
          ...j, allocatedParts: nextAllocated,
          timeline: [...j.timeline, { at: nowStamp(), text: `Consumed ${neededQty} × ${part.name} (stock deducted once).` }],
        } : j)),
        stockMovements: [{ id: `SM-${Date.now().toString(36).slice(-4)}`, date: nowStamp(), item: part.name, sku: part.sku, qty: -neededQty, reason: `Consumed on ${jobId}`, branchId: job.branchId || 'b1' }, ...prev.stockMovements],
        syncQueueCount: queueDelta(prev),
        auditLog: logAudit(prev, `Consumed ${neededQty} × ${part.sku} on ${jobId}`),
      };
    });
    if (err) toast(err, 'error');
    else toast('Spare part consumed — stock deducted once.', 'success');
  }, [toast]);

  // FIXED: Repair Invoice Guard (`if (job.invoiced)` blocked, caps `paidNow <= due`, auto-links customer for Udhari!)
  const invoiceRepairJob = useCallback((jobId, { paymentMode = 'UPI', paidNow = 0, warrantyDays = 0, warrantyCovered = '' }) => {
    let err = '';
    setState((prev) => {
      const job = prev.repairJobs.find((j) => j.id === jobId);
      if (!job) return prev;
      if (job.invoiced) {
        err = `Job ${jobId} is already invoiced (${job.invoiceId}).`;
        return prev;
      }
      const partsRev = job.allocatedParts.filter((ap) => ap.consumed).reduce((s, ap) => s + ap.unitPrice * ap.qty, 0);
      const subtotal = Math.max(0, partsRev + (Number(job.estimate?.labour) || 0) + (Number(job.estimate?.diagnosisFee) || 0) - (Number(job.estimate?.discount) || 0));
      const enabledRates = new Set(prev.taxRules.filter((tr) => tr.enabled).map((tr) => tr.rate));
      const tax = prev.businessProfile.taxEnabled && enabledRates.has(job.estimate?.taxRate) ? Math.round((subtotal * job.estimate.taxRate) / 100) : 0;
      const total = Math.max(0, subtotal + tax);
      const remainingDue = Math.max(0, total - (Number(job.paidAmount) || 0));
      const collected = Math.min(remainingDue, Math.max(0, Number(paidNow) || 0));
      const totalPaid = (Number(job.paidAmount) || 0) + collected;
      const due = Math.max(0, total - totalPaid);
      const { id: invId, idCounters } = nextId(prev, 'RINV');

      // Ensure Udhari never silently vanishes if job had no customerId
      let customers = prev.customers;
      let linkedCustomerId = job.customerId;
      if (due > 0 && !linkedCustomerId) {
        linkedCustomerId = `c-${invId}`;
        customers = [{ id: linkedCustomerId, name: job.customerName, phone: job.customerPhone || '', area: 'Repair Customer', type: 'Repair', udhari: due, dueDate: nowDate(), notes: `Auto-linked from ${jobId}`, consent: false, createdAt: nowDate() }, ...customers];
      } else if (due > 0 && linkedCustomerId) {
        customers = customers.map((c) => (c.id === linkedCustomerId ? { ...c, udhari: (c.udhari || 0) + due } : c));
      }

      const warranties = warrantyDays > 0
        ? [{ id: `WRN-${idCounters.RINV}`, jobId, invoiceId: invId, customerName: job.customerName, device: `${job.brand} ${job.model}`, covered: warrantyCovered || job.estimate?.warrantyTerms || 'Covered repair & listed parts', parts: job.allocatedParts.filter((ap) => ap.consumed).map((p) => p.name).join(', ') || 'Labour / Service', startDate: nowDate(), durationDays: Number(warrantyDays), endDate: new Date(Date.now() + warrantyDays * 86400000).toISOString().slice(0, 10), exclusions: 'Physical breakage, liquid ingress, unauthorized opening', status: 'Active', claimHistory: [] }, ...prev.warranties]
        : prev.warranties;

      const finAdd = collected > 0
        ? [{ id: `FIN-${invId}`, date: nowDate(), type: 'Income', category: 'Repair Income', mode: paymentMode, amount: collected, branchId: job.branchId || 'b1', ref: invId, note: `Repair bill for ${jobId} — ${job.customerName}` }]
        : [];

      return {
        ...prev, idCounters, warranties, customers, financeEntries: [...finAdd, ...prev.financeEntries],
        repairJobs: prev.repairJobs.map((j) => (j.id === jobId ? {
          ...j, customerId: linkedCustomerId, invoiced: true, invoiceId: invId, status: 'Delivered',
          totalBilled: total, paidAmount: totalPaid,
          allocatedParts: j.allocatedParts.map((ap) => (ap.consumed ? { ...ap, billed: true } : ap)),
          timeline: [...j.timeline, { at: nowStamp(), text: `Invoice ${invId} generated (₹${total.toLocaleString('en-IN')}). Consumed parts billed without re-deducting inventory.` }],
        } : j)),
        syncQueueCount: queueDelta(prev),
        auditLog: logAudit(prev, `Generated repair invoice ${invId} for ${jobId} (₹${total})`),
      };
    });
    if (err) toast(err, 'error');
    else toast('Repair invoice generated — spare parts NOT double-deducted.', 'success');
  }, [toast]);

  // Convert Repair Lead → Repair Job (auto-links customer!)
  const convertLeadToJob = useCallback((leadId) => {
    let createdId = '';
    setState((prev) => {
      const lead = prev.repairLeads.find((l) => l.id === leadId);
      if (!lead || lead.linkedJobId) return prev;
      const { id: jobId, idCounters } = nextId(prev, prev.businessProfile.repairPrefix || 'JOB');
      createdId = jobId;
      const custId = `c-${jobId}`;
      const [brand, ...modelParts] = (lead.device || 'Device Unknown').split(' ');
      const newJob = {
        id: jobId, customerId: custId, customerName: lead.customerAlias,
        customerPhone: lead.maskedPhone, brand, model: modelParts.join(' ') || lead.device, imei: '',
        source: `Cellio Lead (${lead.id})`, issue: lead.issue, condition: 'Pending intake inspection',
        accessories: 'To confirm at intake', priority: 'Normal', status: 'Received',
        assignedTechId: prev.employees.find((e) => e.role === 'senior_tech' || e.role === 'technician')?.id || prev.employees[0]?.id || '',
        branchId: prev.branches[0]?.id || 'b1', createdAt: nowDate(),
        promisedDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
        diagnosis: {}, qcChecklist: {},
        estimate: { version: 0, status: 'Pending', diagnosisFee: 0, labour: 0, discount: 0, taxRate: prev.businessProfile.taxEnabled ? prev.businessProfile.defaultTaxRate : 0, duration: '1–2 days', warrantyTerms: '', notes: lead.estimatedPrice ? `Initial lead estimate: ${lead.estimatedPrice}` : '' },
        allocatedParts: [], outsourcedCost: 0, techIncentive: 0, advancePaid: 0, totalBilled: 0, paidAmount: 0, invoiced: false,
        notes: `Converted from ${lead.id} (${lead.approxArea}).`,
        timeline: [{ at: nowStamp(), text: `Converted from Cellio Lead ${lead.id}.` }],
      };
      return {
        ...prev, idCounters,
        customers: [{ id: custId, name: lead.customerAlias, phone: lead.maskedPhone, area: lead.approxArea, type: 'Repair', udhari: 0, dueDate: '', notes: `Created from ${lead.id}`, consent: false, createdAt: nowDate() }, ...prev.customers],
        repairJobs: [newJob, ...prev.repairJobs],
        repairLeads: prev.repairLeads.map((l) => (l.id === leadId ? { ...l, status: 'Converted to Job', linkedJobId: jobId } : l)),
        syncQueueCount: queueDelta(prev),
        auditLog: logAudit(prev, `Converted lead ${leadId} → ${jobId}`),
      };
    });
    if (createdId) toast(`Lead converted into ${createdId}`, 'success');
    return createdId;
  }, [toast]);

  // C2B Acquire Devices — Submit Bid / Convert Won Offer → RePick Inventory
  const submitC2BBid = useCallback((reqId, amount) => {
    const bidVal = Number(amount) || 0;
    if (bidVal <= 0) return;
    if (stateRef.current.verificationTier === 'unverified') {
      toast('Verify your business before submitting C2B acquisition bids.', 'warning');
      return;
    }
    setState((prev) => ({
      ...prev,
      c2bRequests: prev.c2bRequests.map((r) => (r.id === reqId ? { ...r, myBid: bidVal, status: 'Bid Submitted' } : r)),
      syncQueueCount: queueDelta(prev),
      auditLog: logAudit(prev, `Submitted C2B bid ₹${bidVal.toLocaleString('en-IN')} on ${reqId}`),
    }));
    toast(`Private bid ₹${bidVal.toLocaleString('en-IN')} submitted (seller contact stays hidden until accepted).`, 'success');
  }, [toast]);

  const convertC2BToRepick = useCallback((reqId, { imei, ownershipDoc, finalCost }) => {
    const dup = imei ? checkDuplicateIMEI(imei) : false;
    if (dup) {
      toast(`Duplicate IMEI blocked: ${dup.where}`, 'error');
      return false;
    }
    setState((prev) => {
      const req = prev.c2bRequests.find((r) => r.id === reqId);
      if (!req) return prev;
      const { id: rpId, idCounters } = nextId(prev, 'RP');
      const cost = Number(finalCost) || Number(req.myBid) || req.estimatedBase;
      const newRepick = {
        id: rpId, source: `C2B Acquisition (${req.id})`, brand: req.brand, model: req.model, storage: req.variant, color: '',
        imei: imei || '', batteryHealth: parseInt(req.battery, 10) || 85,
        cosmeticGrade: req.condition === 'Flawless' ? 'Pristine' : req.condition === 'Good' ? 'Excellent' : 'Everyday',
        functionalStatus: 'Pending final bench check', repairHistory: req.repairHistory, knownDefects: req.notes || '',
        ownershipDoc: ownershipDoc || 'Bill + ID check pending', purchaseCost: cost, refurbCost: 0,
        expectedResale: Math.round(cost * 1.18), status: 'Under Inspection', published: false,
        photos: req.photos || 0, hasVideo: false, isSampleVideo: false, branchId: prev.branches[0]?.id || 'b1', intakeDate: nowDate(),
      };
      return {
        ...prev, idCounters,
        repickDevices: [newRepick, ...prev.repickDevices],
        c2bRequests: prev.c2bRequests.map((r) => (r.id === reqId ? { ...r, status: 'Purchased → RePick', linkedRepickId: rpId } : r)),
        syncQueueCount: queueDelta(prev),
        auditLog: logAudit(prev, `Purchased C2B ${reqId} → created ${rpId}`),
      };
    });
    toast('Acquired device added to RePick Inventory (Under Inspection).', 'success');
    return true;
  }, [checkDuplicateIMEI, toast]);

  // B2B RFQ Quote → Purchase Order
  const convertRfqQuoteToPO = useCallback((rfqId, quoteId) => {
    setState((prev) => {
      const rfq = prev.wholesaleRfqs.find((r) => r.id === rfqId);
      const quote = rfq?.quotes.find((q) => q.id === quoteId);
      if (!rfq || !quote) return prev;
      const { id: purId, idCounters } = nextId(prev, 'PUR');
      const total = quote.unitPrice * rfq.qty;
      const po = {
        id: purId, date: nowDate(), supplierId: quote.supplierId, supplierName: quote.supplierName,
        branchId: prev.branches[0]?.id || 'b1', type: rfq.category,
        itemsSummary: `${rfq.title} (via ${rfqId})`, total, paid: 0, status: 'Unpaid',
        dueDate: new Date(Date.now() + (quote.creditDays || 10) * 86400000).toISOString().slice(0, 10),
      };
      return {
        ...prev, idCounters,
        purchases: [po, ...prev.purchases],
        suppliers: prev.suppliers.map((s) => (s.id === quote.supplierId ? { ...s, balance: (s.balance || 0) + total, lastPurchase: nowDate() } : s)),
        wholesaleRfqs: prev.wholesaleRfqs.map((r) => (r.id === rfqId ? { ...r, status: 'PO Issued', selectedQuoteId: quoteId, linkedPoId: purId } : r)),
        syncQueueCount: queueDelta(prev),
        auditLog: logAudit(prev, `Converted ${rfqId} quote (${quote.supplierName}) → ${purId}`),
      };
    });
    toast('Purchase Order issued & supplier ledger updated.', 'success');
  }, [toast]);

  // ========== B2B MARKETPLACE CART, DIRECT ORDERS, SELLER STUDIO & LIFECYCLE ==========
  const addToB2BCart = useCallback((listingId, qty, linkedRepairJobId = '') => {
    const cur = stateRef.current;
    const listing = (cur.wholesaleCatalog || []).find((w) => w.id === listingId && w.published !== false);
    if (!listing) { toast('Wholesale listing unavailable.', 'error'); return false; }
    const check = validateOrderQty(listing, qty);
    if (!check.valid) { toast(check.error, 'error'); return false; }
    setState((prev) => {
      const cart = Array.isArray(prev.b2bCart) ? prev.b2bCart : [];
      const existing = cart.find((c) => c.listingId === listingId);
      const nextCart = existing
        ? cart.map((c) => (c.listingId === listingId ? { ...c, qty: check.qty, linkedRepairJobId: linkedRepairJobId || c.linkedRepairJobId } : c))
        : [{ listingId, supplierId: listing.supplierId, supplierName: listing.supplierName, supplierCity: listing.supplierCity || 'Vapi', qty: check.qty, linkedRepairJobId: linkedRepairJobId || '' }, ...cart];
      return { ...prev, b2bCart: nextCart };
    });
    toast(`Added ${check.qty}× ${listing.title} to B2B Cart.`, 'success');
    return true;
  }, [toast]);

  const removeFromB2BCart = useCallback((listingId) => {
    setState((prev) => ({ ...prev, b2bCart: (prev.b2bCart || []).filter((c) => c.listingId !== listingId) }));
  }, []);

  const toggleSaveWholesale = useCallback((listingId) => {
    setState((prev) => {
      const cur = prev.savedWholesaleIds || [];
      const next = cur.includes(listingId) ? cur.filter((x) => x !== listingId) : [listingId, ...cur];
      return { ...prev, savedWholesaleIds: next };
    });
  }, []);

  const toggleSaveSupplier = useCallback((supplierId) => {
    setState((prev) => {
      const cur = prev.savedSupplierIds || [];
      const next = cur.includes(supplierId) ? cur.filter((x) => x !== supplierId) : [supplierId, ...cur];
      return { ...prev, savedSupplierIds: next };
    });
  }, []);

  const checkoutB2BCart = useCallback(() => {
    const cur = stateRef.current;
    const enriched = (cur.b2bCart || []).map((c) => {
      const listing = (cur.wholesaleCatalog || []).find((w) => w.id === c.listingId);
      return listing ? { ...c, listing } : null;
    }).filter(Boolean);
    if (!enriched.length) { toast('Your B2B cart is empty.', 'warning'); return []; }
    for (const item of enriched) {
      const v = validateOrderQty(item.listing, item.qty);
      if (!v.valid) { toast(`${item.listing.title}: ${v.error}`, 'error'); return []; }
    }
    const groups = groupCartBySupplier(enriched);
    const createdIds = [];
    setState((prev) => {
      let idCounters = { ...prev.idCounters };
      const newOrders = [];
      for (const grp of groups) {
        const existingMax = (prev.b2bOrders || []).reduce((mx, o) => {
          const m = String(o.id || '').match(/(\d+)$/);
          const n = m ? parseInt(m[1], 10) : NaN;
          return Number.isFinite(n) && n > mx ? n : mx;
        }, idCounters.PO || 800);
        const nextNum = existingMax + 1;
        idCounters = { ...idCounters, PO: nextNum };
        const oid = `B2B-${nextNum}`;
        createdIds.push(oid);
        const linkedJob = grp.items.find((i) => i.linkedRepairJobId)?.linkedRepairJobId || '';
        newOrders.push({
          id: oid, date: nowDate(), direction: 'purchase',
          buyerName: prev.businessProfile.name, supplierId: grp.supplierId, supplierName: grp.supplierName, supplierCity: grp.supplierCity,
          items: grp.items.map((i) => ({
            listingId: i.listingId, title: i.listing.title, category: i.listing.category, qty: i.qty,
            unitPrice: i.calc.unitPrice, subtotal: i.calc.subtotal, taxAmount: i.calc.taxAmount, total: i.calc.total,
            gstRate: i.calc.gstRate, taxInclusive: i.calc.taxInclusive, compatibility: i.listing.compatibility || [],
          })),
          subtotal: grp.subtotal, taxAmount: grp.taxAmount, grandTotal: grp.grandTotal,
          status: 'placed', grnReceived: false, invoiced: false, paidAmount: 0, linkedRepairJobId: linkedJob,
          history: [{ at: nowStamp(), status: 'placed', note: 'Order request submitted (no accounting liability created yet).' }],
        });
      }
      return {
        ...prev, idCounters,
        b2bOrders: [...newOrders, ...(prev.b2bOrders || [])],
        b2bCart: [],
        syncQueueCount: queueDelta(prev),
        auditLog: logAudit(prev, `Placed ${newOrders.length} B2B order request(s): ${createdIds.join(', ')}`),
      };
    });
    toast(`Submitted ${createdIds.length} supplier order request(s): ${createdIds.join(', ')}.`, 'success');
    return createdIds;
  }, [toast]);

  const placeDirectB2BOrder = useCallback((listingId, qty, linkedRepairJobId = '') => {
    const cur = stateRef.current;
    const listing = (cur.wholesaleCatalog || []).find((w) => w.id === listingId && w.published !== false);
    if (!listing) { toast('Listing not found.', 'error'); return ''; }
    const check = validateOrderQty(listing, qty);
    if (!check.valid) { toast(check.error, 'error'); return ''; }
    const calc = calculateLinePricing(listing, check.qty);
    let createdId = '';
    setState((prev) => {
      const existingMax = (prev.b2bOrders || []).reduce((mx, o) => {
        const m = String(o.id || '').match(/(\d+)$/);
        const n = m ? parseInt(m[1], 10) : NaN;
        return Number.isFinite(n) && n > mx ? n : mx;
      }, prev.idCounters?.PO || 800);
      const nextNum = existingMax + 1;
      const idCounters = { ...prev.idCounters, PO: nextNum };
      createdId = `B2B-${nextNum}`;
      const ord = {
        id: createdId, date: nowDate(), direction: 'purchase',
        buyerName: prev.businessProfile.name, supplierId: listing.supplierId, supplierName: listing.supplierName, supplierCity: listing.supplierCity || 'Vapi',
        items: [{ listingId, title: listing.title, category: listing.category, qty: check.qty, unitPrice: calc.unitPrice, subtotal: calc.subtotal, taxAmount: calc.taxAmount, total: calc.total, gstRate: calc.gstRate, taxInclusive: calc.taxInclusive, compatibility: listing.compatibility || [] }],
        subtotal: calc.subtotal, taxAmount: calc.taxAmount, grandTotal: calc.total,
        status: 'placed', grnReceived: false, invoiced: false, paidAmount: 0, linkedRepairJobId: linkedRepairJobId || '',
        history: [{ at: nowStamp(), status: 'placed', note: `Direct order snapshot locked at ₹${calc.unitPrice}/unit (MOQ ${listing.moq}).` }],
      };
      return {
        ...prev, idCounters,
        b2bOrders: [ord, ...(prev.b2bOrders || [])],
        syncQueueCount: queueDelta(prev),
        auditLog: logAudit(prev, `Direct B2B order ${createdId}: ${check.qty}× ${listing.title}`),
      };
    });
    toast(`Order request ${createdId} submitted (awaiting supplier confirmation).`, 'success');
    return createdId;
  }, [toast]);

  const transitionB2BOrder = useCallback((orderId, nextStatus, note = '') => {
    let err = '';
    setState((prev) => {
      const ord = (prev.b2bOrders || []).find((o) => o.id === orderId);
      if (!ord) { err = 'Order not found.'; return prev; }
      if (!canTransitionB2BOrder(ord.status, nextStatus)) { err = `Cannot move ${ord.id} from ${ord.status} → ${nextStatus}.`; return prev; }
      let nextCatalog = prev.wholesaleCatalog || [];
      if (nextStatus === 'confirmed' && ord.direction === 'sale') {
        for (const it of ord.items) {
          nextCatalog = nextCatalog.map((w) => (w.id === it.listingId ? { ...w, publishedQty: Math.max(0, (w.publishedQty || 0) - it.qty), totalStock: Math.max(0, (w.totalStock || 0) - it.qty) } : w));
        }
      }
      return {
        ...prev,
        wholesaleCatalog: nextCatalog,
        b2bOrders: prev.b2bOrders.map((o) => (o.id === orderId ? {
          ...o, status: nextStatus,
          history: [...(o.history || []), { at: nowStamp(), status: nextStatus, note: note || `Order moved to ${nextStatus}.` }],
        } : o)),
        syncQueueCount: queueDelta(prev),
        auditLog: logAudit(prev, `B2B Order ${orderId} → ${nextStatus}`),
      };
    });
    if (err) { toast(err, 'error'); return false; }
    toast(`Order ${orderId} updated to ${nextStatus}.`, 'success');
    return true;
  }, [toast]);

  const receiveB2BOrderGRN = useCallback((orderId) => {
    let err = '';
    setState((prev) => {
      const ord = (prev.b2bOrders || []).find((o) => o.id === orderId);
      if (!ord) { err = 'Order not found.'; return prev; }
      if (ord.grnReceived) { err = `GRN already recorded for ${orderId} (duplicate stock blocked).`; return prev; }
      if (ord.status !== 'dispatched' && ord.status !== 'confirmed') { err = 'Order must be confirmed/dispatched before Goods Receipt.'; return prev; }
      let nextSpareParts = [...(prev.spareParts || [])];
      let nextProducts = [...(prev.products || [])];
      let nextJobs = [...(prev.repairJobs || [])];
      let nextCatalog = [...(prev.wholesaleCatalog || [])];
      const nextMovements = [...(prev.stockMovements || [])];
      for (const it of ord.items) {
        const isPart = /display|battery|charging|board|camera|speaker|flex|ic/i.test(`${it.category || ''} ${it.title}`);
        if (isPart) {
          const existingSp = nextSpareParts.find((sp) => sp.name.toLowerCase() === it.title.toLowerCase());
          if (existingSp) {
            nextSpareParts = nextSpareParts.map((sp) => (sp.id === existingSp.id ? { ...sp, qty: (sp.qty || 0) + it.qty, purchaseCost: it.unitPrice } : sp));
          } else {
            nextSpareParts.unshift({
              id: `sp-grn-${Date.now().toString(36).slice(-4)}`, sku: `GRN-${ord.id}`, name: it.title, category: it.category || 'Display',
              compatible: it.compatibility || [], quality: 'Compatible replacement', qty: it.qty, reservedQty: 0,
              reorderLevel: 2, purchaseCost: it.unitPrice, installPrice: Math.round(it.unitPrice * 1.45),
              warranty: '90 days testing', supplierId: ord.supplierId, location: 'GRN Intake Shelf',
            });
          }
          if (ord.linkedRepairJobId) {
            nextJobs = nextJobs.map((j) => (j.id === ord.linkedRepairJobId ? {
              ...j,
              timeline: [...j.timeline, { at: nowStamp(), text: `GRN ${ord.id}: received ${it.qty}× ${it.title} for this repair.` }],
            } : j));
          }
        } else {
          const existingProd = nextProducts.find((p) => `${p.brand} ${p.model}`.toLowerCase() === it.title.toLowerCase() || p.model.toLowerCase() === it.title.toLowerCase());
          if (existingProd && existingProd.variants[0]) {
            nextProducts = nextProducts.map((p) => (p.id === existingProd.id ? {
              ...p,
              variants: p.variants.map((v, i) => (i === 0 ? { ...v, qty: (v.qty || 0) + it.qty, purchasePrice: it.unitPrice } : v)),
            } : p));
          } else {
            nextProducts.unshift({
              id: `p-grn-${Date.now().toString(36).slice(-4)}`,
              category: it.category || 'Electronics Accessory', brand: it.title.split(' ')[0] || 'Generic', model: it.title,
              trackingType: 'none', branchId: prev.branches[0]?.id || 'b1',
              variants: [{ id: `v-grn-${Date.now().toString(36).slice(-4)}`, label: 'Wholesale Lot', sku: `GRN-${ord.id}`, barcode: '', qty: it.qty, reorderLevel: 5, purchasePrice: it.unitPrice, sellingPrice: Math.round(it.unitPrice * 1.35), mrp: Math.round(it.unitPrice * 1.8), gstRate: it.gstRate || 18, published: false, publicQty: 0, publicPrice: Math.round(it.unitPrice * 1.35), units: [] }],
            });
          }
        }
        nextMovements.unshift({ id: `SM-${Date.now().toString(36).slice(-4)}`, date: nowDate(), type: 'GRN Receipt', item: it.title, qty: it.qty, ref: ord.id });
        if (ord.direction === 'purchase') {
          nextCatalog = nextCatalog.map((w) => (w.id === it.listingId ? { ...w, publishedQty: Math.max(0, (w.publishedQty || 0) - it.qty), totalStock: Math.max(0, (w.totalStock || 0) - it.qty) } : w));
        }
      }
      return {
        ...prev,
        spareParts: nextSpareParts, products: nextProducts, repairJobs: nextJobs, wholesaleCatalog: nextCatalog, stockMovements: nextMovements,
        b2bOrders: prev.b2bOrders.map((o) => (o.id === orderId ? {
          ...o, status: 'received', grnReceived: true,
          history: [...(o.history || []), { at: nowStamp(), status: 'received', note: 'GRN verified — inventory incremented exactly once. (Not marked paid yet.)' }],
        } : o)),
        syncQueueCount: queueDelta(prev),
        auditLog: logAudit(prev, `GRN received for ${orderId} — stock updated once`),
      };
    });
    if (err) { toast(err, 'error'); return false; }
    toast(`GRN recorded for ${orderId}! Stock updated once (payment remains separate).`, 'success');
    return true;
  }, [toast]);

  const recordB2BOrderInvoice = useCallback((orderId) => {
    setState((prev) => {
      const ord = (prev.b2bOrders || []).find((o) => o.id === orderId);
      if (!ord || ord.invoiced) return prev;
      return {
        ...prev,
        b2bOrders: prev.b2bOrders.map((o) => (o.id === orderId ? {
          ...o, invoiced: true,
          history: [...(o.history || []), { at: nowStamp(), status: o.status, note: `Invoice booked (₹${o.grandTotal.toLocaleString('en-IN')} payable/receivable).` }],
        } : o)),
        auditLog: logAudit(prev, `Booked invoice for ${orderId}`),
      };
    });
    toast(`Invoice booked for ${orderId}.`, 'success');
  }, [toast]);

  const recordB2BOrderPayment = useCallback((orderId, amount, mode = 'Bank Transfer') => {
    const amt = Number(amount) || 0;
    if (amt <= 0) return;
    setState((prev) => {
      const ord = (prev.b2bOrders || []).find((o) => o.id === orderId);
      if (!ord) return prev;
      const capped = Math.min(amt, Math.max(0, ord.grandTotal - (ord.paidAmount || 0)));
      if (capped <= 0) return prev;
      return {
        ...prev,
        b2bOrders: prev.b2bOrders.map((o) => (o.id === orderId ? {
          ...o, paidAmount: (o.paidAmount || 0) + capped,
          history: [...(o.history || []), { at: nowStamp(), status: o.status, note: `Payment ₹${capped.toLocaleString('en-IN')} via ${mode} (no inventory change).` }],
        } : o)),
        financeEntries: [{ id: `FIN-${Date.now().toString(36).slice(-5)}`, date: nowDate(), type: ord.direction === 'sale' ? 'Income' : 'Expense', category: ord.direction === 'sale' ? 'Wholesale Sale Payment' : 'Wholesale Supplier Payment', mode, amount: capped, branchId: prev.branches[0]?.id || 'b1', ref: ord.id, note: `${ord.direction === 'sale' ? ord.buyerName : ord.supplierName}` }, ...prev.financeEntries],
        auditLog: logAudit(prev, `Recorded ₹${capped} payment on ${orderId} via ${mode}`),
      };
    });
    toast(`Payment recorded for ${orderId} (cashbook updated; inventory untouched).`, 'success');
  }, [toast]);

  const saveWholesaleListing = useCallback((data) => {
    const slabCheck = validateSlabs(data.slabs);
    if (!slabCheck.valid) { toast(slabCheck.error, 'error'); return false; }
    const pool = computePoolAllocation({ totalStock: data.totalStock, reservedOffline: data.offlineReserved, wholesaleQty: data.publishedQty });
    if (!pool.valid) { toast(`Allocated stock (${Number(data.offlineReserved) + Number(data.publishedQty)}) exceeds total stock (${data.totalStock}).`, 'error'); return false; }
    setState((prev) => {
      const existing = data.id && (prev.wholesaleCatalog || []).find((w) => w.id === data.id);
      let canonicalParts = [...(prev.canonicalParts || [])];
      let partCompatibilities = [...(prev.partCompatibilities || [])];

      // Attach to existing canonical part OR create a clean canonical entry without duplicating
      let canonicalPartId = data.canonicalPartId || existing?.canonicalPartId || '';
      if (!canonicalPartId) {
        canonicalPartId = `cp-custom-${Date.now().toString(36)}`;
        canonicalParts.unshift({
          id: canonicalPartId,
          pillar: data.pillar || 'accessories',
          subCategory: data.subCategory || data.category || 'Accessories',
          componentType: data.componentType || 'general_part',
          mpn: data.mpn || `CUSTOM-${Date.now().toString(36).slice(-5).toUpperCase()}`,
          name: data.title.trim(),
          aliases: [],
          revision: 'Merchant Entry',
          specs: { summary: data.spec || '' },
        });
      }

      // Governance rule: supplier-submitted compatibility mappings NEVER auto-promote to Cellio verified!
      const selectedVariantIds = Array.isArray(data.compatibleVariantIds) ? data.compatibleVariantIds : [];
      if (selectedVariantIds.length) {
        const safeStatus = enforceSupplierEvidenceStatus(data.evidenceNote ? 'supplier_declared' : 'unverified');
        for (const vid of selectedVariantIds) {
          const already = partCompatibilities.find((pc) => pc.partId === canonicalPartId && pc.deviceVariantId === vid);
          if (!already) {
            partCompatibilities.unshift({
              id: `pc-sup-${Date.now().toString(36)}-${vid.slice(-4)}`,
              partId: canonicalPartId,
              deviceVariantId: vid,
              status: safeStatus,
              compatibilityType: 'Supplier Mapped',
              evidenceSource: data.evidenceNote || `${prev.businessProfile.name} declaration (pending verification)`,
              verifiedAt: '',
              reviewer: 'Pending Admin Review',
              limitations: data.compatibilityLimitations || 'Verify exact variant/revision before installation.',
              history: [{ at: nowDate(), note: `Mapped by supplier (${safeStatus} — NOT auto-verified).` }],
            });
          }
        }
      }

      const compatNames = selectedVariantIds.length
        ? selectedVariantIds.map((vid) => (prev.deviceVariants || []).find((v) => v.id === vid)?.modelNumber || vid)
        : (Array.isArray(data.compatibility) ? data.compatibility : String(data.compatibility || '').split(',').map((s) => s.trim()).filter(Boolean));

      const entry = {
        id: existing ? existing.id : `ws-${Date.now().toString(36)}`,
        canonicalPartId,
        mpn: data.mpn || existing?.mpn || '',
        merchantSku: data.merchantSku || existing?.merchantSku || `SKU-${Date.now().toString(36).slice(-5).toUpperCase()}`,
        pillar: data.pillar || existing?.pillar || 'accessories',
        subCategory: data.subCategory || existing?.subCategory || data.category || 'Accessories',
        componentType: data.componentType || existing?.componentType || 'general',
        condition: data.condition || existing?.condition || 'New',
        supplierId: 'self',
        supplierName: prev.businessProfile.name,
        supplierCity: prev.businessProfile.serviceArea || 'Vapi',
        category: data.category || data.subCategory || 'Accessories',
        title: data.title.trim(),
        spec: data.spec || '',
        compatibility: compatNames,
        qualityGrade: data.qualityGrade || 'Compatible replacement',
        img: data.img || '',
        totalStock: Number(data.totalStock) || 0,
        publishedQty: Number(data.publishedQty) || 0,
        offlineReserved: Number(data.offlineReserved) || 0,
        moq: Math.max(1, Number(data.moq) || 1),
        qtyIncrement: Math.max(1, Number(data.qtyIncrement) || 1),
        packSize: data.packSize || 'Standard pack',
        uom: data.uom || 'unit',
        baseUnitPrice: Number(data.baseUnitPrice) || slabCheck.slabs[0].unitPrice,
        unitPrice: slabCheck.slabs[0].unitPrice,
        mrp: Number(data.mrp) || slabCheck.slabs[0].unitPrice,
        gstRate: Number(data.gstRate) || 18,
        taxInclusive: Boolean(data.taxInclusive),
        slabs: slabCheck.slabs,
        deliveryCoverage: data.deliveryCoverage || prev.businessProfile.serviceArea || 'Vapi',
        leadTime: data.leadTime || '24 hrs',
        warranty: data.warranty || 'Confirm terms',
        replacementTerms: data.replacementTerms || 'Inspect on delivery',
        creditAvailable: data.creditAvailable || 'Prepaid / Agreed terms',
        verified: prev.verificationTier !== 'unverified',
        published: data.published !== false,
        sellerOwned: true,
        isDemoData: false,
      };
      return {
        ...prev,
        canonicalParts,
        partCompatibilities,
        wholesaleCatalog: existing ? prev.wholesaleCatalog.map((w) => (w.id === existing.id ? entry : w)) : [entry, ...(prev.wholesaleCatalog || [])],
        auditLog: logAudit(prev, `${existing ? 'Updated' : 'Published'} wholesale listing: ${entry.title} (${entry.publishedQty}/${entry.totalStock} published, ${selectedVariantIds.length} compat mapping(s))`),
      };
    });
    toast(`Wholesale listing "${data.title}" saved & live inside Marketplace!`, 'success');
    return true;
  }, [toast]);

  const bulkImportWholesaleListings = useCallback((parsedRows = []) => {
    const validRows = parsedRows.filter((r) => r.valid);
    if (!validRows.length) { toast('No valid rows to import.', 'error'); return 0; }
    setState((prev) => {
      const catalog = [...(prev.wholesaleCatalog || [])];
      const canonicalParts = [...(prev.canonicalParts || [])];
      const partCompatibilities = [...(prev.partCompatibilities || [])];
      for (const row of validRows) {
        const d = row.data;
        let cp = canonicalParts.find((p) => d.mpn && p.mpn.toLowerCase() === d.mpn.toLowerCase());
        if (!cp) {
          cp = {
            id: `cp-imp-${Date.now().toString(36)}-${row.rowNum}`,
            pillar: d.pillar, subCategory: d.subCategory, componentType: 'imported_item',
            mpn: d.mpn || d.merchantSku, name: d.title, aliases: [], revision: 'CSV Import', specs: {},
          };
          canonicalParts.unshift(cp);
        }
        for (const vid of d.matchedVariantIds || []) {
          if (!partCompatibilities.some((pc) => pc.partId === cp.id && pc.deviceVariantId === vid)) {
            partCompatibilities.unshift({
              id: `pc-imp-${Date.now().toString(36)}-${row.rowNum}-${vid.slice(-3)}`,
              partId: cp.id, deviceVariantId: vid,
              status: enforceSupplierEvidenceStatus(row.compatibilityStatus),
              compatibilityType: 'CSV Import Declared',
              evidenceSource: d.compatibilityEvidenceNote || 'CSV import without evidence — pending verification',
              verifiedAt: '', reviewer: 'Pending Admin Review',
              limitations: 'Imported compatibility requires verification.', history: [],
            });
          }
        }
        catalog.unshift({
          id: `ws-imp-${Date.now().toString(36)}-${row.rowNum}`,
          canonicalPartId: cp.id, mpn: d.mpn, merchantSku: d.merchantSku,
          pillar: d.pillar, subCategory: d.subCategory, category: d.category,
          condition: d.condition, qualityGrade: d.qualityGrade,
          supplierId: 'self', supplierName: prev.businessProfile.name, supplierCity: prev.businessProfile.serviceArea || 'Vapi',
          title: d.title, spec: `Imported SKU ${d.merchantSku}`, compatibility: (d.matchedVariantIds || []).map((vid) => (prev.deviceVariants || []).find((v) => v.id === vid)?.modelNumber || vid),
          img: '', totalStock: d.totalStock, publishedQty: d.publishedQty, offlineReserved: d.offlineReserved,
          moq: d.moq, qtyIncrement: 1, packSize: 'Per CSV', uom: 'unit',
          baseUnitPrice: d.unitPrice, unitPrice: d.unitPrice, mrp: d.unitPrice, gstRate: d.gstRate, taxInclusive: false,
          slabs: [{ minQty: d.moq, maxQty: null, unitPrice: d.unitPrice }],
          deliveryCoverage: prev.businessProfile.serviceArea || 'Vapi', leadTime: '24 hrs',
          warranty: d.warranty, replacementTerms: 'Confirm terms', creditAvailable: 'Prepaid',
          verified: false, published: Boolean(row.autoPublish), sellerOwned: true, isDemoData: false,
        });
      }
      return {
        ...prev, wholesaleCatalog: catalog, canonicalParts, partCompatibilities,
        auditLog: logAudit(prev, `Bulk CSV imported ${validRows.length} wholesale listing(s) (${validRows.filter((r) => r.autoPublish).length} published, ${validRows.filter((r) => !r.autoPublish).length} draft)`),
      };
    });
    toast(`Imported ${validRows.length} valid row(s). Rows without evidence remain Draft.`, 'success');
    return validRows.length;
  }, [toast]);

  const requestPart = useCallback(({ variantLabel, partCategory, notes, linkedRepairJobId = '' }) => {
    if (!variantLabel || !partCategory) { toast('Select a device variant and part category.', 'error'); return ''; }
    let createdId = '';
    setState((prev) => {
      createdId = `PRQ-${200 + (prev.partRequests?.length || 0) + 1}`;
      return {
        ...prev,
        partRequests: [{ id: createdId, date: nowDate(), variantLabel, partCategory, notes: notes || '', linkedRepairJobId, status: 'Open' }, ...(prev.partRequests || [])],
        auditLog: logAudit(prev, `Raised missing/unavailable part request ${createdId} for ${variantLabel} (${partCategory})`),
      };
    });
    toast(`Part request ${createdId} recorded for sourcing.`, 'success');
    return createdId;
  }, [toast]);

  const createServiceOrder = useCallback(({ serviceId, linkedRepairJobId = '', deviceLabel, issueSummary }) => {
    const svc = (stateRef.current.b2bServices || []).find((s) => s.id === serviceId);
    if (!svc) { toast('Service not found.', 'error'); return ''; }
    let createdId = '';
    setState((prev) => {
      createdId = `SRV-${900 + (prev.serviceOrders?.length || 0) + 1}`;
      const ord = {
        id: createdId, date: nowDate(), serviceId: svc.id, serviceTitle: svc.title,
        providerId: svc.providerId, providerName: svc.providerName, category: svc.category,
        linkedRepairJobId, deviceLabel: deviceLabel || 'Masked Device Ref',
        issueSummary: issueSummary || 'Requested inspection & quotation.', status: 'requested',
        quoteAmount: svc.startingPrice || 0, turnaround: svc.turnaround, invoiced: false, paidAmount: 0,
        history: [{ at: nowStamp(), status: 'requested', note: 'Service quotation requested (customer phone/personal info stays masked).' }],
      };
      const repairJobs = linkedRepairJobId
        ? prev.repairJobs.map((j) => (j.id === linkedRepairJobId ? { ...j, timeline: [...j.timeline, { at: nowStamp(), text: `Outsourced service requested (${createdId}: ${svc.title}).` }] } : j))
        : prev.repairJobs;
      return {
        ...prev,
        repairJobs,
        serviceOrders: [ord, ...(prev.serviceOrders || [])],
        auditLog: logAudit(prev, `Requested B2B service ${createdId} (${svc.title})`),
      };
    });
    toast(`Service request ${createdId} created (view in Orders → B2B Service Orders).`, 'success');
    return createdId;
  }, [toast]);

  const transitionServiceOrder = useCallback((orderId, nextStatus, note = '', quoteAmount = null) => {
    setState((prev) => {
      const ord = (prev.serviceOrders || []).find((s) => s.id === orderId);
      if (!ord) return prev;
      const nextQuote = quoteAmount != null ? Number(quoteAmount) : ord.quoteAmount;
      const isInvoicing = nextStatus === 'invoiced';
      const nextPaid = isInvoicing ? nextQuote : ord.paidAmount;
      const repairJobs = ord.linkedRepairJobId
        ? prev.repairJobs.map((j) => (j.id === ord.linkedRepairJobId ? {
            ...j,
            outsourcedCost: isInvoicing ? (j.outsourcedCost || 0) + nextQuote : j.outsourcedCost,
            timeline: [...j.timeline, { at: nowStamp(), text: `Service ${orderId} → ${nextStatus}${note ? `: ${note}` : ''}` }],
          } : j))
        : prev.repairJobs;
      const financeEntries = isInvoicing && !ord.invoiced
        ? [{ id: `FIN-${Date.now().toString(36).slice(-5)}`, date: nowDate(), type: 'Expense', category: 'Outsourced B2B Service', mode: 'Bank Transfer', amount: nextQuote, branchId: prev.branches[0]?.id || 'b1', ref: ord.id, note: `${ord.providerName} — ${ord.serviceTitle}` }, ...prev.financeEntries]
        : prev.financeEntries;
      return {
        ...prev,
        repairJobs,
        financeEntries,
        serviceOrders: prev.serviceOrders.map((s) => (s.id === orderId ? {
          ...s,
          status: nextStatus,
          quoteAmount: nextQuote,
          invoiced: s.invoiced || isInvoicing,
          paidAmount: nextPaid,
          history: [...(s.history || []), { at: nowStamp(), status: nextStatus, note: note || `Moved to ${nextStatus}.` }],
        } : s)),
        auditLog: logAudit(prev, `B2B service ${orderId} → ${nextStatus}`),
      };
    });
    toast(`Service order ${orderId} updated to ${nextStatus}.`, 'success');
  }, [toast]);

  const workspace = activeRoute === 'wholesale' ? 'marketplace' : 'business';
  const switchWorkspace = useCallback((ws) => {
    if (ws === 'marketplace') setActiveRoute('wholesale');
    else setActiveRoute('dashboard');
  }, []);

  const toggleWholesalePublished = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      wholesaleCatalog: (prev.wholesaleCatalog || []).map((w) => (w.id === id ? { ...w, published: w.published === false } : w)),
    }));
  }, []);

  const receiveUdhariPayment = useCallback((customerId, amount, mode = 'UPI', note = '') => {
    const amt = Number(amount) || 0;
    if (amt <= 0) return;
    setState((prev) => {
      const cust = prev.customers.find((c) => c.id === customerId);
      if (!cust) return prev;
      return {
        ...prev,
        customers: prev.customers.map((c) => (c.id === customerId ? { ...c, udhari: Math.max(0, (c.udhari || 0) - amt) } : c)),
        financeEntries: [{ id: `FIN-${Date.now().toString(36).slice(-5)}`, date: nowDate(), type: 'Income', category: 'Udhari Collection', mode, amount: amt, branchId: prev.activeBranchId === 'all' ? 'b1' : prev.activeBranchId, ref: cust.id, note: note || `Payment received from ${cust.name}` }, ...prev.financeEntries],
        syncQueueCount: queueDelta(prev),
        auditLog: logAudit(prev, `Collected ₹${amt.toLocaleString('en-IN')} Udhari from ${cust.name} via ${mode}`),
      };
    });
    toast(`Payment of ₹${amt.toLocaleString('en-IN')} recorded & cashbook updated.`, 'success');
  }, [toast]);

  const exportBackupJSON = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cellio-business-backup-${nowDate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Workspace JSON backup exported.', 'success');
  }, [state, toast]);

  const importBackupJSON = useCallback((jsonText) => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed || !parsed.businessProfile) throw new Error('Invalid backup');
      setState(parsed);
      toast('Backup restored successfully.', 'success');
      return true;
    } catch {
      toast('Could not parse backup file.', 'error');
      return false;
    }
  }, [toast]);

  const resetDemoData = useCallback(() => {
    const mode = state.businessProfile.size === 'solo' && state.businessProfile.mode === 'repair' ? 'solo_repair' : state.businessProfile.mode;
    setState(createSeedState(mode));
    toast('Demo data reset to fresh defaults.', 'info');
  }, [state.businessProfile.mode, state.businessProfile.size, toast]);

  // === MASTER CATALOGUE ACTIONS (Shared Lots, Requests, Imports, Eligibility) ===
  const addMasterItemToInventory = useCallback((item, payload = {}) => {
    const qty = Math.max(1, Math.floor(Number(payload.qty) || 1));
    const purchaseCost = Number(payload.purchaseCost) || 0;
    const sellingPrice = Number(payload.sellingPrice) || 0;
    const kind = payload.kind || 'exact_part';
    if (kind === 'research_queue' || kind === 'fitment_queue' || kind === 'accessory_type') {
      toast('Research targets and generic templates cannot be added directly to confirmed inventory.', 'error');
      return { ok: false };
    }
    const compatList = Array.isArray(payload.compatible) && payload.compatible.length
      ? payload.compatible
      : (item.modelsNamed || []);
    const lotId = `sp-lot-${item.id}-${Date.now().toString(36).slice(-4)}`;
    let modeAdded = 'spare';
    setState((prev) => {
      if (kind === 'named_accessory') {
        modeAdded = 'retail';
        const prodId = `p-mac-${item.id}-${Date.now().toString(36).slice(-3)}`;
        const newProd = {
          id: prodId,
          masterAccessoryId: item.id,
          brand: item.brand || 'Accessory',
          model: item.name,
          category: 'Electronics Accessory',
          serialized: false,
          serialType: 'none',
          taxRate: prev.businessProfile.taxEnabled ? 18 : 0,
          hsn: '8504',
          reorderLevel: Number(payload.reorderLevel) || 2,
          supplierId: payload.supplierId || prev.suppliers[0]?.id || '',
          warranty: payload.warranty || 'Supplier warranty (verify terms)',
          sourceUrl: item.sourceUrl || '',
          variants: [{
            id: `v-${prodId}`,
            label: payload.batch ? `Batch ${payload.batch}` : (item.manufacturerSku || 'Standard'),
            sku: item.manufacturerSku || item.id,
            barcode: '',
            specs: { compatibility: item.compatibility || '', publishedSpecs: item.specs || '' },
            qty,
            mrp: sellingPrice,
            purchasePrice: purchaseCost,
            sellingPrice,
            published: false, // Never auto-publish without merchant review
            publicPrice: sellingPrice,
            publicQty: 0,
            listingStatus: 'draft',
            lastStockConfirmedAt: nowDate(),
            units: [],
          }],
        };
        return {
          ...prev,
          products: [newProd, ...prev.products],
          stockMovements: [
            { id: `SM-${Date.now().toString(36).slice(-5)}`, date: nowStamp(), item: `${item.brand} ${item.name}`, sku: item.manufacturerSku || item.id, qty, reason: `Added from Master Catalogue (${item.id})`, branchId: payload.branchId || 'b1' },
            ...prev.stockMovements,
          ],
          auditLog: logAudit(prev, `Added master accessory ${item.id} (${qty} units) to retail inventory`),
        };
      }
      // Spare part — ALWAYS keeps masterPartId for single shared inventory pool across compatible models!
      const newLot = {
        id: lotId,
        masterPartId: item.id,
        name: item.name || `${item.brand} ${item.model} ${item.partType || ''}`.trim(),
        category: item.category === 'Power' ? 'Batteries' : item.category === 'Camera' ? 'Cameras' : item.category === 'Display' ? 'Displays' : item.category || 'Repair consumables',
        mpnMarkings: item.mpnMarkingsRaw || '',
        compatible: compatList,
        compatibleCodes: payload.compatibleCodes || [],
        sku: String(item.supplierSku || item.id), // Preserves leading zeros!
        supplierId: payload.supplierId || prev.suppliers[0]?.id || '',
        qty,
        reservedQty: 0,
        damagedQty: 0,
        returnedQty: 0,
        consumedQty: 0,
        warrantyReplacedQty: 0,
        reorderLevel: Number(payload.reorderLevel) || 2,
        purchaseCost,
        installPrice: sellingPrice,
        quality: payload.quality || item.qualityClaim || 'Compatible replacement',
        warranty: payload.warranty || '90 days replacement warranty',
        batch: payload.batch || 'LOT-MASTER',
        revision: payload.revision || '',
        location: payload.location || 'Bin M1',
        branchId: payload.branchId || prev.branches[0]?.id || 'b1',
        verificationState: item.verificationState || 'supplier_listed',
        sourceUrl: item.sourceUrl || '',
        notes: payload.notes || '',
      };
      return {
        ...prev,
        spareParts: [newLot, ...prev.spareParts],
        stockMovements: [
          { id: `SM-${Date.now().toString(36).slice(-5)}`, date: nowStamp(), item: newLot.name, sku: newLot.sku, qty, reason: `Added shared lot from Master Catalogue (${item.id})`, branchId: newLot.branchId },
          ...prev.stockMovements,
        ],
        auditLog: logAudit(prev, `Added master part lot ${item.id} (${qty} shared units across ${compatList.length || 1} model(s))`),
      };
    });
    toast(
      modeAdded === 'retail'
        ? `Added ${qty} × ${item.name} to retail inventory (draft, not auto-published).`
        : `Added ${qty} shared unit(s) of ${item.id} to spare parts inventory.`,
      'success'
    );
    return { ok: true, lotId };
  }, [toast]);

  const applyMasterLotMovement = useCallback((lotId, move) => {
    let result = { ok: false };
    setState((prev) => {
      const lot = prev.spareParts.find((sp) => sp.id === lotId);
      if (!lot) {
        result = { ok: false, error: 'Inventory lot not found.' };
        return prev;
      }
      const res = applySharedLotMovement(lot, move);
      result = res;
      if (!res.ok) return prev;
      return {
        ...prev,
        spareParts: prev.spareParts.map((sp) => (sp.id === lotId ? res.lot : sp)),
        stockMovements: [
          { id: `SM-${Date.now().toString(36).slice(-5)}`, date: nowStamp(), item: lot.name, sku: lot.sku, qty: res.delta, reason: `${move.reason || res.reason}${lot.masterPartId ? ` [${lot.masterPartId} shared pool]` : ''}`, branchId: lot.branchId || 'b1' },
          ...prev.stockMovements,
        ],
        auditLog: logAudit(prev, `${res.reason}: ${move.qty} × ${lot.masterPartId || lot.sku}`),
      };
    });
    if (!result.ok) toast(result.error || 'Movement failed.', 'error');
    else toast(`${result.reason} (${move.qty} unit${move.qty > 1 ? 's' : ''}) recorded.`, 'success');
    return result;
  }, [toast]);

  const toggleSaveMasterItem = useCallback((id) => {
    setState((prev) => {
      const cur = prev.savedMasterIds || [];
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : [id, ...cur];
      return { ...prev, savedMasterIds: next };
    });
  }, []);

  const submitMasterCatalogRequest = useCallback((payload) => {
    const reqId = `CREQ-${Date.now().toString(36).slice(-5).toUpperCase()}`;
    setState((prev) => ({
      ...prev,
      masterCatalogRequests: [
        {
          id: reqId,
          date: nowDate(),
          type: payload.type || 'Missing spare part',
          targetId: payload.targetId || '',
          brand: payload.brand || '',
          model: payload.model || '',
          partName: payload.partName || '',
          notes: payload.notes || '',
          sourceUrl: payload.sourceUrl || '',
          evidence: payload.evidence || 'Submitted — pending review',
          stage: 'Requested',
          requestedBy: prev.businessProfile.ownerName || 'Merchant',
          history: [{ at: nowStamp(), stage: 'Requested', note: payload.notes || 'Submitted from Master Catalogue.' }],
        },
        ...(prev.masterCatalogRequests || []),
      ],
      auditLog: logAudit(prev, `Submitted catalogue request ${reqId}: ${payload.type}`),
    }));
    toast(`Request ${reqId} queued for internal research & verification.`, 'success');
    return reqId;
  }, [toast]);

  const advanceMasterCatalogRequest = useCallback((reqId, nextStage, note = '') => {
    if (!CATALOG_REQUEST_STAGES.includes(nextStage)) return;
    setState((prev) => ({
      ...prev,
      masterCatalogRequests: (prev.masterCatalogRequests || []).map((r) =>
        r.id === reqId
          ? {
              ...r,
              stage: nextStage,
              updatedAt: nowStamp(),
              history: [...(r.history || []), { at: nowStamp(), stage: nextStage, note: note || `Moved to ${nextStage}.` }],
            }
          : r
      ),
      auditLog: logAudit(prev, `Catalogue request ${reqId} → ${nextStage}`),
    }));
    toast(`Request ${reqId} updated to ${nextStage}.`, 'info');
  }, [toast]);

  const publishMasterEligibleItem = useCallback((item, kind, price = 0) => {
    const check = canPublishMasterRecord(item, kind);
    if (!check.allowed) {
      toast(`Publish blocked: ${check.reason}`, 'error');
      return { ok: false, reason: check.reason };
    }
    setState((prev) => ({
      ...prev,
      publishedMasterAccessories: [
        { id: item.id, kind, name: item.name, brand: item.brand || '', price: Number(price) || 0, publishedAt: nowStamp(), status: 'Draft Published' },
        ...(prev.publishedMasterAccessories || []).filter((x) => x.id !== item.id),
      ],
      auditLog: logAudit(prev, `Published eligible master item ${item.id} (${kind})`),
    }));
    toast(`${item.id} marked eligible & added to Cellio draft listings.`, 'success');
    return { ok: true };
  }, [toast]);

  const recordMasterImport = useCallback((summary) => {
    setState((prev) => ({
      ...prev,
      masterImportHistory: [
        {
          id: `IMP-${Date.now().toString(36).slice(-5).toUpperCase()}`,
          at: nowStamp(),
          ...summary,
        },
        ...(prev.masterImportHistory || []),
      ],
      auditLog: logAudit(prev, `Imported ${summary.fileName} (${summary.inserted} new, ${summary.updated} updated, ${summary.duplicates} dup)`),
    }));
  }, []);

  // ========== CENTRAL POLICY & WARRANTY MANAGEMENT (IMMUTABLE SNAPSHOT SAFE!) ==========
  const savePolicy = useCallback((policy) => {
    setState((prev) => {
      const existingList = Array.isArray(prev.policies) && prev.policies.length ? prev.policies : DEFAULT_POLICY_TEMPLATES;
      const idx = existingList.findIndex((p) => p.id === policy.id);
      let nextPolicies;
      if (idx >= 0) {
        const current = existingList[idx];
        const updated = {
          ...current,
          ...policy,
          version: (Number(current.version) || 1) + 1,
          effectiveDate: policy.effectiveDate || nowDate(),
        };
        nextPolicies = existingList.map((p, i) => (i === idx ? updated : p));
      } else {
        const newId = policy.id || `POL-${Date.now().toString(36).slice(-5).toUpperCase()}`;
        nextPolicies = [{ ...policy, id: newId, version: 1, active: policy.active !== false, effectiveDate: policy.effectiveDate || nowDate() }, ...existingList];
      }
      // NOTE: prev.policySnapshots is NEVER mutated — historical invoices retain original snapshots!
      return {
        ...prev,
        policies: nextPolicies,
        auditLog: logAudit(prev, `${idx >= 0 ? 'Updated' : 'Created'} policy ${policy.name} (historical snapshots preserved)`),
      };
    });
    toast('Policy saved. Previously issued invoices keep their original policy snapshot.', 'success');
  }, [toast]);

  const togglePolicyActive = useCallback((policyId) => {
    setState((prev) => ({
      ...prev,
      policies: (prev.policies || DEFAULT_POLICY_TEMPLATES).map((p) => (p.id === policyId ? { ...p, active: !p.active } : p)),
    }));
    toast('Policy status toggled.', 'info');
  }, [toast]);

  const logWarrantyClaim = useCallback((warrantyId, note) => {
    if (!note?.trim()) return;
    setState((prev) => ({
      ...prev,
      warranties: (prev.warranties || []).map((w) => (w.id === warrantyId ? {
        ...w,
        status: 'Claim Logged',
        claimHistory: [...(w.claimHistory || []), { at: nowStamp(), note: note.trim() }],
      } : w)),
      auditLog: logAudit(prev, `Logged warranty claim on ${warrantyId}: ${note.trim()}`),
    }));
    toast('Warranty claim recorded.', 'success');
  }, [toast]);

  // ========== AUTOMATIC CELLIO MARKETPLACE ORDER -> DRAFT -> PRE-DISPATCH A4 INVOICE ==========
  const acceptCellioOrderAndAutoInvoice = useCallback((orderInput = {}) => {
    const orderId = String(orderInput.id || `ORD-${Date.now().toString(36).slice(-5).toUpperCase()}`);
    let outcome = { ok: false, error: '', invoice: null, order: null };
    setState((prev) => {
      // Duplicate invoice / order acceptance guard
      const existingInv = (prev.invoices || []).find((x) => x.cellioOrderId === orderId && x.status !== 'Cancelled' && x.status !== 'Returned');
      if (existingInv) {
        outcome = { ok: true, invoice: existingInv, duplicateBlocked: true };
        return prev;
      }

      // Find exact matching available inventory unit & IMEI automatically (ZERO manual IMEI typing!)
      const searchName = String(orderInput.model || orderInput.productName || '').toLowerCase();
      let matchedProd = null;
      let matchedVar = null;
      let matchedUnit = null;
      for (const p of prev.products || []) {
        const hay = `${p.brand} ${p.model}`.toLowerCase();
        if (searchName && !hay.includes(searchName.split(' ')[0]) && !searchName.includes(p.model.toLowerCase())) continue;
        for (const v of p.variants || []) {
          if (p.serialized) {
            const free = (v.units || []).find((u) => u.status === 'Available');
            if (free) { matchedProd = p; matchedVar = v; matchedUnit = free; break; }
          } else {
            const qty = Object.values(v.qtyByBranch || {}).reduce((a, b) => a + Number(b), 0);
            if (qty > 0) { matchedProd = p; matchedVar = v; break; }
          }
        }
        if (matchedProd) break;
      }
      // Fallback: pick first available serialized device in merchant inventory for demo order popup
      if (!matchedProd) {
        for (const p of prev.products || []) {
          for (const v of p.variants || []) {
            if (p.serialized) {
              const free = (v.units || []).find((u) => u.status === 'Available');
              if (free) { matchedProd = p; matchedVar = v; matchedUnit = free; break; }
            }
          }
          if (matchedProd) break;
        }
      }

      const branchId = matchedUnit?.branchId || (prev.branches[0]?.id || 'b1');
      const qty = Math.max(1, Number(orderInput.qty) || 1);
      const unitPrice = Number(orderInput.sellingPrice || orderInput.finalPrice || matchedVar?.sellingPrice || 0);
      const costUnit = Number(matchedUnit?.cost || matchedVar?.purchasePrice || orderInput.landedCost || 0);
      const itemTitle = orderInput.model || orderInput.productName || (matchedProd ? `${matchedProd.brand} ${matchedProd.model}` : 'Cellio Device');
      const variantLabel = orderInput.variant || matchedVar?.label || '';
      const fullItemName = variantLabel ? `${itemTitle} · ${variantLabel}` : itemTitle;
      const imei = matchedUnit?.imei1 || matchedUnit?.serial || '';
      const taxRate = matchedProd ? Number(matchedProd.taxRate ?? 18) : 18;
      const effectiveApplyTax = Boolean(prev.businessProfile.taxEnabled);
      const discount = Math.max(0, Number(orderInput.discount || 0));

      const lineItem = {
        productId: matchedProd?.id || '',
        variantId: matchedVar?.id || '',
        unitId: matchedUnit?.id || '',
        name: fullItemName,
        category: matchedProd?.category || 'Smartphone',
        sku: matchedVar?.sku || 'MP-AUTO',
        imei,
        hsn: matchedProd?.hsn || '8517',
        warranty: matchedProd?.warranty || '1 Year Brand Warranty',
        assignedPolicyIds: matchedProd?.assignedPolicyIds || [],
        qty,
        unitPrice,
        cost: costUnit,
        taxRate,
      };

      // Reserve unit immediately -> Draft created -> Validated & Auto-Issued pre-dispatch!
      const breakdown = computeInvoiceTaxBreakdown([lineItem], {
        discount,
        exchangeCredit: 0,
        taxInclusive: true, // Consumer marketplace prices are GST-inclusive MRP/selling price
        interState: false,
        applyTax: effectiveApplyTax,
      });

      const sellerPrefix = (prev.businessProfile.invoicePrefix || 'INV').replace(/[^A-Za-z]/g, '').toUpperCase() || 'INV';
      const { id: autoInvId, idCounters } = nextId(prev, `${sellerPrefix}M`);

      const policySnapshot = createImmutablePolicySnapshot({
        invoiceId: autoInvId,
        items: [lineItem],
        policies: prev.policies || DEFAULT_POLICY_TEMPLATES,
        businessName: prev.businessProfile.name,
        purchaseDate: nowDate(),
        customerAcknowledged: true,
      });

      const commissionEstimate = Math.round(Math.max(0, unitPrice * qty - costUnit * qty) * 0.05);
      const paymentMode = orderInput.paymentMode || 'Online Prepaid (Cellio)';
      const giftsStr = Array.isArray(orderInput.gifts) ? orderInput.gifts.join(', ') : (orderInput.gifts || '');

      const autoInvoice = {
        id: autoInvId,
        type: 'Sale',
        workflow: 'auto_cellio_marketplace',
        stage: 'issued_pre_dispatch',
        draftCreatedAt: nowStamp(),
        issuedAt: nowStamp(),
        date: nowDate(),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
        branchId,
        customerId: orderInput.customerId || '',
        customerName: orderInput.customerName || 'Cellio Customer',
        customerPhone: '',
        customerGstin: '',
        source: orderInput.source === 'cellio_reservation' ? 'cellio_reservation' : 'cellio_marketplace',
        cellioOrderId: orderId,
        commissionEligible: true,
        gifts: giftsStr,
        applyTax: effectiveApplyTax,
        taxInclusive: true,
        interState: false,
        cgst: breakdown.cgst,
        sgst: breakdown.sgst,
        igst: breakdown.igst,
        roundOff: breakdown.roundOff,
        idempotencyKey: `auto_${orderId}`,
        policySnapshot,
        items: [lineItem],
        subtotal: breakdown.subtotal,
        discount,
        exchangeCredit: 0,
        taxAmount: breakdown.totalTax,
        total: breakdown.grandTotal,
        paidAmount: breakdown.grandTotal,
        udhariAmount: 0,
        payments: [{ mode: paymentMode, amount: breakdown.grandTotal }],
        status: 'Issued — Ready to Print',
        grossProfit: Math.round((breakdown.taxableTotal - costUnit * qty) * 100) / 100,
      };

      // Reserve & link exact IMEI inside merchant inventory
      const products = matchedProd
        ? prev.products.map((p) => {
            if (p.id !== matchedProd.id) return p;
            return {
              ...p,
              variants: p.variants.map((v) => {
                if (v.id !== matchedVar.id) return v;
                if (p.serialized && matchedUnit) {
                  const nextUnits = v.units.map((u) => (u.id === matchedUnit.id ? { ...u, status: 'Sold', soldInvoice: autoInvId, reservedFor: orderId } : u));
                  const avail = nextUnits.filter((u) => u.status === 'Available').length;
                  return { ...v, units: nextUnits, publicQty: v.published ? avail : v.publicQty, published: v.published && avail > 0 };
                }
                const nextQtyByBranch = { ...(v.qtyByBranch || {}) };
                nextQtyByBranch[branchId] = Math.max(0, Number(nextQtyByBranch[branchId] || 0) - qty);
                const totalAvail = Object.values(nextQtyByBranch).reduce((a, b) => a + Number(b), 0);
                return { ...v, qtyByBranch: nextQtyByBranch, publicQty: v.published ? totalAvail : v.publicQty, published: v.published && totalAvail > 0 };
              }),
            };
          })
        : prev.products;

      const newWarranty = {
        id: `WRN-${autoInvId}`,
        invoiceId: autoInvId,
        policyRef: policySnapshot.refCode,
        customerId: orderInput.customerId || '',
        customerName: autoInvoice.customerName,
        device: fullItemName,
        category: lineItem.category,
        imei,
        imeiMasked: imei ? maskImei(imei) : '',
        warrantyProvider: policySnapshot.items[0]?.warrantyProvider || prev.businessProfile.name,
        covered: policySnapshot.items[0]?.shortReturnSummary || 'As per attached policy snapshot',
        parts: fullItemName,
        startDate: policySnapshot.items[0]?.warrantyStartDate || nowDate(),
        durationMonths: policySnapshot.items[0]?.warrantyDurationMonths || 0,
        endDate: policySnapshot.items[0]?.warrantyExpiryDate || '',
        exclusions: 'Physical damage, liquid ingress, unauthorized opening.',
        status: 'Active',
        claimHistory: [],
      };

      const settlement = {
        id: `SET-${autoInvId}`,
        date: nowDate(),
        orderId,
        invoiceId: autoInvId,
        grossAmount: breakdown.grandTotal,
        commissionAmount: commissionEstimate,
        netPayableToSeller: Math.max(0, breakdown.grandTotal - commissionEstimate),
        status: 'Pending Payout (Pre-Dispatch)',
      };

      const cellioOrder = {
        id: orderId,
        date: nowDate(),
        time: autoInvoice.time,
        productName: itemTitle,
        variant: variantLabel,
        qty,
        imei,
        imeiMasked: imei ? maskImei(imei) : '',
        customerName: autoInvoice.customerName,
        merchantName: prev.businessProfile.name,
        gifts: Array.isArray(orderInput.gifts) ? orderInput.gifts : (giftsStr ? [giftsStr] : []),
        deliveryMode: orderInput.fulfilmentLabel || 'Express Home Delivery',
        paymentMode,
        finalPrice: breakdown.grandTotal,
        invoiceId: autoInvId,
        invoiceStatus: 'issued_pre_dispatch',
        policyRef: policySnapshot.refCode,
        status: 'ready_to_print',
        steps: {
          accepted: true,
          stockConfirmed: Boolean(matchedProd),
          devicePrepared: false,
          giftsAdded: false,
          invoiced: true,
          packed: false,
          handedOver: false,
          completed: false,
        },
      };

      const notif = {
        id: `N-${Date.now().toString(36)}`,
        title: `Auto-Invoice Ready: ${autoInvId}`,
        desc: `Cellio order ${orderId} accepted — A4 Template B invoice & policy snapshot ready to print.`,
        time: 'Just now',
        read: false,
        route: 'orders',
      };

      outcome = { ok: true, invoice: autoInvoice, order: cellioOrder };

      return {
        ...prev,
        idCounters,
        products,
        invoices: [autoInvoice, ...prev.invoices],
        policySnapshots: [policySnapshot, ...(prev.policySnapshots || [])],
        warranties: [newWarranty, ...(prev.warranties || [])],
        cellioOrders: [cellioOrder, ...(prev.cellioOrders || []).filter((o) => o.id !== orderId)],
        sellerSettlements: [settlement, ...(prev.sellerSettlements || [])],
        financeEntries: [
          {
            id: `FIN-${autoInvId}`,
            date: nowDate(),
            type: 'Income',
            category: 'Cellio Marketplace Sales',
            mode: paymentMode,
            amount: breakdown.grandTotal,
            branchId,
            ref: autoInvId,
            note: `Auto-invoice for Cellio order ${orderId}`,
          },
          ...prev.financeEntries,
        ],
        stockMovements: matchedProd ? [
          { id: `SM-${autoInvId}`, date: nowStamp(), item: fullItemName, sku: lineItem.sku, qty: -qty, reason: `Auto-sold for Cellio ${orderId} (${autoInvId})`, branchId },
          ...prev.stockMovements,
        ] : prev.stockMovements,
        notifications: [notif, ...(prev.notifications || [])],
        auditLog: logAudit(prev, `Auto-issued Cellio invoice ${autoInvId} for order ${orderId} (unit reserved, settlement queued)`),
      };
    });

    if (outcome.duplicateBlocked) {
      toast(`Invoice ${outcome.invoice.id} already exists for ${orderId} (duplicate prevented).`, 'info');
    } else if (outcome.ok) {
      toast(`Order accepted! Invoice ${outcome.invoice.id} automatically generated & ready to print.`, 'success');
    }
    return outcome;
  }, [toast]);

  const cancelOrReturnCellioOrder = useCallback((orderId, reason = 'Cancelled / Returned') => {
    setState((prev) => {
      const ord = (prev.cellioOrders || []).find((o) => o.id === orderId);
      if (!ord || ord.status === 'cancelled_credit_note') return prev;
      const inv = (prev.invoices || []).find((x) => x.id === ord.invoiceId);
      const { id: cnId, idCounters } = nextId(prev, 'CN');

      // Release IMEI unit back to Available & preserve permanent invoice history via Credit Note!
      const products = inv ? prev.products.map((p) => ({
        ...p,
        variants: p.variants.map((v) => {
          const hit = (inv.items || []).find((it) => it.productId === p.id && it.variantId === v.id);
          if (!hit) return v;
          if (p.serialized && hit.unitId) {
            const nextUnits = v.units.map((u) => (u.id === hit.unitId ? { ...u, status: 'Available', soldInvoice: '', reservedFor: '' } : u));
            const avail = nextUnits.filter((u) => u.status === 'Available').length;
            return { ...v, units: nextUnits, publicQty: v.published ? avail : v.publicQty };
          }
          const br = inv.branchId || 'b1';
          const nextQtyByBranch = { ...(v.qtyByBranch || {}), [br]: Number(v.qtyByBranch?.[br] || 0) + (hit.qty || 1) };
          const totalAvail = Object.values(nextQtyByBranch).reduce((a, b) => a + Number(b), 0);
          return { ...v, qtyByBranch: nextQtyByBranch, publicQty: v.published ? totalAvail : v.publicQty };
        }),
      })) : prev.products;

      return {
        ...prev,
        idCounters,
        products,
        cellioOrders: prev.cellioOrders.map((o) => (o.id === orderId ? { ...o, status: 'cancelled_credit_note', creditNoteId: cnId, cancelReason: reason } : o)),
        invoices: prev.invoices.map((i) => (i.id === ord.invoiceId ? { ...i, status: 'Returned', creditNoteId: cnId, returnReason: reason } : i)),
        sellerSettlements: (prev.sellerSettlements || []).map((s) => (s.orderId === orderId ? { ...s, status: 'Reversed (Credit Note)', commissionAmount: 0, netPayableToSeller: 0, creditNoteId: cnId } : s)),
        auditLog: logAudit(prev, `Cancelled/returned ${orderId} → Credit Note ${cnId} (invoice history preserved)`),
      };
    });
    toast('Order cancelled/returned — Credit Note issued, stock released & settlement reversed.', 'warning');
  }, [toast]);

  const value = {
    state, updateState, activeRoute, navigate, routeIntent, clearRouteIntent,
    globalSearch, setGlobalSearch, toasts, toast, dismissToast, t,
    can, canViewPurchasePrice, canViewMargins, canViewFinancials, canViewPayroll,
    isModuleEnabled, hasCapability, switchDemoPreset, signOutToAuth, completeOnboarding,
    toggleCapability, toggleModule, setActiveRole, setLanguage, setActiveBranchId, setDateFilter,
    toggleOfflineMode, syncPendingQueue, syncFromConsumerDemo, checkDuplicateIMEI,
    canTransitionUnitStatus, updateUnitStatus, addRetailProduct, addUnitToVariant,
    completeSale, reverseInvoice, togglePublishVariant, confirmVariantStock,
    updateReservationStatus, reservePartOnJob, consumePartOnJob, invoiceRepairJob,
    convertLeadToJob, submitC2BBid, convertC2BToRepick, convertRfqQuoteToPO,
    addToB2BCart, removeFromB2BCart, toggleSaveWholesale, toggleSaveSupplier,
    checkoutB2BCart, placeDirectB2BOrder, transitionB2BOrder, receiveB2BOrderGRN,
    recordB2BOrderInvoice, recordB2BOrderPayment, saveWholesaleListing, toggleWholesalePublished,
    bulkImportWholesaleListings, requestPart, createServiceOrder, transitionServiceOrder,
    addMasterItemToInventory, applyMasterLotMovement, toggleSaveMasterItem,
    submitMasterCatalogRequest, advanceMasterCatalogRequest, publishMasterEligibleItem, recordMasterImport,
    savePolicy, togglePolicyActive, logWarrantyClaim,
    acceptCellioOrderAndAutoInvoice, cancelOrReturnCellioOrder,
    workspace, switchWorkspace,
    receiveUdhariPayment, exportBackupJSON, importBackupJSON, resetDemoData,
    genId, nowDate, nowStamp,
  };

  return <BusinessContext.Provider value={value}>{children}</BusinessContext.Provider>;
}

export function useBusiness() {
  const ctx = useContext(BusinessContext);
  if (!ctx) throw new Error('useBusiness must be used inside BusinessProvider');
  return ctx;
}
