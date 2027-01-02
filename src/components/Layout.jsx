import React, { useState, useMemo } from 'react';
import {
  LayoutDashboard, Package, Receipt, ShoppingBag, Repeat, Cpu, Wrench, Hammer,
  BookOpen, Inbox, Users, Store, UserCheck, Wallet, Award, Megaphone, BarChart3,
  Settings, Menu, X, ChevronLeft, ChevronRight, Bell, Search, Globe, Shield,
  Building2, Calendar, WifiOff, RefreshCw, LogOut, CheckCircle2, AlertTriangle, Info,
  HandCoins, MessageSquareQuote, FileText, Sparkles, Boxes, Truck,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { BrandLogo } from './BrandLogo';
import { OrderDispatchPopup } from './OrderDispatchPopup';
import { ROLES } from '../constants/config';
import { LANGUAGES } from '../i18n/translations';
import { Badge, Button } from './UI';

// Persistent 14-section SaaS ERP Sidebar (connected directly to existing modules — zero duplicates!)
const UNIFIED_NAV = [
  { id: 'home', label: 'Dashboard', icon: LayoutDashboard, defaultRoute: 'dashboard', routes: [{ id: 'dashboard', label: 'Today & Alerts', always: true }] },
  {
    id: 'products', label: 'Products', icon: Package, defaultRoute: 'products',
    routes: [
      { id: 'products', label: 'All Products', always: true },
      { id: 'repick', label: 'RePick Units', module: 'repick' },
      { id: 'master_catalog', label: 'Master Catalogue', always: true },
    ],
  },
  {
    id: 'inventory', label: 'Inventory', icon: Boxes, defaultRoute: 'inventory',
    routes: [
      { id: 'inventory', label: 'Retail Stock & IMEI', module: 'inventory' },
      { id: 'spare_parts', label: 'Spare Parts', module: 'spare_parts' },
      { id: 'tools', label: 'Tools & Outsourced', module: 'tools' },
    ],
  },
  { id: 'purchases', label: 'Purchases', icon: HandCoins, defaultRoute: 'purchases', routes: [{ id: 'purchases', label: 'Purchases & GRN', module: 'purchases' }] },
  { id: 'billing', label: 'Sales & POS', icon: Receipt, defaultRoute: 'billing_invoices', routes: [{ id: 'billing_invoices', label: 'Sales & Billing', always: true }] },
  {
    id: 'orders', label: 'Orders', icon: FileText, defaultRoute: 'orders',
    routes: [
      { id: 'orders', label: 'All Orders & Holds', always: true },
      { id: 'dispatch_sim', label: 'Smart Dispatch (Sim)', always: true },
      { id: 'acquire', label: 'C2B Sell Requests', module: 'acquire' },
    ],
  },
  {
    id: 'listing_studio', label: 'Listing Studio', icon: Store, defaultRoute: 'listing_studio',
    routes: [
      { id: 'listing_studio', label: 'Studio & My Listings', always: true },
      { id: 'marketplace', label: 'Exclusives Bundles', module: 'marketplace' },
      { id: 'inquiries', label: 'Inquiries & Quotes', module: 'inquiries' },
      { id: 'ads', label: 'Cellio Ads', module: 'ads' },
      { id: 'schemes', label: 'Brand Schemes', module: 'schemes' },
    ],
  },
  {
    id: 'wholesale', label: 'Wholesale', icon: ShoppingBag, defaultRoute: 'wholesale',
    routes: [
      { id: 'wholesale', label: 'Wholesale Shopping', module: 'wholesale' },
      { id: 'wholesale_sell', label: 'Wholesale Seller Studio', always: true },
    ],
  },
  { id: 'suppliers', label: 'Suppliers', icon: Truck, defaultRoute: 'purchases', routes: [{ id: 'purchases', label: 'Suppliers Directory', module: 'purchases' }] },
  {
    id: 'repairs', label: 'Repairs', icon: Wrench, defaultRoute: 'repair_marketplace',
    routes: [
      { id: 'repair_marketplace', label: 'Cellio Repair Desk', always: true },
      { id: 'repair_jobs', label: 'Repair Jobs', module: 'repair_jobs' },
      { id: 'leads', label: 'Repair Leads', module: 'leads' },
      { id: 'services', label: 'Service Catalogue', module: 'services' },
    ],
  },
  { id: 'staff', label: 'Staff & Payroll', icon: UserCheck, defaultRoute: 'staff', routes: [{ id: 'staff', label: 'Staff & Attendance', module: 'staff' }] },
  {
    id: 'finance', label: 'Finance', icon: Wallet, defaultRoute: 'finance',
    routes: [
      { id: 'finance', label: 'Finance & Cashbook', module: 'finance' },
      { id: 'profit_commission', label: 'Margins & Commission', always: true },
      { id: 'customers', label: 'Customers & Udhari', module: 'customers' },
    ],
  },
  {
    id: 'reports', label: 'Reports', icon: BarChart3, defaultRoute: 'reports',
    routes: [
      { id: 'reports', label: 'Reports & Audit', module: 'reports' },
      { id: 'entitlements', label: 'Plans & KYB', module: 'entitlements' },
    ],
  },
  { id: 'settings', label: 'Settings', icon: Settings, defaultRoute: 'settings', routes: [{ id: 'settings', label: 'Settings', always: true }] },
];

const NAV_GROUPS = UNIFIED_NAV.map((n) => ({
  id: n.id,
  labelKey: n.label,
  items: [{ id: n.defaultRoute, labelKey: n.label, icon: n.icon, unifiedGroup: n }],
}));

export function Layout({ children }) {
  const {
    state, activeRoute, navigate, t, can, isModuleEnabled,
    globalSearch, setGlobalSearch, setActiveBranchId, setDateFilter,
    setLanguage, setActiveRole, toggleOfflineMode, syncPendingQueue,
    signOutToAuth, toasts, dismissToast, updateState, workspace, switchWorkspace,
    acceptCellioOrderAndAutoInvoice,
  } = useBusiness();
  const isMarketplaceWS = workspace === 'marketplace';
  const cartQtyCount = (state.b2bCart || []).reduce((s, c) => s + (c.qty || 0), 0);

  const [collapsed, setCollapsed] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [incomingReq, setIncomingReq] = useState(null);
  const canViewFin = state.activeRole === 'owner' || state.activeRole === 'accountant';
  const triggerTestOrderAlert = () => setIncomingReq({
    id: `DSP-${Math.floor(1000 + Math.random() * 8999)}`,
    model: 'Google Pixel 10A',
    variant: '8GB / 128GB • Obsidian',
    qty: 1,
    image: 'https://fdn2.gsmarena.com/vv/bigpic/google-pixel-9a.jpg',
    sellingPrice: 42999,
    landedCost: 33800,
    grossMargin: 2640,
    gifts: ['Back Cover', '9H Glass'],
    distanceKm: 2.3,
    prepMins: 20,
    fulfilmentLabel: 'Express Home Delivery',
    responseWindowSec: 90,
  });

  const visibleUnified = useMemo(() => {
    return UNIFIED_NAV.map((grp) => {
      const routes = grp.routes.filter((r) => {
        if (r.always) return true;
        if (r.module && !isModuleEnabled(r.module)) return false;
        return can(r.id, 'view');
      });
      return routes.length ? { ...grp, routes, defaultRoute: routes[0].id } : null;
    }).filter(Boolean);
  }, [isModuleEnabled, can]);

  const activeUnifiedGroup = useMemo(
    () => visibleUnified.find((g) => g.routes.some((r) => r.id === activeRoute) && g.id !== 'suppliers') || visibleUnified.find((g) => g.routes.some((r) => r.id === activeRoute)) || visibleUnified[0],
    [visibleUnified, activeRoute]
  );

  const visibleGroups = useMemo(() => visibleUnified.map((g) => ({
    id: g.id,
    labelKey: g.label,
    items: [{ id: g.defaultRoute, labelKey: g.label, icon: g.icon, unifiedId: g.id, routes: g.routes }],
  })), [visibleUnified]);

  const unreadNotifs = state.notifications.filter((n) => !n.read).length;

  // Global quick search results across stock, repairs, customers, parts, invoices
  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (q.length < 2) return [];
    const hits = [];
    if (isModuleEnabled('inventory')) {
      state.products.forEach((p) => {
        p.variants.forEach((v) => {
          const imeiMatch = (v.units || []).some((u) => (u.imei1 || '').includes(q) || (u.imei2 || '').includes(q));
          if (`${p.brand} ${p.model} ${v.label} ${v.sku} ${v.barcode}`.toLowerCase().includes(q) || imeiMatch) {
            hits.push({ label: `${p.brand} ${p.model} · ${v.label}`, sub: imeiMatch ? 'IMEI Match · Stock' : `SKU ${v.sku} · Stock`, route: 'inventory' });
          }
        });
      });
    }
    if (isModuleEnabled('repair_jobs')) {
      state.repairJobs.forEach((j) => {
        if (`${j.id} ${j.customerName} ${j.brand} ${j.model} ${j.imei} ${j.issue}`.toLowerCase().includes(q)) {
          hits.push({ label: `${j.id} — ${j.brand} ${j.model}`, sub: `${j.customerName} · ${j.status}`, route: 'repair_jobs' });
        }
      });
    }
    if (isModuleEnabled('spare_parts')) {
      state.spareParts.forEach((sp) => {
        if (`${sp.name} ${sp.sku} ${sp.category} ${sp.compatible.join(' ')}`.toLowerCase().includes(q)) {
          hits.push({ label: sp.name, sub: `Part · ${sp.qty} in stock`, route: 'spare_parts' });
        }
      });
    }
    if (isModuleEnabled('customers')) {
      state.customers.forEach((c) => {
        if (`${c.name} ${c.phone} ${c.area}`.toLowerCase().includes(q)) {
          hits.push({ label: c.name, sub: `${c.phone} · ${c.area}`, route: 'customers' });
        }
      });
    }
    return hits.slice(0, 8);
  }, [globalSearch, state, isModuleEnabled]);

  // Mobile bottom navigation adapts to business mode
  const mobileBottomItems = useMemo(() => {
    const mode = state.businessProfile.mode;
    const base = [
      { id: 'wholesale', label: 'Market', icon: ShoppingBag },
      { id: 'dashboard', label: 'My Biz', icon: Building2 },
    ];
    if (mode === 'retail') {
      if (isModuleEnabled('pos') && can('pos')) base.push({ id: 'billing_invoices', label: 'Create Invoice', icon: Receipt });
      if (isModuleEnabled('inventory') && can('inventory')) base.push({ id: 'inventory', label: t('stock'), icon: Package });
    } else if (mode === 'repair') {
      if (isModuleEnabled('repair_jobs') && can('repair_jobs')) base.push({ id: 'repair_jobs', label: 'Repairs', icon: Wrench });
      base.push({ id: 'orders', label: 'Orders', icon: FileText });
    } else {
      if (isModuleEnabled('repair_jobs') && can('repair_jobs')) base.push({ id: 'repair_jobs', label: 'Repairs', icon: Wrench });
      base.push({ id: 'orders', label: 'Orders', icon: FileText });
    }
    return base.slice(0, 4);
  }, [state.businessProfile.mode, isModuleEnabled, can, t]);

  const activeRoleObj = ROLES.find((r) => r.id === state.activeRole) || ROLES[0];
  const modeBadge =
    state.businessProfile.mode === 'retail'
      ? 'Retail'
      : state.businessProfile.mode === 'repair'
      ? state.businessProfile.size === 'solo'
        ? 'Solo Tech'
        : 'Repair'
      : 'Retail + Repair';

  const markAllRead = () => {
    updateState((prev) => ({ ...prev, notifications: prev.notifications.map((n) => ({ ...n, read: true })) }));
  };

  return (
    <div className="min-h-screen bg-[#F8FAFD] flex">
      {/* Desktop Sidebar (Hidden in Consumer-Style Marketplace Workspace for pure shopping focus!) */}
      {!isMarketplaceWS && (
      <aside
        className={`hidden lg:flex flex-col border-r border-[#E2E8F0] bg-[#15243B] text-white sticky top-0 h-screen shrink-0 transition-all duration-200 no-print ${
          collapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        <div className={`flex items-center h-16 px-4 border-b border-white/10 ${collapsed ? 'justify-center' : 'justify-between'}`}>
          <button type="button" onClick={() => navigate('dashboard')} className="focus:outline-none">
            <BrandLogo variant="dark" compact={collapsed} />
          </button>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="mx-auto mt-2 rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Expand sidebar"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}

        {!collapsed && (
          <div className="mx-3 mt-3 rounded-xl bg-white/5 border border-white/10 px-3 py-2">
            <div className="text-xs font-bold text-white truncate">{state.businessProfile.name}</div>
            <div className="mt-1 flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center rounded bg-[#FFB800]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FFB800]">
                {modeBadge}
              </span>
              <span className="text-[10px] text-slate-300 truncate">{activeRoleObj.label}</span>
            </div>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1">
          {visibleUnified.map((group) => {
            const Icon = group.icon;
            const active = activeUnifiedGroup?.id === group.id;
            const badgeCount =
              group.id === 'wholesale' ? (state.b2bCart || []).reduce((s, c) => s + (c.qty || 0), 0)
              : group.id === 'orders' ? (state.b2bOrders || []).filter((o) => o.status === 'placed').length + (state.reservations || []).filter((r) => r.status === 'Pending').length + (state.c2bRequests || []).filter((r) => r.status === 'Needs Bid' || r.status === 'Offer Accepted').length
              : group.id === 'repairs' ? state.repairJobs.filter((j) => j.promisedDate < new Date().toISOString().slice(0, 10) && !['Delivered', 'Cancelled', 'Unrepairable'].includes(j.status)).length
              : 0;
            const badgeDanger = group.id === 'repairs';
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => navigate(group.defaultRoute)}
                title={collapsed ? group.label : undefined}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  active ? 'bg-[#1458DD] text-white shadow-sm' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                } ${collapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#FFB800]' : ''}`} />
                {!collapsed && <span className="truncate flex-1 text-left">{group.label}</span>}
                {!collapsed && badgeCount > 0 && (
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${badgeDanger ? 'bg-[#C93636] text-white' : 'bg-[#FFB800] text-[#172033]'}`}>
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          {!collapsed ? (
            <button
              type="button"
              onClick={signOutToAuth}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/15 transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t('sign_out')}
            </button>
          ) : (
            <button type="button" onClick={signOutToAuth} title={t('sign_out')} className="mx-auto flex p-2 rounded-lg text-slate-300 hover:bg-white/10">
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </aside>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-[#15243B]/60" onClick={() => setMobileOpen(false)} />
          <div className="fixed inset-y-0 left-0 w-[280px] max-w-[85vw] bg-[#15243B] text-white flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-4 h-16 border-b border-white/10">
              <BrandLogo variant="dark" />
              <button type="button" onClick={() => setMobileOpen(false)} className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10" aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mx-3 mt-3 rounded-xl bg-white/5 border border-white/10 px-3 py-2">
              <div className="text-xs font-bold text-white truncate">{state.businessProfile.name}</div>
              <div className="text-[11px] text-[#FFB800] font-semibold mt-0.5">{modeBadge} · {activeRoleObj.label}</div>
            </div>
            <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
              {visibleGroups.map((group) => (
                <div key={group.id}>
                  <div className="px-2.5 mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {t(group.labelKey)}
                  </div>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeRoute === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => { navigate(item.id); setMobileOpen(false); }}
                        className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold ${active ? 'bg-[#1458DD] text-white' : 'text-slate-200 hover:bg-white/10'}`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{t(item.labelKey)}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
            <div className="border-t border-white/10 p-3">
              <button
                type="button"
                onClick={() => { setMobileOpen(false); signOutToAuth(); }}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-white/10 py-2.5 text-xs font-semibold text-white"
              >
                <LogOut className="h-4 w-4" />
                {t('sign_out')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 border-b border-[#E2E8F0] bg-white/95 backdrop-blur px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-3 no-print">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-2 text-[#172033] hover:bg-[#EFF5FF]"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className={isMarketplaceWS ? 'shrink-0' : 'lg:hidden shrink-0'}>
              <button type="button" onClick={() => switchWorkspace('business')} className="focus:outline-none">
                <span className="hidden sm:inline-flex"><BrandLogo compact={!isMarketplaceWS} /></span>
                <span className="inline-flex sm:hidden"><BrandLogo compact /></span>
              </button>
            </div>

            {/* PROMINENT TWO PRIMARY WORKSPACES SWITCHER — My Business FIRST & Default! */}
            <div className="hidden sm:inline-flex items-center rounded-xl bg-[#EFF5FF] border border-[#DCE8FF] p-0.5 shrink-0" role="tablist" aria-label="Primary workspace">
              <button
                type="button"
                role="tab"
                aria-selected={!isMarketplaceWS}
                onClick={() => switchWorkspace('business')}
                className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-extrabold transition whitespace-nowrap ${
                  !isMarketplaceWS ? 'bg-[#15243B] text-white shadow-sm' : 'text-[#172033] hover:bg-white/70'
                }`}
              >
                <Building2 className={`h-3.5 w-3.5 ${!isMarketplaceWS ? 'text-[#FFB800]' : ''}`} />
                <span>My Business</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isMarketplaceWS}
                onClick={() => switchWorkspace('marketplace')}
                className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-extrabold transition whitespace-nowrap ${
                  isMarketplaceWS ? 'bg-[#1458DD] text-white shadow-sm' : 'text-[#103FA3] hover:bg-white/70'
                }`}
              >
                <ShoppingBag className={`h-3.5 w-3.5 ${isMarketplaceWS ? 'text-[#FFB800]' : ''}`} />
                <span>Marketplace</span>
                {cartQtyCount > 0 && (
                  <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${isMarketplaceWS ? 'bg-[#FFB800] text-[#172033]' : 'bg-[#1458DD] text-white'}`}>
                    {cartQtyCount}
                  </span>
                )}
              </button>
            </div>

            {/* Global Search (Shown in My Business OS; Marketplace has its own consumer-style hero search!) */}
            {!isMarketplaceWS && (
            <div className="relative flex-1 max-w-md hidden sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#94A3B8]" />
              <input
                type="text"
                value={globalSearch}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder={t('search_placeholder')}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFD] pl-9 pr-3 py-1.5 text-xs sm:text-sm text-[#172033] placeholder-[#94A3B8] focus:bg-white focus:border-[#1458DD] focus:outline-none focus:ring-2 focus:ring-[#1458DD]/15"
              />
              {searchOpen && searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1.5 rounded-xl border border-[#E2E8F0] bg-white shadow-elevated z-40 overflow-hidden">
                  {searchResults.map((hit, i) => (
                    <button
                      key={i}
                      type="button"
                      onMouseDown={() => { navigate(hit.route); setGlobalSearch(''); setSearchOpen(false); }}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 text-left hover:bg-[#EFF5FF] border-b border-slate-100 last:border-0"
                    >
                      <div>
                        <div className="text-xs font-semibold text-[#172033]">{hit.label}</div>
                        <div className="text-[11px] text-[#64748B]">{hit.sub}</div>
                      </div>
                      <span className="text-[10px] font-semibold text-[#1458DD]">Open →</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Branch Selector */}
            {state.branches.length > 1 && (
              <div className="hidden xl:flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFD] px-2 py-1">
                <Building2 className="h-3.5 w-3.5 text-[#64748B]" />
                <select
                  value={state.activeBranchId}
                  onChange={(e) => setActiveBranchId(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-[#172033] focus:outline-none"
                  aria-label="Select branch"
                >
                  <option value="all">{t('all_branches')}</option>
                  {state.branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Date Filter */}
            <div className="hidden md:flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFD] px-2 py-1">
              <Calendar className="h-3.5 w-3.5 text-[#64748B]" />
              <select
                value={state.dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="bg-transparent text-xs font-semibold text-[#172033] focus:outline-none"
                aria-label="Date range"
              >
                <option value="today">{t('today')}</option>
                <option value="week">{t('this_week')}</option>
                <option value="month">{t('this_month')}</option>
                <option value="all">{t('all_time')}</option>
              </select>
            </div>

            {/* Language Switcher (EN / HI / GU) */}
            <div className="flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFD] px-1.5 sm:px-2 py-1">
              <Globe className="h-3.5 w-3.5 text-[#1458DD] hidden sm:block" />
              <select
                value={state.language}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-transparent text-xs font-semibold text-[#172033] focus:outline-none"
                aria-label="Language"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.native}</option>
                ))}
              </select>
            </div>

            {/* Quick Role Preview Switcher (demonstrates RBAC cleanly) */}
            <div className="hidden lg:flex items-center gap-1 rounded-lg border border-[#DCE8FF] bg-[#EFF5FF] px-2 py-1" title="Switch role to test access control">
              <Shield className="h-3.5 w-3.5 text-[#1458DD]" />
              <select
                value={state.activeRole}
                onChange={(e) => setActiveRole(e.target.value)}
                className="bg-transparent text-xs font-semibold text-[#103FA3] focus:outline-none max-w-[130px]"
                aria-label="Preview Role"
              >
                {ROLES.map((r) => (
                  <option key={r.id} value={r.id}>{r.label}</option>
                ))}
              </select>
            </div>

            {/* Global Order Alert Trigger (Simulates real-time incoming Cellio request popup) */}
            <button
              type="button"
              onClick={triggerTestOrderAlert}
              className="hidden sm:inline-flex items-center gap-1 rounded-lg bg-[#FFF3D1] border border-[#F6DF98] px-2.5 py-1.5 text-[11px] font-extrabold text-[#8A5A00] hover:bg-[#FDE68A] cursor-pointer whitespace-nowrap"
              title="Preview real-time merchant order popup"
            >
              <Bell className="h-3.5 w-3.5" />
              <span>Order Alert</span>
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => { setNotifOpen((v) => !v); setProfileOpen(false); }}
                className="relative rounded-lg p-2 text-[#475569] hover:bg-[#EFF5FF] hover:text-[#172033]"
                aria-label="Notifications"
              >
                <Bell className="h-4.5 w-4.5 h-5 w-5" />
                {unreadNotifs > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C93636] px-1 text-[10px] font-bold text-white">
                    {unreadNotifs}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl border border-[#E2E8F0] bg-white shadow-elevated z-40">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-2.5">
                    <span className="text-xs font-bold text-[#172033]">Alerts & Notifications</span>
                    <button type="button" onClick={markAllRead} className="text-[11px] font-semibold text-[#1458DD] hover:underline">Mark all read</button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {state.notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          updateState((p) => ({ ...p, notifications: p.notifications.map((x) => (x.id === n.id ? { ...x, read: true } : x)) }));
                          navigate(n.route);
                          setNotifOpen(false);
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-[#EFF5FF] ${n.read ? 'opacity-70' : 'bg-[#EFF5FF]/35'}`}
                      >
                        <div className="text-xs font-semibold text-[#172033]">{n.title}</div>
                        <div className="text-[11px] text-[#64748B] mt-0.5">{n.desc}</div>
                        <div className="text-[10px] text-[#94A3B8] mt-1">{n.time}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => { setProfileOpen((v) => !v); setNotifOpen(false); }}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1458DD] text-xs font-bold text-white hover:bg-[#103FA3]"
                aria-label="Profile menu"
              >
                {(state.businessProfile.ownerName || 'CB').slice(0, 2).toUpperCase()}
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-[#E2E8F0] bg-white shadow-elevated z-40 p-2">
                  <div className="px-2.5 py-2 border-b border-slate-100 mb-1">
                    <div className="text-xs font-bold text-[#172033] truncate">{state.businessProfile.ownerName}</div>
                    <div className="text-[11px] text-[#64748B] truncate">{activeRoleObj.label}</div>
                    <Badge tone="amber" className="mt-1">{t('demo_mode')}</Badge>
                  </div>
                  <button type="button" onClick={() => { toggleOfflineMode(); setProfileOpen(false); }} className="w-full text-left rounded-lg px-2.5 py-2 text-xs font-medium text-[#172033] hover:bg-[#EFF5FF]">
                    {state.isOffline ? 'Go Online & Enable Sync' : 'Simulate Offline Mode'}
                  </button>
                  <button type="button" onClick={() => { navigate('settings'); setProfileOpen(false); }} className="w-full text-left rounded-lg px-2.5 py-2 text-xs font-medium text-[#172033] hover:bg-[#EFF5FF]">
                    Business Settings & Roles
                  </button>
                  <button type="button" onClick={() => { setProfileOpen(false); signOutToAuth(); }} className="w-full text-left rounded-lg px-2.5 py-2 text-xs font-semibold text-[#C93636] hover:bg-[#FEF2F2]">
                    {t('sign_out')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Mobile Primary Workspace Switcher — My Business FIRST & Default! */}
        <div className="sm:hidden bg-white border-b border-[#E2E8F0] px-3 py-2 no-print">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#EFF5FF] border border-[#DCE8FF] p-0.5" role="tablist" aria-label="Mobile primary workspace">
            <button
              type="button"
              role="tab"
              aria-selected={!isMarketplaceWS}
              onClick={() => switchWorkspace('business')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-[10px] py-2 text-xs font-extrabold transition ${
                !isMarketplaceWS ? 'bg-[#15243B] text-white shadow-sm' : 'text-[#172033]'
              }`}
            >
              <Building2 className={`h-3.5 w-3.5 ${!isMarketplaceWS ? 'text-[#FFB800]' : ''}`} />
              <span>My Business</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isMarketplaceWS}
              onClick={() => switchWorkspace('marketplace')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-[10px] py-2 text-xs font-extrabold transition ${
                isMarketplaceWS ? 'bg-[#1458DD] text-white shadow-sm' : 'text-[#103FA3]'
              }`}
            >
              <ShoppingBag className={`h-3.5 w-3.5 ${isMarketplaceWS ? 'text-[#FFB800]' : ''}`} />
              <span>Marketplace</span>
              {cartQtyCount > 0 && (
                <span className={`rounded-full px-1.5 text-[10px] font-bold ${isMarketplaceWS ? 'bg-[#FFB800] text-[#172033]' : 'bg-[#1458DD] text-white'}`}>
                  {cartQtyCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Honest Prototype / Offline Banner */}
        {state.isOffline ? (
          <div className="bg-[#FFF3D1] border-b border-[#F6DF98] px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8A5A00] no-print">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <WifiOff className="h-3.5 w-3.5" />
              Offline Mode active — {state.syncQueueCount} unsynchronized local change(s). Guaranteed online Cellio availability is paused.
            </span>
            <Button size="xs" variant="amber" icon={RefreshCw} onClick={syncPendingQueue}>
              Reconnect & Sync Now
            </Button>
          </div>
        ) : state.activeRole !== 'owner' ? (
          <div className="bg-[#EFF5FF] border-b border-[#DCE8FF] px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#103FA3] no-print">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Shield className="h-3.5 w-3.5" />
              Role Preview: <strong>{activeRoleObj.label}</strong> — {activeRoleObj.scope}. (Production enforces permissions server-side.)
            </span>
            <button type="button" onClick={() => setActiveRole('owner')} className="font-bold underline">Back to Owner</button>
          </div>
        ) : null}

        {/* Page Content + Contextual Sub-Navigation */}
        <main className={`flex-1 p-3.5 sm:p-6 pb-24 lg:pb-8 w-full mx-auto animate-fade-in ${isMarketplaceWS ? 'max-w-[1440px]' : 'max-w-[1440px]'}`}>
          {!isMarketplaceWS && activeUnifiedGroup && activeUnifiedGroup.routes.length > 1 && (
            <div className="mb-4 flex items-center gap-1.5 overflow-x-auto pb-1 no-print" role="tablist" aria-label={`${activeUnifiedGroup.label} sections`}>
              {activeUnifiedGroup.routes.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  role="tab"
                  aria-selected={activeRoute === r.id}
                  onClick={() => navigate(r.id)}
                  className={`min-h-[36px] px-3.5 rounded-xl border text-xs font-bold whitespace-nowrap transition-colors ${
                    activeRoute === r.id
                      ? 'bg-[#1458DD] text-white border-[#1458DD] shadow-sm'
                      : 'bg-white text-[#475569] border-[#E2E8F0] hover:border-[#1458DD]'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          )}
          {children}
          <footer className="mt-8 pt-4 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#64748B] no-print">
            <span className="inline-flex items-center gap-2"><BrandLogo size="sm" /><span>· Independent Prototype · {t('offline_sync_notice')}</span></span>
            <span>Last local save: {state.lastSyncedAt} · Mode: <strong>{modeBadge}</strong></span>
          </footer>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-white border-t border-[#E2E8F0] safe-pb no-print" aria-label="Primary mobile navigation">
        <div className="grid grid-cols-4">
          {mobileBottomItems.map((it) => {
            const Icon = it.icon;
            const active = activeRoute === it.id;
            return (
              <button
                key={it.id}
                type="button"
                onClick={() => navigate(it.id)}
                className={`flex flex-col items-center justify-center py-2.5 gap-1 text-[11px] font-semibold ${active ? 'text-[#1458DD]' : 'text-[#64748B]'}`}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate max-w-[72px]">{it.label}</span>
              </button>
            );
          })}
          {mobileBottomItems.length < 4 && (
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex flex-col items-center justify-center py-2.5 gap-1 text-[11px] font-semibold text-[#64748B]"
            >
              <Menu className="h-5 w-5" />
              <span>More</span>
            </button>
          )}
        </div>
      </nav>

      {/* Toasts */}
      <div className="fixed bottom-20 lg:bottom-5 right-4 z-[60] flex flex-col gap-2 max-w-sm no-print">
        {toasts.map((tst) => {
          const Icon = tst.tone === 'success' ? CheckCircle2 : tst.tone === 'error' || tst.tone === 'warning' ? AlertTriangle : Info;
          const colors =
            tst.tone === 'success' ? 'bg-[#15243B] text-white border-[#16865B]'
            : tst.tone === 'error' ? 'bg-[#C93636] text-white border-[#C93636]'
            : tst.tone === 'warning' ? 'bg-[#FFF3D1] text-[#8A5A00] border-[#F6DF98]'
            : 'bg-[#15243B] text-white border-[#1458DD]';
          return (
            <div key={tst.id} className={`flex items-start gap-2.5 rounded-xl border-l-4 px-4 py-3 text-xs font-semibold shadow-elevated animate-fade-in ${colors}`}>
              <Icon className="h-4 w-4 shrink-0 mt-0.5" />
              <span className="flex-1">{tst.message}</span>
              <button type="button" onClick={() => dismissToast(tst.id)} className="opacity-75 hover:opacity-100" aria-label="Dismiss">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
      <OrderDispatchPopup
        request={incomingReq}
        canViewFinancials={canViewFin}
        onAccept={() => {
          const req = incomingReq;
          setIncomingReq(null);
          if (req) {
            acceptCellioOrderAndAutoInvoice(req);
            navigate('orders');
          }
        }}
        onDecline={() => setIncomingReq(null)}
        onClose={() => setIncomingReq(null)}
      />
    </div>
  );
}
