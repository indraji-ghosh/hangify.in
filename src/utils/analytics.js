/**
 * Hangify V1 Reusable Analytics Tracking SDK
 * - Persistent anonymous visitorId (localStorage)
 * - Rolling 30-min sessionId (sessionStorage)
 * - First-touch & last-touch UTM/referrer attribution
 * - Client-side deduplication, batching, retry queue, sendBeacon on exit
 * - Privacy consent & internal traffic opt-out
 */

const VID_KEY = 'hg_vid';
const SID_KEY = 'hg_sid';
const SID_TS_KEY = 'hg_sid_ts';
const FT_KEY = 'hg_first_touch';
const LT_KEY = 'hg_last_touch';
const QUEUE_KEY = 'hg_ev_queue';
const CONSENT_KEY = 'hg_analytics_consent';
const INTERNAL_KEY = 'hg_analytics_internal';
const SESSION_TTL_MS = 30 * 60 * 1000;

const API_BASE = (
  import.meta.env.VITE_API_BASE ||
  (import.meta.env.DEV ? '/api' : 'https://api-hangify-in.vercel.app/api')
).replace(/\/+$/, '');
const EVENTS_URL = `${API_BASE}/analytics-v1/events`;

let flushTimer = null;
let flushing = false;
const recentEventKeys = new Map();

