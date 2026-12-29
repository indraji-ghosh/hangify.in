import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { BarChart, ExportModal } from '../components/AdminUI.jsx';

export function AnalyticsReportsPage({
  mode = 'analytics',
  orders,
  products,
  categories,
  customers,
  onNotify,
}) {
  const [dateRange, setDateRange] = useState('30');
  const [reportTab, setReportTab] = useState('sales');
  const [exportCfg, setExportCfg] = useState(null);

  const scopedOrders = useMemo(() => {
    if (dateRange === 'all') return orders;
    const maxDays = Number(dateRange);
    return orders.filter((o) => (o.daysAgo ?? 0) <= maxDays);
  }, [orders, dateRange]);

  const metrics = useMemo(() => {
    const valid = scopedOrders.filter((o) => !['Cancelled', 'Refunded'].includes(o.status));
    const gross = scopedOrders.reduce((s, o) => s + o.payment.subtotal, 0);
    const discounts = scopedOrders.reduce((s, o) => s + o.payment.productDiscount + o.payment.couponDiscount, 0);
    const refunds = scopedOrders.reduce((s, o) => s + (o.payment.refundAmount || 0), 0);
    const taxes = valid.reduce((s, o) => s + o.payment.taxAmount, 0);
    const shippingRev = valid.reduce((s, o) => s + o.payment.shippingCharge, 0);
    const net = valid.reduce((s, o) => s + o.payment.finalAmount, 0);
    const rtoCount = scopedOrders.filter((o) => o.shipping.status === 'RTO').length;
    const cod = scopedOrders.filter((o) => o.payment.method === 'COD').length;
    const prepaid = scopedOrders.length - cod;
    const returning = customers.filter((c) => orders.filter((o) => o.customerId === c.id).length >= 2).length;

    return {
      gross,
      net,
      discounts,
      refunds,
      taxes,
      shippingRev,
      aov: valid.length ? Math.round(net / valid.length) : 0,
      rtoPct: scopedOrders.length ? Math.round((rtoCount / scopedOrders.length) * 100) : 0,
      cod,
      prepaid,
      delivered: scopedOrders.filter((o) => o.status === 'Delivered').length,
      cancelled: scopedOrders.filter((o) => o.status === 'Cancelled').length,
      returned: scopedOrders.filter((o) => o.status === 'Returned').length,
      repeatRate: customers.length ? Math.round((returning / customers.length) * 100) : 0,
    };
  }, [scopedOrders, customers, orders]);

  const productPerf = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      map[p.id] = { id: p.id, title: p.title, category: p.category, units: 0, revenue: 0, orders: 0 };
    });
    scopedOrders.forEach((o) => {
      if (['Cancelled', 'Refunded'].includes(o.status)) return;
      o.items.forEach((i) => {
        if (!map[i.productId]) map[i.productId] = { id: i.productId, title: i.title, category: 'other', units: 0, revenue: 0, orders: 0 };
        map[i.productId].units += i.qty;
        map[i.productId].revenue += i.unitPrice * i.qty;
        map[i.productId].orders += 1;
      });
    });
    return Object.values(map).sort((a, b) => b.revenue - a.revenue);
  }, [products, scopedOrders]);

  const catPerf = useMemo(() => {
    const map = {};
    categories.forEach((c) => {
      map[c.slug] = { name: c.name, revenue: 0, orders: 0 };
    });
    scopedOrders.forEach((o) => {
      if (['Cancelled', 'Refunded'].includes(o.status)) return;
      o.items.forEach((i) => {
        const slug = products.find((p) => p.id === i.productId)?.category || 'cars';
        if (!map[slug]) map[slug] = { name: slug, revenue: 0, orders: 0 };
        map[slug].revenue += i.unitPrice * i.qty;
        map[slug].orders += 1;
      });
    });
    return Object.values(map).sort((a, b) => b.revenue - a.revenue);
  }, [categories, products, scopedOrders]);

  const chartBars = catPerf.slice(0, 6).map((c) => ({
    label: c.name.slice(0, 8),
    revenue: c.revenue,
    sub: `${c.orders} items`,
  }));

  const openReportExport = () => {
    if (reportTab === 'products') {
      setExportCfg({
        title: 'Product Report',
        filename: 'hangify_product_report',
        rows: productPerf,
        columns: [
          { key: 'title', label: 'Product' },
          { key: 'category', label: 'Category' },
          { key: 'orders', label: 'Orders' },
          { key: 'units', label: 'Units Sold' },
          { key: 'revenue', label: 'Revenue (₹)' },
        ],
      });
    } else if (reportTab === 'categories') {
      setExportCfg({
        title: 'Category Report',
        filename: 'hangify_category_report',
        rows: catPerf,
        columns: [
          { key: 'name', label: 'Category' },
          { key: 'orders', label: 'Items Sold' },
          { key: 'revenue', label: 'Revenue (₹)' },
        ],
      });
    } else {
      setExportCfg({
        title: 'Sales & Orders Report',
        filename: 'hangify_sales_report',
        rows: scopedOrders,
        columns: [
          { key: 'id', label: 'Order ID' },
          { key: 'createdAt', label: 'Date' },
          { key: 'subtotal', label: 'Subtotal', get: (o) => o.payment.subtotal },
          { key: 'discount', label: 'Discount', get: (o) => o.payment.productDiscount + o.payment.couponDiscount },
          { key: 'tax', label: 'Tax (₹)', get: (o) => o.payment.taxAmount },
          { key: 'shipping', label: 'Shipping (₹)', get: (o) => o.payment.shippingCharge },
          { key: 'final', label: 'Net Total (₹)', get: (o) => o.payment.finalAmount },
          { key: 'method', label: 'Payment', get: (o) => o.payment.method },
          { key: 'status', label: 'Status' },
        ],
      });
    }
  };

  return (
    <div className="dash-content">
      <div className="adm-quick-bar" style={{ justifyContent: 'space-between' }}>
        <div className="filter-chips">
          {[
            { id: '7', label: 'Last 7 Days' },
            { id: '30', label: 'Last 30 Days' },
            { id: '90', label: 'Last 90 Days' },
            { id: 'all', label: 'All Time' },
          ].map((r) => (
            <button key={r.id} type="button" className={`filter-chip ${dateRange === r.id ? 'active' : ''}`} onClick={() => setDateRange(r.id)}>
              {r.label}
            </button>
          ))}
        </div>
        <button type="button" className="btn-comic" style={{ padding: '8px 14px', fontSize: 11.5 }} onClick={openReportExport}>
          <Download size={14} /> Export Report (CSV / Excel / PDF)
        </button>
      </div>

      {/* Summary KPIs */}
      <div className="adm-kpi-12" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(145px,1fr))' }}>
        {[
          { label: 'Gross Sales', val: `₹${metrics.gross.toLocaleString('en-IN')}`, hl: true },
          { label: 'Net Sales', val: `₹${metrics.net.toLocaleString('en-IN')}` },
          { label: 'Discounts', val: `₹${metrics.discounts.toLocaleString('en-IN')}` },
          { label: 'Refunds', val: `₹${metrics.refunds.toLocaleString('en-IN')}` },
          { label: 'Taxes (GST)', val: `₹${metrics.taxes.toLocaleString('en-IN')}` },
          { label: 'Shipping Rev.', val: `₹${metrics.shippingRev.toLocaleString('en-IN')}` },
          { label: 'Avg Order Val.', val: `₹${metrics.aov}` },
          { label: 'RTO %', val: `${metrics.rtoPct}%` },
          { label: 'Repeat Rate', val: `${metrics.repeatRate}%` },
        ].map((k) => (
          <div key={k.label} className={`dash-kpi-card ${k.hl ? 'highlight' : ''}`}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#4c473f' }}>{k.label}</span>
            <strong className="dash-kpi-val" style={{ fontSize: 21 }}>{k.val}</strong>
          </div>
        ))}
      </div>

      {mode === 'analytics' && (
        <div className="dash-split-2">
          <section className="dash-panel">
            <div className="dash-panel-head"><div><h2>Category Revenue Comparison</h2></div></div>
            <BarChart series={chartBars} valueKey="revenue" formatVal={(v) => `₹${v.toLocaleString('en-IN')}`} />
          </section>
          <section className="dash-panel">
            <div className="dash-panel-head"><div><h2>Order Fulfillment Mix</h2></div></div>
            <div className="adm-kv-col">
              <div><span>Delivered Orders</span><strong>{metrics.delivered}</strong></div>
              <div><span>COD Orders</span><strong>{metrics.cod}</strong></div>
              <div><span>Prepaid Orders</span><strong>{metrics.prepaid}</strong></div>
              <div><span>Cancelled Orders</span><strong>{metrics.cancelled}</strong></div>
              <div><span>Returned / RTO</span><strong>{metrics.returned}</strong></div>
            </div>
          </section>
        </div>
      )}

      {/* Report Tabs */}
      <div className="dash-panel">
        <div className="dash-panel-head">
          <div className="filter-chips">
            {['sales', 'products', 'categories', 'customers'].map((t) => (
              <button key={t} type="button" className={`filter-chip ${reportTab === t ? 'active' : ''}`} onClick={() => setReportTab(t)}>
                {t.charAt(0).toUpperCase() + t.slice(1)} Report
              </button>
            ))}
          </div>
        </div>

        <div className="dash-table-wrap">
          {reportTab === 'sales' && (
            <table className="dash-table">
              <thead><tr><th>Order ID</th><th>Date</th><th>Subtotal</th><th>Discount</th><th>Tax</th><th>Net</th><th>Method</th><th>Status</th></tr></thead>
              <tbody>
                {scopedOrders.map((o) => (
                  <tr key={o.id}>
                    <td><strong>{o.id}</strong></td>
                    <td className="dash-muted">{o.createdAt}</td>
                    <td>₹{o.payment.subtotal}</td>
                    <td>−₹{o.payment.productDiscount + o.payment.couponDiscount}</td>
                    <td>₹{o.payment.taxAmount}</td>
                    <td><strong>₹{o.payment.finalAmount}</strong></td>
                    <td>{o.payment.method}</td>
                    <td>{o.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportTab === 'products' && (
            <table className="dash-table">
              <thead><tr><th>Product</th><th>Category</th><th>Orders</th><th>Units Sold</th><th>Revenue</th></tr></thead>
              <tbody>
                {productPerf.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.title}</strong></td>
                    <td style={{ textTransform: 'capitalize' }}>{p.category}</td>
                    <td>{p.orders}</td>
                    <td>{p.units}</td>
                    <td><strong>₹{p.revenue.toLocaleString('en-IN')}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportTab === 'categories' && (
            <table className="dash-table">
              <thead><tr><th>Category</th><th>Items Sold</th><th>Revenue</th></tr></thead>
              <tbody>
                {catPerf.map((c) => (
                  <tr key={c.name}>
                    <td><strong>{c.name}</strong></td>
                    <td>{c.orders}</td>
                    <td><strong>₹{c.revenue.toLocaleString('en-IN')}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportTab === 'customers' && (
            <table className="dash-table">
              <thead><tr><th>Customer</th><th>Email</th><th>Orders</th><th>Lifetime Spend</th></tr></thead>
              <tbody>
                {customers
                  .map((c) => ({
                    ...c,
                    cnt: orders.filter((o) => o.customerId === c.id).length,
                    ltv: orders.filter((o) => o.customerId === c.id && !['Cancelled', 'Refunded'].includes(o.status)).reduce((s, o) => s + o.payment.finalAmount, 0),
                  }))
                  .sort((a, b) => b.ltv - a.ltv)
                  .map((c) => (
                    <tr key={c.id}>
                      <td><strong>{c.name}</strong></td>
                      <td>{c.email}</td>
                      <td>{c.cnt}</td>
                      <td><strong>₹{c.ltv.toLocaleString('en-IN')}</strong></td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {exportCfg && (
        <ExportModal {...exportCfg} onClose={() => setExportCfg(null)} onDone={onNotify} />
      )}
    </div>
  );
}

export function ExportsHubPage({ orders, products, categories, customers, coupons, reviews, onNotify }) {
  const [modalCfg, setModalCfg] = useState(null);

  const cards = [
    {
      title: 'All Orders',
      desc: 'Order ID, customer, line items, payment breakdown, courier & AWB.',
      count: orders.length,
      filename: 'hangify_all_orders',
      rows: orders,
      columns: [
        { key: 'id', label: 'Order ID' },
        { key: 'createdAt', label: 'Date' },
        { key: 'status', label: 'Order Status' },
        { key: 'amount', label: 'Amount (₹)', get: (o) => o.payment.finalAmount },
        { key: 'method', label: 'Payment', get: (o) => o.payment.method },
        { key: 'courier', label: 'Courier', get: (o) => o.shipping.provider },
        { key: 'awb', label: 'AWB', get: (o) => o.shipping.awb || '' },
      ],
    },
    {
      title: 'Products Catalog',
      desc: 'Titles, SKUs, categories, pricing, GST rate & publication status.',
      count: products.length,
      filename: 'hangify_products',
      rows: products,
      columns: [
        { key: 'id', label: 'ID' },
        { key: 'sku', label: 'SKU' },
        { key: 'title', label: 'Title' },
        { key: 'category', label: 'Category' },
        { key: 'price', label: 'Price' },
        { key: 'mrp', label: 'MRP' },
        { key: 'status', label: 'Status' },
      ],
    },
    {
      title: 'Categories',
      desc: 'Nested categories, slugs, display order & SEO metadata.',
      count: categories.length,
      filename: 'hangify_categories',
      rows: categories,
      columns: [
        { key: 'name', label: 'Name' },
        { key: 'slug', label: 'Slug' },
        { key: 'status', label: 'Status' },
        { key: 'displayOrder', label: 'Order' },
      ],
    },
    {
      title: 'Customers Directory',
      desc: 'Customer IDs, contact details, registration dates & statuses.',
      count: customers.length,
      filename: 'hangify_customers',
      rows: customers,
      columns: [
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'status', label: 'Status' },
      ],
    },
    {
      title: 'Coupons & Usage',
      desc: 'Discount rules, limits, usage counts & revenue generated.',
      count: coupons.length,
      filename: 'hangify_coupons',
      rows: coupons,
      columns: [
        { key: 'code', label: 'Code' },
        { key: 'type', label: 'Type' },
        { key: 'value', label: 'Value' },
        { key: 'usageCount', label: 'Used' },
        { key: 'revenueGenerated', label: 'Revenue' },
      ],
    },
    {
      title: 'Product Reviews',
      desc: 'Customer ratings, feedback, moderation status & replies.',
      count: reviews.length,
      filename: 'hangify_reviews',
      rows: reviews,
      columns: [
        { key: 'customerName', label: 'Customer' },
        { key: 'productId', label: 'Product ID' },
        { key: 'rating', label: 'Rating' },
        { key: 'text', label: 'Review' },
        { key: 'status', label: 'Status' },
      ],
    },
  ];

  return (
    <div className="dash-content">
      <div className="adm-grid-3">
        {cards.map((c) => (
          <article className="dash-panel" key={c.title} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 16 }}>{c.title}</h2>
              <p style={{ margin: '4px 0 0', fontSize: 12, color: '#5a554c', fontWeight: 600 }}>{c.desc}</p>
            </div>
            <div style={{ display: 'flex', gap: 6, fontSize: 10.5, fontWeight: 800, color: '#4c473f' }}>
              <span className="adm-mini-chip"><FileText size={11} /> CSV</span>
              <span className="adm-mini-chip"><FileSpreadsheet size={11} /> Excel</span>
              <span className="adm-mini-chip"><Printer size={11} /> PDF</span>
            </div>
            <button
              type="button"
              className="btn-comic btn-comic-rect"
              style={{ marginTop: 'auto' }}
              onClick={() => setModalCfg(c)}
            >
              <Download size={14} /> Export {c.count} Records
            </button>
          </article>
        ))}
      </div>

      {modalCfg && (
        <ExportModal
          title={modalCfg.title}
          filename={modalCfg.filename}
          rows={modalCfg.rows}
          columns={modalCfg.columns}
          onClose={() => setModalCfg(null)}
          onDone={onNotify}
        />
      )}
    </div>
  );
}
