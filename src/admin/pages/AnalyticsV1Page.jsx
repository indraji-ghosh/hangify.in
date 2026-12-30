import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Eye,
  Filter,
  Globe,
  Monitor,
  Package,
  RefreshCw,
  Route,
  Search,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Tablet,
  Trash2,
  TrendingDown,
  TrendingUp,
  Truck,
  Users,
} from 'lucide-react';
import { api } from '../../api.js';

const MODULES = [
  { id: 'overview', num: '01', label: 'Analytics Overview', icon: BarChart3 },
  { id: 'visitors', num: '02', label: 'Visitors & Sessions', icon: Users },
  { id: 'journey', num: '03', label: 'Customer Journey', icon: Route },
  { id: 'funnel', num: '04', label: 'Conversion Funnel', icon: Filter },
  { id: 'products', num: '05', label: 'Product Analytics', icon: Package },
];

const RANGES = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: '90d', label: '90D' },
  { id: 'all', label: 'All' },
];

const EVENT_META = {
  page_view: { label: 'Page View', color: '#334155', bg: '#f1f5f9', icon: Eye },
  product_view: { label: 'Product View', color: '#1d4ed8', bg: '#eff6ff', icon: Package },
  search: { label: 'Search', color: '#7e22ce', bg: '#faf5ff', icon: Search },
  add_to_cart: { label: 'Added to Cart', color: '#0f766e', bg: '#f0fdfa', icon: ShoppingCart },
  remove_from_cart: { label: 'Removed from Cart', color: '#b45309', bg: '#fffbeb', icon: Trash2 },
  cart_view: { label: 'Cart Viewed', color: '#0369a1', bg: '#f0f9ff', icon: ShoppingBag },
  checkout_started: { label: 'Checkout Started', color: '#4338ca', bg: '#eef2ff', icon: Activity },
  shipping_submitted: { label: 'Shipping Submitted', color: '#0e7490', bg: '#ecfeff', icon: Truck },
  payment_attempted: { label: 'Payment Attempted', color: '#a16207', bg: '#fefce8', icon: CreditCard },
  payment_failed: { label: 'Payment Failed', color: '#b91c1c', bg: '#fef2f2', icon: AlertCircle },
  purchase_completed: { label: 'Purchase Completed', color: '#15803d', bg: '#edf9f1', icon: CheckCircle2 },
};

function fmtDuration(sec = 0) {
  const s = Math.max(0, Math.round(Number(sec || 0)));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}m ${rem}s`;
}

function fmtDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function DeltaPill({ value }) {
  const n = Number(value || 0);
  const pos = n >= 0;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 3,
        fontSize: 10.5,
        fontWeight: 800,
        padding: '2px 7px',
        borderRadius: 999,
        color: pos ? '#15803d' : '#b91c1c',
        background: pos ? '#edf9f1' : '#fef2f2',
        border: `1px solid ${pos ? '#b7e4c7' : '#fecaca'}`,
      }}
    >
      {pos ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
      {pos ? '+' : ''}
      {n}%
    </span>
  );
}

function DeviceIcon({ device }) {
  if (device === 'Mobile') return <Smartphone size={13} />;
  if (device === 'Tablet') return <Tablet size={13} />;
  return <Monitor size={13} />;
}

function MiniBarChart({ series, dataKey, secondaryKey, color, label, formatVal = (v) => v }) {
  const max = Math.max(1, ...series.map((d) => Number(d[dataKey] || 0)));
  const total = series.reduce((s, d) => s + Number(d[dataKey] || 0), 0);

  return (
    <section className="dash-panel">
      <div className="dash-panel-head" style={{ marginBottom: 12 }}>
        <div>
          <h2>{label}</h2>
          <p>
            Total in range: <strong>{formatVal(total)}</strong>
          </p>
        </div>
      </div>

      {series.length === 0 ? (
        <p style={{ fontSize: 12.5, color: '#5a554c', margin: 0 }}>No activity in this date range yet.</p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${series.length}, minmax(6px, 1fr))`,
            gap: 4,
            alignItems: 'end',
            height: 150,
            paddingTop: 12,
          }}
        >
          {series.map((d) => {
            const val = Number(d[dataKey] || 0);
            const hPct = Math.max(val > 0 ? 6 : 2, (val / max) * 100);
            const tip = secondaryKey
              ? `${d.label}: ${formatVal(val)} (${d[secondaryKey]} ${secondaryKey})`
              : `${d.label}: ${formatVal(val)}`;
            return (
              <div
                key={d.date}
                title={tip}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  height: '100%',
                  gap: 4,
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: `${hPct}%`,
                    background: val > 0 ? color : '#eae4d8',
                    borderRadius: '5px 5px 2px 2px',
                    border: val > 0 ? '1px solid #161616' : 'none',
                    transition: 'height 0.25s ease',
                  }}
                />
              </div>
            );
          })}
        </div>
      )}
      {series.length > 0 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 10.5,
            fontWeight: 700,
            color: '#6b6356',
            marginTop: 6,
          }}
        >
          <span>{series[0]?.label}</span>
          <span>{series[Math.floor(series.length / 2)]?.label}</span>
          <span>{series[series.length - 1]?.label}</span>
        </div>
      )}
    </section>
  );
}