function randomId(prefix) {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}_${rand}`;
}

function safeGet(store, key) {
  try {
    return store.getItem(key) || '';
  } catch {
    return '';
  }
}

function safeSet(store, key, val) {
  try {
    store.setItem(key, val);
  } catch {
    /* ignore storage errors */
  }
}

export function getAnalyticsConsent() {
  const val = safeGet(localStorage, CONSENT_KEY);
  return val === 'denied' ? 'denied' : 'granted';
}

export function setAnalyticsConsent(granted) {
  safeSet(localStorage, CONSENT_KEY, granted ? 'granted' : 'denied');
}

export function isInternalTraffic() {
  if (safeGet(localStorage, INTERNAL_KEY) === '1') return true;
  if (typeof window !== 'undefined' && /^#\/admin/i.test(window.location.hash)) return true;
  return false;
}

export function getVisitorId() {
  let vid = safeGet(localStorage, VID_KEY);
  if (!vid) {
    vid = randomId('v');
    safeSet(localStorage, VID_KEY, vid);
  }
  return vid;
}

export function getSessionId() {
  const now = Date.now();
  const lastTs = Number(safeGet(sessionStorage, SID_TS_KEY) || 0);
  let sid = safeGet(sessionStorage, SID_KEY);
  if (!sid || !lastTs || now - lastTs > SESSION_TTL_MS) {
    sid = randomId('s');
    safeSet(sessionStorage, SID_KEY, sid);
  }
  safeSet(sessionStorage, SID_TS_KEY, String(now));
  return sid;
}

function readUtmAndReferrer() {
  if (typeof window === 'undefined') return { utmSource: '', utmMedium: '', referrer: '' };
  const params = new URLSearchParams(window.location.search);
  const utmSource = params.get('utm_source') || '';
  const utmMedium = params.get('utm_medium') || '';
  const referrer = document.referrer || '';
  return { utmSource, utmMedium, referrer };
}

function formatSource({ utmSource, utmMedium, referrer }) {
  if (utmSource) return utmMedium ? `${utmSource} / ${utmMedium}` : utmSource;
  if (!referrer) return 'Direct';
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, '').toLowerCase();
    if (!host || host.includes('hangify') || host.includes('localhost')) return 'Direct';
    if (host.includes('instagram')) return 'Instagram';
    if (host.includes('facebook') || host.includes('fb.')) return 'Facebook';
    if (host.includes('google')) return 'Google Search';
    if (host.includes('youtube') || host.includes('youtu.be')) return 'YouTube';
    if (host.includes('whatsapp')) return 'WhatsApp';
    return host;
  } catch {
    return 'Direct';
  }
}

function getAttribution() {
  const raw = readUtmAndReferrer();
  const computed = formatSource(raw);
  let firstTouch = safeGet(localStorage, FT_KEY);
  if (!firstTouch) {
    firstTouch = computed;
    safeSet(localStorage, FT_KEY, firstTouch);
  }
  let lastTouch = safeGet(sessionStorage, LT_KEY);
  if (!lastTouch || raw.utmSource || (computed !== 'Direct' && lastTouch === 'Direct')) {
    lastTouch = computed;
    safeSet(sessionStorage, LT_KEY, lastTouch);
  }
  return { ...raw, firstTouchSource: firstTouch, lastTouchSource: lastTouch };
}

export function getTrackingMeta() {
  const attr = getAttribution();
  return {
    visitorId: getVisitorId(),
    sessionId: getSessionId(),
    firstTouchSource: attr.firstTouchSource,
    lastTouchSource: attr.lastTouchSource,
  };
}

function loadQueue() {
  try {
    return JSON.parse(safeGet(localStorage, QUEUE_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveQueue(q) {
  safeSet(localStorage, QUEUE_KEY, JSON.stringify(q.slice(-60)));
}

function isDuplicate(dedupeKey, windowMs = 2000) {
  if (!dedupeKey) return false;
  const now = Date.now();
  const prev = recentEventKeys.get(dedupeKey) || 0;
  if (now - prev < windowMs) return true;
  recentEventKeys.set(dedupeKey, now);
  return false;
}

export async function flushEvents({ beacon = false } = {}) {
  if (flushing) return;
  const queue = loadQueue();
  if (!queue.length) return;

  if (beacon && typeof navigator !== 'undefined' && navigator.sendBeacon) {
    const blob = new Blob([JSON.stringify({ events: queue })], { type: 'application/json' });
    const ok = navigator.sendBeacon(EVENTS_URL, blob);
    if (ok) saveQueue([]);
    return;
  }

  flushing = true;
  const batch = queue.slice(0, 25);
  try {
    const res = await fetch(EVENTS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: batch }),
      keepalive: true,
    });
    if (res.ok) {
      const remaining = loadQueue().slice(batch.length);
      saveQueue(remaining);
    }
  } catch {
    /* keep in queue for automatic retry on next flush / reconnect */
  } finally {
    flushing = false;
  }
}

function scheduleFlush(delayMs = 1500) {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    flushEvents();
  }, delayMs);
}

export function track(type, data = {}, { dedupeKey = '', dedupeMs = 2000, immediate = false } = {}) {
  if (typeof window === 'undefined') return;
  if (getAnalyticsConsent() === 'denied' || isInternalTraffic()) return;
  if (isDuplicate(dedupeKey, dedupeMs)) return;

  const attr = getAttribution();
  const path = `${window.location.pathname}${window.location.hash || ''}` || '/';
  const ev = {
    eventId: randomId('ev'),
    visitorId: getVisitorId(),
    sessionId: getSessionId(),
    type,
    path,
    referrer: attr.referrer,
    utmSource: attr.utmSource,
    utmMedium: attr.utmMedium,
    firstTouchSource: attr.firstTouchSource,
    lastTouchSource: attr.lastTouchSource,
    timestamp: new Date().toISOString(),
    ...data,
  };

  const q = loadQueue();
  q.push(ev);
  saveQueue(q);

  if (immediate || q.length >= 10) {
    flushEvents();
  } else {
    scheduleFlush();
  }
}

// Flush pending events cleanly on page exit or reconnect
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => flushEvents({ beacon: true }));
  window.addEventListener('online', () => flushEvents());
}

// Safe Meta Pixel helper (respects consent, skips admin/internal traffic)
let initialPixelPageViewSent = true;
function fbqTrack(eventName, params, eventId) {
  if (typeof window === 'undefined' || typeof window.fbq !== 'function') return;
  if (getAnalyticsConsent() === 'denied' || isInternalTraffic()) return;
  try {
    if (params && eventId) {
      window.fbq('track', eventName, params, { eventID: eventId });
    } else if (params) {
      window.fbq('track', eventName, params);
    } else {
      window.fbq('track', eventName);
    }
  } catch {
    /* ignore blocked pixel errors (adblockers etc.) */
  }
}

// Typed convenience helpers
export const analytics = {
  pageView: (path) => {
    track('page_view', path ? { path } : {}, { dedupeKey: `pv:${path || window.location.hash}`, dedupeMs: 1200 });
    if (initialPixelPageViewSent) {
      initialPixelPageViewSent = false;
      return;
    }
    fbqTrack('PageView');
  },
  productView: (product) => {
    if (!product?.id) return;
    track(
      'product_view',
      {
        productId: product.id,
        productTitle: product.title,
        productCategory: product.category,
        price: product.price,
      },
      { dedupeKey: `prod:${product.id}`, dedupeMs: 2500 }
    );
    fbqTrack('ViewContent', {
      content_ids: [String(product.id)],
      content_name: product.title,
      content_category: product.category,
      content_type: 'product',
      value: Number(product.price || 0),
      currency: 'INR',
    });
  },
  search: (query) => {
    const clean = String(query || '').trim();
    if (clean.length >= 2) {
      track('search', { query: clean }, { dedupeKey: `srch:${clean.toLowerCase()}`, dedupeMs: 4000 });
      fbqTrack('Search', { search_string: clean });
    }
  },
  addToCart: (product, qty = 1) => {
    if (!product?.id) return;
    track(
      'add_to_cart',
      {
        productId: product.id,
        productTitle: product.title,
        productCategory: product.category,
        price: product.price,
        qty,
      },
      { dedupeKey: `atc:${product.id}`, dedupeMs: 400 }
    );
    fbqTrack('AddToCart', {
      content_ids: [String(product.id)],
      content_name: product.title,
      content_category: product.category,
      content_type: 'product',
      value: Number(product.price || 0) * Number(qty || 1),
      currency: 'INR',
    });
  },
  removeFromCart: (product, qty = 1) =>
    product?.id &&
    track('remove_from_cart', {
      productId: product.id,
      productTitle: product.title,
      price: product.price,
      qty,
    }),
  cartView: () => track('cart_view', {}, { dedupeKey: 'cart_view', dedupeMs: 3000 }),
  checkoutStarted: (revenue) => {
    track('checkout_started', { revenue }, { dedupeKey: 'checkout_started', dedupeMs: 3000 });
    fbqTrack('InitiateCheckout', {
      value: Number(revenue || 0),
      currency: 'INR',
    });
  },
  shippingSubmitted: () =>
    track('shipping_submitted', {}, { dedupeKey: 'shipping_submitted', dedupeMs: 2000 }),
  paymentAttempted: (paymentMethod, revenue) =>
    track('payment_attempted', { paymentMethod, revenue }, { immediate: true }),
  paymentFailed: (paymentMethod, reason) =>
    track('payment_failed', { paymentMethod, reason }, { immediate: true }),
  purchaseCompleted: (order) => {
    if (!order?.id) return;
    const value = Number(order.payment?.finalAmount || 0);
    track(
      'purchase_completed',
      {
        orderId: order.id,
        revenue: value,
        paymentMethod: order.payment?.method || 'COD',
      },
      { dedupeKey: `buy:${order.id}`, dedupeMs: 60000, immediate: true }
    );
    fbqTrack(
      'Purchase',
      {
        value,
        currency: 'INR',
        order_id: String(order.id),
        content_type: 'product',
      },
      String(order.id)
    );
  },
};
