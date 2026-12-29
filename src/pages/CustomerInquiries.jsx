import React, { useState, useEffect, useCallback } from 'react';
import { MessageSquareQuote, ShieldCheck, Send, RefreshCw, Inbox, AlertCircle } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, Badge, StatusPill, Modal, EmptyState, Tabs, formatINR } from '../components/UI';
import { hasContactLeak } from '../constants/config';
import { cellioApi, isLiveMode, getStoredToken } from '../utils/cellioBackendClient';

export function CustomerInquiries() {
  const { state, updateState, syncFromConsumerDemo, toast } = useBusiness();
  const [tab, setTab] = useState('inquiries'); // inquiries | find_it_for_me
  const [replyReq, setReplyReq] = useState(null);
  const [quotedPrice, setQuotedPrice] = useState('');
  const [availabilityNote, setAvailabilityNote] = useState('');

  // Live "Find It For Me" state
  const [fifmList, setFifmList] = useState([]);
  const [fifmErr, setFifmErr] = useState('');
  const [fifmLoading, setFifmLoading] = useState(false);
  const [activeFifm, setActiveFifm] = useState(null);
  const [quoteType, setQuoteType] = useState('can_arrange');
  const [quoteAmt, setQuoteAmt] = useState('');
  const [quoteEta, setQuoteEta] = useState('120');
  const [quoteNote, setQuoteNote] = useState('');

  const live = isLiveMode();

  const loadFifm = useCallback(async () => {
    if (!live) return;
    const token = getStoredToken();
    if (!token) {
      setFifmErr('Sign in inside Settings → Environment & API to load live customer requirements.');
      return;
    }
    setFifmLoading(true);
    setFifmErr('');
    try {
      const data = await cellioApi.getFindItForMe(token);
      setFifmList(data || []);
    } catch (err) {
      setFifmErr(`Could not load Find It For Me requests: ${err.message}`);
    } finally {
      setFifmLoading(false);
    }
  }, [live]);

  useEffect(() => {
    if (tab === 'find_it_for_me' && live) loadFifm();
  }, [tab, live, loadFifm]);

  const handleSendQuote = () => {
    if (!replyReq || !quotedPrice.trim()) return toast('Enter an honest quoted price or range.', 'error');
    if (hasContactLeak(availabilityNote) || hasContactLeak(quotedPrice)) {
      return toast('Anti-bypass guard: remove phone numbers, emails or WhatsApp handles from quote notes.', 'error');
    }
    updateState((prev) => ({
      ...prev,
      productInquiries: prev.productInquiries.map((q) =>
        q.id === replyReq.id ? { ...q, status: 'Quoted', quotedPrice: quotedPrice.trim(), availabilityNote: availabilityNote.trim() } : q
      ),
    }));
    toast(`Quote sent for ${replyReq.id} (simulated consumer reply).`, 'success');
    setReplyReq(null);
    setQuotedPrice('');
    setAvailabilityNote('');
  };

  const handleSendFifmQuote = async () => {
    if (!activeFifm || !quoteAmt) return toast('Enter offer price.', 'error');
    if (hasContactLeak(quoteNote)) return toast('Contact details blocked in quotes.', 'error');
    try {
      await cellioApi.respondFindItForMe(getStoredToken(), activeFifm.id, {
        responseType: quoteType,
        pricePaise: Math.round(Number(quoteAmt) * 100),
        etaMins: Number(quoteEta) || 120,
        note: quoteNote.trim(),
      });
      toast('Arrangement quote sent to customer.', 'success');
      setActiveFifm(null);
      setQuoteAmt('');
      setQuoteNote('');
      await loadFifm();
    } catch (err) {
      toast(`Quote failed: ${err.message}`, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Customer Inquiries & Quotes (REQ)"
        subtitle="Respond to consumer Price-on-Request models and Find It For Me procurement requirements."
        actions={<Button variant="secondary" size="sm" icon={RefreshCw} onClick={tab === 'find_it_for_me' && live ? loadFifm : syncFromConsumerDemo}>Refresh</Button>}
      />

      <Tabs
        className="mb-4"
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'inquiries', label: 'Model Enquiries', count: state.productInquiries.length, icon: MessageSquareQuote },
          { id: 'find_it_for_me', label: 'Find It For Me', count: live ? fifmList.length : undefined, icon: Inbox },
        ]}
      />

      <div className="mb-4 rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-2.5 text-xs text-[#103FA3] flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span><strong>Fair Marketplace Rule:</strong> Contact leaks (phone numbers, emails, WhatsApp handles) inside quote notes are blocked automatically.</span>
      </div>

      {tab === 'inquiries' ? (
        state.productInquiries.length === 0 ? (
          <EmptyState icon={MessageSquareQuote} title="No customer inquiries yet" description="Unpriced model requests and pilot category enquiries will appear here." />
        ) : (
          <div className="space-y-3">
            {state.productInquiries.map((q) => (
              <Card key={q.id}>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-[#103FA3]">{q.id}</span>
                      <Badge tone="blue">{q.category}</Badge>
                      <Badge tone="slate">{q.type}</Badge>
                      <StatusPill status={q.status} />
                    </div>
                    <div className="text-sm font-bold text-[#172033]">{q.model}</div>
                    <div className="text-xs text-[#64748B]">{q.customerAlias} ({q.maskedPhone}) · {q.approxArea} · {q.requestedAt}</div>
                    {q.notes && <div className="text-xs text-[#475569]"><strong>Customer note:</strong> {q.notes}</div>}
                    {q.quotedPrice && (
                      <div className="text-xs text-[#16865B] font-semibold">
                        Quoted: {q.quotedPrice} {q.availabilityNote ? `— ${q.availabilityNote}` : ''}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button size="xs" variant={q.status === 'Needs Quote' ? 'primary' : 'soft'} icon={Send} onClick={() => { setReplyReq(q); setQuotedPrice(q.quotedPrice || ''); setAvailabilityNote(q.availabilityNote || ''); }}>
                      {q.status === 'Needs Quote' ? 'Send Price Quote' : 'Update Quote'}
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : !live ? (
        <Card>
          <div className="text-xs text-[#475569] py-4">
            <strong>Demo Mode:</strong> Live customer <em>Find It For Me</em> requirements require switching to a connected environment in <strong>Settings → Environment &amp; API</strong>.
          </div>
        </Card>
      ) : fifmErr ? (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#991B1B]">
            <div className="flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0" /><span>{fifmErr}</span></div>
            <Button size="xs" variant="danger" onClick={loadFifm}>Retry</Button>
          </div>
        </Card>
      ) : fifmLoading ? (
        <Card><div className="text-xs text-[#64748B] py-4">Loading live requirements...</div></Card>
      ) : fifmList.length === 0 ? (
        <EmptyState icon={Inbox} title="No live procurement requests" description="When a customer asks for an unavailable model, it appears here automatically." />
      ) : (
        <div className="space-y-3">
          {fifmList.map((r) => (
            <Card key={r.id}>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-[#103FA3]">{r.id}</span>
                    <Badge tone={r.status === 'accepted' ? 'green' : r.status === 'quoted' ? 'blue' : 'amber'}>{r.status}</Badge>
                    <Badge tone="slate">{r.localityId}</Badge>
                    <Badge tone="slate">{r.urgency}</Badge>
                  </div>
                  <div className="text-sm font-bold text-[#172033]">{r.productQuery}</div>
                  <div className="text-[#64748B]">
                    Budget: {r.budgetMaxPaise ? formatINR(r.budgetMaxPaise / 100) : 'Flexible'} · {(r.responses || []).length} quote(s)
                  </div>
                </div>
                <Button size="xs" icon={Send} onClick={() => setActiveFifm(r)}>Submit Offer</Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!replyReq} onClose={() => setReplyReq(null)} title={replyReq ? `Reply to ${replyReq.id} — ${replyReq.model}` : ''} size="sm">
        <div className="space-y-3 text-xs">
          <div><label className="label-base">Quoted Price / Range *</label><input className="input-base" value={quotedPrice} onChange={(e) => setQuotedPrice(e.target.value)} placeholder="e.g. ₹82,900 (GST Invoice)" /></div>
          <div><label className="label-base">Availability Note (no phone/WhatsApp)</label><textarea className="input-base h-20" value={availabilityNote} onChange={(e) => setAvailabilityNote(e.target.value)} placeholder="e.g. Sealed stock ready for counter pickup today." /></div>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setReplyReq(null)}>Cancel</Button><Button onClick={handleSendQuote}>Send Quote</Button></div>
        </div>
      </Modal>

      <Modal open={!!activeFifm} onClose={() => setActiveFifm(null)} title={activeFifm ? `Respond to ${activeFifm.productQuery}` : ''} size="sm">
        <div className="space-y-3 text-xs">
          <div>
            <label className="label-base">Availability Type</label>
            <select className="input-base" value={quoteType} onChange={(e) => setQuoteType(e.target.value)}>
              <option value="available_now">Available Now</option>
              <option value="can_arrange">Can Arrange</option>
              <option value="alternative">Alternative Model</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div><label className="label-base">Offer Price (₹) *</label><input type="number" className="input-base" value={quoteAmt} onChange={(e) => setQuoteAmt(e.target.value)} placeholder="27490" /></div>
            <div><label className="label-base">ETA (mins)</label><input type="number" className="input-base" value={quoteEta} onChange={(e) => setQuoteEta(e.target.value)} /></div>
          </div>
          <div><label className="label-base">Note (no phone/WhatsApp)</label><input className="input-base" value={quoteNote} onChange={(e) => setQuoteNote(e.target.value)} placeholder="Sealed unit with GST bill" /></div>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setActiveFifm(null)}>Cancel</Button><Button onClick={handleSendFifmQuote}>Send Live Offer</Button></div>
        </div>
      </Modal>
    </div>
  );
}
