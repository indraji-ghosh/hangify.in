import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Clock,
  Download,
  FolderPlus,
  IndianRupee,
  Package,
  Plus,
  ShoppingBag,
  Truck,
  Users,
} from 'lucide-react';
import { BarChart, StatusBadge } from '../components/AdminUI.jsx';

export default function OverviewPage({
  orders,
  products,
  categories,
  customers,
  onNavigate,
  onOpenOrder,
  onOpenAddProduct,
  onOpenExportSales,
}) {
  const [range, setRange] = useState('monthly');

  const stats = useMemo(() => {
    const validOrders = orders.filter((o) => !['Cancelled', 'Refunded'].includes(o.status));
    const totalRevenue = validOrders.reduce((s, o) => s + o.payment.finalAmount, 0);
    const todayOrders = orders.filter((o) => o.daysAgo === 0);
    const todayRevenue = todayOrders
      .filter((o) => !['Cancelled', 'Refunded'].includes(o.status))
      .reduce((s, o) => s + o.payment.finalAmount, 0);
    const monthlyRevenue = orders
      .filter((o) => o.daysAgo <= 30 && !['Cancelled', 'Refunded'].includes(o.status))
      .reduce((s, o) => s + o.payment.finalAmount, 0);
    const prevMonthRevenue = orders
      .filter((o) => o.daysAgo > 30 && o.daysAgo <= 60 && !['Cancelled', 'Refunded'].includes(o.status))
      .reduce((s, o) => s + o.payment.finalAmount, 0);

    const countBy = (arr) => orders.filter((o) => arr.includes(o.status)).length;
    const codOrders = orders.filter((o) => o.payment.method === 'COD').length;
    const prepaidOrders = orders.length - codOrders;

    return {
      totalRevenue,
      todayRevenue,
      monthlyRevenue,
      prevMonthDelta:
        prevMonthRevenue > 0
          ? Math.round(((monthlyRevenue - prevMonthRevenue) / prevMonthRevenue) * 100)
          : 100,
      totalOrders: orders.length,
      todayOrders: todayOrders.length,
      pendingOrders: countBy(['New', 'Confirmed']),
      processingOrders: countBy(['Processing', 'Packed', 'Ready to ship']),
      shippedOrders: countBy(['Shipped', 'Out for delivery']),
      deliveredOrders: countBy(['Delivered']),
      cancelledOrders: countBy(['Cancelled', 'Returned', 'Refunded']),
      totalCustomers: customers.length,
      aov: validOrders.length ? Math.round(totalRevenue / validOrders.length) : 0,
      codOrders,
      prepaidOrders,
    };
  }, [orders, customers]);

  const series = useMemo(() => {
    const bucket = (label, predicate) => {
      const subset = orders.filter(predicate);
      const rev = subset
        .filter((o) => !['Cancelled', 'Refunded'].includes(o.status))
        .reduce((s, o) => s + o.payment.finalAmount, 0);
      return { label, revenue: rev, orders: subset.length, sub: `${subset.length} orders` };
    };
    if (range === 'daily') {
      return [
        bucket('D-6', (o) => o.daysAgo === 6),
        bucket('D-5', (o) => o.daysAgo === 5),
        bucket('D-4', (o) => o.daysAgo === 4),
        bucket('D-3', (o) => o.daysAgo === 3),
        bucket('D-2', (o) => o.daysAgo === 2),
        bucket('Yest', (o) => o.daysAgo === 1),
        bucket('Today', (o) => o.daysAgo === 0),
      ];
    }
    if (range === 'weekly') {
      return [
        bucket('W-4', (o) => o.daysAgo >= 22 && o.daysAgo <= 35),
        bucket('W-3', (o) => o.daysAgo >= 15 && o.daysAgo <= 21),
        bucket('W-2', (o) => o.daysAgo >= 8 && o.daysAgo <= 14),
        bucket('This Wk', (o) => o.daysAgo <= 7),
      ];
    }
    if (range === 'yearly') {
      return [
        bucket('Q3', (o) => o.daysAgo > 60),
        bucket('Nov', (o) => o.daysAgo > 28 && o.daysAgo <= 60),
        bucket('Dec', (o) => o.daysAgo <= 28),
      ];
    }
    return [
      bucket('Nov 20–30', (o) => o.daysAgo >= 28 && o.daysAgo <= 45),
      bucket('Dec 1–10', (o) => o.daysAgo >= 18 && o.daysAgo <= 27),
      bucket('Dec 11–20', (o) => o.daysAgo >= 8 && o.daysAgo <= 17),
      bucket('Dec 21–29', (o) => o.daysAgo <= 7),
    ];
  }, [orders, range]);

  const byProduct = useMemo(() => {
    const map = {};
    orders.forEach((o) => {
      if (['Cancelled', 'Refunded'].includes(o.status)) return;
      o.items.forEach((i) => {
        if (!map[i.productId]) map[i.productId] = { title: i.title, revenue: 0, units: 0 };
        map[i.productId].revenue += i.unitPrice * i.qty;
        map[i.productId].units += i.qty;
      });
    });
    return Object.values(map).sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  }, [orders]);

  const byCategory = useMemo(() => {
    const map = {};
    orders.forEach((o) => {
      if (['Cancelled', 'Refunded'].includes(o.status)) return;
      o.items.forEach((i) => {
        const prod = products.find((p) => p.id === i.productId);
        const cat = prod?.category || 'other';
        map[cat] = (map[cat] || 0) + i.unitPrice * i.qty;
      });
    });
    const tot = Object.values(map).reduce((s, v) => s + v, 0) || 1;
    return Object.entries(map)
      .map(([name, revenue]) => ({ name, revenue, pct: Math.round((revenue / tot) * 100) }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [orders, products]);

  const byCollection = useMemo(() => {
    const map = {};
    orders.forEach((o) => {
      if (['Cancelled', 'Refunded'].includes(o.status)) return;
      o.items.forEach((i) => {
        const prod = products.find((p) => p.id === i.productId);
        const col = prod?.collection || 'Standard';
        map[col] = (map[col] || 0) + i.unitPrice * i.qty;
      });
    });
    const tot = Object.values(map).reduce((s, v) => s + v, 0) || 1;
    return Object.entries(map)
      .map(([name, revenue]) => ({ name, revenue, pct: Math.round((revenue / tot) * 100) }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [orders, products]);

  const byPayment = useMemo(() => {
    const map = {};
    orders.forEach((o) => {
      const m = o.payment.method;
      map[m] = (map[m] || 0) + 1;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [orders]);

  const attentionOrders = orders.filter((o) =>
    ['New', 'Cancelled', 'Returned', 'Refunded'].includes(o.status) || o.shipping.status === 'RTO'
  );
  const refundOrders = orders.filter((o) => ['Cancelled', 'Returned', 'Refunded'].includes(o.status));
  const maxProdRev = Math.max(1, ...byProduct.map((p) => p.revenue));

  const kpis = [
    { label: 'Total Revenue', val: `₹${stats.totalRevenue.toLocaleString('en-IN')}`, sub: 'Excluding cancelled/refunded', icon: IndianRupee, hl: true },
    { label: "Today's Revenue", val: `₹${stats.todayRevenue.toLocaleString('en-IN')}`, sub: `${stats.todayOrders} order(s) today`, icon: IndianRupee },
    { label: 'Monthly Revenue', val: `₹${stats.monthlyRevenue.toLocaleString('en-IN')}`, sub: `${stats.prevMonthDelta >= 0 ? '+' : ''}${stats.prevMonthDelta}% vs prev period`, icon: ArrowUpRight },
    { label: 'Total Orders', val: stats.totalOrders, sub: 'All-time tracked orders', icon: ShoppingBag },
    { label: "Today's Orders", val: stats.todayOrders, sub: 'Placed today', icon: Clock },
    { label: 'Pending Orders', val: stats.pendingOrders, sub: 'New & Confirmed', icon: AlertCircle },
    { label: 'Processing', val: stats.processingOrders, sub: 'Packed / Ready to ship', icon: Package },
    { label: 'Shipped', val: stats.shippedOrders, sub: 'In transit / Out for deliv.', icon: Truck },
    { label: 'Delivered', val: stats.deliveredOrders, sub: 'Completed deliveries', icon: ShoppingBag },
    { label: 'Cancelled / RTO', val: stats.cancelledOrders, sub: 'Cancelled, Returned, Refund', icon: AlertCircle },
    { label: 'Total Customers', val: stats.totalCustomers, sub: `${categories.length} categories active`, icon: Users },
    { label: 'Avg. Order Value', val: `₹${stats.aov}`, sub: 'Live valid orders', icon: IndianRupee },
  ];

  return (
    <div className="dash-content">
      {/* Quick Actions */}
      <div className="adm-quick-bar">
        <button type="button" className="btn-comic" onClick={onOpenAddProduct}>
          <Plus size={14} strokeWidth={2.8} /> Add New Product
        </button>
        <button type="button" className="btn-ghost-dark" onClick={() => onNavigate('categories')}>
          <FolderPlus size={14} /> Create Category
        </button>
        <button type="button" className="btn-ghost-dark" onClick={() => onNavigate('orders', 'New')}>
          <Clock size={14} /> View Pending ({stats.pendingOrders})
        </button>
        <button type="button" className="btn-ghost-dark" onClick={onOpenExportSales}>
          <Download size={14} /> Export Sales Report
        </button>
        <button type="button" className="btn-ghost-dark" onClick={() => onNavigate('shipping')}>
          <Truck size={14} /> Manage Shipping
        </button>
      </div>

      {/* 12 KPI Cards */}
      <div className="adm-kpi-12">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <article className={`dash-kpi-card ${k.hl ? 'highlight' : ''}`} key={k.label}>
              <div className="dash-kpi-top">
                <span>{k.label}</span>
                <span className={`dash-kpi-icon ${k.hl ? 'dark' : ''}`}>
                  <Icon size={14} strokeWidth={2.4} />
                </span>
              </div>
              <strong className="dash-kpi-val" style={{ fontSize: 22 }}>{k.val}</strong>
              <span className="dash-kpi-delta">{k.sub}</span>
            </article>
          );
        })}
      </div>

      {/* Revenue + Order Volume Graphs */}
      <div className="dash-split-2">
        <section className="dash-panel">
          <div className="dash-panel-head">
            <div>
              <h2>Revenue Graph</h2>
              <p>Live revenue computed directly from orders</p>
            </div>
            <div className="dash-range-pills">
              {['daily', 'weekly', 'monthly', 'yearly'].map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`dash-range-btn ${range === r ? 'active' : ''}`}
                  onClick={() => setRange(r)}
                >
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <BarChart series={series} valueKey="revenue" formatVal={(v) => `₹${v.toLocaleString('en-IN')}`} />
        </section>

        <section className="dash-panel">
          <div className="dash-panel-head">
            <div>
              <h2>Order Volume</h2>
              <p>Orders placed per {range} bucket</p>
            </div>
          </div>
          <BarChart series={series} valueKey="orders" formatVal={(v) => `${v} orders`} />
        </section>
      </div>

      {/* Sales Breakdowns */}
      <div className="adm-grid-3">
        <section className="dash-panel">
          <div className="dash-panel-head">
            <div><h2>Sales by Product</h2><p>Top revenue A4 frame sets</p></div>
          </div>
          <div className="dash-progress-list">
            {byProduct.map((p) => (
              <div key={p.title} className="dash-prog-row">
                <div className="dash-prog-meta">
                  <strong style={{ maxWidth: '64%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.title}</strong>
                  <span>₹{p.revenue.toLocaleString('en-IN')} ({p.units})</span>
                </div>
                <div className="progress-track"><div className="progress-fill" style={{ width: `${Math.round((p.revenue / maxProdRev) * 100)}%` }} /></div>
              </div>
            ))}
          </div>
        </section>

        <section className="dash-panel">
          <div className="dash-panel-head">
            <div><h2>Sales by Category &amp; Collection</h2><p>Share of gross valid revenue</p></div>
          </div>
          <div className="dash-progress-list">
            {byCategory.map((c) => (
              <div key={c.name} className="dash-prog-row">
                <div className="dash-prog-meta">
                  <strong style={{ textTransform: 'capitalize' }}>{c.name}</strong>
                  <span>₹{c.revenue.toLocaleString('en-IN')} ({c.pct}%)</span>
                </div>
                <div className="progress-track"><div className="progress-fill" style={{ width: `${c.pct}%` }} /></div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 14, paddingTop: 10, borderTop: '1px dashed #d7cebc' }}>
            <div style={{ fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', color: '#5a554c', marginBottom: 6 }}>Collections</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {byCollection.map((c) => (
                <span key={c.name} className="adm-mini-chip">
                  {c.name}: <strong>{c.pct}%</strong>
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="dash-panel">
          <div className="dash-panel-head">
            <div><h2>Payment Methods</h2><p>COD vs Prepaid split</p></div>
          </div>
          <div className="adm-cod-box">
            <div>
              <span>Prepaid</span>
              <strong>{stats.prepaidOrders} ({Math.round((stats.prepaidOrders / Math.max(1, stats.totalOrders)) * 100)}%)</strong>
            </div>
            <div>
              <span>COD</span>
              <strong>{stats.codOrders} ({Math.round((stats.codOrders / Math.max(1, stats.totalOrders)) * 100)}%)</strong>
            </div>
          </div>
          <div className="dash-progress-list" style={{ marginTop: 12 }}>
            {byPayment.map(([method, cnt]) => (
              <div key={method} className="dash-prog-row">
                <div className="dash-prog-meta">
                  <strong>{method}</strong>
                  <span>{cnt} orders</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${Math.round((cnt / Math.max(1, stats.totalOrders)) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Recent Activity */}
      <div className="adm-grid-3">
        <section className="dash-panel">
          <div className="dash-panel-head">
            <div><h2>Latest Orders</h2></div>
            <button type="button" className="section-link" onClick={() => onNavigate('orders')}>All →</button>
          </div>
          <div className="adm-feed">
            {orders.slice(0, 5).map((o) => {
              const cust = customers.find((c) => c.id === o.customerId);
              return (
                <button key={o.id} type="button" className="adm-feed-item" onClick={() => onOpenOrder(o.id)}>
                  <div>
                    <strong>{o.id} · {cust?.name || 'Guest'}</strong>
                    <span>₹{o.payment.finalAmount} · {o.createdAt}</span>
                  </div>
                  <StatusBadge value={o.status} />
                </button>
              );
            })}
          </div>
        </section>

        <section className="dash-panel">
          <div className="dash-panel-head">
            <div><h2>Orders Needing Attention</h2></div>
          </div>
          <div className="adm-feed">
            {attentionOrders.slice(0, 5).map((o) => (
              <button key={o.id} type="button" className="adm-feed-item" onClick={() => onOpenOrder(o.id)}>
                <div>
                  <strong>{o.id} · {o.items[0]?.title}</strong>
                  <span>{o.shipping.status} · {o.payment.method}</span>
                </div>
                <StatusBadge value={o.status} />
              </button>
            ))}
          </div>
          <div style={{ marginTop: 12, fontSize: 11.5, fontWeight: 700, color: '#5a554c' }}>
            Refunds / Cancellations: <strong>{refundOrders.length}</strong> orders
          </div>
        </section>

        <section className="dash-panel">
          <div className="dash-panel-head">
            <div><h2>Recent Customers &amp; Products</h2></div>
          </div>
          <div className="adm-feed">
            {customers.slice(-3).reverse().map((c) => (
              <button key={c.id} type="button" className="adm-feed-item" onClick={() => onNavigate('customers')}>
                <div>
                  <strong>{c.name}</strong>
                  <span>{c.email} · Joined {c.registeredAt}</span>
                </div>
                <StatusBadge value={c.status} />
              </button>
            ))}
            {products.slice(0, 2).map((p) => (
              <button key={p.id} type="button" className="adm-feed-item" onClick={() => onNavigate('products')}>
                <div>
                  <strong>{p.title}</strong>
                  <span>₹{p.price} · Added {p.createdAt || 'Recently'}</span>
                </div>
                <StatusBadge value={p.status || 'Published'} />
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
