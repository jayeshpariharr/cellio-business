import React, { useMemo, useState } from 'react';
import {
  X, Package, Send, Pause, Play, Archive, Edit3, Building2, ShoppingBag,
  ShieldCheck, Clock, Layers, Receipt, Truck, History,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { Badge, Button, StatusPill, formatINR } from './UI';
import { canViewWholesalePrice } from '../utils/productsDashboard';

const DRAWER_TABS = [
  'Overview',
  'Variants',
  'Inventory',
  'Branch Stock',
  'Purchase History',
  'Sales History',
  'Pricing',
  'Listings',
  'Suppliers',
  'Stock Movements',
  'Audit History',
];

export function ProductDetailsDrawer({ item, onClose, onEdit, onTransitionListing }) {
  const { state, canViewPurchasePrice, canViewMargins, can, navigate } = useBusiness();
  const [tab, setTab] = useState('Overview');

  const canWholesale = canViewWholesalePrice(state.activeRole);
  const canEdit = can('inventory', 'edit') || state.activeRole === 'owner';

  const relatedPurchases = useMemo(() => {
    if (!item) return [];
    return (state.purchases || []).filter((p) =>
      JSON.stringify(p).toLowerCase().includes((item.sku || item.id).toLowerCase()) ||
      JSON.stringify(p).toLowerCase().includes((item.model || '').toLowerCase())
    );
  }, [state.purchases, item]);

  const relatedSales = useMemo(() => {
    if (!item) return [];
    return (state.invoices || []).filter((inv) =>
      JSON.stringify(inv).toLowerCase().includes((item.sku || item.id).toLowerCase()) ||
      JSON.stringify(inv).toLowerCase().includes((item.model || '').toLowerCase())
    );
  }, [state.invoices, item]);

  const relatedMovements = useMemo(() => {
    if (!item) return [];
    return (state.stockMovements || []).filter((m) =>
      JSON.stringify(m).toLowerCase().includes((item.sku || item.id).toLowerCase()) ||
      JSON.stringify(m).toLowerCase().includes((item.model || '').toLowerCase())
    );
  }, [state.stockMovements, item]);

  const supplier = useMemo(() => {
    if (!item?.supplierId) return null;
    return (state.suppliers || []).find((s) => s.id === item.supplierId) || null;
  }, [state.suppliers, item]);

  const relatedAudit = useMemo(() => {
    if (!item) return [];
    return (state.auditLog || []).filter((a) =>
      `${a.action || ''}`.toLowerCase().includes((item.model || item.id).toLowerCase())
    ).slice(0, 20);
  }, [state.auditLog, item]);

  if (!item) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#15243B]/45" role="dialog" aria-modal="true" aria-label="Product Details">
      <div className="w-full max-w-2xl bg-white h-full shadow-2xl border-l border-[#E2E8F0] flex flex-col">
        {/* Top Header */}
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="h-14 w-14 shrink-0 rounded-xl border border-[#E2E8F0] bg-[#F8FAFD] flex items-center justify-center overflow-hidden">
              {item.image ? (
                <img src={item.image} alt={item.name} className="h-full w-full object-contain p-1" />
              ) : (
                <Package className="h-6 w-6 text-[#94A3B8]" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-[#172033] truncate">{item.name}</h2>
                <StatusPill status={item.productStatus} />
                <StatusPill status={item.listingStatus} />
              </div>
              <div className="text-xs text-[#64748B] mt-0.5">
                {item.sku} · {item.category} · {item.productType}
                {item.isUniqueUnit ? ` · Unit ${item.deviceId}` : ''}
              </div>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100" aria-label="Close drawer">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Action Bar */}
        <div className="px-5 py-2.5 bg-[#F8FAFD] border-b border-[#E2E8F0] flex flex-wrap items-center gap-2">
          {canEdit && (
            <Button size="xs" variant="secondary" icon={Edit3} onClick={() => onEdit?.(item)}>
              Edit Product
            </Button>
          )}
          <Button size="xs" variant="secondary" icon={Building2} onClick={() => { onClose(); navigate('inventory'); }}>
            Manage Inventory
          </Button>
          {item.listingStatus === 'Draft' || item.listingStatus === 'Rejected' || item.listingStatus === 'Changes Requested' ? (
            <Button size="xs" className="!bg-[#EA580C] hover:!bg-[#C2410C] !text-white" icon={Send} onClick={() => onTransitionListing?.(item, 'Submitted')}>
              Submit for HQ Review
            </Button>
          ) : item.listingStatus === 'Published' ? (
            <Button size="xs" variant="amber" icon={Pause} onClick={() => onTransitionListing?.(item, 'Paused')}>
              Pause Listing
            </Button>
          ) : item.listingStatus === 'Paused' ? (
            <Button size="xs" variant="success" icon={Play} onClick={() => onTransitionListing?.(item, 'Published')}>
              Resume Listing
            </Button>
          ) : null}
          {!item.archived && (
            <Button size="xs" variant="ghost" icon={Archive} onClick={() => onTransitionListing?.(item, 'Archived')}>
              Archive
            </Button>
          )}
        </div>

        {/* Tabs */}
        <div className="px-5 border-b border-[#E2E8F0] flex gap-1 overflow-x-auto bg-white">
          {DRAWER_TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition ${
                tab === t ? 'border-[#1458DD] text-[#1458DD]' : 'border-transparent text-[#64748B] hover:text-[#172033]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'Overview' && (
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[#E2E8F0] p-3.5">
                <div className="text-[#64748B]">Retail Selling Price</div>
                <div className="text-lg font-bold text-[#172033] mt-0.5 tabular">{formatINR(item.retailPrice)}</div>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] p-3.5">
                <div className="text-[#64748B]">Wholesale Price</div>
                <div className="text-lg font-bold text-[#172033] mt-0.5 tabular">
                  {canWholesale ? (item.wholesalePrice > 0 ? formatINR(item.wholesalePrice) : '—') : 'Restricted'}
                </div>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] p-3.5">
                <div className="text-[#64748B]">Available Stock</div>
                <div className="text-lg font-bold text-[#172033] mt-0.5 tabular">{item.availableStock} unit(s)</div>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] p-3.5">
                <div className="text-[#64748B]">Listing Status</div>
                <div className="mt-1"><StatusPill status={item.listingStatus} /></div>
              </div>
              <div className="sm:col-span-2 rounded-xl border border-[#E2E8F0] p-3.5 space-y-1.5">
                <div><span className="text-[#64748B]">Variant:</span> <strong className="text-[#172033]">{item.variantLabel}</strong></div>
                <div><span className="text-[#64748B]">Warranty:</span> <strong className="text-[#172033]">{item.warranty}</strong></div>
                <div><span className="text-[#64748B]">Tracking:</span> <strong className="text-[#172033]">{item.productType}</strong></div>
                {item.isUniqueUnit && (
                  <>
                    <div><span className="text-[#64748B]">Battery Health:</span> <strong className="text-[#172033]">{item.batteryHealth || 'Check unit'}</strong></div>
                    <div><span className="text-[#64748B]">Condition Grade:</span> <strong className="text-[#172033]">{item.conditionGrade}</strong></div>
                    <div><span className="text-[#64748B]">Inspection:</span> <strong className="text-[#172033]">{item.inspectionStatus}</strong></div>
                    {item.defects && <div><span className="text-[#64748B]">Defects:</span> <strong className="text-[#C93636]">{item.defects}</strong></div>}
                  </>
                )}
              </div>
            </div>
          )}

          {tab === 'Variants' && (
            item.variants?.length ? (
              <div className="rounded-xl border border-[#E2E8F0] overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#F8FAFD] text-[#64748B] border-b border-[#E2E8F0]">
                    <tr>
                      <th className="px-3 py-2 text-left">Variant</th>
                      <th className="px-3 py-2 text-left">SKU</th>
                      <th className="px-3 py-2 text-right">Retail</th>
                      <th className="px-3 py-2 text-left">Listing</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {item.variants.map((v) => (
                      <tr key={v.id}>
                        <td className="px-3 py-2 font-semibold text-[#172033]">{v.label}</td>
                        <td className="px-3 py-2 text-[#64748B] font-mono">{v.sku}</td>
                        <td className="px-3 py-2 text-right font-semibold tabular">{formatINR(v.sellingPrice)}</td>
                        <td className="px-3 py-2"><StatusPill status={v.listingStatus || (v.published ? 'Published' : 'Draft')} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-xs text-[#64748B] rounded-xl border border-[#E2E8F0] p-4">
                {item.isUniqueUnit ? `RePick device ${item.deviceId} is an individual single-unit listing.` : 'No additional variants configured.'}
              </div>
            )
          )}

          {tab === 'Inventory' && (
            item.serialized ? (
              <div className="rounded-xl border border-[#E2E8F0] overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#F8FAFD] text-[#64748B] border-b border-[#E2E8F0]">
                    <tr>
                      <th className="px-3 py-2 text-left">IMEI / Serial</th>
                      <th className="px-3 py-2 text-left">Branch</th>
                      <th className="px-3 py-2 text-left">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(item.isUniqueUnit ? [item.raw] : item.variants.flatMap((v) => v.units || [])).map((u, idx) => (
                      <tr key={u.id || idx}>
                        <td className="px-3 py-2 font-mono text-[#172033]">{u.imei1 || u.imei || u.serial || item.deviceId}</td>
                        <td className="px-3 py-2 text-[#64748B]">{state.branches.find((b) => b.id === u.branchId)?.name || u.branchId || 'Main Branch'}</td>
                        <td className="px-3 py-2"><StatusPill status={u.status || 'Available'} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="rounded-xl border border-[#E2E8F0] p-4 text-xs space-y-1">
                <div className="font-bold text-[#172033]">Non-Serialized Quantity Stock</div>
                <div className="text-[#64748B]">Total available: <strong>{item.allBranchesStock}</strong> units · Low-stock threshold: <strong>{item.reorderLevel}</strong></div>
              </div>
            )
          )}

          {tab === 'Branch Stock' && (
            <div className="space-y-2">
              {state.branches.map((b) => (
                <div key={b.id} className="rounded-xl border border-[#E2E8F0] p-3.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-[#172033]">{b.name}</div>
                    <div className="text-[#64748B]">{b.city || b.type}</div>
                  </div>
                  <Badge tone={(item.branchStockMap?.[b.id] || 0) > 0 ? 'green' : 'slate'}>
                    {item.branchStockMap?.[b.id] || 0} unit(s)
                  </Badge>
                </div>
              ))}
            </div>
          )}

          {tab === 'Purchase History' && (
            relatedPurchases.length ? (
              <div className="space-y-2">{relatedPurchases.map((p) => (
                <div key={p.id} className="rounded-xl border border-[#E2E8F0] p-3 text-xs flex justify-between">
                  <div><strong>{p.id}</strong> · {p.date || p.supplierName || 'Purchase record'}</div>
                  <strong className="tabular">{canViewPurchasePrice ? formatINR(p.total || p.amount || 0) : 'Restricted'}</strong>
                </div>
              ))}</div>
            ) : <div className="text-xs text-[#64748B] rounded-xl border border-[#E2E8F0] p-4">No linked purchase invoices found yet.</div>
          )}

          {tab === 'Sales History' && (
            relatedSales.length ? (
              <div className="space-y-2">{relatedSales.map((inv) => (
                <div key={inv.id} className="rounded-xl border border-[#E2E8F0] p-3 text-xs flex justify-between">
                  <div><strong>{inv.id}</strong> · {inv.customerName || 'Walk-in'} · {inv.date || ''}</div>
                  <strong className="tabular">{formatINR(inv.total || inv.grandTotal || 0)}</strong>
                </div>
              ))}</div>
            ) : <div className="text-xs text-[#64748B] rounded-xl border border-[#E2E8F0] p-4">No linked sales invoices recorded yet.</div>
          )}

          {tab === 'Pricing' && (
            <div className="rounded-xl border border-[#E2E8F0] p-4 space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-[#64748B]">MRP</span><strong className="tabular">{item.mrp ? formatINR(item.mrp) : '—'}</strong></div>
              <div className="flex justify-between"><span className="text-[#64748B]">Retail Selling Price</span><strong className="tabular">{formatINR(item.retailPrice)}</strong></div>
              <div className="flex justify-between"><span className="text-[#64748B]">Wholesale Price</span><strong className="tabular">{canWholesale ? (item.wholesalePrice ? formatINR(item.wholesalePrice) : '—') : 'Restricted'}</strong></div>
              <div className="flex justify-between"><span className="text-[#64748B]">Purchase Cost</span><strong className="tabular">{canViewPurchasePrice ? (item.purchasePrice ? formatINR(item.purchasePrice) : '—') : 'Restricted'}</strong></div>
              <div className="flex justify-between border-t border-slate-100 pt-2"><span className="text-[#64748B]">Gross Margin</span><strong className="tabular text-[#16865B]">{canViewMargins && item.purchasePrice > 0 ? formatINR(item.retailPrice - item.purchasePrice) : 'Restricted / N/A'}</strong></div>
            </div>
          )}

          {tab === 'Listings' && (
            <div className="rounded-xl border border-[#E2E8F0] p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#172033]">Marketplace Listing State</span>
                <StatusPill status={item.listingStatus} />
              </div>
              <p className="text-[#64748B]">
                Products in inventory are <strong>never</strong> automatically visible on the customer app. Submit to Listing Studio / Cellio HQ to review before publishing.
              </p>
              <Button size="xs" variant="soft" icon={ShoppingBag} onClick={() => { onClose(); navigate('marketplace'); }}>
                Open Listing Studio
              </Button>
            </div>
          )}

          {tab === 'Suppliers' && (
            supplier ? (
              <div className="rounded-xl border border-[#E2E8F0] p-4 text-xs space-y-1">
                <div className="font-bold text-[#172033]">{supplier.name}</div>
                <div className="text-[#64748B]">{supplier.phone || ''} · {supplier.city || ''}</div>
              </div>
            ) : <div className="text-xs text-[#64748B] rounded-xl border border-[#E2E8F0] p-4">No supplier linked to this record.</div>
          )}

          {tab === 'Stock Movements' && (
            relatedMovements.length ? (
              <div className="space-y-2">{relatedMovements.map((m, i) => (
                <div key={m.id || i} className="rounded-xl border border-[#E2E8F0] p-3 text-xs flex justify-between">
                  <span>{m.reason || m.type || 'Movement'}</span>
                  <strong className="tabular">{m.qtyDelta ?? m.qty ?? ''}</strong>
                </div>
              ))}</div>
            ) : <div className="text-xs text-[#64748B] rounded-xl border border-[#E2E8F0] p-4">No stock movement entries linked yet.</div>
          )}

          {tab === 'Audit History' && (
            relatedAudit.length ? (
              <div className="space-y-2">{relatedAudit.map((a) => (
                <div key={a.id} className="rounded-xl border border-[#E2E8F0] p-3 text-xs">
                  <div className="font-semibold text-[#172033]">{a.action}</div>
                  <div className="text-[11px] text-[#64748B] mt-0.5">{a.actor} · {a.at}</div>
                </div>
              ))}</div>
            ) : <div className="text-xs text-[#64748B] rounded-xl border border-[#E2E8F0] p-4">No audit events recorded for this item yet.</div>
          )}
        </div>
      </div>
    </div>
  );
}
