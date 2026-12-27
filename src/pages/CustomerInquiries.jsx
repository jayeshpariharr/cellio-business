import React, { useState } from 'react';
import { MessageSquareQuote, ShieldCheck, Send, RefreshCw } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, Badge, StatusPill, Modal, EmptyState } from '../components/UI';
import { hasContactLeak } from '../constants/config';

export function CustomerInquiries() {
  const { state, updateState, syncFromConsumerDemo, toast } = useBusiness();
  const [replyReq, setReplyReq] = useState(null);
  const [quotedPrice, setQuotedPrice] = useState('');
  const [availabilityNote, setAvailabilityNote] = useState('');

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

  return (
    <div>
      <PageHeader
        title="Customer Inquiries & Quotes (REQ)"
        subtitle="Respond to consumer Price-on-Request models and pilot Laptop/Tablet enquiries without exposing private phone numbers."
        actions={<Button variant="secondary" size="sm" icon={RefreshCw} onClick={syncFromConsumerDemo}>Pull Consumer Demo Requests</Button>}
      />

      <div className="mb-4 rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-2.5 text-xs text-[#103FA3] flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span><strong>Fair Marketplace Rule:</strong> Models marked <em>Price on Request</em> route here (`REQ-XXXX`) instead of creating misleading ₹0 holds. Contact leaks in quote notes are blocked automatically.</span>
      </div>

      {state.productInquiries.length === 0 ? (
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
      )}

      <Modal open={!!replyReq} onClose={() => setReplyReq(null)} title={replyReq ? `Reply to ${replyReq.id} — ${replyReq.model}` : ''} size="sm">
        <div className="space-y-3 text-xs">
          <div><label className="label-base">Quoted Price / Range *</label><input className="input-base" value={quotedPrice} onChange={(e) => setQuotedPrice(e.target.value)} placeholder="e.g. ₹82,900 (GST Invoice)" /></div>
          <div><label className="label-base">Availability Note (no phone/WhatsApp)</label><textarea className="input-base h-20" value={availabilityNote} onChange={(e) => setAvailabilityNote(e.target.value)} placeholder="e.g. Sealed stock ready for counter pickup today." /></div>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setReplyReq(null)}>Cancel</Button><Button onClick={handleSendQuote}>Send Quote</Button></div>
        </div>
      </Modal>
    </div>
  );
}
