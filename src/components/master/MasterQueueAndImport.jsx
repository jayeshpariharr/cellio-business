import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldAlert, Upload, Download, CheckCircle2, AlertTriangle, FileSpreadsheet,
  Search, ChevronLeft, ChevronRight, Plus, Clock,
} from 'lucide-react';
import { Card, Button, Badge, SearchInput } from '../UI';
import {
  loadResearchQueue,
  loadAccessoryFitmentQueue,
  CATALOG_REQUEST_STAGES,
} from '../../utils/masterCatalog';
import {
  parseCsvText,
  parseXlsxFile,
  validateImportBatch,
  buildErrorCsv,
} from '../../utils/tabularImport';

const PAGE_SIZE = 25;

export function VerificationQueueTab({ requests = [], onOpenRequest, onAdvanceRequest }) {
  const [sub, setSub] = useState('requests'); // requests | spare_rq | acc_ar
  const [rqData, setRqData] = useState(null);
  const [arData, setArData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [brandFilter, setBrandFilter] = useState('All');
  const [catFilter, setCatFilter] = useState('All');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
    if (sub === 'spare_rq' && !rqData) {
      setLoading(true);
      setErr('');
      loadResearchQueue()
        .then((d) => setRqData(d))
        .catch((e) => setErr(e.message))
        .finally(() => setLoading(false));
    }
    if (sub === 'acc_ar' && !arData) {
      setLoading(true);
      setErr('');
      loadAccessoryFitmentQueue()
        .then((d) => setArData(d))
        .catch((e) => setErr(e.message))
        .finally(() => setLoading(false));
    }
  }, [sub, rqData, arData]);

  const activeItems = sub === 'spare_rq' ? (rqData?.items || []) : sub === 'acc_ar' ? (arData?.items || []) : [];

  const brands = useMemo(() => ['All', ...Array.from(new Set(activeItems.map((x) => x.brand).filter(Boolean))).sort()], [activeItems]);
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(activeItems.map((x) => x.category || x.accessoryType).filter(Boolean))).sort()],
    [activeItems]
  );

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return activeItems.filter((item) => {
      if (brandFilter !== 'All' && item.brand !== brandFilter) return false;
      if (catFilter !== 'All' && (item.category || item.accessoryType) !== catFilter) return false;
      if (!term) return true;
      return `${item.id} ${item.deviceId} ${item.brand} ${item.model} ${item.partType || item.accessoryType || ''} ${item.category || ''}`
        .toLowerCase()
        .includes(term);
    });
  }, [activeItems, q, brandFilter, catFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const slice = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#F6DF98] bg-[#FFF3D1] px-4 py-3 text-xs text-[#8A5A00] flex items-start gap-2">
        <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
        <div>
          <strong>Internal Research Only — Do Not Publish:</strong> Records in the Research Queue (4,756 spare-part targets) and Model Fitment Queue (825 accessory targets) are checklist placeholders. They are never converted to confirmed stock or publicly listed automatically.
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSub('requests')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${sub === 'requests' ? 'bg-[#1458DD] text-white border-[#1458DD]' : 'bg-white border-[#E2E8F0] text-[#475569]'}`}
          >
            Merchant Requests ({requests.length})
          </button>
          <button
            type="button"
            onClick={() => setSub('spare_rq')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${sub === 'spare_rq' ? 'bg-[#1458DD] text-white border-[#1458DD]' : 'bg-white border-[#E2E8F0] text-[#475569]'}`}
          >
            Spare Research Queue (4,756)
          </button>
          <button
            type="button"
            onClick={() => setSub('acc_ar')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${sub === 'acc_ar' ? 'bg-[#1458DD] text-white border-[#1458DD]' : 'bg-white border-[#E2E8F0] text-[#475569]'}`}
          >
            Accessory Fitment Queue (825)
          </button>
        </div>
        <Button size="sm" icon={Plus} onClick={onOpenRequest}>Request Missing Product</Button>
      </div>

      {sub === 'requests' && (
        <Card title="Catalogue Expansion & Verification Tickets" subtitle="Workflow: Requested → Researching → Evidence Added → Under Review → Verified / Rejected → Published">
          {requests.length === 0 ? (
            <p className="text-xs text-[#64748B]">No catalogue requests submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {requests.map((r) => (
                <div key={r.id} className="rounded-xl border border-[#E2E8F0] p-3.5 text-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-[#103FA3]">{r.id}</span> · <strong>{r.type}</strong>
                      {r.targetId && <Badge tone="slate" className="ml-2">{r.targetId}</Badge>}
                    </div>
                    <Badge tone={r.stage === 'Verified' || r.stage === 'Published' ? 'green' : r.stage === 'Rejected' ? 'red' : 'amber'}>{r.stage}</Badge>
                  </div>
                  <div className="text-[#172033] font-semibold">{[r.brand, r.model, r.partName].filter(Boolean).join(' · ')}</div>
                  <p className="text-[#475569]">{r.notes}</p>
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                    <span className="text-[11px] text-[#64748B] flex items-center gap-1"><Clock className="h-3 w-3" /> {r.date} · {r.requestedBy}</span>
                    <div className="ml-auto flex items-center gap-1.5">
                      <span className="text-[10px] text-[#64748B]">Admin Demo Stage:</span>
                      <select
                        className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFD] px-2 py-1 text-[11px] font-semibold"
                        value={r.stage}
                        onChange={(e) => onAdvanceRequest(r.id, e.target.value)}
                      >
                        {CATALOG_REQUEST_STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {(sub === 'spare_rq' || sub === 'acc_ar') && (
        <Card
          title={sub === 'spare_rq' ? 'Spare Parts Research Queue (RQ-00001..RQ-04756)' : 'Accessory Model Fitment Queue (AR-0001..AR-0825)'}
          subtitle="Lazy-loaded on demand from reconciled workbook JSON so the main app stays fast."
          bodyClass="p-0"
        >
          <div className="p-3.5 border-b border-[#E2E8F0] flex flex-col sm:flex-row gap-2">
            <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Filter by ID, brand, model, or component..." className="flex-1" />
            <select className="input-base sm:w-44" value={brandFilter} onChange={(e) => { setBrandFilter(e.target.value); setPage(1); }}>
              {brands.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
            <select className="input-base sm:w-48" value={catFilter} onChange={(e) => { setCatFilter(e.target.value); setPage(1); }}>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          {loading ? (
            <div className="p-8 text-center text-xs text-[#64748B]">Loading workbook research queue...</div>
          ) : err ? (
            <div className="p-6 text-center text-xs text-[#C93636]">{err}</div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold">Research ID</th>
                      <th className="px-3 py-2 text-left font-semibold">Device</th>
                      <th className="px-3 py-2 text-left font-semibold">{sub === 'spare_rq' ? 'Part Type / Category' : 'Accessory Type'}</th>
                      <th className="px-3 py-2 text-left font-semibold">Verification Note / Specs</th>
                      <th className="px-3 py-2 text-left font-semibold">Publication</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {slice.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-mono font-semibold text-[#475569]">{item.id}</td>
                        <td className="px-3 py-2">
                          <div className="font-bold text-[#172033]">{item.brand} {item.model}</div>
                          <div className="text-[10px] font-mono text-[#64748B]">{item.deviceId}</div>
                        </td>
                        <td className="px-3 py-2">
                          <div className="font-semibold text-[#172033]">{sub === 'spare_rq' ? item.partType : item.accessoryType}</div>
                          {item.category && <div className="text-[10px] text-[#64748B]">{item.category}</div>}
                        </td>
                        <td className="px-3 py-2 text-[#475569] max-w-xs">{sub === 'spare_rq' ? `${item.requiredSpecs || ''}${item.caveat ? ` · ${item.caveat}` : ''}` : item.verificationRequirement}</td>
                        <td className="px-3 py-2"><Badge tone="slate">{item.publish || item.publication || 'Do not publish'}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 border-t border-[#E2E8F0] text-xs text-[#64748B]">
                <span>Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of <strong>{filtered.length.toLocaleString('en-IN')}</strong> rows</span>
                <div className="flex items-center gap-1.5">
                  <Button size="xs" variant="secondary" icon={ChevronLeft} disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
                  <span className="px-2 font-bold text-[#172033]">Page {page} / {totalPages}</span>
                  <Button size="xs" variant="secondary" icon={ChevronRight} disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
                </div>
              </div>
            </>
          )}
        </Card>
      )}
    </div>
  );
}

export function ImportCentreTab({ existingIds = new Set(), importHistory = [], onRecordImport, toast }) {
  const [parsedBook, setParsedBook] = useState(null); // { fileName, sheetNames, sheets }
  const [selectedSheet, setSelectedSheet] = useState('');
  const [mapping, setMapping] = useState({ id: '', name: '', brand: '', sku: '', category: '', mpn: '', compatible: '' });
  const [validation, setValidation] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const autoMap = (headers) => {
    const find = (re) => headers.find((h) => re.test(h)) || '';
    return {
      id: find(/^(part id|accessory id|listing id|device id|type id|research id|request id|id)$/i) || headers[0] || '',
      name: find(/(part name|product name|accessory type|part type|model)$/i) || headers[1] || '',
      brand: find(/brand/i),
      sku: find(/(supplier sku|manufacturer sku|sku)/i),
      category: find(/category/i),
      mpn: find(/(mpn|marking)/i),
      compatible: find(/(models named|compatible|compatibility)/i),
    };
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setErrorMsg('');
    setValidation(null);
    try {
      if (/\.csv$/i.test(file.name)) {
        const text = await file.text();
        const csv = parseCsvText(text);
        const book = { fileName: file.name, sheetNames: ['CSV'], sheets: { CSV: csv } };
        setParsedBook(book);
        setSelectedSheet('CSV');
        setMapping(autoMap(csv.headers));
      } else if (/\.xlsx$/i.test(file.name)) {
        const book = await parseXlsxFile(file);
        setParsedBook(book);
        const first = book.sheetNames[0] || '';
        setSelectedSheet(first);
        if (first) setMapping(autoMap(book.sheets[first].headers));
      } else {
        throw new Error('Please upload an .xlsx or .csv file.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Could not parse uploaded file.');
    } finally {
      setBusy(false);
    }
  };

  const activeSheet = parsedBook?.sheets?.[selectedSheet];

  const runValidation = () => {
    if (!activeSheet) return;
    const res = validateImportBatch(activeSheet.records, mapping, existingIds);
    setValidation(res);
  };

  const commitImport = () => {
    if (!validation || !parsedBook) return;
    const inserted = validation.valid.filter((v) => v.action === 'insert').length;
    const updated = validation.valid.filter((v) => v.action === 'update').length;
    onRecordImport({
      fileName: parsedBook.fileName,
      sheet: selectedSheet,
      inserted,
      updated,
      duplicates: validation.duplicates.length,
      errors: validation.errors.length,
      summary: `Idempotent client-side import preview (${inserted} new, ${updated} updates, ${validation.duplicates.length} dup skipped, ${validation.errors.length} invalid). Leading zeros preserved.`,
    });
    toast(`Recorded import summary: ${inserted} new, ${updated} updated, ${validation.duplicates.length} duplicates skipped.`, 'success');
  };

  const downloadErrors = () => {
    if (!validation?.errors?.length) return;
    const blob = new Blob([buildErrorCsv(validation.errors)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `import-errors-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <Card
        title="Reusable XLSX & CSV Import Centre"
        subtitle="Parses .xlsx and .csv directly in your browser using zero external uploads. Preserves IDs, SKUs, MPNs & leading zeros (e.g. 0312386728) as exact strings."
      >
        <div className="space-y-4 text-xs">
          <label className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFD] hover:border-[#1458DD] p-5 cursor-pointer transition">
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="h-8 w-8 text-[#1458DD]" />
              <div>
                <div className="font-bold text-[#172033]">Upload Supplier Catalogue (.xlsx or .csv)</div>
                <div className="text-[11px] text-[#64748B]">Select worksheet, map columns, validate duplicates &amp; download error report before committing.</div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#1458DD] px-3.5 py-2 text-xs font-bold text-white shrink-0">
              <Upload className="h-3.5 w-3.5" /> {busy ? 'Parsing...' : 'Choose File'}
            </span>
            <input type="file" accept=".xlsx,.csv" onChange={handleFile} className="hidden" />
          </label>

          {errorMsg && (
            <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-[#C93636] flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" /> {errorMsg}
            </div>
          )}

          {parsedBook && (
            <div className="space-y-4 pt-2 border-t border-[#E2E8F0]">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="label-base">Loaded File</label>
                  <div className="input-base bg-slate-50 font-semibold">{parsedBook.fileName}</div>
                </div>
                <div>
                  <label className="label-base">Worksheet Selector</label>
                  <select
                    className="input-base"
                    value={selectedSheet}
                    onChange={(e) => {
                      setSelectedSheet(e.target.value);
                      setMapping(autoMap(parsedBook.sheets[e.target.value]?.headers || []));
                      setValidation(null);
                    }}
                  >
                    {parsedBook.sheetNames.map((sn) => (
                      <option key={sn} value={sn}>{sn} ({parsedBook.sheets[sn].records.length} rows)</option>
                    ))}
                  </select>
                </div>
              </div>

              {activeSheet && activeSheet.headers.length > 0 && (
                <div>
                  <div className="font-bold text-[#172033] mb-2">Column Mapping</div>
                  <div className="grid sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                    {Object.entries({
                      id: 'Unique ID',
                      name: 'Product / Part Name *',
                      brand: 'Brand',
                      sku: 'Supplier / Mfg SKU',
                      category: 'Category',
                      mpn: 'MPN / Markings',
                      compatible: 'Compatible Models',
                    }).map(([field, label]) => (
                      <div key={field}>
                        <label className="label-base">{label}</label>
                        <select className="input-base" value={mapping[field]} onChange={(e) => setMapping({ ...mapping, [field]: e.target.value })}>
                          <option value="">— Ignore —</option>
                          {activeSheet.headers.map((h) => <option key={h} value={h}>{h}</option>)}
                        </select>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" icon={Search} onClick={runValidation}>Validate &amp; Preview ({activeSheet.records.length} rows)</Button>
                  </div>
                </div>
              )}

              {validation && (
                <div className="space-y-3 rounded-xl border border-[#DCE8FF] bg-[#EFF5FF]/60 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="green">{validation.valid.filter((v) => v.action === 'insert').length} New Inserts</Badge>
                    <Badge tone="blue">{validation.valid.filter((v) => v.action === 'update').length} Existing Updates (Idempotent)</Badge>
                    <Badge tone="amber">{validation.duplicates.length} Duplicates Skipped</Badge>
                    <Badge tone={validation.errors.length ? 'red' : 'slate'}>{validation.errors.length} Invalid Rows</Badge>
                  </div>
                  {validation.errors.length > 0 && (
                    <Button size="xs" variant="danger" icon={Download} onClick={downloadErrors}>Download Error CSV</Button>
                  )}
                  <div className="overflow-x-auto bg-white rounded-lg border border-[#E2E8F0]">
                    <table className="w-full text-[11px]">
                      <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
                        <tr>
                          <th className="px-3 py-1.5 text-left">Action</th>
                          <th className="px-3 py-1.5 text-left">ID</th>
                          <th className="px-3 py-1.5 text-left">Name</th>
                          <th className="px-3 py-1.5 text-left">SKU (String)</th>
                          <th className="px-3 py-1.5 text-left">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {validation.valid.slice(0, 8).map((v) => (
                          <tr key={v.id}>
                            <td className="px-3 py-1.5"><Badge tone={v.action === 'update' ? 'blue' : 'green'}>{v.action}</Badge></td>
                            <td className="px-3 py-1.5 font-mono">{v.id}</td>
                            <td className="px-3 py-1.5 font-semibold text-[#172033]">{v.name}</td>
                            <td className="px-3 py-1.5 font-mono text-[#103FA3]">{v.sku || '—'}</td>
                            <td className="px-3 py-1.5"><Badge tone="amber">Verification pending</Badge></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="flex justify-end">
                    <Button size="sm" icon={CheckCircle2} onClick={commitImport}>Confirm &amp; Log Import Batch</Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </Card>

      <Card title="Import History & Reconciliation Log" bodyClass="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-2 text-left font-semibold">Time</th>
                <th className="px-4 py-2 text-left font-semibold">File &amp; Sheet</th>
                <th className="px-4 py-2 text-center font-semibold">New</th>
                <th className="px-4 py-2 text-center font-semibold">Updated</th>
                <th className="px-4 py-2 text-center font-semibold">Dup</th>
                <th className="px-4 py-2 text-center font-semibold">Errors</th>
                <th className="px-4 py-2 text-left font-semibold">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {importHistory.map((h) => (
                <tr key={h.id}>
                  <td className="px-4 py-2.5 text-[#64748B] whitespace-nowrap">{h.at}</td>
                  <td className="px-4 py-2.5">
                    <div className="font-bold text-[#172033]">{h.fileName}</div>
                    <div className="text-[10px] text-[#64748B]">{h.sheet}</div>
                  </td>
                  <td className="px-4 py-2.5 text-center font-bold text-[#16865B] tabular">{h.inserted}</td>
                  <td className="px-4 py-2.5 text-center font-bold text-[#1458DD] tabular">{h.updated}</td>
                  <td className="px-4 py-2.5 text-center font-bold text-[#B7791F] tabular">{h.duplicates}</td>
                  <td className="px-4 py-2.5 text-center font-bold text-[#C93636] tabular">{h.errors}</td>
                  <td className="px-4 py-2.5 text-[#475569] max-w-sm">{h.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
