/**
 * Cellio Business Web → Authoritative Backend API Client Adapter (Stage 3 ready)
 * Copy/swap BusinessContext data mutations to this client when moving off localStorage demo mode.
 */
const DEFAULT_BASE = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_CELLIO_API_URL) || 'http://localhost:4000/api/v1';

export function createBusinessApiClient(baseUrl = DEFAULT_BASE, getToken = () => null) {
  async function call(path, opts = {}) {
    const token = getToken();
    const res = await fetch(`${baseUrl}${path}`, {
      ...opts,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(opts.headers || {}),
      },
    });
    const json = await res.json().catch(() => ({ ok: false, error: 'Invalid JSON response' }));
    if (!res.ok || !json.ok) throw new Error(json.error || `HTTP ${res.status}`);
    return json.data;
  }
  return {
    login: (email, password) => call('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
    getInventory: () => call('/inventory'),
    listC2B: () => call('/c2b/requests'),
    submitBid: (reqId, payload) => call(`/c2b/requests/${encodeURIComponent(reqId)}/bids`, { method: 'POST', body: JSON.stringify(payload) }),
    acquireC2B: (reqId, payload) => call(`/c2b/requests/${encodeURIComponent(reqId)}/acquire`, { method: 'POST', body: JSON.stringify(payload) }),
    listWholesale: () => call('/b2b/listings'),
    placeWholesaleOrder: (wholesaleListingId, qty) => call('/b2b/orders', { method: 'POST', body: JSON.stringify({ wholesaleListingId, qty }) }),
    confirmWholesaleOrder: (id) => call(`/b2b/orders/${encodeURIComponent(id)}/confirm`, { method: 'POST' }),
    receiveWholesaleOrder: (id) => call(`/b2b/orders/${encodeURIComponent(id)}/receive`, { method: 'POST' }),
    consumeRepairPart: (jobId, partId, qty) => call(`/repair/jobs/${encodeURIComponent(jobId)}/parts`, { method: 'POST', body: JSON.stringify({ partId, qty }) }),
    invoiceRepairJob: (jobId) => call(`/repair/jobs/${encodeURIComponent(jobId)}/invoice`, { method: 'POST' }),
  };
}
