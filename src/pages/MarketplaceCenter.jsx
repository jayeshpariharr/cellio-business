import React, { useState } from 'react';
import { Store, ShieldCheck, Check, X, RefreshCw, Eye, Repeat } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, Badge, StatusPill, Tabs, Modal, formatINR } from '../components/UI';
import { DEFAULT_POLICY_TEMPLATES, sanitizePublicListing } from '../utils/policyEngine';

export function MarketplaceCenter() {
  const { state, updateState, togglePublishVariant, updateReservationStatus, syncPendingQueue, syncFromConsumerDemo, toast } = useBusiness();
  const [tab, setTab] = useState('listings'); // listings | repick | reservations
  const [previewItem, setPreviewItem] = useState(null);

  const flatVariants = [];
  state.products.forEach((p) => {
    p.variants.forEach((v) => {
      const avail = p.serialized
        ? v.units.filter((u) => u.status === 'Available').length
        : Object.values(v.qtyByBranch || {}).reduce((a, b) => a + Number(b), 0);
      flatVariants.push({ product: p, variant: v, avail });
    });
  });

  const bulkPublishAll = () => {
    let count = 0;
    flatVariants.forEach(({ product, variant, avail }) => {
      if (!variant.published && avail > 0) {
        togglePublishVariant(product.id, variant.id, true, variant.sellingPrice);
        count += 1;
      }
    });
    if (count > 0) toast(`Published ${count} available item(s) to Cellio.`, 'success');
  };

  const toggleRepickPublish = (d) => {
    if (!d.published) {
      if (state.verificationTier === 'unverified') {
        return toast('Verify your business in Plans & Verification before publishing publicly.', 'warning');
      }
      if ((d.photos || 0) < 1) {
        return toast('Quality gate: upload at least 1 real device photo before publishing RePick.', 'error');
      }
      if (d.status !== 'Ready for Sale') {
        return toast('Complete inspection & mark Ready for Sale before publishing.', 'error');
      }
    }
    updateState((prev) => ({
      ...prev,
      repickDevices: prev.repickDevices.map((x) => (x.id === d.id ? { ...x, published: !x.published } : x)),
    }));
    toast(!d.published ? 'RePick published (zero cost/IMEI exposed).' : 'RePick listing paused.', 'success');
  };

  return (
    <div>
      <PageHeader
        title="Marketplace Listings & Reservations"
        subtitle="One-click publishing from inventory & RePick with VM-XXXX hold confirmations and zero confidential leaks."
        actions={
          <>
            <Button variant="secondary" size="sm" icon={RefreshCw} onClick={syncFromConsumerDemo}>Pull Consumer Holds</Button>
            <Button variant="secondary" size="sm" onClick={syncPendingQueue}>Sync Queue</Button>
            <Button size="sm" icon={Store} onClick={bulkPublishAll}>Bulk Publish Available</Button>
          </>
        }
      />

      <div className="mb-4 rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-2.5 text-xs text-[#103FA3] flex items-start gap-2">
        <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
        <span><strong>Fair Rotation &amp; Privacy:</strong> Public listings <em>never</em> expose purchase price, profit margin, full IMEI/serial, supplier info, employee data, or customer records. Holds (`VM-XXXX`) charge ₹0 online.</span>
      </div>

      <Tabs
        className="mb-4"
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'listings', label: 'New / Catalog Listings', count: flatVariants.filter((x) => x.variant.published).length, icon: Store },
          { id: 'repick', label: 'RePick Listings', count: state.repickDevices.filter((x) => x.published).length, icon: Repeat },
          { id: 'reservations', label: 'Holds (VM-XXXX)', count: state.reservations.length },
        ]}
      />

      {tab === 'listings' && (
        <Card bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold">Product</th>
                  <th className="px-4 py-2.5 text-center font-semibold">Avail. Stock</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Public Price</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Listing State</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {flatVariants.map(({ product: p, variant: v, avail }) => (
                  <tr key={v.id}>
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#172033]">{p.brand} {p.model}</div>
                      <div className="text-[11px] text-[#64748B]">{v.label} · {p.category} · Confirmed {v.lastStockConfirmedAt?.slice(5) || '—'}</div>
                    </td>
                    <td className="px-4 py-3 text-center tabular font-semibold">{avail}</td>
                    <td className="px-4 py-3 text-right tabular font-bold text-[#103FA3]">{formatINR(v.publicPrice || v.sellingPrice)}</td>
                    <td className="px-4 py-3">
                      {v.published ? <Badge tone="green">Published ({v.publicQty})</Badge> : avail === 0 ? <Badge tone="red">Unavailable (0 Stock)</Badge> : <Badge tone="slate">Unpublished</Badge>}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                      <Button variant="ghost" size="xs" icon={Eye} onClick={() => setPreviewItem({ p, v, avail })}>Preview</Button>
                      <Button size="xs" variant={v.published ? 'secondary' : 'soft'} disabled={!v.published && avail === 0} onClick={() => togglePublishVariant(p.id, v.id, !v.published, v.sellingPrice)}>
                        {v.published ? 'Pause' : 'Publish'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'repick' && (
        <div className="grid md:grid-cols-2 gap-3.5">
          {state.repickDevices.map((d) => (
            <Card key={d.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-[#172033]">{d.brand} {d.model} · {d.storage}</div>
                  <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                    <Badge tone="blue">{d.cosmeticGrade}</Badge>
                    <Badge tone="slate">Battery {d.batteryHealth}%</Badge>
                    <Badge tone={d.isSampleVideo ? 'amber' : 'green'}>{d.hasVideo ? (d.isSampleVideo ? 'Sample Video' : 'Actual Unit Video') : 'No Video'}</Badge>
                  </div>
                </div>
                <StatusPill status={d.published ? 'Published' : d.status} />
              </div>
              <div className="mt-3 flex items-center justify-between pt-3 border-t border-[#E2E8F0] text-xs">
                <span className="font-extrabold text-[#103FA3] tabular">{formatINR(d.expectedResale)}</span>
                <Button size="xs" variant={d.published ? 'secondary' : 'soft'} onClick={() => toggleRepickPublish(d)}>
                  {d.published ? 'Pause RePick' : 'Publish RePick'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'reservations' && (
        <div className="space-y-3">
          {state.reservations.map((r) => (
            <Card key={r.id}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold font-mono text-[#103FA3]">{r.id}</span>
                    <span className="text-sm font-bold text-[#172033]">{r.itemLabel}</span>
                    <StatusPill status={r.status} />
                  </div>
                  <div className="text-xs text-[#64748B] mt-1">
                    {r.customerAlias} · Qty: {r.qty} · Listed Price: <strong className="text-[#172033] tabular">{formatINR(r.listedPrice ?? r.offeredPrice ?? 0)}</strong> · Hold Expires: {r.expiresAt}
                  </div>
                  <div className="text-[11px] text-[#475569] mt-0.5">{r.note}</div>
                </div>
                <div className="flex gap-2 shrink-0">
                  {r.status === 'Pending' && (
                    <>
                      <Button size="xs" variant="success" icon={Check} onClick={() => updateReservationStatus(r.id, 'Confirmed')}>Confirm &amp; Hold Stock</Button>
                      <Button size="xs" variant="danger" icon={X} onClick={() => updateReservationStatus(r.id, 'Rejected')}>Reject</Button>
                    </>
                  )}
                  {r.status === 'Confirmed' && (
                    <Button size="xs" variant="secondary" onClick={() => updateReservationStatus(r.id, 'Cancelled')}>Release Hold</Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!previewItem} onClose={() => setPreviewItem(null)} title="Public Marketplace Preview (Customer View)" size="md">
        {previewItem && (() => {
          const pub = sanitizePublicListing(previewItem.p, previewItem.v, previewItem.avail, state.policies || DEFAULT_POLICY_TEMPLATES);
          return (
            <div className="rounded-xl border border-[#DCE8FF] bg-[#F8FAFD] p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <Badge tone="blue">{pub.category}</Badge>
                <Badge tone="slate">{pub.condition}</Badge>
              </div>
              <div>
                <h3 className="text-base font-bold text-[#172033]">{pub.brand} {pub.model}</h3>
                <div className="text-[#475569]">{pub.variantLabel}</div>
              </div>
              <div className="text-xl font-extrabold text-[#1458DD] tabular">{formatINR(pub.publicPrice)}</div>
              <div className="text-[#16865B] font-semibold">{pub.availableQty > 0 ? `${pub.availableQty} unit(s) available locally` : 'Currently unavailable'}</div>

              <div className="rounded-lg bg-white border border-[#E2E8F0] p-3 space-y-1.5 text-[11px]">
                <div className="font-bold text-[#172033] border-b border-slate-100 pb-1">Warranty &amp; Policies (Shown Before Purchase)</div>
                {pub.policies.manufacturerWarranty && <div><strong>Manufacturer Warranty:</strong> {pub.policies.manufacturerWarranty}</div>}
                {pub.policies.sellerWarranty && <div><strong>Seller Warranty:</strong> {pub.policies.sellerWarranty}</div>}
                {pub.policies.returnPolicy && <div><strong>Returns:</strong> {pub.policies.returnPolicy}</div>}
                {pub.policies.replacementPolicy && <div><strong>Replacement:</strong> {pub.policies.replacementPolicy}</div>}
                {pub.policies.exchangePolicy && <div><strong>Exchange:</strong> {pub.policies.exchangePolicy}</div>}
                {pub.policies.deliveryPolicy && <div><strong>Delivery:</strong> {pub.policies.deliveryPolicy}</div>}
                <div className="text-[10px] text-[#64748B] pt-1 border-t border-slate-100"><strong>Cellio Terms:</strong> {pub.policies.marketplaceTerms}</div>
              </div>

              <div className="pt-2 border-t border-[#E2E8F0] text-[10px] text-[#16865B] font-semibold">
                ✓ Privacy Verified: Purchase cost, margin, full IMEI/serial &amp; supplier records are strictly stripped from public view.
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
