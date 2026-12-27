import React from 'react';
import {
  ArrowLeft, Heart, Share2, Truck, Sparkles, Plus, Minus,
  CheckCircle2, ShieldAlert, Package, Layers, Cpu, ExternalLink,
} from 'lucide-react';
import { Button, Badge, formatINR } from './UI';
import { SparePartVisual } from './SparePartVisual';

// Full consumer-style B2B Product Detail Page (mirrors local-electronics-prototype layout!)
// Tabs: INFO | OFFERS & SLABS | COMPATIBILITY | SPECS | MEDIA | SIMILAR
export function B2BProductDetailPage({
  selected,
  selectedCanonical,
  selectedCalc,
  selectedQtyCheck,
  selectedAltOffers = [],
  selectedReverseCompat = [],
  similarListings = [],
  qty,
  setQty,
  compatSearch,
  setCompatSearch,
  detailTab,
  onScrollTab,
  saved = false,
  supplierSaved = false,
  onBack,
  onToggleSave,
  onToggleSaveSupplier,
  onShare,
  onAddToCart,
  onOrderNow,
  onRequestQuote,
  onOpenListing,
}) {
  const isPart = selected.pillar === 'spare_parts' || selected.pillar === 'tools_consumables' || selected.componentType === 'storage';
  const outOfStock = (selected.publishedQty ?? 0) <= 0;

  const tabs = [
    { id: 'info', label: 'INFO', target: 'b2b-dsec-info' },
    { id: 'offers', label: `OFFERS & SLABS (${selectedAltOffers.length + 1})`, target: 'b2b-dsec-offers' },
    { id: 'compat', label: `COMPATIBILITY (${selectedReverseCompat.length})`, target: 'b2b-dsec-compat' },
    { id: 'specs', label: 'SPECS', target: 'b2b-dsec-specs' },
    { id: 'media', label: 'MEDIA', target: 'b2b-dsec-media' },
    { id: 'similar', label: 'SIMILAR', target: 'b2b-dsec-similar' },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Top Back Row & Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-bold text-[#172033] hover:border-[#1458DD] hover:text-[#1458DD] transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to listings
        </button>
        <div className="text-[11px] font-medium text-[#64748B]">
          Marketplace / {selected.subCategory || selected.category} / <span className="text-[#172033] font-semibold">{selected.title}</span>
        </div>
      </div>

      {/* Consumer-Style Hero Card w/ Tab Bar */}
      <div id="b2b-dsec-info" className="bg-white border border-[#E2E8F0] rounded-3xl p-4 sm:p-7 space-y-5 scroll-mt-24 shadow-sm">
        {/* Horizontal Tab Bar */}
        <div className="flex items-center gap-5 overflow-x-auto border-b border-[#EEF2F6] pb-3 no-print" role="tablist" aria-label="Product detail sections">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={detailTab === t.id}
              onClick={() => onScrollTab(t.id, t.target)}
              className={`relative pb-1 text-xs font-extrabold tracking-wide whitespace-nowrap transition ${
                detailTab === t.id ? 'text-[#1458DD]' : 'text-[#64748B] hover:text-[#172033]'
              }`}
            >
              {t.label}
              {detailTab === t.id && (
                <span className="absolute -bottom-[13px] left-0 right-0 h-[3px] rounded-full bg-[#1458DD]" />
              )}
            </button>
          ))}
        </div>

        {/* Title + Badges + Share/Save */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#172033] tracking-tight">{selected.title}</h1>
              <Badge tone="blue">{selected.subCategory || selected.category}</Badge>
              {selected.componentType === 'glass_only' && <Badge tone="red">Glass Only · No OLED</Badge>}
            </div>
            <div className="text-xs text-[#64748B] flex flex-wrap items-center gap-1.5">
              <span>MPN: <strong className="font-mono text-[#172033]">{selectedCanonical?.mpn || selected.mpn || '—'}</strong></span>
              <span>•</span>
              <span>Merchant SKU: <strong className="font-mono text-[#172033]">{selected.merchantSku || '—'}</strong></span>
              <span>•</span>
              <span className="text-[#B7791F] font-semibold">Reference listing (verify exact revision before fitting)</span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onShare}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-white border border-[#CBD5E1] hover:border-[#1458DD] text-xs font-bold text-[#172033]"
            >
              <Share2 className="h-3.5 w-3.5" /> Share
            </button>
            <button
              type="button"
              onClick={onToggleSave}
              className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl border text-xs font-bold ${
                saved ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#C93636]' : 'border-[#CBD5E1] bg-white text-[#172033] hover:border-[#1458DD]'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} /> {saved ? 'Saved' : 'Save'}
            </button>
          </div>
        </div>

        {/* Highlight Summary Strip (Matches Consumer Site Condition Callout!) */}
        <div className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-extrabold text-[#92400E]">
              Wholesale Part &amp; Supply Summary {selected.isDemoData ? '(Demo Data)' : ''}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge tone="amber">{selected.condition || 'New'}</Badge>
              <Badge tone={outOfStock ? 'red' : 'green'}>{outOfStock ? 'Restocking' : `${selected.publishedQty} Available`}</Badge>
            </div>
          </div>
          <div className="text-xs text-[#78350F]">{selected.spec} · {selected.warranty}</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs">
            {[
              { label: 'CONDITION', val: selected.condition || 'New' },
              { label: 'QUALITY GRADE', val: selected.qualityGrade },
              { label: 'MOQ / PACK', val: `MOQ ${selected.moq} · ${selected.packSize}` },
              { label: 'PUBLISHED STOCK', val: outOfStock ? 'Out of stock' : `${selected.publishedQty} ${selected.uom || 'unit'}` },
              { label: 'LEAD TIME', val: selected.leadTime || 'Check supplier' },
            ].map((c) => (
              <div key={c.label} className="rounded-xl bg-white border border-[#FDE68A] px-3 py-2">
                <div className="text-[10px] font-bold uppercase tracking-wide text-[#92400E]/80">{c.label}</div>
                <div className="font-bold text-[#172033] mt-0.5 truncate" title={c.val}>{c.val}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Two-Column Hero: Part Visual + Interactive Slab Ordering */}
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Left: Clean White-BG Visual + Supplier Info */}
          <div className="lg:col-span-5 space-y-3">
            <div className="h-[300px] sm:h-[340px] rounded-2xl bg-white border border-[#E2E8F0] p-4 flex items-center justify-center overflow-hidden">
              {isPart ? (
                <SparePartVisual item={selected} showCaption size="lg" />
              ) : selected.img ? (
                <img referrerPolicy="no-referrer" src={selected.img} alt={selected.title} className="max-h-full max-w-full object-contain" />
              ) : (
                <SparePartVisual item={selected} showCaption size="lg" />
              )}
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFD] p-3.5 text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-[#172033]">{selected.supplierName}</span>
                <button type="button" onClick={onToggleSaveSupplier} className="text-[11px] font-bold text-[#1458DD] shrink-0">
                  {supplierSaved ? 'Supplier Saved ✓' : '+ Save Supplier'}
                </button>
              </div>
              <div className="text-[#475569] inline-flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-[#1458DD]" /> {selected.deliveryCoverage}
              </div>
              <div className="text-[#64748B]">Lead time: <strong>{selected.leadTime}</strong> · {selected.creditAvailable}</div>
            </div>
          </div>

          {/* Right: Slabs, Qty Stepper, Live Cost Breakdown & Primary Actions */}
          <div className="lg:col-span-7 lg:border-l lg:border-[#EEF2F6] lg:pl-7 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#EEF2F6]">
              <div>
                <h2 className="text-lg font-extrabold text-[#172033]">Quantity Pricing &amp; Order</h2>
                <div className="text-[11px] text-[#64748B]">
                  {selected.taxInclusive ? 'Prices include GST' : `Prices exclude ${selected.gstRate}% GST`} · All-units slab pricing
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold uppercase text-[#64748B]">Starting Rate</div>
                <div className="text-xl font-extrabold text-[#103FA3] tabular">
                  {formatINR(selected.unitPrice)} <span className="text-[11px] font-medium text-[#64748B]">/{selected.uom || 'u'}</span>
                </div>
              </div>
            </div>

            {/* Interactive Slab Grid */}
            <div className="rounded-2xl border border-[#DCE8FF] overflow-hidden">
              <div className="bg-[#EFF5FF] px-3.5 py-2 font-bold text-[#103FA3] flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" /> Tap a slab to apply quantity
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-[#E2E8F0] bg-white">
                {(selected.slabs || []).map((s, idx) => {
                  const active = qty >= s.minQty && (s.maxQty == null || qty <= s.maxQty);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setQty(s.minQty)}
                      className={`p-3 text-center transition ${active ? 'bg-[#1458DD] text-white' : 'hover:bg-[#EFF5FF] text-[#172033]'}`}
                    >
                      <div className="text-[10px] opacity-85">{s.minQty}{s.maxQty == null ? '+' : `–${s.maxQty}`} units</div>
                      <div className="text-base font-extrabold tabular mt-0.5">{formatINR(s.unitPrice)}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Order Quantity Stepper */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] p-3.5">
              <div>
                <div className="font-extrabold text-[#172033]">Order Quantity</div>
                <div className="text-[11px] text-[#64748B]">MOQ {selected.moq} · Increment +{selected.qtyIncrement || 1}</div>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setQty((q) => Math.max(selected.moq, q - (selected.qtyIncrement || 1)))} className="w-10 h-10 rounded-xl border border-[#CBD5E1] flex items-center justify-center hover:border-[#1458DD]"><Minus className="h-4 w-4" /></button>
                <input type="number" className="w-20 h-10 rounded-xl border border-[#CBD5E1] text-center text-sm font-extrabold tabular" value={qty} onChange={(e) => setQty(Number(e.target.value) || 0)} />
                <button type="button" onClick={() => setQty((q) => Math.min(Math.max(selected.moq, selected.publishedQty || 0), q + (selected.qtyIncrement || 1)))} className="w-10 h-10 rounded-xl border border-[#CBD5E1] flex items-center justify-center hover:border-[#1458DD]"><Plus className="h-4 w-4" /></button>
              </div>
            </div>
            {!selectedQtyCheck.valid && <div className="text-xs font-bold text-[#C93636]">{selectedQtyCheck.error}</div>}

            {/* Live Breakdown */}
            <div className="rounded-2xl bg-[#F8FAFD] border border-[#E2E8F0] p-4 space-y-1.5 tabular">
              <div className="flex justify-between"><span className="text-[#64748B]">Applied Slab Rate</span><strong>{formatINR(selectedCalc.unitPrice)} / {selected.uom || 'unit'}</strong></div>
              {selectedCalc.volumeDiscount > 0 && <div className="flex justify-between text-[#16865B]"><span>Volume Savings</span><strong>−{formatINR(selectedCalc.volumeDiscount)}</strong></div>}
              <div className="flex justify-between"><span className="text-[#64748B]">Subtotal ({selectedCalc.qty} {selected.uom || 'unit'})</span><strong>{formatINR(selectedCalc.subtotal)}</strong></div>
              <div className="flex justify-between"><span className="text-[#64748B]">GST ({selectedCalc.gstRate}% {selectedCalc.taxInclusive ? 'incl.' : 'excl.'})</span><strong>{formatINR(selectedCalc.taxAmount)}</strong></div>
              <div className="flex justify-between text-base pt-2 border-t border-[#E2E8F0]">
                <span className="font-extrabold text-[#172033]">Estimated Payable</span>
                <strong className="text-[#103FA3]">{formatINR(selectedCalc.total)}</strong>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <Button size="md" className="flex-1 min-w-[140px]" disabled={outOfStock || !selectedQtyCheck.valid} onClick={onOrderNow}>
                Order Now
              </Button>
              <Button size="md" variant="amber" className="flex-1 min-w-[140px]" disabled={outOfStock || !selectedQtyCheck.valid} onClick={onAddToCart}>
                Add to Cart
              </Button>
              <Button size="md" variant="secondary" onClick={onRequestQuote}>
                Request Quote
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION: OFFERS & SLABS */}
      <section id="b2b-dsec-offers" className="bg-white border border-[#E2E8F0] rounded-3xl p-5 sm:p-7 space-y-4 scroll-mt-24">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-[#172033]">Supplier Offers for This Canonical Part</h2>
            <p className="text-xs text-[#64748B]">Materially different quality grades and conditions are kept explicitly separated.</p>
          </div>
          <Badge tone="blue">{selectedAltOffers.length + 1} Offer{selectedAltOffers.length ? 's' : ''}</Badge>
        </div>
        <div className="space-y-3 text-xs">
          <div className="rounded-2xl border-2 border-[#1458DD] bg-[#EFF5FF]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold text-sm text-[#172033]">{selected.supplierName}</span>
                <Badge tone="blue">Viewing Now</Badge>
                <Badge tone="slate">{selected.qualityGrade}</Badge>
              </div>
              <div className="text-[#475569]">{selected.deliveryCoverage} · Lead time: {selected.leadTime}</div>
            </div>
            <div className="sm:text-right">
              <div className="text-lg font-extrabold text-[#103FA3] tabular">{formatINR(selected.unitPrice)}/{selected.uom || 'u'}</div>
              <div className="text-[11px] text-[#64748B]">MOQ {selected.moq} · {outOfStock ? 'Restocking' : `${selected.publishedQty} avail`}</div>
            </div>
          </div>
          {selectedAltOffers.map((alt) => (
            <div key={alt.id} className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFD] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-sm text-[#172033]">{alt.supplierName}</span>
                  <Badge tone="amber">{alt.condition}</Badge>
                  <Badge tone="slate">{alt.qualityGrade}</Badge>
                </div>
                <div className="text-[#475569]">MOQ {alt.moq} · {alt.publishedQty} avail · {alt.leadTime}</div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-base font-extrabold text-[#172033] tabular">{formatINR(alt.unitPrice)}/{alt.uom || 'u'}</div>
                </div>
                <Button size="xs" variant="secondary" onClick={() => onOpenListing(alt)}>Switch Offer</Button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION: COMPATIBILITY */}
      <section id="b2b-dsec-compat" className="bg-white border border-[#E2E8F0] rounded-3xl overflow-hidden scroll-mt-24">
        <div className="px-5 sm:px-7 py-4 bg-[#EFF5FF] border-b border-[#DCE8FF] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#103FA3]">Compatible Devices (Reverse Compatibility Lookup)</h2>
            <p className="text-xs text-[#475569]">One canonical part entry mapped many-to-many to exact hardware variants.</p>
          </div>
          <input
            className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs w-56"
            placeholder="Filter model / code..."
            value={compatSearch}
            onChange={(e) => setCompatSearch(e.target.value)}
          />
        </div>
        {selectedReverseCompat.length === 0 ? (
          <div className="p-6 text-xs text-[#64748B]">No device-specific compatibility mappings recorded for this item yet.</div>
        ) : (
          <div className="divide-y divide-[#EEF2F6]">
            {selectedReverseCompat.map((rc) => (
              <div key={rc.id} className="px-5 sm:px-7 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-[#172033]">{rc.displayLabel}</span>
                    <Badge tone={rc.meta.tone}>{rc.meta.label}</Badge>
                  </div>
                  <div className="text-[11px] text-[#475569]">
                    <strong>Source:</strong> {rc.evidenceSource} {rc.verifiedAt ? `· ${rc.verifiedAt}` : ''} · <strong>Reviewer:</strong> {rc.reviewer}
                  </div>
                  {rc.limitations && <div className="text-[11px] text-[#64748B]">Note: {rc.limitations}</div>}
                </div>
                <span className="text-[11px] font-bold text-[#64748B] shrink-0">{rc.compatibilityType}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION: FULL SPECIFICATIONS */}
      <section id="b2b-dsec-specs" className="bg-white border border-[#E2E8F0] rounded-3xl overflow-hidden scroll-mt-24">
        <div className="px-5 sm:px-7 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#172033]">Full Technical Specifications</h2>
            <p className="text-xs text-[#64748B]">Confirm exact connector layout, revision &amp; replacement terms before installation.</p>
          </div>
          <Badge tone="slate">Complete Sheet</Badge>
        </div>
        <div className="divide-y divide-[#EEF2F6] text-xs">
          {[
            ['Canonical Part / MPN', selectedCanonical?.mpn || selected.mpn || '—'],
            ['Merchant SKU', selected.merchantSku || '—'],
            ['Category / Sub-category', `${selected.category} / ${selected.subCategory || '—'}`],
            ['Specification Summary', selected.spec],
            ['Quality Grade', selected.qualityGrade],
            ['Condition', selected.condition || 'New'],
            ['Pack Size / UOM', `${selected.packSize} (${selected.uom || 'unit'})`],
            ['Warranty', selected.warranty],
            ['Replacement Terms', selected.replacementTerms],
            ['Delivery Coverage', selected.deliveryCoverage],
            ['GST Rate', `${selected.gstRate}% (${selected.taxInclusive ? 'Inclusive' : 'Exclusive'})`],
          ].map(([k, v]) => (
            <div key={k} className="px-5 sm:px-7 py-3 grid sm:grid-cols-3 gap-1">
              <div className="font-bold text-[#64748B]">{k}</div>
              <div className="sm:col-span-2 font-semibold text-[#172033]">{v}</div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION: MEDIA & PART ANGLES */}
      <section id="b2b-dsec-media" className="bg-white border border-[#E2E8F0] rounded-3xl p-5 sm:p-7 space-y-4 scroll-mt-24">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-extrabold text-[#172033]">Part Photos &amp; Component Views</h2>
          <span className="text-xs text-[#64748B]">Never displays whole-phone photos for spare parts</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 text-xs">
          {['Primary Module View', 'Flex / Connector View', 'Marking Close-Up', 'ESD Packaging'].map((label, idx) => (
            <div key={label} className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFD] p-3 flex flex-col items-center gap-2">
              <div className="h-32 w-full rounded-xl bg-white border border-[#EEF2F6] overflow-hidden flex items-center justify-center p-2">
                {idx === 0 ? (
                  isPart ? <SparePartVisual item={selected} size="sm" /> : selected.img ? <img referrerPolicy="no-referrer" src={selected.img} alt={selected.title} className="max-h-full max-w-full object-contain" /> : <SparePartVisual item={selected} size="sm" />
                ) : (
                  <div className="text-center text-[#94A3B8] text-[10px]">
                    <Package className="h-6 w-6 mx-auto mb-1" />
                    Supplier upload pending
                  </div>
                )}
              </div>
              <span className="font-semibold text-[#475569] text-[11px]">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION: SIMILAR */}
      <section id="b2b-dsec-similar" className="bg-white border border-[#E2E8F0] rounded-3xl p-5 sm:p-7 space-y-4 scroll-mt-24">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-extrabold text-[#172033]">Similar Wholesale Listings</h2>
          <span className="text-xs text-[#64748B]">Tap to view full page</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {similarListings.map((sim) => {
            const simIsPart = sim.pillar === 'spare_parts' || sim.pillar === 'tools_consumables' || sim.componentType === 'storage';
            return (
              <button
                key={sim.id}
                type="button"
                onClick={() => onOpenListing(sim)}
                className="rounded-2xl border border-[#E2E8F0] hover:border-[#1458DD] bg-white p-3 text-left transition flex flex-col gap-2"
              >
                <div className="h-32 w-full rounded-xl bg-white border border-[#EEF2F6] p-2 flex items-center justify-center overflow-hidden">
                  {simIsPart ? (
                    <SparePartVisual item={sim} size="sm" />
                  ) : sim.img ? (
                    <img referrerPolicy="no-referrer" src={sim.img} alt={sim.title} className="max-h-full max-w-full object-contain" />
                  ) : (
                    <SparePartVisual item={sim} size="sm" />
                  )}
                </div>
                <div className="text-xs font-extrabold text-[#172033] line-clamp-2">{sim.title}</div>
                <div className="text-xs font-extrabold text-[#103FA3] tabular mt-auto">{formatINR(sim.unitPrice)}/{sim.uom || 'u'}</div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
