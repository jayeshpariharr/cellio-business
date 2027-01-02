/**
 * Shared Backend API Client for Cellio Business.
 *
 * Supports explicit environments: demo | development | staging | production.
 * Live modes NEVER silently fall back to fake demo data when the API is unreachable.
 */

export const ENV_DEFAULTS = {
  demo: '',
  development: 'http://localhost:4000/api/v1',
  staging: 'https://staging-api.cellio.example/api/v1',
  production: 'https://api.cellio.example/api/v1',
};

export function getEnvironment() {
  try {
    const saved = localStorage.getItem('cellio_business_env');
    if (saved && Object.prototype.hasOwnProperty.call(ENV_DEFAULTS, saved)) return saved;
  } catch { /* ignore */ }
  return 'demo';
}

export function setEnvironment(env) {
  if (!Object.prototype.hasOwnProperty.call(ENV_DEFAULTS, env)) return;
  try {
    localStorage.setItem('cellio_business_env', env);
  } catch { /* ignore */ }
}

export function getApiBase() {
  try {
    const custom = localStorage.getItem('cellio_business_api_base');
    if (custom) return custom.replace(/\/$/, '');
  } catch { /* ignore */ }
  return ENV_DEFAULTS[getEnvironment()] || '';
}

export function setApiBase(url) {
  try {
    if (!url) localStorage.removeItem('cellio_business_api_base');
    else localStorage.setItem('cellio_business_api_base', String(url).replace(/\/$/, ''));
  } catch { /* ignore */ }
}

export function getStoredToken() {
  try {
    return localStorage.getItem('cellio_business_token') || null;
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (!token) localStorage.removeItem('cellio_business_token');
    else localStorage.setItem('cellio_business_token', token);
  } catch { /* ignore */ }
}

export function isLiveMode() {
  return getEnvironment() !== 'demo' && Boolean(getApiBase());
}

async function request(path, { baseUrl = getApiBase(), token = getStoredToken(), method = 'GET', body } = {}) {
  if (!baseUrl) {
    throw new Error('No API URL configured for current environment.');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const json = await res.json().catch(() => ({ ok: false, error: 'Invalid JSON response' }));
    if (!res.ok || !json.ok) {
      const err = new Error(json.error || `HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return json.data;
  } finally {
    clearTimeout(timer);
  }
}

export const cellioApi = {
  health: (baseUrl) => request('/health', { baseUrl }),
  login: (email, password, baseUrl) =>
    request('/auth/login', { baseUrl, method: 'POST', body: { email, password } }),
  me: (token, baseUrl) => request('/auth/me', { baseUrl, token }),
  getKhata: (token, baseUrl) => request('/khata', { baseUrl, token }),
  postKhataEntry: (token, accountId, payload, baseUrl) =>
    request(`/khata/${accountId}/entries`, { baseUrl, token, method: 'POST', body: payload }),
  getFindItForMe: (token, baseUrl) => request('/b2c/find-it-for-me', { baseUrl, token }),
  respondFindItForMe: (token, reqId, payload, baseUrl) =>
    request(`/b2c/find-it-for-me/${reqId}/respond`, { baseUrl, token, method: 'POST', body: payload }),
  getReservations: (token, baseUrl) => request('/b2c/reservations', { baseUrl, token }),
  getB2BOrders: (token, baseUrl) => request('/b2b/orders', { baseUrl, token }),
  publishListing: (token, payload, baseUrl) =>
    request('/b2c/listings', { baseUrl, token, method: 'POST', body: payload }),
  recordChannelSale: (token, unitId, payload, baseUrl) =>
    request(`/inventory/${unitId}/channel-sale`, { baseUrl, token, method: 'POST', body: payload }),
  getFeed: (baseUrl) => request('/feed', { baseUrl }),
  createFeedPost: (token, payload, baseUrl) =>
    request('/feed', { baseUrl, token, method: 'POST', body: payload }),
  // Complete Listing Studio & HQ Approval APIs
  getMasterCatalogue: (params = {}, baseUrl) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/catalogue/master${qs ? `?${qs}` : ''}`, { baseUrl });
  },
  getStudioListings: (token, params = {}, baseUrl) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/studio/listings${qs ? `?${qs}` : ''}`, { baseUrl, token });
  },
  createStudioListing: (token, payload, baseUrl) =>
    request('/studio/listings', { baseUrl, token, method: 'POST', body: payload }),
  updateStudioListing: (token, id, payload, baseUrl) =>
    request(`/studio/listings/${encodeURIComponent(id)}`, { baseUrl, token, method: 'PUT', body: payload }),
  submitStudioListing: (token, id, payload = {}, baseUrl) =>
    request(`/studio/listings/${encodeURIComponent(id)}/submit`, { baseUrl, token, method: 'POST', body: payload }),
  markStudioListingSold: (token, id, baseUrl) =>
    request(`/studio/listings/${encodeURIComponent(id)}/mark-sold`, { baseUrl, token, method: 'POST', body: {} }),
  getPublicMarketplaceListings: (params = {}, baseUrl) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/public/marketplace/listings${qs ? `?${qs}` : ''}`, { baseUrl });
  },
};
