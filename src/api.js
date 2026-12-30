const API_BASE = (
  import.meta.env.VITE_API_BASE ||
  (import.meta.env.DEV ? '/api' : 'https://api-hangify-in.vercel.app/api')
).replace(/\/+$/, '');
const ASSET_ORIGIN = API_BASE.startsWith('http')
  ? API_BASE.replace(/\/api$/, '')
  : '';

// Rewrite relative /generated-assets/* and /api/media/* URLs to live backend origin in production
function resolveAssetUrls(value) {
  if (!ASSET_ORIGIN) return value;
  if (typeof value === 'string') {
    if (value.startsWith('/generated-assets/') || value.startsWith('/api/media/')) {
      return `${ASSET_ORIGIN}${value}`;
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(resolveAssetUrls);
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = resolveAssetUrls(v);
    }
    return out;
  }
  return value;
}
const TOKEN_KEY = 'hangify_admin_token';

export function getAdminToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAdminToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

async function request(path, options = {}) {
  const token = getAdminToken();
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(json.error || `Request failed (${res.status})`);
    err.status = res.status;
    if (res.status === 401 && path !== '/auth/login') {
      setAdminToken('');
    }
    throw err;
  }
  return resolveAssetUrls(json);
}

export const api = {
  health: () => request('/health'),
  getStoreConfig: () => request('/store-config'),
  lookupPincode: (pin) => request(`/pincode/${encodeURIComponent(pin)}`),

  // Auth
  login: async (email, password) => {
    const res = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.token) setAdminToken(res.token);
    return res;
  },
  logout: async () => {
    try {
      await request('/auth/logout', { method: 'POST' });
    } finally {
      setAdminToken('');
    }
  },
  me: () => request('/auth/me'),
  changePassword: async (currentPassword, newPassword) => {
    const res = await request('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    if (res.token) setAdminToken(res.token);
    return res;
  },

  // Products
  listProducts: (params = '') => request(`/products${params}`),
  createProduct: (body) => request('/products', { method: 'POST', body: JSON.stringify(body) }),
  updateProduct: (id, patch) => request(`/products/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  deleteProduct: (id) => request(`/products/${id}`, { method: 'DELETE' }),
  bulkUpdateProducts: (ids, patch) =>
    request('/products/bulk', { method: 'POST', body: JSON.stringify({ ids, patch }) }),

  // Categories
  listCategories: () => request('/categories'),
  createCategory: (body) => request('/categories', { method: 'POST', body: JSON.stringify(body) }),
  updateCategory: (id, patch) => request(`/categories/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  deleteCategory: (id) => request(`/categories/${id}`, { method: 'DELETE' }),

  // Orders
  listOrders: (params = '') => request(`/orders${params}`),
  getOrder: (id) => request(`/orders/${id}`),
  createOrder: (body) => request('/orders', { method: 'POST', body: JSON.stringify(body) }),
  updateOrder: (id, patch) => request(`/orders/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  bulkOrders: (payload) => request('/orders/bulk', { method: 'POST', body: JSON.stringify(payload) }),
  createShipment: (id, body) =>
    request(`/orders/${id}/shipment`, { method: 'POST', body: JSON.stringify(body) }),
  refundOrder: (id) => request(`/orders/${id}/refund`, { method: 'POST' }),

  // Customers
  listCustomers: () => request('/customers'),
  updateCustomer: (id, patch) => request(`/customers/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),

  // Coupons
  listCoupons: () => request('/coupons'),
  createCoupon: (body) => request('/coupons', { method: 'POST', body: JSON.stringify(body) }),
  updateCoupon: (id, patch) => request(`/coupons/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  deleteCoupon: (id) => request(`/coupons/${id}`, { method: 'DELETE' }),
  validateCoupon: (code, subtotal) =>
    request('/coupons/validate', { method: 'POST', body: JSON.stringify({ code, subtotal }) }),

  // Reviews
  listReviews: (productId = '') => request(`/reviews${productId ? `?productId=${encodeURIComponent(productId)}` : ''}`),
  createReview: (body) => request('/reviews', { method: 'POST', body: JSON.stringify(body) }),
  updateReview: (id, patch) => request(`/reviews/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  deleteReview: (id) => request(`/reviews/${id}`, { method: 'DELETE' }),

  // Shipping
  listPickups: () => request('/shipping/pickups'),
  addPickup: (body) => request('/shipping/pickups', { method: 'POST', body: JSON.stringify(body) }),
  getShippingSummary: () => request('/shipping/summary'),

  // Settings & Audit
  getSettings: () => request('/settings'),
  updateSettings: (patch) => request('/settings', { method: 'PATCH', body: JSON.stringify(patch) }),
  listAuditLogs: () => request('/audit-logs'),

  // AI Product Pipeline & Draft Approvals
  listPipelineJobs: () => request('/pipeline/jobs'),
  listDrafts: () => request('/pipeline/drafts'),
  listInboxPosters: () => request('/pipeline/inbox'),
  uploadInboxPoster: (filename, base64Data) =>
    request('/pipeline/inbox', { method: 'POST', body: JSON.stringify({ filename, base64Data }) }),
  publishProduct: (id) => request(`/products/${id}/publish`, { method: 'POST' }),
  publishDrafts: (ids) => request('/pipeline/publish-drafts', { method: 'POST', body: JSON.stringify({ ids }) }),

  // Cloudinary Image Uploads
  uploadStatus: () => request('/uploads/status'),
  uploadImage: (dataUrl, folder = 'products', filename = '') =>
    request('/uploads/image', { method: 'POST', body: JSON.stringify({ dataUrl, folder, filename }) }),

  // Razorpay Standard Online Payments
  razorpayStatus: () => request('/payments/razorpay/status'),
  createRazorpayOrder: (body) =>
    request('/payments/razorpay/create-order', { method: 'POST', body: JSON.stringify(body) }),
  verifyRazorpayPayment: (body) =>
    request('/payments/razorpay/verify', { method: 'POST', body: JSON.stringify(body) }),

  // V1 Analytics (Modules 01–05)
  analyticsOverview: (range = '30d') => request(`/analytics-v1/overview?range=${encodeURIComponent(range)}`),
  analyticsVisitors: (params = '') => request(`/analytics-v1/visitors${params}`),
  analyticsJourney: (visitorId) => request(`/analytics-v1/visitors/${encodeURIComponent(visitorId)}`),
  analyticsFunnel: (range = '30d', device = 'All') =>
    request(`/analytics-v1/funnel?range=${encodeURIComponent(range)}&device=${encodeURIComponent(device)}`),
  analyticsProducts: (range = '30d') => request(`/analytics-v1/products?range=${encodeURIComponent(range)}`),
};
