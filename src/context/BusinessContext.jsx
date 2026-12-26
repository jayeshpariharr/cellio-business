import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { createSeedState } from '../constants/seedData';
import {
  BUSINESS_MODES,
  DEFAULT_PERMISSION_MATRIX,
  BUSINESS_STORAGE_KEY,
  ADS_STORAGE_KEY,
} from '../constants/config';
import { TRANSLATIONS } from '../i18n/translations';

const BusinessContext = createContext(null);

function genId(prefix) {
  return `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
}
const nowDate = () => new Date().toISOString().slice(0, 10);
const nowStamp = () => `${nowDate()} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}`;

export function BusinessProvider({ children }) {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(BUSINESS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1) return parsed;
      }
    } catch {
      // ignore corrupted storage
    }
    return createSeedState('both');
  });

  const [activeRoute, setActiveRoute] = useState('dashboard');
  const [toasts, setToasts] = useState([]);
  const [globalSearch, setGlobalSearch] = useState('');
  const [routeIntent, setRouteIntent] = useState(null); // e.g., { openModal: 'new_job' }

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(BUSINESS_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage quota guard
    }
  }, [state]);

  // Mirror Cellio Ads campaigns to shared key used by customer-facing prototype
  useEffect(() => {
    try {
      const existingRaw = localStorage.getItem(ADS_STORAGE_KEY);
      let existing = [];
      if (existingRaw) {
        try { existing = JSON.parse(existingRaw) || []; } catch { existing = []; }
      }
      const externalOnly = Array.isArray(existing)
        ? existing.filter((c) => !String(c.id || '').startsWith('CMP-B'))
        : [];
      const synced = state.adsCampaigns
        .filter((c) => c.status === 'Active' || c.status === 'Scheduled')
        .map((c) => ({
          id: c.id,
          placementId: c.placementId,
          shop: state.businessProfile.name,
          type: c.type,
          placement: c.placement,
          area: c.area,
          category: c.category,
          title: c.title,
          sub: c.sub,
          cta: c.cta,
          targetTab: c.targetTab,
          theme: c.theme,
          status: c.status,
          startDate: c.startDate,
          endDate: c.endDate,
          impressions: c.impressions || 0,
          clicks: c.clicks || 0,
        }));
      localStorage.setItem(ADS_STORAGE_KEY, JSON.stringify([...synced, ...externalOnly]));
    } catch {
      // ignore
    }
  }, [state.adsCampaigns, state.businessProfile.name]);

  const toast = useCallback((message, tone = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigate = useCallback((route, intent = null) => {
    setActiveRoute(route);
    setRouteIntent(intent);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const clearRouteIntent = useCallback(() => setRouteIntent(null), []);

  // Translation helper
  const t = useCallback(
    (key, fallback) => {
      const lang = state.language || 'en';
      return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || fallback || key;
    },
    [state.language]
  );

  // RBAC permissions resolver (separate from business mode!)
  const permMatrix = useMemo(
    () => state.rolePermissions || DEFAULT_PERMISSION_MATRIX,
    [state.rolePermissions]
  );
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

  const isModuleEnabled = useCallback(
    (moduleId) => state.enabledModules.includes(moduleId),
    [state.enabledModules]
  );

  const logAudit = (prev, action) => [
    { id: genId('al'), at: nowStamp(), actor: `${prev.businessProfile.ownerName} (${prev.activeRole})`, action },
    ...(prev.auditLog || []).slice(0, 149),
  ];

  const queueIfOffline = (prev) =>
    prev.isOffline ? (prev.syncQueueCount || 0) + 1 : prev.syncQueueCount || 0;

  // Generic state updater
  const updateState = useCallback((updater) => {
    setState((prev) => (typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }));
  }, []);

  // Auth / Onboarding / Demo Switching
  const switchDemoPreset = useCallback(
    (preset, role = 'owner') => {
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
        both: 'Combined Retail + Repair demo loaded',
      };
      toast(labels[preset] || 'Demo loaded', 'success');
    },
    [toast]
  );

  const signOutToAuth = useCallback(() => {
    setState((prev) => ({ ...prev, authenticated: false }));
  }, []);

  const completeOnboarding = useCallback(
    ({ profile, mode, size, enabledModules, onboardingMethod }) => {
      setState((prev) => {
        const base = createSeedState(size === 'solo' && mode === 'repair' ? 'solo_repair' : mode);
        return {
          ...base,
          authenticated: true,
          onboarded: true,
          businessProfile: {
            ...base.businessProfile,
            ...profile,
            mode,
            size,
            onboardingMethod,
          },
          enabledModules: enabledModules?.length ? enabledModules : BUSINESS_MODES[mode].defaultModules,
          activeRole: 'owner',
          auditLog: logAudit(prev, `Completed onboarding for ${profile.name || 'business'} (${mode})`),
        };
      });
      setActiveRoute('dashboard');
      toast('Welcome to Cellio Business! Your workspace is ready.', 'success');
    },
    [toast]
  );

  const toggleModule = useCallback(
    (moduleId) => {
      setState((prev) => {
        const exists = prev.enabledModules.includes(moduleId);
        const nextModules = exists
          ? prev.enabledModules.filter((m) => m !== moduleId)
          : [...prev.enabledModules, moduleId];
        return {
          ...prev,
          enabledModules: nextModules,
          auditLog: logAudit(prev, `${exists ? 'Disabled' : 'Enabled'} module: ${moduleId} (data preserved)`),
        };
      });
      toast('Module preference updated — no business data was deleted.', 'info');
    },
    [toast]
  );

  const setActiveRole = useCallback(
    (roleId) => {
      setState((prev) => ({ ...prev, activeRole: roleId }));
      toast(`Role preview switched to ${roleId.replace(/_/g, ' ')}`, 'info');
    },
    [toast]
  );

  const setLanguage = useCallback((language) => {
    setState((prev) => ({ ...prev, language }));
  }, []);

  const setActiveBranchId = useCallback((activeBranchId) => {
    setState((prev) => ({ ...prev, activeBranchId }));
  }, []);

  const setDateFilter = useCallback((dateFilter) => {
    setState((prev) => ({ ...prev, dateFilter }));
  }, []);

  const toggleOfflineMode = useCallback(() => {
    setState((prev) => ({
      ...prev,
      isOffline: !prev.isOffline,
      lastSyncedAt: prev.isOffline
        ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : prev.lastSyncedAt,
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

  // Helper: duplicate IMEI validation across all retail products & RePick
  const checkDuplicateIMEI = useCallback(
    (imei, ignoreUnitId = '') => {
      const clean = String(imei || '').trim();
      if (!clean) return false;
      for (const p of state.products) {
        for (const v of p.variants) {
          for (const u of v.units || []) {
            if (u.id === ignoreUnitId) continue;
            if (u.imei1 === clean || (u.imei2 && u.imei2 === clean)) {
              return { found: true, where: `${p.brand} ${p.model} (${v.label}) — ${u.status}` };
            }
          }
        }
      }
      return false;
    },
    [state.products]
  );

  // Add Retail Product or Serialized Stock Unit
  const addRetailProduct = useCallback(
    (payload) => {
      if (payload.serialized && payload.imei1) {
        const dup = checkDuplicateIMEI(payload.imei1);
        if (dup) {
          toast(`Duplicate IMEI blocked: already in ${dup.where}`, 'error');
          return { ok: false, error: 'Duplicate IMEI' };
        }
      }
      setState((prev) => {
        const prodId = genId('p');
        const varId = genId('v');
        const newProd = {
          id: prodId,
          brand: payload.brand,
          model: payload.model,
          category: payload.category,
          serialized: !!payload.serialized,
          taxRate: Number(payload.taxRate) || 18,
          hsn: payload.hsn || '8517',
          reorderLevel: Number(payload.reorderLevel) || 2,
          supplierId: payload.supplierId || prev.suppliers[0]?.id || '',
          warranty: payload.warranty || '1 Year Brand Warranty',
          variants: [
            {
              id: varId,
              label: payload.variantLabel || 'Standard',
              ram: payload.ram || '-',
              storage: payload.storage || '-',
              color: payload.color || '-',
              sku: payload.sku || `${payload.brand.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
              barcode: payload.barcode || `890${Math.floor(100000000 + Math.random() * 899999999)}`,
              mrp: Number(payload.mrp) || Number(payload.sellingPrice) || 0,
              purchasePrice: Number(payload.purchasePrice) || 0,
              sellingPrice: Number(payload.sellingPrice) || 0,
              published: false,
              publicPrice: Number(payload.sellingPrice) || 0,
              publicQty: 0,
              qtyByBranch: payload.serialized ? {} : { [payload.branchId || 'b1']: Number(payload.qty) || 1 },
              lastPurchaseDate: nowDate(),
              units: payload.serialized
                ? [
                    {
                      id: genId('u'),
                      imei1: payload.imei1 || '',
                      imei2: payload.imei2 || '',
                      serial: payload.serial || '',
                      status: 'Available',
                      branchId: payload.branchId || 'b1',
                      location: payload.location || 'Main Rack',
                      condition: payload.condition || 'Sealed New',
                      purchaseDate: nowDate(),
                      purchaseInvoice: payload.purchaseInvoice || 'MANUAL',
                      cost: Number(payload.purchasePrice) || 0,
                    },
                  ]
                : [],
            },
          ],
        };
        return {
          ...prev,
          products: [newProd, ...prev.products],
          syncQueueCount: queueIfOffline(prev),
          stockMovements: [
            {
              id: genId('SM'),
              date: nowStamp(),
              item: `${payload.brand} ${payload.model} · ${payload.variantLabel || 'Standard'}`,
              sku: newProd.variants[0].sku,
              qty: payload.serialized ? 1 : Number(payload.qty) || 1,
              reason: 'Initial stock entry',
              branchId: payload.branchId || 'b1',
            },
            ...prev.stockMovements,
          ],
          auditLog: logAudit(prev, `Added product ${payload.brand} ${payload.model}`),
        };
      });
      toast('Product added to stock', 'success');
      return { ok: true };
    },
    [checkDuplicateIMEI, toast]
  );

  const addUnitToVariant = useCallback(
    (productId, variantId, unitData) => {
      if (unitData.imei1) {
        const dup = checkDuplicateIMEI(unitData.imei1);
        if (dup) {
          toast(`Duplicate IMEI blocked: ${dup.where}`, 'error');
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
                  id: genId('u'),
                  imei1: unitData.imei1,
                  imei2: unitData.imei2 || '',
                  serial: unitData.serial || '',
                  status: unitData.status || 'Available',
                  branchId: unitData.branchId || 'b1',
                  location: unitData.location || 'Main Shelf',
                  condition: unitData.condition || 'Sealed New',
                  purchaseDate: nowDate(),
                  purchaseInvoice: unitData.purchaseInvoice || 'STK-IN',
                  cost: Number(unitData.cost) || v.purchasePrice,
                };
                const avail = [...v.units, newUnit].filter((u) => u.status === 'Available').length;
                return { ...v, units: [...v.units, newUnit], publicQty: v.published ? avail : v.publicQty };
              }
              const br = unitData.branchId || 'b1';
              const addQty = Number(unitData.qty) || 1;
              const nextQtyByBranch = { ...(v.qtyByBranch || {}), [br]: (v.qtyByBranch?.[br] || 0) + addQty };
              const totalAvail = Object.values(nextQtyByBranch).reduce((a, b) => a + Number(b), 0);
              return { ...v, qtyByBranch: nextQtyByBranch, publicQty: v.published ? totalAvail : v.publicQty, lastPurchaseDate: nowDate() };
            }),
          };
        });
        return {
          ...prev,
          products,
          syncQueueCount: queueIfOffline(prev),
          stockMovements: [
            { id: genId('SM'), date: nowStamp(), item: unitData.label || 'Stock Unit', sku: unitData.sku || '-', qty: Number(unitData.qty) || 1, reason: 'Stock added / restocked', branchId: unitData.branchId || 'b1' },
            ...prev.stockMovements,
          ],
          auditLog: logAudit(prev, `Restocked ${unitData.label || productId}`),
        };
      });
      toast('Stock updated & synced', 'success');
      return { ok: true };
    },
    [checkDuplicateIMEI, toast]
  );

  // Atomic POS Sale Completion
  const completeSale = useCallback(
    ({ customerId, customerName, branchId = 'b1', cart, discount = 0, applyTax = false, payments = [], type = 'Sale', exchangeCredit = 0 }) => {
      if (!cart.length) {
        toast('Add at least one item to bill', 'error');
        return { ok: false };
      }
      const invId = genId(type === 'Quotation' ? 'QTN' : state.businessProfile.invoicePrefix || 'INV');
      const subtotal = cart.reduce((s, item) => s + item.unitPrice * item.qty, 0);
      const afterDisc = Math.max(0, subtotal - Number(discount || 0) - Number(exchangeCredit || 0));
      const taxAmount = applyTax
        ? Math.round(cart.reduce((s, item) => s + (item.unitPrice * item.qty * (item.taxRate || 0)) / 100, 0))
        : 0;
      const total = Math.max(0, afterDisc + taxAmount);
      const costTotal = cart.reduce((s, item) => s + (Number(item.cost) || 0) * item.qty, 0);
      const paidAmount = payments.filter((p) => p.mode !== 'Credit').reduce((s, p) => s + Number(p.amount || 0), 0);
      const udhariAmount = Math.max(0, total - paidAmount);

      let resultInvoice = null;

      setState((prev) => {
        let products = [...prev.products];
        const movements = [];

        // Deduct stock only for real Sales (not Quotations)
        if (type === 'Sale') {
          products = products.map((p) => ({
            ...p,
            variants: p.variants.map((v) => {
              const matching = cart.filter((ci) => ci.productId === p.id && ci.variantId === v.id);
              if (!matching.length) return v;
              if (p.serialized) {
                const soldUnitIds = new Set(matching.map((m) => m.unitId));
                const nextUnits = v.units.map((u) =>
                  soldUnitIds.has(u.id) ? { ...u, status: 'Sold', soldInvoice: invId } : u
                );
                const avail = nextUnits.filter((u) => u.status === 'Available').length;
                matching.forEach((m) =>
                  movements.push({
                    id: genId('SM'), date: nowStamp(), item: `${p.brand} ${p.model} · ${v.label}`,
                    sku: v.sku, qty: -1, reason: `Sold via ${invId} (IMEI ${m.imei || 'N/A'})`, branchId,
                  })
                );
                return {
                  ...v,
                  units: nextUnits,
                  publicQty: v.published ? avail : v.publicQty,
                  published: v.published && avail > 0, // Auto-unpublish when last unit sold!
                };
              }
              const deductQty = matching.reduce((s, m) => s + m.qty, 0);
              const cur = v.qtyByBranch?.[branchId] ?? 0;
              const fallbackBr = cur >= deductQty ? branchId : Object.keys(v.qtyByBranch || {})[0] || branchId;
              const nextQtyByBranch = {
                ...(v.qtyByBranch || {}),
                [fallbackBr]: Math.max(0, (v.qtyByBranch?.[fallbackBr] || 0) - deductQty),
              };
              const totalAvail = Object.values(nextQtyByBranch).reduce((a, b) => a + Number(b), 0);
              movements.push({
                id: genId('SM'), date: nowStamp(), item: `${p.brand} ${p.model} · ${v.label}`,
                sku: v.sku, qty: -deductQty, reason: `Sold via ${invId}`, branchId: fallbackBr,
              });
              return {
                ...v,
                qtyByBranch: nextQtyByBranch,
                publicQty: v.published ? totalAvail : v.publicQty,
                published: v.published && totalAvail > 0,
              };
            }),
          }));
        }

        const inv = {
          id: invId,
          type,
          date: nowDate(),
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
          branchId,
          customerId: customerId || '',
          customerName: customerName || 'Walk-in Customer',
          items: cart.map((c) => ({
            productId: c.productId, variantId: c.variantId, unitId: c.unitId || '',
            name: c.name, sku: c.sku, imei: c.imei || '', qty: c.qty, unitPrice: c.unitPrice,
            cost: c.cost || 0, taxRate: c.taxRate || 0,
          })),
          subtotal,
          discount: Number(discount || 0),
          exchangeCredit: Number(exchangeCredit || 0),
          taxAmount,
          total,
          paidAmount,
          udhariAmount,
          payments,
          status: type === 'Quotation' ? 'Quotation' : 'Completed',
          grossProfit: Math.max(0, afterDisc - costTotal),
        };
        resultInvoice = inv;

        // Post finance entries for non-credit payments
        const finAdds =
          type === 'Sale'
            ? payments
                .filter((p) => p.mode !== 'Credit' && Number(p.amount) > 0)
                .map((p) => ({
                  id: genId('FIN'), date: nowDate(), type: 'Income', category: 'Retail Sales',
                  mode: p.mode, amount: Number(p.amount), branchId, ref: invId, note: `POS bill — ${inv.customerName}`,
                }))
            : [];

        // Update customer Udhari
        const customers =
          type === 'Sale' && udhariAmount > 0 && customerId
            ? prev.customers.map((c) =>
                c.id === customerId ? { ...c, udhari: (Number(c.udhari) || 0) + udhariAmount } : c
              )
            : prev.customers;

        return {
          ...prev,
          products,
          invoices: [inv, ...prev.invoices],
          financeEntries: [...finAdds, ...prev.financeEntries],
          customers,
          stockMovements: [...movements, ...prev.stockMovements],
          syncQueueCount: queueIfOffline(prev),
          auditLog: logAudit(prev, `${type} ${invId} created for ${inv.customerName} (₹${total.toLocaleString('en-IN')})`),
        };
      });

      toast(`${type} ${invId} saved — stock & accounts updated.`, 'success');
      return { ok: true, invoice: resultInvoice };
    },
    [state.businessProfile.invoicePrefix, toast]
  );

  // Reverse / Return Invoice with full audit history
  const reverseInvoice = useCallback(
    (invId, reason = 'Customer sales return') => {
      setState((prev) => {
        const target = prev.invoices.find((i) => i.id === invId);
        if (!target || target.status === 'Returned' || target.status === 'Quotation') return prev;
        const creditNoteId = genId('CN');
        const products = prev.products.map((p) => ({
          ...p,
          variants: p.variants.map((v) => {
            const matched = target.items.filter((it) => it.productId === p.id && it.variantId === v.id);
            if (!matched.length) return v;
            if (p.serialized) {
              const ids = new Set(matched.map((m) => m.unitId));
              return {
                ...v,
                units: v.units.map((u) => (ids.has(u.id) ? { ...u, status: 'Returned' } : u)),
              };
            }
            const qty = matched.reduce((s, m) => s + m.qty, 0);
            const br = target.branchId || 'b1';
            return { ...v, qtyByBranch: { ...(v.qtyByBranch || {}), [br]: (v.qtyByBranch?.[br] || 0) + qty } };
          }),
        }));
        const customers =
          target.udhariAmount > 0 && target.customerId
            ? prev.customers.map((c) =>
                c.id === target.customerId ? { ...c, udhari: Math.max(0, c.udhari - target.udhariAmount) } : c
              )
            : prev.customers;
        const reversalFin =
          target.paidAmount > 0
            ? [{
                id: genId('FIN'), date: nowDate(), type: 'Expense', category: 'Sales Return / Refund',
                mode: target.payments?.[0]?.mode || 'Cash', amount: target.paidAmount, branchId: target.branchId || 'b1',
                ref: creditNoteId, note: `Reversal of ${invId}: ${reason}`,
              }]
            : [];
        return {
          ...prev,
          products,
          customers,
          invoices: prev.invoices.map((i) =>
            i.id === invId ? { ...i, status: 'Returned', creditNoteId, returnReason: reason } : i
          ),
          financeEntries: [...reversalFin, ...prev.financeEntries],
          auditLog: logAudit(prev, `Reversed ${invId} via ${creditNoteId} (${reason})`),
        };
      });
      toast('Sales return processed & credit note recorded.', 'warning');
    },
    [toast]
  );

  // Marketplace Listing & Reservations
  const togglePublishVariant = useCallback(
    (productId, variantId, publish, publicPrice) => {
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
              return {
                ...v,
                published: publish && avail > 0,
                publicPrice: Number(publicPrice ?? v.publicPrice ?? v.sellingPrice),
                publicQty: avail,
              };
            }),
          };
        }),
        syncQueueCount: queueIfOffline(prev),
        auditLog: logAudit(prev, `${publish ? 'Published' : 'Unpublished'} listing ${variantId} (no cost/IMEI exposed)`),
      }));
      toast(publish ? 'Published to Cellio Marketplace (public fields only).' : 'Listing paused/unpublished.', 'success');
    },
    [toast]
  );

  const updateReservationStatus = useCallback(
    (resId, status) => {
      setState((prev) => {
        const res = prev.reservations.find((r) => r.id === resId);
        if (!res) return prev;
        let allocatedUnitId = res.unitId;
        const products = prev.products.map((p) => {
          if (p.id !== res.productId) return p;
          return {
            ...p,
            variants: p.variants.map((v) => {
              if (v.id !== res.variantId || !p.serialized) return v;
              const nextUnits = v.units.map((u) => {
                if (status === 'Confirmed' && !allocatedUnitId && u.status === 'Available') {
                  allocatedUnitId = u.id;
                  return { ...u, status: 'Reserved', reservedFor: resId };
                }
                if ((status === 'Rejected' || status === 'Expired' || status === 'Cancelled') && u.id === res.unitId && u.status === 'Reserved') {
                  return { ...u, status: 'Available', reservedFor: '' };
                }
                return u;
              });
              const avail = nextUnits.filter((u) => u.status === 'Available').length;
              return { ...v, units: nextUnits, publicQty: v.published ? avail : v.publicQty };
            }),
          };
        });
        return {
          ...prev,
          products,
          reservations: prev.reservations.map((r) => (r.id === resId ? { ...r, status, unitId: allocatedUnitId } : r)),
          auditLog: logAudit(prev, `Reservation ${resId} → ${status}`),
        };
      });
      toast(`Reservation ${status.toLowerCase()} — stock synchronized.`, 'success');
    },
    [toast]
  );

  // Repair Spare Parts — Consume EXACTLY ONCE!
  const consumePartOnJob = useCallback(
    (jobId, partId, qty = 1) => {
      let ok = false;
      setState((prev) => {
        const part = prev.spareParts.find((sp) => sp.id === partId);
        const job = prev.repairJobs.find((j) => j.id === jobId);
        if (!part || !job) return prev;
        if (part.qty < qty) {
          toast(`Insufficient spare part stock (${part.qty} left)`, 'error');
          return prev;
        }
        ok = true;
        const spareParts = prev.spareParts.map((sp) =>
          sp.id === partId
            ? { ...sp, qty: sp.qty - qty, reservedQty: Math.max(0, (sp.reservedQty || 0) - qty) }
            : sp
        );
        const existingAlloc = job.allocatedParts.find((ap) => ap.partId === partId && !ap.consumed);
        const nextAllocated = existingAlloc
          ? job.allocatedParts.map((ap) => (ap === existingAlloc ? { ...ap, consumed: true } : ap))
          : [
              ...job.allocatedParts,
              { partId, name: part.name, qty, unitCost: part.purchaseCost, unitPrice: part.installPrice, consumed: true, billed: false },
            ];
        return {
          ...prev,
          spareParts,
          repairJobs: prev.repairJobs.map((j) =>
            j.id === jobId
              ? {
                  ...j,
                  allocatedParts: nextAllocated,
                  timeline: [...j.timeline, { at: nowStamp(), text: `Consumed ${qty} × ${part.name} (stock deducted once).` }],
                }
              : j
          ),
          stockMovements: [
            { id: genId('SM'), date: nowStamp(), item: part.name, sku: part.sku, qty: -qty, reason: `Consumed on ${jobId}`, branchId: job.branchId || 'b1' },
            ...prev.stockMovements,
          ],
          auditLog: logAudit(prev, `Consumed ${qty} × ${part.sku} on ${jobId}`),
        };
      });
      if (ok) toast('Spare part consumed — stock deducted once & added to job cost.', 'success');
    },
    [toast]
  );

  // Reserve part without deducting stock yet
  const reservePartOnJob = useCallback(
    (jobId, partId, qty = 1) => {
      setState((prev) => {
        const part = prev.spareParts.find((sp) => sp.id === partId);
        if (!part) return prev;
        return {
          ...prev,
          spareParts: prev.spareParts.map((sp) =>
            sp.id === partId ? { ...sp, reservedQty: (sp.reservedQty || 0) + qty } : sp
          ),
          repairJobs: prev.repairJobs.map((j) =>
            j.id === jobId
              ? {
                  ...j,
                  allocatedParts: [
                    ...j.allocatedParts,
                    { partId, name: part.name, qty, unitCost: part.purchaseCost, unitPrice: part.installPrice, consumed: false, billed: false },
                  ],
                  timeline: [...j.timeline, { at: nowStamp(), text: `Reserved ${qty} × ${part.name} (not yet consumed).` }],
                }
              : j
          ),
        };
      });
      toast('Part reserved for job (stock deducted only upon consumption).', 'info');
    },
    [toast]
  );

  // Generate Repair Invoice — NEVER re-deducts consumed spare parts!
  const invoiceRepairJob = useCallback(
    (jobId, { paymentMode = 'UPI', paidNow = 0, warrantyDays = 0, warrantyCovered = '' }) => {
      setState((prev) => {
        const job = prev.repairJobs.find((j) => j.id === jobId);
        if (!job) return prev;
        const partsRev = job.allocatedParts
          .filter((ap) => ap.consumed)
          .reduce((s, ap) => s + ap.unitPrice * ap.qty, 0);
        const subtotal =
          partsRev +
          (Number(job.estimate?.labour) || 0) +
          (Number(job.estimate?.diagnosisFee) || 0) -
          (Number(job.estimate?.discount) || 0);
        const tax =
          prev.businessProfile.taxEnabled && (job.estimate?.taxRate || 0) > 0
            ? Math.round((Math.max(0, subtotal) * job.estimate.taxRate) / 100)
            : 0;
        const total = Math.max(0, subtotal + tax);
        const totalPaid = Math.min(total, (Number(job.paidAmount) || 0) + Number(paidNow || 0));
        const due = Math.max(0, total - totalPaid);
        const invId = genId('RINV');

        const warranties =
          warrantyDays > 0
            ? [
                {
                  id: genId('WRN'), jobId, invoiceId: invId, customerName: job.customerName,
                  device: `${job.brand} ${job.model}`,
                  covered: warrantyCovered || job.estimate?.warrantyTerms || 'Covered repair & listed parts',
                  parts: job.allocatedParts.filter((ap) => ap.consumed).map((p) => p.name).join(', ') || 'Labour / Service',
                  startDate: nowDate(),
                  durationDays: Number(warrantyDays),
                  endDate: new Date(Date.now() + warrantyDays * 86400000).toISOString().slice(0, 10),
                  exclusions: 'Physical breakage, liquid ingress, unauthorized opening',
                  status: 'Active',
                  claimHistory: [],
                },
                ...prev.warranties,
              ]
            : prev.warranties;

        const finAdd =
          Number(paidNow) > 0
            ? [{
                id: genId('FIN'), date: nowDate(), type: 'Income', category: 'Repair Income',
                mode: paymentMode, amount: Number(paidNow), branchId: job.branchId || 'b1',
                ref: invId, note: `Repair bill for ${jobId} — ${job.customerName}`,
              }]
            : [];

        const customers =
          due > 0 && job.customerId
            ? prev.customers.map((c) => (c.id === job.customerId ? { ...c, udhari: (c.udhari || 0) + due } : c))
            : prev.customers;

        return {
          ...prev,
          warranties,
          customers,
          financeEntries: [...finAdd, ...prev.financeEntries],
          repairJobs: prev.repairJobs.map((j) =>
            j.id === jobId
              ? {
                  ...j,
                  invoiced: true,
                  invoiceId: invId,
                  status: 'Delivered',
                  totalBilled: total,
                  paidAmount: totalPaid,
                  allocatedParts: j.allocatedParts.map((ap) => (ap.consumed ? { ...ap, billed: true } : ap)),
                  timeline: [
                    ...j.timeline,
                    { at: nowStamp(), text: `Invoice ${invId} generated (₹${total.toLocaleString('en-IN')}). Consumed parts billed without re-deducting inventory.` },
                  ],
                }
              : j
          ),
          auditLog: logAudit(prev, `Generated repair invoice ${invId} for ${jobId}`),
        };
      });
      toast('Repair invoice generated — spare parts NOT double-deducted.', 'success');
    },
    [toast]
  );

  // Convert Cellio Repair Lead → Repair Job
  const convertLeadToJob = useCallback(
    (leadId) => {
      let createdId = '';
      setState((prev) => {
        const lead = prev.repairLeads.find((l) => l.id === leadId);
        if (!lead || lead.linkedJobId) return prev;
        const jobId = genId(prev.businessProfile.repairPrefix || 'JOB');
        createdId = jobId;
        const [brand, ...modelParts] = (lead.device || 'Device Unknown').split(' ');
        const newJob = {
          id: jobId,
          customerId: '',
          customerName: lead.customerAlias,
          customerPhone: lead.contactUnlocked ? lead.maskedPhone : 'Protected (Cellio Relay)',
          brand,
          model: modelParts.join(' ') || lead.device,
          imei: '',
          source: 'Cellio Lead',
          issue: lead.issue,
          condition: 'Pending intake inspection',
          accessories: 'To confirm at intake',
          priority: 'Normal',
          status: 'Received',
          assignedTechId: prev.employees.find((e) => e.role === 'senior_tech' || e.role === 'technician')?.id || prev.employees[0]?.id || '',
          branchId: prev.branches[0]?.id || 'b1',
          createdAt: nowDate(),
          promisedDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
          diagnosis: {},
          qcChecklist: {},
          estimate: { version: 0, status: 'Pending', diagnosisFee: 0, labour: 0, discount: 0, taxRate: prev.businessProfile.taxEnabled ? prev.businessProfile.defaultTaxRate : 0, duration: '1–2 days', warrantyTerms: 'To be configured', notes: lead.estimatedPrice ? `Initial lead estimate: ${lead.estimatedPrice}` : '' },
          allocatedParts: [],
          outsourcedCost: 0,
          techIncentive: 0,
          advancePaid: 0,
          totalBilled: 0,
          paidAmount: 0,
          invoiced: false,
          notes: `Converted from ${lead.id} (${lead.approxArea}).`,
          timeline: [{ at: nowStamp(), text: `Converted from Cellio Lead ${lead.id}.` }],
        };
        return {
          ...prev,
          repairJobs: [newJob, ...prev.repairJobs],
          repairLeads: prev.repairLeads.map((l) =>
            l.id === leadId ? { ...l, status: 'Converted to Job', linkedJobId: jobId } : l
          ),
          auditLog: logAudit(prev, `Converted lead ${leadId} → ${jobId}`),
        };
      });
      if (createdId) toast(`Lead converted into ${createdId}`, 'success');
      return createdId;
    },
    [toast]
  );

  // Receive Udhari Payment
  const receiveUdhariPayment = useCallback(
    (customerId, amount, mode = 'UPI', note = '') => {
      const amt = Number(amount) || 0;
      if (amt <= 0) return;
      setState((prev) => {
        const cust = prev.customers.find((c) => c.id === customerId);
        if (!cust) return prev;
        return {
          ...prev,
          customers: prev.customers.map((c) =>
            c.id === customerId ? { ...c, udhari: Math.max(0, (c.udhari || 0) - amt) } : c
          ),
          financeEntries: [
            {
              id: genId('FIN'), date: nowDate(), type: 'Income', category: 'Udhari Collection',
              mode, amount: amt, branchId: prev.activeBranchId === 'all' ? 'b1' : prev.activeBranchId,
              ref: cust.id, note: note || `Payment received from ${cust.name}`,
            },
            ...prev.financeEntries,
          ],
          auditLog: logAudit(prev, `Collected ₹${amt.toLocaleString('en-IN')} Udhari from ${cust.name} via ${mode}`),
        };
      });
      toast(`Payment of ₹${amt.toLocaleString('en-IN')} recorded & cashbook updated.`, 'success');
    },
    [toast]
  );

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

  const importBackupJSON = useCallback(
    (jsonText) => {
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
    },
    [toast]
  );

  const resetDemoData = useCallback(() => {
    const mode = state.businessProfile.size === 'solo' && state.businessProfile.mode === 'repair' ? 'solo_repair' : state.businessProfile.mode;
    setState(createSeedState(mode));
    toast('Demo data reset to fresh defaults.', 'info');
  }, [state.businessProfile.mode, state.businessProfile.size, toast]);

  const value = {
    state,
    updateState,
    activeRoute,
    navigate,
    routeIntent,
    clearRouteIntent,
    globalSearch,
    setGlobalSearch,
    toasts,
    toast,
    dismissToast,
    t,
    can,
    canViewPurchasePrice,
    canViewMargins,
    canViewFinancials,
    canViewPayroll,
    isModuleEnabled,
    switchDemoPreset,
    signOutToAuth,
    completeOnboarding,
    toggleModule,
    setActiveRole,
    setLanguage,
    setActiveBranchId,
    setDateFilter,
    toggleOfflineMode,
    syncPendingQueue,
    checkDuplicateIMEI,
    addRetailProduct,
    addUnitToVariant,
    completeSale,
    reverseInvoice,
    togglePublishVariant,
    updateReservationStatus,
    consumePartOnJob,
    reservePartOnJob,
    invoiceRepairJob,
    convertLeadToJob,
    receiveUdhariPayment,
    exportBackupJSON,
    importBackupJSON,
    resetDemoData,
    genId,
    nowDate,
    nowStamp,
  };

  return <BusinessContext.Provider value={value}>{children}</BusinessContext.Provider>;
}

export function useBusiness() {
  const ctx = useContext(BusinessContext);
  if (!ctx) throw new Error('useBusiness must be used inside BusinessProvider');
  return ctx;
}