export default function AnalyticsV1Page({ onNotify }) {
  const [moduleId, setModuleId] = useState('overview');
  const [range, setRange] = useState('30d');
  const [loading, setLoading] = useState(false);

  // Module 01 state
  const [overview, setOverview] = useState(null);

  // Module 02 state
  const [visitors, setVisitors] = useState([]);
  const [visType, setVisType] = useState('All');
  const [visDevice, setVisDevice] = useState('All');
  const [visQuery, setVisQuery] = useState('');

  // Module 03 state
  const [selectedVisitorId, setSelectedVisitorId] = useState('');
  const [journey, setJourney] = useState(null);

  // Module 04 state
  const [funnelDevice, setFunnelDevice] = useState('All');
  const [funnel, setFunnel] = useState(null);

  // Module 05 state
  const [prodRows, setProdRows] = useState([]);
  const [prodView, setProdView] = useState('all');

  const loadModule = async (target = moduleId) => {
    setLoading(true);
    try {
      if (target === 'overview') {
        const res = await api.analyticsOverview(range);
        setOverview(res.data);
      } else if (target === 'visitors' || target === 'journey') {
        const qs = new URLSearchParams({
          range,
          type: visType,
          device: visDevice,
          q: visQuery,
        }).toString();
        const res = await api.analyticsVisitors(`?${qs}`);
        const list = res.data || [];
        setVisitors(list);
        if (target === 'journey') {
          const vid = selectedVisitorId || list[0]?.visitorId || '';
          if (vid) {
            setSelectedVisitorId(vid);
            const jr = await api.analyticsJourney(vid);
            setJourney(jr.data);
          } else {
            setJourney(null);
          }
        }
      } else if (target === 'funnel') {
        const res = await api.analyticsFunnel(range, funnelDevice);
        setFunnel(res.data);
      } else if (target === 'products') {
        const res = await api.analyticsProducts(range);
        setProdRows(res.data || []);
      }
    } catch (err) {
      onNotify?.(`Analytics error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadModule(moduleId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduleId, range, visType, visDevice, funnelDevice]);

  const openVisitorJourney = async (vid) => {
    setSelectedVisitorId(vid);
    setModuleId('journey');
    setLoading(true);
    try {
      const jr = await api.analyticsJourney(vid);
      setJourney(jr.data);
    } catch (err) {
      onNotify?.(`Journey error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = useMemo(() => {
    const list = [...prodRows];
    if (prodView === 'most_viewed') return list.sort((a, b) => b.views - a.views);
    if (prodView === 'best_selling') return list.sort((a, b) => b.unitsSold - a.unitsSold);
    if (prodView === 'highest_revenue') return list.sort((a, b) => b.revenue - a.revenue);
    if (prodView === 'high_view_low_buy') {
      return list
        .filter((p) => p.views > 0 && p.conversionRate < 5)
        .sort((a, b) => b.views - a.views);
    }
    if (prodView === 'high_cart_low_buy') {
      return list
        .filter((p) => p.addToCart > 0 && p.unitsSold < p.addToCart)
        .sort((a, b) => b.addToCart - b.unitsSold - (a.addToCart - a.unitsSold));
    }
    return list;
  }, [prodRows, prodView]);

  const curr = overview?.current || {};
  const deltas = overview?.deltas || {};

  return (
    <div className="dash-content">
      {/* V1 Module Switcher + Global Date Filter */}
      <div
        className="dash-panel"
        style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {MODULES.map((m) => {
              const Icon = m.icon;
              const active = moduleId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setModuleId(m.id)}
                  className={`filter-chip ${active ? 'active' : ''}`}
                  style={{ gap: 6, padding: '7px 12px', fontSize: 12 }}
                >
                  <span style={{ opacity: 0.65, fontSize: 10.5 }}>{m.num}</span>
                  <Icon size={13} />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`filter-chip ${range === r.id ? 'active' : ''}`}
                style={{ padding: '5px 10px', fontSize: 11 }}
                onClick={() => setRange(r.id)}
              >
                {r.label}
              </button>
            ))}
            <button
              type="button"
              className="icon-btn"
              style={{ width: 32, height: 32 }}
              onClick={() => loadModule(moduleId)}
              title="Refresh analytics"
            >
              <RefreshCw size={14} className={loading ? 'spin' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* ================= 01. ANALYTICS OVERVIEW ================= */}
      {moduleId === 'overview' && (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
              gap: 12,
            }}
          >
            {[
              { label: 'Total Visitors', val: curr.totalVisitors ?? 0, key: 'totalVisitors' },
              { label: 'Unique Visitors', val: curr.uniqueVisitors ?? 0, key: 'uniqueVisitors' },
              { label: 'Total Sessions', val: curr.totalSessions ?? 0, key: 'totalSessions' },
              { label: 'Returning Visitors', val: curr.returningVisitors ?? 0, key: 'returningVisitors' },
              { label: 'Page Views', val: curr.pageViews ?? 0, key: 'pageViews' },
              { label: 'Product Views', val: curr.productViews ?? 0, key: 'productViews' },
              { label: 'Add to Cart', val: curr.addToCart ?? 0, key: 'addToCart' },
              { label: 'Checkout Started', val: curr.checkoutStarted ?? 0, key: 'checkoutStarted' },
              { label: 'Total Orders', val: curr.totalOrders ?? 0, key: 'totalOrders' },
              { label: 'Total Revenue', val: `₹${(curr.totalRevenue ?? 0).toLocaleString('en-IN')}`, key: 'totalRevenue' },
              { label: 'Conversion Rate', val: `${curr.conversionRate ?? 0}%`, key: 'conversionRate' },
              { label: 'Avg. Order Value', val: `₹${(curr.aov ?? 0).toLocaleString('en-IN')}`, key: 'aov' },
            ].map((kpi) => (
              <div
                key={kpi.key}
                className="dash-panel"
                style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 6 }}
              >
                <span style={{ fontSize: 11, fontWeight: 700, color: '#6b6356', textTransform: 'uppercase' }}>
                  {kpi.label}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <strong style={{ fontSize: 22, fontWeight: 800 }}>{kpi.val}</strong>
                  {range !== 'all' && <DeltaPill value={deltas[kpi.key]} />}
                </div>
              </div>
            ))}
          </div>

          <div className="dash-split-2">
            <MiniBarChart
              series={overview?.series || []}
              dataKey="pageViews"
              secondaryKey="visitors"
              color="#ffc71f"
              label="Daily Traffic (Page Views)"
            />
            <MiniBarChart
              series={overview?.series || []}
              dataKey="revenue"
              secondaryKey="orders"
              color="#22c55e"
              label="Daily Revenue (₹)"
              formatVal={(v) => `₹${Number(v).toLocaleString('en-IN')}`}
            />
          </div>
        </>
      )}

      {/* ================= 02. VISITORS & SESSIONS ================= */}
      {moduleId === 'visitors' && (
        <section className="dash-panel">
          <div className="dash-panel-head">
            <div>
              <h2>Visitors &amp; Sessions ({visitors.length})</h2>
              <p>Click any visitor ID to inspect their complete cross-session Customer Journey</p>
            </div>
          </div>

          <div className="adm-filter-toolbar">
            <div className="adm-filter-top">
              <div className="adm-search-premium">
                <Search size={14} color="#6b6356" />
                <input
                  placeholder="Search visitor ID, source, city, landing page..."
                  value={visQuery}
                  onChange={(e) => setVisQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadModule('visitors')}
                />
              </div>
              <button type="button" className="btn-ghost-dark" onClick={() => loadModule('visitors')}>
                Apply
              </button>
            </div>
            <div className="adm-filter-grid">
              <div className="adm-fgroup">
                <label>Visitor Type</label>
                <select value={visType} onChange={(e) => setVisType(e.target.value)}>
                  <option value="All">All Visitors</option>
                  <option value="New">New</option>
                  <option value="Returning">Returning</option>
                </select>
              </div>
              <div className="adm-fgroup">
                <label>Device</label>
                <select value={visDevice} onChange={(e) => setVisDevice(e.target.value)}>
                  <option value="All">All Devices</option>
                  <option value="Mobile">Mobile</option>
                  <option value="Desktop">Desktop</option>
                  <option value="Tablet">Tablet</option>
                </select>
              </div>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Visitor ID</th>
                  <th>Type</th>
                  <th>First / Last Visit</th>
                  <th>Sessions</th>
                  <th>Duration</th>
                  <th>Pages / Sess</th>
                  <th>Landing → Exit</th>
                  <th>Source</th>
                  <th>Device / Browser</th>
                  <th>Location</th>
                </tr>
              </thead>
              <tbody>
                {visitors.length === 0 ? (
                  <tr>
                    <td colSpan={10} style={{ textAlign: 'center', padding: 28, color: '#5a554c', fontWeight: 600 }}>
                      No visitor sessions tracked yet — browse your storefront to start collecting live analytics!
                    </td>
                  </tr>
                ) : (
                  visitors.map((v) => (
                    <tr
                      key={v.visitorId}
                      style={{ cursor: 'pointer' }}
                      onClick={() => openVisitorJourney(v.visitorId)}
                    >
                      <td>
                        <strong style={{ fontFamily: 'monospace', fontSize: 12, color: '#1d4ed8' }}>
                          {v.visitorId}
                        </strong>
                      </td>
                      <td>
                        <span
                          className="adm-mini-chip"
                          style={{
                            background: v.visitorType === 'Returning' ? '#fff9e6' : '#edf9f1',
                            borderColor: v.visitorType === 'Returning' ? '#f59e0b' : '#22c55e',
                          }}
                        >
                          {v.visitorType}
                        </span>
                      </td>
                      <td style={{ fontSize: 11.5 }}>
                        <div>{fmtDateTime(v.firstVisit)}</div>
                        <div className="dash-muted">{fmtDateTime(v.lastVisit)}</div>
                      </td>
                      <td><strong>{v.sessionCount}</strong></td>
                      <td>{fmtDuration(v.avgDurationSec)}</td>
                      <td>{v.pagesPerSession}</td>
                      <td style={{ fontSize: 11.5 }}>
                        <div style={{ fontFamily: 'monospace' }}>{v.landingPage}</div>
                        <div className="dash-muted" style={{ fontFamily: 'monospace' }}>→ {v.exitPage}</div>
                      </td>
                      <td><span className="adm-mini-chip">{v.trafficSource}</span></td>
                      <td style={{ fontSize: 12 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <DeviceIcon device={v.device} /> {v.device} · {v.browser}
                        </span>
                      </td>
                      <td style={{ fontSize: 11.5 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Globe size={12} /> {v.location}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ================= 03. CUSTOMER JOURNEY ================= */}
      {moduleId === 'journey' && (
        <div className="dash-split-2">
          <section className="dash-panel">
            <div className="dash-panel-head">
              <div>
                <h2>Select Visitor</h2>
                <p>Cross-session activity timeline</p>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 540, overflowY: 'auto' }}>
              {visitors.length === 0 ? (
                <p style={{ fontSize: 12.5, color: '#5a554c', margin: 0 }}>No visitors recorded yet.</p>
              ) : (
                visitors.map((v) => {
                  const active = selectedVisitorId === v.visitorId;
                  return (
                    <button
                      key={v.visitorId}
                      type="button"
                      onClick={() => openVisitorJourney(v.visitorId)}
                      style={{
                        textAlign: 'left',
                        padding: '10px 12px',
                        borderRadius: 12,
                        border: active ? '2px solid #161616' : '1.5px solid #e6dfd1',
                        background: active ? '#fff9e6' : '#fcfaf6',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: 12, fontFamily: 'monospace' }}>{v.visitorId}</strong>
                        <span className="adm-mini-chip">{v.visitorType}</span>
                      </div>
                      <div style={{ fontSize: 11, color: '#5a554c', marginTop: 3 }}>
                        {v.sessionCount} session(s) · {v.trafficSource} · {v.location}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          <section className="dash-panel">
            {!journey ? (
              <p style={{ margin: 0, fontSize: 13, color: '#5a554c', fontWeight: 600 }}>
                Select a visitor on the left to view their complete journey.
              </p>
            ) : (
              <>
                <div className="dash-panel-head">
                  <div>
                    <h2 style={{ fontFamily: 'monospace', fontSize: 16 }}>{journey.visitor.visitorId}</h2>
                    <p>
                      {journey.sessions.length} session(s) · {journey.timeline.length} tracked events
                    </p>
                  </div>
                </div>

                <div className="dash-form-2" style={{ marginBottom: 16 }}>
                  <div className="adm-rate-box" style={{ margin: 0 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 800, color: '#6b6356', textTransform: 'uppercase' }}>
                      First-Touch Source
                    </div>
                    <strong style={{ fontSize: 14 }}>{journey.visitor.firstTouchSource || 'Direct'}</strong>
                  </div>
                  <div className="adm-rate-box" style={{ margin: 0 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 800, color: '#6b6356', textTransform: 'uppercase' }}>
                      Last-Touch Source
                    </div>
                    <strong style={{ fontSize: 14 }}>{journey.visitor.lastTouchSource || 'Direct'}</strong>
                  </div>
                </div>

                {journey.sessions.length > 0 && (
                  <div style={{ marginBottom: 16 }}>
                    <h3 style={{ fontSize: 12.5, margin: '0 0 8px', textTransform: 'uppercase', color: '#5a554c' }}>
                      Session History ({journey.sessions.length})
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {journey.sessions.map((s) => (
                        <div
                          key={s.sessionId}
                          style={{
                            padding: '8px 10px',
                            borderRadius: 10,
                            background: '#fcfaf6',
                            border: '1px solid #e6dfd1',
                            fontSize: 11.5,
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: 8,
                            flexWrap: 'wrap',
                          }}
                        >
                          <span>
                            <strong>{fmtDateTime(s.startedAt)}</strong> · {s.landingPage} → {s.exitPage}
                          </span>
                          <span className="dash-muted">
                            {s.pageViews || 0} pages · {fmtDuration(s.durationSec)} · {s.source}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <h3 style={{ fontSize: 12.5, margin: '0 0 10px', textTransform: 'uppercase', color: '#5a554c' }}>
                  Activity Timeline
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {journey.timeline.map((ev, i) => {
                    const meta = EVENT_META[ev.type] || EVENT_META.page_view;
                    const Icon = meta.icon;
                    return (
                      <div
                        key={`${ev.eventId || i}`}
                        style={{
                          display: 'flex',
                          gap: 10,
                          padding: '10px 12px',
                          borderRadius: 12,
                          background: meta.bg,
                          border: `1px solid ${meta.color}33`,
                        }}
                      >
                        <span
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: 8,
                            background: '#fff',
                            color: meta.color,
                            border: `1.5px solid ${meta.color}44`,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Icon size={14} />
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                            <strong style={{ fontSize: 12.5, color: meta.color }}>{meta.label}</strong>
                            <span style={{ fontSize: 11, color: '#6b6356' }}>{fmtDateTime(ev.createdAt)}</span>
                          </div>
                          <div style={{ fontSize: 12, color: '#2b2722', marginTop: 2 }}>
                            {ev.productTitle && <span><strong>{ev.productTitle}</strong> · </span>}
                            {ev.query && <span>Searched: <strong>&ldquo;{ev.query}&rdquo;</strong> · </span>}
                            {ev.orderId && <span>Order <strong>{ev.orderId}</strong> · </span>}
                            {ev.revenue != null && <span><strong>₹{ev.revenue}</strong> · </span>}
                            {ev.reason && <span style={{ color: '#b91c1c' }}>{ev.reason} · </span>}
                            <span className="dash-muted" style={{ fontFamily: 'monospace' }}>{ev.path}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* ================= 04. CONVERSION FUNNEL ================= */}
      {moduleId === 'funnel' && (
        <section className="dash-panel">
          <div className="dash-panel-head">
            <div>
              <h2>Conversion Funnel</h2>
              <p>Unique visitors progressing through every stage (with conversion &amp; drop-off %)</p>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {['All', 'Mobile', 'Desktop', 'Tablet'].map((dev) => (
                <button
                  key={dev}
                  type="button"
                  className={`filter-chip ${funnelDevice === dev ? 'active' : ''}`}
                  style={{ padding: '5px 11px', fontSize: 11.5 }}
                  onClick={() => setFunnelDevice(dev)}
                >
                  {dev}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {(funnel?.stages || []).map((st, idx) => {
              const widthPct =
                funnel?.totalVisitors > 0
                  ? Math.max(st.visitors > 0 ? 4 : 0, (st.visitors / funnel.totalVisitors) * 100)
                  : 0;
              return (
                <div
                  key={st.key}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: st.isBranch ? '1.5px dashed #dc2626' : '1.5px solid #e6dfd1',
                    background: st.isBranch ? '#fef2f2' : '#fcfaf6',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      marginBottom: 8,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="adm-mini-chip" style={{ background: '#161616', color: '#ffc71f' }}>
                        {st.isBranch ? '!' : idx + 1}
                      </span>
                      <strong style={{ fontSize: 13.5 }}>{st.label}</strong>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12, fontWeight: 700 }}>
                      <span><strong>{st.visitors}</strong> visitors</span>
                      <span style={{ color: '#15803d' }}>Conv: {st.conversionPct}%</span>
                      {!st.isBranch && idx > 0 && (
                        <span style={{ color: '#b91c1c' }}>Drop-off: {st.dropOffPct}%</span>
                      )}
                    </div>
                  </div>
                  <div style={{ height: 10, borderRadius: 999, background: '#eae4d8', overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${widthPct}%`,
                        background: st.isBranch ? '#dc2626' : st.key === 'purchase_completed' ? '#16a34a' : '#ffc71f',
                        borderRadius: 999,
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ================= 05. PRODUCT ANALYTICS ================= */}
      {moduleId === 'products' && (
        <section className="dash-panel">
          <div className="dash-panel-head">
            <div>
              <h2>Product Analytics ({filteredProducts.length})</h2>
              <p>Engagement, cart behavior, units sold, revenue &amp; conversion bottlenecks</p>
            </div>
          </div>

          <div className="filter-chips" style={{ marginBottom: 14 }}>
            {[
              { id: 'all', label: 'All Products' },
              { id: 'most_viewed', label: 'Most Viewed' },
              { id: 'best_selling', label: 'Best Selling' },
              { id: 'highest_revenue', label: 'Highest Revenue' },
              { id: 'high_view_low_buy', label: 'High Views / Low Purchases' },
              { id: 'high_cart_low_buy', label: 'High Cart / Low Purchases' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`filter-chip ${prodView === tab.id ? 'active' : ''}`}
                style={{ fontSize: 11.5, padding: '6px 12px' }}
                onClick={() => setProdView(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Views</th>
                  <th>Unique Viewers</th>
                  <th>Add to Cart</th>
                  <th>Removed</th>
                  <th>Units Sold</th>
                  <th>Revenue</th>
                  <th>Conv. Rate</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: 26, color: '#5a554c', fontWeight: 600 }}>
                      No products match this filter yet.
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((p) => (
                    <tr key={p.productId}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          {p.image && <img src={p.image} alt={p.title} className="dash-prod-thumb" />}
                          <div className="dash-cust-cell">
                            <strong>{p.title}</strong>
                            <span>₹{p.price} · {p.category}</span>
                          </div>
                        </div>
                      </td>
                      <td><strong>{p.views}</strong></td>
                      <td>{p.uniqueViewers}</td>
                      <td style={{ color: '#0f766e', fontWeight: 700 }}>{p.addToCart}</td>
                      <td style={{ color: p.removeFromCart > 0 ? '#b45309' : '#6b6356' }}>{p.removeFromCart}</td>
                      <td><strong>{p.unitsSold}</strong></td>
                      <td><strong>₹{p.revenue.toLocaleString('en-IN')}</strong></td>
                      <td>
                        <span
                          className="adm-mini-chip"
                          style={{
                            background: p.conversionRate >= 5 ? '#edf9f1' : '#fcfaf6',
                            borderColor: p.conversionRate >= 5 ? '#22c55e' : '#d5ccb9',
                          }}
                        >
                          {p.conversionRate}%
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
