import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Receipt, FileText, Smartphone, Share2, Plus, Trash2, Printer, RotateCcw,
  CheckCircle2, CreditCard, ShieldCheck, ScanBarcode, Camera, ChevronDown,
  ChevronUp, Save, Play, AlertTriangle, Download, FileSpreadsheet,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import {
  PageHeader, Card, Button, Badge, StatusPill, Tabs, Modal, formatINR, downloadCSV, EmptyState,
} from '../components/UI';
import { PAYMENT_MODES } from '../constants/config';
import {
  TRANSACTION_SOURCES,
  isCommissionEligibleSource,
} from '../utils/dispatchEngine';
import { computeLandedCost } from '../utils/economicsEngine';
import {
  isCellioMarketplaceInvoice,
  computeInvoiceTaxBreakdown,
  buildA4InvoiceHtml,
  openA4InvoicePrintWindow,
} from '../utils/invoiceTemplates';
import {
  DEFAULT_POLICY_TEMPLATES,
  resolvePoliciesForDevice,
  buildDigitalPolicyDocHtml,
} from '../utils/policyEngine';

const makeIdemKey = () => `idem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

export function BillingInvoices() {
  const {
    state, updateState, completeSale, reverseInvoice, cancelOrReturnCellioOrder, navigate,
    can, canViewFinancials, toast, genId, nowDate,
  } = useBusiness();

  const [tab, setTab] = useState('create'); // create | cellio_auto | invoices | drafts | quotations | returns | used_buy
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerGstin, setCustomerGstin] = useState('');
  const [discount, setDiscount] = useState(0);
  const [exchangeCredit, setExchangeCredit] = useState(0);
  const [applyTax, setApplyTax] = useState(false);
  const [taxInclusive, setTaxInclusive] = useState(false);
  const [interState, setInterState] = useState(false);
  const [gifts, setGifts] = useState('');
  const [selectedSource, setSelectedSource] = useState('walk_in');
  const [cellioOrderId, setCellioOrderId] = useState('');
  const [billType, setBillType] = useState('Sale');
  const [payments, setPayments] = useState([{ mode: 'UPI', amount: '' }]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [idemKey, setIdemKey] = useState(makeIdemKey);
  const [activeDraftId, setActiveDraftId] = useState('');

  // Preview modal (A4 Template A / B + optional secondary Thermal 80mm + Digital Policy Sheet)
  const [previewInv, setPreviewInv] = useState(null);
  const [previewMode, setPreviewMode] = useState('a4'); // a4 | thermal | policy

  // Filter for All Invoices register
  const [sourceFilter, setSourceFilter] = useState('all');
  const [invoiceSearch, setInvoiceSearch] = useState('');

  // Walk-in Used Device Acquisition Form
  const [acqForm, setAcqForm] = useState({
    sellerAlias: 'Walk-in Seller (ID Checked)',
    ownershipDeclared: true,
    brand: 'Apple',
    model: 'iPhone 13',
    imei1: '',
    acquisitionPrice: 22500,
    batteryHealth: 86,
    cosmeticGrade: 'Excellent',
    refurbExpense: 1200,
    testingExpense: 200,
    paymentMode: 'UPI',
  });

  const searchInputRef = useRef(null);
  const activeBranchId = state.activeBranchId === 'all' ? (state.branches[0]?.id || 'b1') : state.activeBranchId;

  useEffect(() => {
    if (tab === 'create') searchInputRef.current?.focus();
  }, [tab]);

  // Autofill phone if customer selected from ledger
  const handleSelectCustomer = (id) => {
    setCustomerId(id);
    const c = state.customers.find((x) => x.id === id);
    if (c) setCustomerPhone(c.phone || '');
  };

  // Sellable inventory in the ACTIVE BRANCH ONLY (strict branch validation!)
  const branchCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    const available = [];
    const blockedMatch = [];
    state.products.forEach((p) => {
      p.variants.forEach((v) => {
        const label = `${p.brand} ${p.model} · ${v.label}`;
        if (p.serialized) {
          (v.units || []).forEach((u) => {
            const hay = `${label} ${u.imei1 || ''} ${u.imei2 || ''} ${u.serial || ''} ${v.sku || ''} ${v.barcode || ''} ${v.internalBarcode || ''} ${u.internalBarcode || ''}`.toLowerCase();
            if (q && !hay.includes(q)) return;
            const inBranch = !u.branchId || u.branchId === activeBranchId;
            if (u.status === 'Available' && inBranch) {
              const polList = resolvePoliciesForDevice(p, state.policies || DEFAULT_POLICY_TEMPLATES);
              const wPol = polList.find((x) => x.type === 'manufacturer_warranty') || polList.find((x) => x.type === 'seller_warranty');
              available.push({
                key: u.id, productId: p.id, variantId: v.id, unitId: u.id,
                name: label, category: p.category, sku: v.sku, imei: u.imei1 || u.serial || '', hsn: p.hsn || '8517',
                warranty: wPol ? `${wPol.durationMonths} mo · ${wPol.provider}` : (v.warranty || p.warranty || 'Standard Manufacturer Warranty'),
                assignedPolicyIds: p.assignedPolicyIds || [],
                policyCount: polList.length,
                unitPrice: Number(v.sellingPrice) || 0, cost: Number(u.cost || v.purchasePrice || 0),
                taxRate: Number(p.taxRate) || 0, maxQty: 1, serialized: true, branchId: u.branchId || activeBranchId,
              });
            } else if (q && (u.imei1?.toLowerCase() === q || u.imei2?.toLowerCase() === q || u.serial?.toLowerCase() === q || hay.includes(q))) {
              const brName = state.branches.find((b) => b.id === u.branchId)?.name || u.branchId;
              blockedMatch.push({
                label,
                imei: u.imei1 || u.serial || '',
                reason: !inBranch ? `Stored at ${brName} (switch branch to bill)` : `Status: ${u.status}${u.reservedFor ? ` (${u.reservedFor})` : ''}`,
              });
            }
          });
        } else {
          const hay = `${label} ${v.sku || ''} ${v.barcode || ''} ${v.internalBarcode || ''}`.toLowerCase();
          if (q && !hay.includes(q)) return;
          const branchQty = Number(v.qtyByBranch?.[activeBranchId] || 0);
          if (branchQty > 0) {
            const polList = resolvePoliciesForDevice(p, state.policies || DEFAULT_POLICY_TEMPLATES);
            available.push({
              key: v.id, productId: p.id, variantId: v.id, unitId: '',
              name: label, category: p.category, sku: v.sku, imei: '', hsn: p.hsn || (p.category === 'Accessories' ? '8504' : '8517'),
              warranty: v.warranty || p.warranty || '',
              assignedPolicyIds: p.assignedPolicyIds || [],
              policyCount: polList.length,
              unitPrice: Number(v.sellingPrice) || 0, cost: Number(v.purchasePrice || 0),
              taxRate: Number(p.taxRate) || 0, maxQty: branchQty, serialized: false, branchId: activeBranchId,
            });
          } else if (q) {
            const totalOther = Object.values(v.qtyByBranch || {}).reduce((a, b) => a + Number(b), 0);
            blockedMatch.push({
              label,
              imei: v.sku,
              reason: totalOther > 0 ? `0 qty in this branch (${totalOther} in other branch)` : 'Out of stock',
            });
          }
        }
      });
    });
    return { available, blockedMatch };
  }, [state.products, state.branches, search, activeBranchId]);

  const addToCart = (item) => {
    if (item.serialized && cart.some((c) => c.key === item.key)) {
      toast('This IMEI unit is already added to this invoice.', 'warning');
      return;
    }
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.key === item.key);
      if (idx >= 0) {
        if (prev[idx].qty >= item.maxQty) {
          toast(`Only ${item.maxQty} available in selected branch.`, 'warning');
          return prev;
        }
        return prev.map((c, i) => (i === idx ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { ...item, qty: 1 }];
    });
    setSearch('');
    searchInputRef.current?.focus();
  };

  // Barcode scanner Enter-key quick add
  const handleSearchKeyDown = (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const q = search.trim().toLowerCase();
    if (!q) return;
    const exact = branchCatalog.available.find(
      (it) => it.imei.toLowerCase() === q || it.sku?.toLowerCase() === q
    );
    if (exact) {
      addToCart(exact);
    } else if (branchCatalog.available.length === 1) {
      addToCart(branchCatalog.available[0]);
    } else if (branchCatalog.available.length > 1) {
      toast(`${branchCatalog.available.length} units match this barcode/model — select the exact IMEI below.`, 'info');
    } else if (branchCatalog.blockedMatch.length > 0) {
      toast(`Cannot add: ${branchCatalog.blockedMatch[0].reason}`, 'error');
    } else {
      toast('Not found in your shop inventory. Use Add Stock to register this IMEI.', 'warning');
    }
  };

  const handleCameraScan = () => {
    if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
      toast('Your browser supports BarcodeDetector. Point a USB/Bluetooth barcode scanner into the box or use manual entry in this prototype.', 'info');
    } else {
      toast('Live camera scanning is not available in this browser prototype — enter IMEI manually or use a barcode scanner.', 'info');
    }
  };

  const taxPreview = useMemo(() => computeInvoiceTaxBreakdown(cart, {
    discount: Number(discount || 0),
    exchangeCredit: Number(exchangeCredit || 0),
    taxInclusive: Boolean(taxInclusive),
    interState: Boolean(interState),
    applyTax: Boolean(applyTax && state.businessProfile.taxEnabled),
  }), [cart, discount, exchangeCredit, taxInclusive, interState, applyTax, state.businessProfile.taxEnabled]);

  const resetBillForm = () => {
    setCart([]);
    setCustomerId('');
    setCustomerPhone('');
    setCustomerGstin('');
    setDiscount(0);
    setExchangeCredit(0);
    setGifts('');
    setCellioOrderId('');
    setPayments([{ mode: 'UPI', amount: '' }]);
    setActiveDraftId('');
    setIdemKey(makeIdemKey());
    setSelectedSource('walk_in');
    setBillType('Sale');
  };

  const handleSaveDraft = () => {
    if (!cart.length) return toast('Add at least one item before saving a draft.', 'warning');
    const draftId = activeDraftId || genId('DRF');
    const cust = state.customers.find((c) => c.id === customerId);
    const draft = {
      id: draftId,
      savedAt: `${nowDate()} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}`,
      customerId,
      customerName: cust?.name || 'Walk-in Customer',
      customerPhone,
      customerGstin,
      source: selectedSource,
      cellioOrderId,
      discount: Number(discount || 0),
      exchangeCredit: Number(exchangeCredit || 0),
      applyTax,
      taxInclusive,
      interState,
      gifts,
      billType,
      payments,
      cart,
      total: taxPreview.grandTotal,
    };
    updateState((prev) => {
      const rest = (prev.invoiceDrafts || []).filter((d) => d.id !== draftId);
      return { ...prev, invoiceDrafts: [draft, ...rest] };
    });
    setActiveDraftId(draftId);
    toast(`Draft ${draftId} saved locally — resume anytime from Saved Drafts.`, 'success');
  };

  const handleResumeDraft = (d) => {
    setCart(d.cart || []);
    setCustomerId(d.customerId || '');
    setCustomerPhone(d.customerPhone || '');
    setCustomerGstin(d.customerGstin || '');
    setSelectedSource(d.source || 'walk_in');
    setCellioOrderId(d.cellioOrderId || '');
    setDiscount(d.discount || 0);
    setExchangeCredit(d.exchangeCredit || 0);
    setApplyTax(Boolean(d.applyTax));
    setTaxInclusive(Boolean(d.taxInclusive));
    setInterState(Boolean(d.interState));
    setGifts(d.gifts || '');
    setBillType(d.billType || 'Sale');
    setPayments(d.payments?.length ? d.payments : [{ mode: 'UPI', amount: '' }]);
    setActiveDraftId(d.id);
    setIdemKey(makeIdemKey());
    setTab('create');
    toast(`Resumed draft ${d.id}.`, 'info');
  };

  const handleDeleteDraft = (draftId) => {
    updateState((prev) => ({
      ...prev,
      invoiceDrafts: (prev.invoiceDrafts || []).filter((d) => d.id !== draftId),
    }));
    if (activeDraftId === draftId) setActiveDraftId('');
    toast('Draft removed.', 'info');
  };

  const handleCheckout = () => {
    if (submitting || !cart.length) return;
    if (isCellioMarketplaceInvoice(selectedSource) && !cellioOrderId.trim()) {
      setShowAdvanced(true);
      return toast('Enter the Cellio Order / Reservation ID for marketplace attribution.', 'error');
    }
    const cust = state.customers.find((c) => c.id === customerId);
    const explicitSum = payments.reduce((s, p) => s + (p.amount === '' ? 0 : Number(p.amount) || 0), 0);
    let remaining = Math.max(0, taxPreview.grandTotal - explicitSum);
    const cleanedPayments = payments
      .map((p) => {
        if (p.amount === '') {
          const take = remaining;
          remaining = 0;
          return { mode: p.mode, amount: take };
        }
        return { mode: p.mode, amount: Number(p.amount) || 0 };
      })
      .filter((p) => p.amount > 0);
    const totalNonCredit = cleanedPayments.filter((p) => p.mode !== 'Credit').reduce((s, p) => s + p.amount, 0);
    if (totalNonCredit < taxPreview.grandTotal && !cust && billType === 'Sale') {
      return toast('Select a customer to record Udhari / partial payment.', 'error');
    }

    setSubmitting(true);
    const res = completeSale({
      customerId: cust?.id || '',
      customerName: cust?.name || 'Walk-in Customer',
      customerPhone: customerPhone || cust?.phone || '',
      customerGstin,
      branchId: activeBranchId,
      cart,
      discount: Number(discount || 0),
      exchangeCredit: Number(exchangeCredit || 0),
      applyTax,
      taxInclusive,
      interState,
      payments: cleanedPayments,
      type: billType,
      source: selectedSource,
      cellioOrderId: isCellioMarketplaceInvoice(selectedSource) ? cellioOrderId.trim() : '',
      gifts: gifts.trim(),
      idempotencyKey: idemKey,
    });
    setSubmitting(false);

    if (res.ok) {
      if (activeDraftId) {
        updateState((prev) => ({
          ...prev,
          invoiceDrafts: (prev.invoiceDrafts || []).filter((d) => d.id !== activeDraftId),
        }));
      }
      setPreviewMode('a4');
      setPreviewInv(res.invoice);
      resetBillForm();
    }
  };

  const handleSaveUsedAcquisition = (e) => {
    e.preventDefault();
    if (!acqForm.imei1.trim()) return toast('IMEI / Serial is mandatory for RePick acquisition.', 'error');
    if (!acqForm.ownershipDeclared) return toast('Seller ownership declaration is mandatory.', 'error');
    const landed = computeLandedCost({
      purchasePrice: acqForm.acquisitionPrice,
      gstPct: 0,
      refurbLabour: acqForm.refurbExpense,
      testingCost: acqForm.testingExpense,
      costVerified: true,
    });
    const voucherId = genId('UVCH');
    const unitId = genId('RPK');
    const newVoucher = {
      id: voucherId,
      docType: 'Used Device Purchase Voucher',
      source: 'walk_in',
      customerName: acqForm.sellerAlias,
      itemSummary: `${acqForm.brand} ${acqForm.model} (${acqForm.cosmeticGrade})`,
      total: Number(acqForm.acquisitionPrice) || 0,
      landedCost: landed.landedCost,
      grade: acqForm.cosmeticGrade,
      imei1: acqForm.imei1.trim(),
      status: 'Paid (₹0 Cellio Fee)',
      date: nowDate(),
    };

    updateState((prev) => {
      const repickProd = {
        id: genId('p-rpk'),
        brand: acqForm.brand,
        model: `${acqForm.model} (RePick ${acqForm.cosmeticGrade})`,
        category: 'Used Phone',
        condition: acqForm.cosmeticGrade,
        serialized: true,
        hsn: '8517',
        taxRate: 0,
        reorderLevel: 0,
        variants: [{
          id: genId('v-rpk'),
          label: `RePick • Battery ${acqForm.batteryHealth}%`,
          sku: `RPK-${acqForm.imei1.trim().slice(-6)}`,
          barcode: acqForm.imei1.trim().slice(-6),
          purchasePrice: landed.landedCost,
          sellingPrice: Math.round(landed.landedCost * 1.15),
          units: [{
            id: unitId,
            imei1: acqForm.imei1.trim(),
            imei2: '',
            cost: landed.landedCost,
            branchId: activeBranchId,
            status: 'Available',
            purchaseDate: nowDate(),
          }],
        }],
      };
      return {
        ...prev,
        products: [repickProd, ...prev.products],
        usedPurchaseVouchers: [newVoucher, ...(prev.usedPurchaseVouchers || [])],
      };
    });
    setAcqForm((f) => ({ ...f, imei1: '' }));
    toast(`Voucher ${voucherId} saved & RePick unit added (Landed ${formatINR(landed.landedCost)}, ₹0 fee).`, 'success');
  };

  // Real persisted registers ONLY (ZERO fake sample documents!)
  const realSalesInvoices = useMemo(() => {
    const q = invoiceSearch.trim().toLowerCase();
    return (state.invoices || [])
      .filter((inv) => inv.type !== 'Quotation' && inv.status !== 'Returned' && inv.status !== 'Reversed')
      .filter((inv) => sourceFilter === 'all' || (inv.source || 'walk_in') === sourceFilter)
      .filter((inv) => !q || `${inv.id} ${inv.customerName} ${inv.cellioOrderId || ''}`.toLowerCase().includes(q));
  }, [state.invoices, sourceFilter, invoiceSearch]);

  const autoCellioInvoices = useMemo(
    () => (state.invoices || []).filter((inv) => isCellioMarketplaceInvoice(inv.source) || inv.workflow === 'auto_cellio_marketplace'),
    [state.invoices]
  );

  const realQuotations = useMemo(() => (state.invoices || []).filter((inv) => inv.type === 'Quotation'), [state.invoices]);
  const realReturns = useMemo(() => (state.invoices || []).filter((inv) => inv.status === 'Returned' || inv.status === 'Reversed'), [state.invoices]);
  const realDrafts = state.invoiceDrafts || [];
  const realVouchers = state.usedPurchaseVouchers || [];

  const shareWhatsApp = (inv) => {
    const isMp = isCellioMarketplaceInvoice(inv.source);
    const header = isMp ? `Cellio Marketplace Order ${inv.cellioOrderId || inv.id}\nSeller Invoice: ${inv.id}` : `Invoice #${inv.id}`;
    const text = `${header}\nSeller: ${state.businessProfile.name} (${state.businessProfile.gstStatus})\nDate: ${inv.date}\nAmount: ${formatINR(inv.total)}\nStatus: ${inv.udhariAmount > 0 ? `Due ${formatINR(inv.udhariAmount)}` : 'Paid'}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const previewHtml = useMemo(() => {
    if (!previewInv) return '';
    return buildA4InvoiceHtml(previewInv, state.businessProfile);
  }, [previewInv, state.businessProfile]);

  const activeBranchName = state.branches.find((b) => b.id === activeBranchId)?.name || activeBranchId;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Sales & Billing"
        badge={<Badge tone="blue">{isCellioMarketplaceInvoice(selectedSource) ? 'Template B: Cellio Marketplace' : 'Template A: Direct Merchant'}</Badge>}
        subtitle={`Fast 30–60s IMEI counter billing on ${activeBranchName} · Supplier-of-record A4 invoices · Zero Cellio commission on walk-in sales.`}
        actions={
          <Button
            size="sm"
            variant="secondary"
            icon={FileSpreadsheet}
            onClick={() => downloadCSV('cellio-sales-invoices.csv', state.invoices || [])}
          >
            Export Register
          </Button>
        }
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'create', label: 'Create Walk-in Invoice', icon: Receipt },
          { id: 'cellio_auto', label: 'Cellio Auto-Invoices', count: autoCellioInvoices.length, icon: ShieldCheck },
          { id: 'invoices', label: 'All Invoices', count: realSalesInvoices.length, icon: FileText },
          { id: 'drafts', label: 'Saved Drafts', count: realDrafts.length, icon: Save },
          { id: 'quotations', label: 'Quotations', count: realQuotations.length, icon: FileText },
          { id: 'returns', label: 'Returns & Credit Notes', count: realReturns.length, icon: RotateCcw },
          { id: 'used_buy', label: 'Used Voucher', count: realVouchers.length, icon: Smartphone },
        ]}
      />

      {tab === 'cellio_auto' && (
        <Card
          title="Auto-Generated Cellio Marketplace Invoices (Template B)"
          subtitle="Created automatically when you accept an order in Orders or Order Alert. No manual invoice creation or duplicate IMEI entry required."
          bodyClass="p-0"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-xs min-w-[760px]">
              <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 text-left">Seller Inv # / Date</th>
                  <th className="px-4 py-2.5 text-left">Cellio Order #</th>
                  <th className="px-4 py-2.5 text-left">Customer &amp; Item</th>
                  <th className="px-4 py-2.5 text-left">Status</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular">
                {autoCellioInvoices.map((inv) => {
                  const isCancelled = inv.status === 'Returned' || inv.status === 'Reversed';
                  return (
                    <tr key={inv.id} className="hover:bg-[#EFF5FF]/40">
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#103FA3] font-mono">{inv.id}</div>
                        <div className="text-[10px] text-[#64748B]">{inv.date} {inv.time}</div>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-[#172033]">{inv.cellioOrderId || '—'}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{inv.customerName}</div>
                        <div className="text-[10px] text-[#64748B]">{inv.items?.[0]?.name || ''}</div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={isCancelled ? 'red' : 'green'}>{isCancelled ? `Credit Note ${inv.creditNoteId || ''}` : (inv.status || 'Ready to Print')}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold">{formatINR(inv.total)}</td>
                      <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                        <Button size="xs" icon={Printer} onClick={() => { setPreviewMode('a4'); setPreviewInv(inv); }}>Print A4</Button>
                        {!isCancelled && inv.cellioOrderId && (
                          <Button size="xs" variant="danger" icon={RotateCcw} onClick={() => cancelOrReturnCellioOrder(inv.cellioOrderId, 'Returned / Cancelled')}>Cancel / CN</Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {autoCellioInvoices.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">
                      No auto-generated Cellio Marketplace invoices yet. Click <strong>&ldquo;Order Alert&rdquo;</strong> in the top header and press <strong>Accept Order</strong> to test automatic invoice generation.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'create' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* LEFT: Primary IMEI / Barcode Search */}
          <div className="lg:col-span-7 space-y-3">
            <Card bodyClass="p-3.5 sm:p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-[#172033] flex items-center gap-1.5">
                  <ScanBarcode className="h-4 w-4 text-[#1458DD]" />
                  Step 1: Scan IMEI / Barcode or search model
                </label>
                <span className="text-[11px] font-semibold text-[#64748B]">Branch: {activeBranchName}</span>
              </div>
              <div className="flex gap-2">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Scan IMEI 1, IMEI 2, serial, SKU, or type phone/accessory name (press Enter to add)..."
                  className="flex-1 h-11 rounded-xl border-2 border-[#1458DD]/40 bg-white px-3.5 text-sm font-medium text-[#172033] placeholder-[#94A3B8] focus:border-[#1458DD] focus:outline-none focus:ring-2 focus:ring-[#1458DD]/20"
                />
                <Button size="sm" variant="secondary" icon={Camera} onClick={handleCameraScan} title="Barcode scanner check">
                  Scan
                </Button>
              </div>
              <div className="text-[11px] text-[#64748B]">
                Searches your shop&apos;s actual inventory ledger only (no external IMEI database lookup).
              </div>
            </Card>

            {/* Blocked / Wrong-branch / Sold IMEI warning */}
            {branchCatalog.blockedMatch.length > 0 && branchCatalog.available.length === 0 && (
              <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B] space-y-1">
                <div className="font-bold flex items-center gap-1.5"><AlertTriangle className="h-4 w-4 shrink-0" /> Cannot bill matching unit(s):</div>
                {branchCatalog.blockedMatch.slice(0, 3).map((b, i) => (
                  <div key={i}><strong>{b.label}</strong> ({b.imei}) — {b.reason}</div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {branchCatalog.available.slice(0, 12).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => addToCart(item)}
                  className="card-base p-3 text-left hover:border-[#1458DD] hover:bg-[#EFF5FF]/40 transition flex flex-col justify-between cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-bold text-[#172033]">{item.name}</div>
                    <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                      {item.imei ? (
                        <Badge tone="blue"><span className="font-mono">IMEI · {item.imei.slice(-6)}</span></Badge>
                      ) : (
                        <Badge tone="slate">Qty: {item.maxQty}</Badge>
                      )}
                      {item.taxRate > 0 && <Badge tone="slate">{item.taxRate}% GST</Badge>}
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-sm font-extrabold text-[#103FA3] tabular">{formatINR(item.unitPrice)}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1458DD]"><Plus className="h-3.5 w-3.5" /> Add</span>
                  </div>
                </button>
              ))}
              {branchCatalog.available.length === 0 && (
                <div className="sm:col-span-2">
                  <EmptyState
                    title={search ? 'IMEI / product not available in this branch' : 'No available stock in selected branch'}
                    description="Verify the IMEI or add this device into your inventory before billing."
                    action={
                      <Button size="sm" icon={Plus} onClick={() => navigate('inventory', { openAdd: true })}>
                        Add Stock to Inventory
                      </Button>
                    }
                  />
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Fast Counter Bill */}
          <div className="lg:col-span-5">
            <Card
              title={activeDraftId ? `Draft ${activeDraftId}` : 'Current Bill'}
              action={
                <select
                  className="rounded-md border border-[#E2E8F0] px-2 py-1 text-xs font-semibold bg-white"
                  value={billType}
                  onChange={(e) => setBillType(e.target.value)}
                >
                  <option value="Sale">Sales Invoice</option>
                  <option value="Quotation">Quotation</option>
                </select>
              }
            >
              <div className="space-y-3">
                {/* Step 2: Select Customer */}
                <div>
                  <label className="label-base">Step 2: Customer</label>
                  <select className="input-base" value={customerId} onChange={(e) => handleSelectCustomer(e.target.value)}>
                    <option value="">Walk-in Customer (₹0 Cellio fee)</option>
                    {state.customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone}){c.udhari > 0 ? ` — Due ${formatINR(c.udhari)}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Items */}
                <div className="divide-y divide-slate-100 rounded-xl border border-[#E2E8F0] max-h-52 overflow-y-auto">
                  {cart.length === 0 ? (
                    <div className="py-6 text-center text-xs text-[#94A3B8]">Scan IMEI or tap an item to add.</div>
                  ) : (
                    cart.map((c) => (
                      <div key={c.key} className="p-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-[#172033] truncate">{c.name}</div>
                          {c.imei && <div className="font-mono text-[10px] text-[#64748B]">IMEI: {c.imei}</div>}
                          {c.warranty && <div className="text-[10px] text-[#16865B] truncate">✓ {c.warranty} ({c.policyCount || 1} policies)</div>}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {!c.serialized && (
                            <input
                              type="number"
                              min="1"
                              max={c.maxQty}
                              value={c.qty}
                              onChange={(e) => setCart((p) => p.map((x) => (x.key === c.key ? { ...x, qty: Math.min(c.maxQty, Math.max(1, Number(e.target.value) || 1)) } : x)))}
                              className="w-11 rounded border border-[#E2E8F0] px-1 py-0.5 text-center text-xs tabular"
                            />
                          )}
                          <input
                            type="number"
                            min="0"
                            value={c.unitPrice}
                            onChange={(e) => setCart((p) => p.map((x) => (x.key === c.key ? { ...x, unitPrice: Math.max(0, Number(e.target.value) || 0) } : x)))}
                            className="w-20 rounded border border-[#E2E8F0] px-1.5 py-0.5 text-right text-xs font-bold tabular"
                            title="Confirm or adjust unit price"
                          />
                          <button type="button" onClick={() => setCart((p) => p.filter((x) => x.key !== c.key))} className="text-[#C93636] hover:bg-[#FEF2F2] p-1 rounded">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Step 3: Payment Mode */}
                <div className="space-y-2 rounded-xl bg-slate-50 p-3 border border-[#E2E8F0]">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#172033]">
                    <span className="inline-flex items-center gap-1.5"><CreditCard className="h-3.5 w-3.5 text-[#1458DD]" /> Step 3: Payment</span>
                    <button type="button" className="text-[11px] font-bold text-[#1458DD]" onClick={() => setPayments((p) => [...p, { mode: 'Cash', amount: '' }])}>+ Split</button>
                  </div>
                  {payments.map((pm, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <select
                        className="input-base w-36 py-1.5 text-xs"
                        value={pm.mode}
                        onChange={(e) => setPayments((p) => p.map((x, i) => (i === idx ? { ...x, mode: e.target.value } : x)))}
                      >
                        {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
                      </select>
                      <input
                        className="input-base py-1.5 text-xs tabular flex-1"
                        type="number"
                        placeholder={`Remaining (${taxPreview.grandTotal})`}
                        value={pm.amount}
                        onChange={(e) => setPayments((p) => p.map((x, i) => (i === idx ? { ...x, amount: e.target.value } : x)))}
                      />
                      {payments.length > 1 && (
                        <button type="button" onClick={() => setPayments((p) => p.filter((_, i) => i !== idx))} className="text-[#C93636]">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Collapsible Advanced Options (kept collapsed for 30–60s speed!) */}
                <div className="rounded-xl border border-[#E2E8F0] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowAdvanced((v) => !v)}
                    className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold text-[#475569] bg-white hover:bg-slate-50"
                  >
                    <span>More options (Source, Discount, Exchange, GST, Gifts)</span>
                    {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                  {showAdvanced && (
                    <div className="p-3 bg-[#F8FAFD] border-t border-[#E2E8F0] space-y-3 text-xs">
                      <div>
                        <div className="label-base mb-1">Walk-in / Direct Source (Always ₹0 Cellio Commission · Template A)</div>
                        <div className="flex flex-wrap gap-1.5">
                          {TRANSACTION_SOURCES.filter((s) => !isCellioMarketplaceInvoice(s.id)).map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => setSelectedSource(s.id)}
                              className={`px-2.5 py-1 rounded-full border font-bold text-[11px] cursor-pointer transition ${
                                selectedSource === s.id
                                  ? 'bg-[#16865B] text-white border-[#16865B]'
                                  : 'bg-white border-[#E2E8F0] text-[#475569]'
                              }`}
                            >
                              {s.label} • ₹0
                            </button>
                          ))}
                        </div>
                        <div className="mt-1.5 text-[10px] text-[#103FA3] bg-[#EFF5FF] rounded-lg px-2.5 py-1.5">
                          <strong>Cellio Marketplace orders</strong> auto-generate Template B invoices when accepted in <strong>Orders</strong> — no manual entry here!
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div><label className="label-base">Discount (₹)</label><input className="input-base tabular" type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} /></div>
                        <div><label className="label-base">Exchange Credit (₹)</label><input className="input-base tabular" type="number" min="0" value={exchangeCredit} onChange={(e) => setExchangeCredit(e.target.value)} /></div>
                        <div><label className="label-base">Customer Phone</label><input className="input-base" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Optional" /></div>
                        <div><label className="label-base">Customer GSTIN</label><input className="input-base font-mono" value={customerGstin} onChange={(e) => setCustomerGstin(e.target.value)} placeholder="Optional B2B" /></div>
                      </div>
                      <div>
                        <label className="label-base">Included Gifts / Bundle</label>
                        <input className="input-base" value={gifts} onChange={(e) => setGifts(e.target.value)} placeholder="e.g. Back cover, 9H glass" />
                      </div>
                      <div className="flex flex-wrap gap-3 pt-1">
                        <label className="flex items-center gap-1.5 font-medium"><input type="checkbox" checked={applyTax} onChange={(e) => setApplyTax(e.target.checked)} /> Apply GST</label>
                        {applyTax && (
                          <>
                            <label className="flex items-center gap-1.5 font-medium"><input type="checkbox" checked={taxInclusive} onChange={(e) => setTaxInclusive(e.target.checked)} /> Tax-inclusive price</label>
                            <label className="flex items-center gap-1.5 font-medium"><input type="checkbox" checked={interState} onChange={(e) => setInterState(e.target.checked)} /> Inter-state (IGST)</label>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Totals */}
                <div className="space-y-1 border-t border-[#E2E8F0] pt-3 text-xs">
                  <div className="flex justify-between text-[#64748B]"><span>Subtotal</span><span className="tabular">{formatINR(taxPreview.subtotal)}</span></div>
                  {taxPreview.discount > 0 && <div className="flex justify-between text-[#16865B]"><span>Discount</span><span className="tabular">-{formatINR(taxPreview.discount)}</span></div>}
                  {taxPreview.totalTax > 0 && (
                    <div className="flex justify-between text-[#64748B]">
                      <span>{interState ? 'IGST' : 'CGST + SGST'}{taxInclusive ? ' (incl.)' : ''}</span>
                      <span className="tabular">{formatINR(taxPreview.totalTax)}</span>
                    </div>
                  )}
                  {taxPreview.exchangeCredit > 0 && <div className="flex justify-between text-[#16865B]"><span>Exchange Credit</span><span className="tabular">-{formatINR(taxPreview.exchangeCredit)}</span></div>}
                  {taxPreview.roundOff !== 0 && <div className="flex justify-between text-[#64748B]"><span>Round Off</span><span className="tabular">{formatINR(taxPreview.roundOff)}</span></div>}
                  <div className="flex justify-between text-base font-extrabold text-[#172033] pt-1">
                    <span>Grand Total</span>
                    <span className="tabular text-[#103FA3]">{formatINR(taxPreview.grandTotal)}</span>
                  </div>
                  <div className="text-[10px] text-[#64748B] flex items-center justify-between pt-0.5">
                    <span>Source: <strong>{selectedSource}</strong> ({isCommissionEligibleSource(selectedSource) ? 'Fee applies' : '₹0 fee'})</span>
                    <span>{isCellioMarketplaceInvoice(selectedSource) ? 'Template B (A4)' : 'Template A (A4)'}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button variant="secondary" size="md" icon={Save} disabled={!cart.length} onClick={handleSaveDraft}>
                    Save Draft
                  </Button>
                  <Button
                    className="flex-1"
                    size="md"
                    icon={CheckCircle2}
                    disabled={!can('pos', 'create') || !cart.length || submitting}
                    onClick={handleCheckout}
                  >
                    {billType === 'Quotation' ? 'Save Quotation' : `Generate Invoice · ${formatINR(taxPreview.grandTotal)}`}
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'invoices' && (
        <Card
          title="All Sales Invoices"
          subtitle="Real persisted invoices only — click A4 Print/PDF to view Template A or Template B."
          action={
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={invoiceSearch}
                onChange={(e) => setInvoiceSearch(e.target.value)}
                placeholder="Search ID, customer, order..."
                className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs bg-white"
              />
              <select className="h-9 px-2.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold bg-white" value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
                <option value="all">All Sources</option>
                {TRANSACTION_SOURCES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </div>
          }
          bodyClass="p-0"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-xs min-w-[760px]">
              <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 text-left">Invoice # / Date</th>
                  <th className="px-4 py-2.5 text-left">Source &amp; Template</th>
                  <th className="px-4 py-2.5 text-left">Customer</th>
                  <th className="px-4 py-2.5 text-right">Total</th>
                  <th className="px-4 py-2.5 text-right">Due</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular">
                {realSalesInvoices.map((inv) => {
                  const isMp = isCellioMarketplaceInvoice(inv.source);
                  return (
                    <tr key={inv.id} className="hover:bg-[#EFF5FF]/40">
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#103FA3]">{inv.id}</div>
                        <div className="text-[10px] text-[#64748B]">{inv.date} {inv.time}</div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={isMp ? 'amber' : 'green'}>{inv.source || 'walk_in'}</Badge>
                        <div className="text-[10px] text-[#64748B] mt-0.5">{isMp ? `Template B · ${inv.cellioOrderId || 'Order'}` : 'Template A · Direct'}</div>
                      </td>
                      <td className="px-4 py-3">{inv.customerName}</td>
                      <td className="px-4 py-3 text-right font-extrabold">{formatINR(inv.total)}</td>
                      <td className="px-4 py-3 text-right text-[#B7791F] font-semibold">{inv.udhariAmount > 0 ? formatINR(inv.udhariAmount) : '—'}</td>
                      <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                        <Button size="xs" variant="soft" icon={Printer} onClick={() => { setPreviewMode('a4'); setPreviewInv(inv); }}>A4 / PDF</Button>
                        <Button size="xs" variant="ghost" icon={Share2} onClick={() => shareWhatsApp(inv)}>WhatsApp</Button>
                        {can('pos', 'cancel') && (
                          <Button size="xs" variant="danger" icon={RotateCcw} onClick={() => reverseInvoice(inv.id, 'Sales return at counter')}>Return</Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {realSalesInvoices.length === 0 && (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-[#94A3B8]">No completed invoices yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'drafts' && (
        <Card title="Saved Draft Bills" subtitle="Stored locally in your browser — resume to finish checkout in seconds." bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 text-left">Draft ID</th>
                  <th className="px-4 py-2.5 text-left">Customer</th>
                  <th className="px-4 py-2.5 text-left">Items</th>
                  <th className="px-4 py-2.5 text-right">Est. Total</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular">
                {realDrafts.map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-3"><div className="font-bold text-[#103FA3]">{d.id}</div><div className="text-[10px] text-[#64748B]">{d.savedAt}</div></td>
                    <td className="px-4 py-3">{d.customerName}</td>
                    <td className="px-4 py-3">{d.cart?.length || 0} item(s)</td>
                    <td className="px-4 py-3 text-right font-bold">{formatINR(d.total || 0)}</td>
                    <td className="px-4 py-3 text-right space-x-1">
                      <Button size="xs" icon={Play} onClick={() => handleResumeDraft(d)}>Resume</Button>
                      <Button size="xs" variant="danger" icon={Trash2} onClick={() => handleDeleteDraft(d.id)}>Delete</Button>
                    </td>
                  </tr>
                ))}
                {realDrafts.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-[#94A3B8]">No saved drafts yet. Use &ldquo;Save Draft&rdquo; on Create Invoice.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'quotations' && (
        <Card title="Quotations" subtitle="Saved customer quotations (never deduct stock until converted to Sales Invoice)." bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 text-left">Quote #</th>
                  <th className="px-4 py-2.5 text-left">Customer</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular">
                {realQuotations.map((inv) => (
                  <tr key={inv.id}>
                    <td className="px-4 py-3"><div className="font-bold text-[#103FA3]">{inv.id}</div><div className="text-[10px] text-[#64748B]">{inv.date}</div></td>
                    <td className="px-4 py-3">{inv.customerName}</td>
                    <td className="px-4 py-3 text-right font-bold">{formatINR(inv.total)}</td>
                    <td className="px-4 py-3 text-right space-x-1">
                      <Button size="xs" variant="soft" icon={Printer} onClick={() => { setPreviewMode('a4'); setPreviewInv(inv); }}>A4 / PDF</Button>
                      <Button size="xs" variant="ghost" icon={Share2} onClick={() => shareWhatsApp(inv)}>WhatsApp</Button>
                    </td>
                  </tr>
                ))}
                {realQuotations.length === 0 && (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-[#94A3B8]">No quotations yet. Change &ldquo;Sales Invoice&rdquo; dropdown to &ldquo;Quotation&rdquo; on Create Invoice.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'returns' && (
        <Card title="Sales Returns & Credit Notes" subtitle="Processed returns automatically restore stock and issue credit note IDs." bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 text-left">Invoice / Credit Note</th>
                  <th className="px-4 py-2.5 text-left">Customer</th>
                  <th className="px-4 py-2.5 text-left">Reason</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular">
                {realReturns.map((inv) => (
                  <tr key={inv.id}>
                    <td className="px-4 py-3"><div className="font-bold text-[#C93636]">{inv.creditNoteId || inv.id}</div><div className="text-[10px] text-[#64748B]">Ref: {inv.id} · {inv.date}</div></td>
                    <td className="px-4 py-3">{inv.customerName}</td>
                    <td className="px-4 py-3">{inv.returnReason || 'Sales return'}</td>
                    <td className="px-4 py-3 text-right font-bold">{formatINR(inv.total)}</td>
                    <td className="px-4 py-3 text-right">
                      <Button size="xs" variant="soft" icon={Printer} onClick={() => { setPreviewMode('a4'); setPreviewInv(inv); }}>A4 Credit Note</Button>
                    </td>
                  </tr>
                ))}
                {realReturns.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-[#94A3B8]">No returns or credit notes recorded yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'used_buy' && (
        <div className="space-y-4">
          <Card title="Walk-in Used Device Acquisition → RePick Inventory" subtitle="Direct offline acquisition carries ₹0 Cellio commission and automatically computes IMEI landed cost.">
            <form onSubmit={handleSaveUsedAcquisition} className="space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <label className="space-y-1"><span className="label-base">Seller Alias (Privacy Safe)</span><input className="input-base" value={acqForm.sellerAlias} onChange={(e) => setAcqForm({ ...acqForm, sellerAlias: e.target.value })} /></label>
                <label className="space-y-1"><span className="label-base">Brand</span><input className="input-base" value={acqForm.brand} onChange={(e) => setAcqForm({ ...acqForm, brand: e.target.value })} /></label>
                <label className="space-y-1"><span className="label-base">Model</span><input className="input-base" value={acqForm.model} onChange={(e) => setAcqForm({ ...acqForm, model: e.target.value })} /></label>
                <label className="space-y-1"><span className="label-base">IMEI / Serial *</span><input className="input-base font-mono" required placeholder="Enter actual IMEI" value={acqForm.imei1} onChange={(e) => setAcqForm({ ...acqForm, imei1: e.target.value })} /></label>
                <label className="space-y-1"><span className="label-base">Acquisition Price (₹)</span><input type="number" className="input-base tabular" value={acqForm.acquisitionPrice} onChange={(e) => setAcqForm({ ...acqForm, acquisitionPrice: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="label-base">Refurb / Parts Cost (₹)</span><input type="number" className="input-base tabular" value={acqForm.refurbExpense} onChange={(e) => setAcqForm({ ...acqForm, refurbExpense: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="label-base">Battery Health (%)</span><input type="number" min="40" max="100" className="input-base tabular" value={acqForm.batteryHealth} onChange={(e) => setAcqForm({ ...acqForm, batteryHealth: Number(e.target.value) })} /></label>
                <label className="space-y-1">
                  <span className="label-base">Cosmetic Grade</span>
                  <select className="input-base" value={acqForm.cosmeticGrade} onChange={(e) => setAcqForm({ ...acqForm, cosmeticGrade: e.target.value })}>
                    <option>Pristine</option><option>Excellent</option><option>Everyday</option>
                  </select>
                </label>
              </div>
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" checked={acqForm.ownershipDeclared} onChange={(e) => setAcqForm({ ...acqForm, ownershipDeclared: e.target.checked })} />
                Seller signed ownership declaration (required — ID stored privately)
              </label>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0]">
                <div className="font-bold text-[#16865B]">
                  Est. RePick Landed Cost: {canViewFinancials ? formatINR(acqForm.acquisitionPrice + acqForm.refurbExpense + acqForm.testingExpense) : 'Hidden for role'} · Cellio Fee: ₹0
                </div>
                <Button type="submit" size="sm" icon={Plus}>Create Voucher &amp; Add RePick Unit</Button>
              </div>
            </form>
          </Card>

          {realVouchers.length > 0 && (
            <Card title="Recorded Purchase Vouchers" bodyClass="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                    <tr>
                      <th className="px-4 py-2.5 text-left">Voucher #</th>
                      <th className="px-4 py-2.5 text-left">Device / IMEI</th>
                      <th className="px-4 py-2.5 text-left">Seller</th>
                      <th className="px-4 py-2.5 text-right">Paid</th>
                      <th className="px-4 py-2.5 text-left">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular">
                    {realVouchers.map((v) => (
                      <tr key={v.id}>
                        <td className="px-4 py-3 font-bold text-[#103FA3]">{v.id}<div className="text-[10px] font-normal text-[#64748B]">{v.date}</div></td>
                        <td className="px-4 py-3"><div className="font-semibold">{v.itemSummary}</div><div className="font-mono text-[10px] text-[#64748B]">{v.imei1}</div></td>
                        <td className="px-4 py-3">{v.customerName}</td>
                        <td className="px-4 py-3 text-right font-bold">{formatINR(v.total)}</td>
                        <td className="px-4 py-3"><StatusPill status={v.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Professional A4 Invoice Preview & Print Modal (Template A vs Template B) */}
      <Modal
        open={Boolean(previewInv)}
        onClose={() => setPreviewInv(null)}
        title={previewInv ? `${isCellioMarketplaceInvoice(previewInv.source) ? 'Template B — Cellio Marketplace' : 'Template A — Direct Merchant'} · ${previewInv.id}` : ''}
        size="xl"
      >
        {previewInv && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPreviewMode('a4')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${previewMode === 'a4' ? 'bg-[#1458DD] text-white border-[#1458DD]' : 'bg-white text-[#475569] border-[#E2E8F0]'}`}
                >
                  A4 Print / PDF (210 × 297 mm)
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('thermal')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${previewMode === 'thermal' ? 'bg-[#15243B] text-white border-[#15243B]' : 'bg-white text-[#475569] border-[#E2E8F0]'}`}
                >
                  Thermal 80mm
                </button>
                {previewInv.policySnapshot && (
                  <button
                    type="button"
                    onClick={() => setPreviewMode('policy')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${previewMode === 'policy' ? 'bg-[#16865B] text-white border-[#16865B]' : 'bg-white text-[#16865B] border-[#A7F3D0]'}`}
                  >
                    Digital Policy Sheet
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="xs" variant="secondary" icon={Share2} onClick={() => shareWhatsApp(previewInv)}>WhatsApp</Button>
                <Button size="xs" icon={Download} onClick={() => {
                  const ok = openA4InvoicePrintWindow(previewInv, state.businessProfile, { autoPrint: true });
                  if (!ok) toast('Pop-up blocked — allow pop-ups to print or save as A4 PDF.', 'warning');
                }}>
                  Download PDF / Print A4
                </Button>
              </div>
            </div>

            {previewMode === 'a4' ? (
              <iframe
                title={`A4 Invoice ${previewInv.id}`}
                srcDoc={previewHtml}
                className="w-full h-[65vh] min-h-[460px] rounded-xl border border-[#CBD5E1] bg-white"
              />
            ) : previewMode === 'policy' ? (
              <iframe
                title={`Policy Snapshot ${previewInv.policySnapshot?.refCode}`}
                srcDoc={buildDigitalPolicyDocHtml(previewInv.policySnapshot, state.businessProfile)}
                className="w-full h-[65vh] min-h-[460px] rounded-xl border border-[#A7F3D0] bg-white"
              />
            ) : (
              <div className="mx-auto w-[300px] border border-dashed border-[#94A3B8] rounded-lg p-3 bg-white font-mono text-[11px] space-y-2 text-[#172033]">
                <div className="text-center border-b border-dashed border-[#CBD5E1] pb-2">
                  <div className="font-bold text-xs">{state.businessProfile.name}</div>
                  <div>{state.businessProfile.phone}</div>
                  <div>{previewInv.id} · {previewInv.date}</div>
                </div>
                {previewInv.items.map((it, i) => (
                  <div key={i} className="flex justify-between gap-2">
                    <span className="truncate">{it.name} x{it.qty}</span>
                    <span>{formatINR(it.unitPrice * it.qty)}</span>
                  </div>
                ))}
                <div className="border-t border-dashed border-[#CBD5E1] pt-2 flex justify-between font-bold">
                  <span>TOTAL</span><span>{formatINR(previewInv.total)}</span>
                </div>
                <div className="text-center text-[10px] text-[#64748B] pt-1">
                  {isCellioMarketplaceInvoice(previewInv.source) ? `Cellio Order: ${previewInv.cellioOrderId || previewInv.id}` : 'Generated using Cellio Business'}
                </div>
              </div>
            )}

            <div className="rounded-lg bg-[#EFF5FF] border border-[#DCE8FF] px-3 py-2 text-[11px] text-[#103FA3] flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Purchase cost, gross profit, and Cellio commission are strictly excluded from printed &amp; PDF customer invoices.</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
