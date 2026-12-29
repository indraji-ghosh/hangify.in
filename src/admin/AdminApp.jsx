import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Download,
  FileBarChart2,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  TicketPercent,
  Truck,
  Users,
} from 'lucide-react';
import {
  DEFAULT_PICKUP_ADDRESSES,
  SEED_SETTINGS,
} from './seedData.js';
import { api, getAdminToken } from '../api.js';
import AdminLogin from './AdminLogin.jsx';
import OverviewPage from './pages/OverviewPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import OrderDetailPage from './pages/OrderDetailPage.jsx';
import ProductsPage from './pages/ProductsPage.jsx';
import CategoriesPage from './pages/CategoriesPage.jsx';
import CustomersPage from './pages/CustomersPage.jsx';
import CouponsPage from './pages/CouponsPage.jsx';
import ReviewsPage from './pages/ReviewsPage.jsx';
import ShippingPage from './pages/ShippingPage.jsx';
import PipelinePage from './pages/PipelinePage.jsx';
import { AnalyticsReportsPage, ExportsHubPage } from './pages/AnalyticsReportsExports.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import { ExportModal } from './components/AdminUI.jsx';
import HangifyLogo from '../components/HangifyLogo.jsx';

const NAV_GROUPS = [
  { label: 'MAIN', items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
  {
    label: 'COMMERCE',
    items: [
      { id: 'orders', label: 'Orders', icon: ShoppingBag },
      { id: 'products', label: 'Products', icon: Package },
      { id: 'categories', label: 'Categories', icon: FolderTree },
      { id: 'customers', label: 'Customers', icon: Users },
    ],
  },
  {
    label: 'MARKETING',
    items: [
      { id: 'coupons', label: 'Coupons', icon: TicketPercent },
      { id: 'reviews', label: 'Reviews', icon: Star },
    ],
  },
  {
    label: 'OPERATIONS',
    items: [
      { id: 'shipping', label: 'Shipping', icon: Truck },
      { id: 'pipeline', label: 'AI Pipeline', icon: Sparkles },
    ],
  },
  {
    label: 'INSIGHTS',
    items: [
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
      { id: 'reports', label: 'Reports', icon: FileBarChart2 },
      { id: 'exports', label: 'Exports', icon: Download },
    ],
  },
  { label: 'CONFIGURATION', items: [{ id: 'settings', label: 'Settings', icon: Settings }] },
];

const VALID_SECTIONS = NAV_GROUPS.flatMap((g) => g.items.map((i) => i.id));

function parseAdminHash() {
  const clean = window.location.hash.replace(/^#\/admin\/?/i, '');
  const [rawSec = '', rawSub = ''] = clean.split('/').filter(Boolean);
  const sec = VALID_SECTIONS.includes(rawSec) ? rawSec : 'dashboard';
  return {
    section: sec,
    orderId: sec === 'orders' && rawSub ? decodeURIComponent(rawSub) : null,
    customerId: sec === 'customers' && rawSub ? decodeURIComponent(rawSub) : null,
  };
}

function buildAdminHash(section, subId = null) {
  if (section === 'dashboard' && !subId) return '#/admin';
  return subId ? `#/admin/${section}/${encodeURIComponent(subId)}` : `#/admin/${section}`;
}

export default function AdminApp({
  products,
  orders,
  onSaveProducts,
  onSaveOrders,
  onCategoriesChanged,
  onBackToStore,
  onNotify,
}) {
  const initialRoute = parseAdminHash();
  const [section, setSection] = useState(initialRoute.section);
  const [orderStatusPreset, setOrderStatusPreset] = useState('All');
  const [activeOrderId, setActiveOrderId] = useState(initialRoute.orderId);
  const [activeCustomerId, setActiveCustomerId] = useState(initialRoute.customerId);
  const [createProdNonce, setCreateProdNonce] = useState(0);
  const [showSalesExport, setShowSalesExport] = useState(false);

  const [categories, setCategories] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [pickupAddresses, setPickupAddresses] = useState(DEFAULT_PICKUP_ADDRESSES);
  const [settings, setSettings] = useState(SEED_SETTINGS);
  const [auditLogs, setAuditLogs] = useState([]);
  const [pipelineJobs, setPipelineJobs] = useState([]);
  const [adminUser, setAdminUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [adminLoading, setAdminLoading] = useState(false);

  const refreshAudit = () => {
    api.listAuditLogs().then((r) => setAuditLogs(r.data || [])).catch(() => {});
  };

  useEffect(() => {
    let active = true;
    const token = getAdminToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }
    api
      .me()
      .then((res) => {
        if (active) setAdminUser(res.admin);
      })
      .catch(() => {
        if (active) setAdminUser(null);
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.add('dash-no-scrollbar');
    document.body.classList.add('dash-no-scrollbar');
    return () => {
      document.documentElement.classList.remove('dash-no-scrollbar');
      document.body.classList.remove('dash-no-scrollbar');
    };
  }, []);

  useEffect(() => {
    if (!adminUser) return;
    let active = true;
    setAdminLoading(true);
    Promise.all([
      api.listCategories(),
      api.listCustomers(),
      api.listCoupons(),
      api.listReviews(),
      api.listPickups(),
      api.getSettings(),
      api.listAuditLogs(),
      api.listOrders('?pageSize=100'),
      api.listProducts('?scope=admin'),
      api.listPipelineJobs(),
    ])
      .then(([cat, cust, cpn, rev, pk, setRes, logs, ord, prod, jobsRes]) => {
        if (!active) return;
        setCategories(cat.data || []);
        setCustomers(cust.data || []);
        setCoupons(cpn.data || []);
        setReviews(rev.data || []);
        setPickupAddresses(pk.data || DEFAULT_PICKUP_ADDRESSES);
        setSettings(setRes.data || SEED_SETTINGS);
        setAuditLogs(logs.data || []);
        setPipelineJobs(jobsRes.data || []);
        if (ord.data) onSaveOrders(ord.data);
        if (prod.data) onSaveProducts(prod.data);
      })
      .catch((err) => {
        if (err.status === 401) setAdminUser(null);
        else onNotify(`API error: ${err.message}`);
      })
      .finally(() => {
        if (active) setAdminLoading(false);
      });
    return () => {
      active = false;
    };
  }, [adminUser]);

  const handleLogout = async () => {
    await api.logout();
    setAdminUser(null);
    onNotify('Signed out securely');
  };

  useEffect(() => {
    if (categories.length) onCategoriesChanged?.(categories);
  }, [categories]);

  const addAudit = () => {
    refreshAudit();
  };

  useEffect(() => {
    const syncFromHash = () => {
      if (!/^#\/admin(\/.*)?$/i.test(window.location.hash)) return;
      const route = parseAdminHash();
      setSection(route.section);
      setActiveOrderId(route.orderId);
      setActiveCustomerId(route.customerId);
    };
    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('popstate', syncFromHash);
    return () => {
      window.removeEventListener('hashchange', syncFromHash);
      window.removeEventListener('popstate', syncFromHash);
    };
  }, []);

  const navigate = (nextSection, preset = 'All') => {
    setSection(nextSection);
    setActiveOrderId(null);
    setActiveCustomerId(null);
    if (nextSection === 'orders') setOrderStatusPreset(preset);
    const nextHash = buildAdminHash(nextSection);
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openOrder = (orderId) => {
    setSection('orders');
    setActiveOrderId(orderId);
    setActiveCustomerId(null);
    const nextHash = buildAdminHash('orders', orderId);
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCustomer = (customerId) => {
    setActiveOrderId(null);
    setActiveCustomerId(customerId);
    setSection('customers');
    const nextHash = buildAdminHash('customers', customerId);
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateOrder = async (orderId, updater) => {
    let nextObj = null;
    onSaveOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        nextObj = updater(o);
        return nextObj;
      })
    );
    if (nextObj) {
      try {
        await api.updateOrder(orderId, nextObj);
        refreshAudit();
      } catch (err) {
        onNotify(`Save failed: ${err.message}`);
      }
    }
  };

  const bulkUpdateStatus = async (ids, nextStatus) => {
    try {
      await api.bulkOrders({ ids, action: 'status', status: nextStatus });
      const res = await api.listOrders('?pageSize=100');
      onSaveOrders(res.data || []);
      refreshAudit();
      onNotify(`Updated ${ids.length} order(s) to ${nextStatus}`);
    } catch (err) {
      onNotify(`Bulk update failed: ${err.message}`);
    }
  };

  const bulkCancel = async (ids) => {
    try {
      await api.bulkOrders({ ids, action: 'cancel' });
      const res = await api.listOrders('?pageSize=100');
      onSaveOrders(res.data || []);
      refreshAudit();
      onNotify('Permitted orders cancelled');
    } catch (err) {
      onNotify(`Cancel failed: ${err.message}`);
    }
  };

  const saveProduct = async (prod, isNew) => {
    try {
      const res = isNew
        ? await api.createProduct(prod)
        : await api.updateProduct(prod.id, prod);
      const saved = res.data;
      onSaveProducts((prev) =>
        isNew ? [saved, ...prev] : prev.map((p) => (p.id === saved.id ? saved : p))
      );
      refreshAudit();
    } catch (err) {
      onNotify(`Product save failed: ${err.message}`);
    }
  };

  const deleteProduct = async (id) => {
    try {
      await api.deleteProduct(id);
      onSaveProducts((prev) => prev.filter((p) => p.id !== id));
      refreshAudit();
      onNotify('Product deleted from MongoDB');
    } catch (err) {
      onNotify(`Delete failed: ${err.message}`);
    }
  };

  const bulkUpdateProducts = async (ids, patch) => {
    try {
      await api.bulkUpdateProducts(ids, patch);
      const res = await api.listProducts();
      onSaveProducts(res.data || []);
      refreshAudit();
      onNotify(`Updated ${ids.length} product(s)`);
    } catch (err) {
      onNotify(`Bulk product update failed: ${err.message}`);
    }
  };

  const saveCategory = async (cat, isNew) => {
    try {
      const res = isNew
        ? await api.createCategory(cat)
        : await api.updateCategory(cat.id, cat);
      const saved = res.data;
      setCategories((prev) =>
        isNew ? [...prev, saved] : prev.map((c) => (c.id === saved.id ? saved : c))
      );
      refreshAudit();
    } catch (err) {
      onNotify(`Category save failed: ${err.message}`);
    }
  };

  const deleteCategory = async (id) => {
    try {
      await api.deleteCategory(id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      refreshAudit();
      onNotify('Category deleted');
    } catch (err) {
      onNotify(`Delete failed: ${err.message}`);
    }
  };

  const bulkCategoryStatus = async (ids, status) => {
    try {
      await Promise.all(ids.map((id) => api.updateCategory(id, { status })));
      setCategories((prev) => prev.map((c) => (ids.includes(c.id) ? { ...c, status } : c)));
      onNotify(`Updated ${ids.length} categories to ${status}`);
    } catch (err) {
      onNotify(`Bulk update failed: ${err.message}`);
    }
  };

  const reorderCategory = async (id, delta) => {
    const sorted = [...categories].sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
    const idx = sorted.findIndex((c) => c.id === id);
    const targetIdx = idx + delta;
    if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return;
    const tmp = sorted[idx];
    sorted[idx] = sorted[targetIdx];
    sorted[targetIdx] = tmp;
    const reordered = sorted.map((c, i) => ({ ...c, displayOrder: i + 1 }));
    setCategories(reordered);
    try {
      await Promise.all([
        api.updateCategory(reordered[idx].id, { displayOrder: reordered[idx].displayOrder }),
        api.updateCategory(reordered[targetIdx].id, { displayOrder: reordered[targetIdx].displayOrder }),
      ]);
    } catch {
      /* ignore */
    }
  };

  const activeOrder = activeOrderId ? orders.find((o) => o.id === activeOrderId) : null;
  const activeOrderCustomer = activeOrder ? customers.find((c) => c.id === activeOrder.customerId) : null;

  const titleMap = {
    dashboard: 'DASHBOARD OVERVIEW',
    orders: activeOrder ? `ORDER ${activeOrder.id}` : 'ORDERS MANAGEMENT',
    products: 'PRODUCT MANAGEMENT',
    categories: 'CATEGORY MANAGEMENT',
    customers: 'CUSTOMER CRM',
    coupons: 'COUPON MANAGEMENT',
    reviews: 'REVIEW MANAGEMENT',
    shipping: 'SHIPPING MANAGEMENT',
    pipeline: 'AI PRODUCT PIPELINE',
    analytics: 'SALES ANALYTICS',
    reports: 'BUSINESS REPORTS',
    exports: 'GLOBAL EXPORTS',
    settings: 'STORE SETTINGS',
  };

  if (authChecking) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#5a554c' }}>
        Checking admin session...
      </div>
    );
  }

  if (!adminUser) {
    return (
      <AdminLogin
        onSuccess={(adm) => {
          setAdminUser(adm);
          onNotify(`Welcome back, ${adm.name}!`);
        }}
        onBackToStore={onBackToStore}
      />
    );
  }

  return (
    <div className="dash-shell">
      <aside className="dash-sidebar" aria-label="Admin sidebar navigation">
        <div className="dash-brand-wrap">
          <button type="button" className="brand-logo" onClick={onBackToStore} aria-label="Back to storefront">
            <HangifyLogo theme="dark" badge="ADMIN" compact />
          </button>
        </div>

        <nav className="dash-nav adm-grouped-nav">
          {NAV_GROUPS.map((grp) => (
            <div key={grp.label} className="adm-nav-group">
              <div className="adm-nav-heading">{grp.label}</div>
              {grp.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`dash-nav-btn ${section === item.id ? 'active' : ''}`}
                    onClick={() => navigate(item.id)}
                  >
                    <Icon size={16} strokeWidth={2.2} />
                    <span>{item.label}</span>
                    {item.id === 'orders' && <span className="dash-nav-pill">{orders.length}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="dash-sidebar-foot" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button type="button" className="dash-back-link" onClick={handleLogout} style={{ color: '#ffc71f', borderColor: 'rgba(255,199,31,0.4)' }}>
            <LogOut size={15} strokeWidth={2.4} /> Sign Out
          </button>
          <button type="button" className="dash-back-link" onClick={onBackToStore}>
            <ArrowLeft size={15} strokeWidth={2.4} /> Back to Storefront
          </button>
        </div>
      </aside>

      <div className="dash-main">
        <header className="dash-topbar">
          <div>
            <h1 className="comic-title dash-title">{titleMap[section] || 'DASHBOARD'}</h1>
            <p className="dash-sub">
              {adminUser.role}: {adminUser.name} ({adminUser.email}) · Authenticated via MongoDB session
            </p>
          </div>
          <div className="dash-mobile-back" style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="btn-ghost-dark" onClick={handleLogout}>
              <LogOut size={14} /> Out
            </button>
            <button type="button" className="btn-ghost-dark" onClick={onBackToStore}>
              <ArrowLeft size={14} /> Store
            </button>
          </div>
        </header>

        <div className="dash-mobile-tabs" role="tablist">
          {NAV_GROUPS.flatMap((g) => g.items).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={section === item.id}
              className={`filter-chip ${section === item.id ? 'active' : ''}`}
              onClick={() => navigate(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {adminLoading && (
          <div className="adm-rate-box">Loading live data from MongoDB Atlas...</div>
        )}

        {section === 'dashboard' && (
          <OverviewPage
            orders={orders}
            products={products}
            categories={categories}
            customers={customers}
            onNavigate={navigate}
            onOpenOrder={openOrder}
            onOpenAddProduct={() => {
              setCreateProdNonce((n) => n + 1);
              setSection('products');
            }}
            onOpenExportSales={() => setShowSalesExport(true)}
          />
        )}

        {section === 'orders' && !activeOrder && (
          <OrdersPage
            key={orderStatusPreset}
            orders={orders}
            customers={customers}
            products={products}
            settings={settings}
            initialStatusFilter={orderStatusPreset}
            onOpenOrder={openOrder}
            onBulkUpdateStatus={bulkUpdateStatus}
            onBulkCancel={bulkCancel}
            onNotify={onNotify}
          />
        )}

        {section === 'orders' && activeOrder && (
          <OrderDetailPage
            order={activeOrder}
            customer={activeOrderCustomer}
            customerOrders={orders.filter((o) => o.customerId === activeOrder.customerId)}
            pickupAddresses={pickupAddresses}
            settings={settings}
            onBack={() => navigate('orders')}
            onOpenCustomer={openCustomer}
            onUpdateOrder={updateOrder}
            onAddAudit={addAudit}
            onNotify={onNotify}
          />
        )}

        {section === 'products' && (
          <ProductsPage
            products={products}
            orders={orders}
            categories={categories}
            openCreateNonce={createProdNonce}
            onSaveProduct={saveProduct}
            onDeleteProduct={deleteProduct}
            onBulkUpdateProducts={bulkUpdateProducts}
            onNotify={onNotify}
          />
        )}

        {section === 'categories' && (
          <CategoriesPage
            categories={categories}
            products={products}
            onSaveCategory={saveCategory}
            onDeleteCategory={deleteCategory}
            onBulkStatus={bulkCategoryStatus}
            onReorder={reorderCategory}
            onNotify={onNotify}
          />
        )}

        {section === 'customers' && (
          <CustomersPage
            key={activeCustomerId || 'list'}
            customers={customers}
            orders={orders}
            products={products}
            initialCustomerId={activeCustomerId}
            onOpenCustomer={openCustomer}
            onClearInitial={() => {
              setActiveCustomerId(null);
              const nextHash = buildAdminHash('customers');
              if (window.location.hash !== nextHash) window.history.pushState(null, '', nextHash);
            }}
            onUpdateCustomer={async (id, patch) => {
              try {
                const res = await api.updateCustomer(id, patch);
                setCustomers((prev) => prev.map((c) => (c.id === id ? res.data : c)));
                refreshAudit();
              } catch (err) {
                onNotify(`Customer update failed: ${err.message}`);
              }
            }}
            onOpenOrder={openOrder}
            onNotify={onNotify}
          />
        )}

        {section === 'coupons' && (
          <CouponsPage
            coupons={coupons}
            categories={categories}
            products={products}
            onSaveCoupon={async (cpn, isNew) => {
              try {
                const res = isNew
                  ? await api.createCoupon(cpn)
                  : await api.updateCoupon(cpn.id, cpn);
                setCoupons((prev) => (isNew ? [res.data, ...prev] : prev.map((x) => (x.id === res.data.id ? res.data : x))));
                refreshAudit();
              } catch (err) {
                onNotify(`Coupon save failed: ${err.message}`);
              }
            }}
            onDeleteCoupon={async (id) => {
              try {
                await api.deleteCoupon(id);
                setCoupons((prev) => prev.filter((c) => c.id !== id));
                onNotify('Coupon deleted');
              } catch (err) {
                onNotify(`Delete failed: ${err.message}`);
              }
            }}
            onToggleCoupon={async (id) => {
              const target = coupons.find((c) => c.id === id);
              if (!target) return;
              try {
                const res = await api.updateCoupon(id, { enabled: !target.enabled });
                setCoupons((prev) => prev.map((c) => (c.id === id ? res.data : c)));
                onNotify('Coupon status updated in MongoDB');
              } catch (err) {
                onNotify(`Toggle failed: ${err.message}`);
              }
            }}
            onNotify={onNotify}
          />
        )}

        {section === 'reviews' && (
          <ReviewsPage
            reviews={reviews}
            products={products}
            onUpdateReview={async (id, patch) => {
              try {
                const res = await api.updateReview(id, patch);
                setReviews((prev) => prev.map((r) => (r.id === id ? res.data : r)));
              } catch (err) {
                onNotify(`Review update failed: ${err.message}`);
              }
            }}
            onDeleteReview={async (id) => {
              try {
                await api.deleteReview(id);
                setReviews((prev) => prev.filter((r) => r.id !== id));
                onNotify('Review deleted');
              } catch (err) {
                onNotify(`Delete failed: ${err.message}`);
              }
            }}
            onNotify={onNotify}
          />
        )}

        {section === 'shipping' && (
          <ShippingPage
            orders={orders}
            customers={customers}
            pickupAddresses={pickupAddresses}
            onSavePickup={async (pk) => {
              try {
                const res = await api.addPickup(pk);
                setPickupAddresses((prev) => [...prev, res.data]);
                refreshAudit();
              } catch (err) {
                onNotify(`Pickup save failed: ${err.message}`);
              }
            }}
            onOpenOrder={openOrder}
            onNotify={onNotify}
          />
        )}

        {section === 'pipeline' && (
          <PipelinePage
            products={products}
            jobs={pipelineJobs}
            onPublishDrafts={async (ids) => {
              try {
                const res = await api.publishDrafts(ids);
                const fresh = await api.listProducts('?scope=admin');
                onSaveProducts(fresh.data || []);
                refreshAudit();
                onNotify(`Published ${res.published} approved product(s) live!`);
              } catch (err) {
                onNotify(`Publish failed: ${err.message}`);
              }
            }}
            onDeleteProduct={deleteProduct}
            onNotify={onNotify}
          />
        )}

        {section === 'analytics' && (
          <AnalyticsReportsPage
            mode="analytics"
            orders={orders}
            products={products}
            categories={categories}
            customers={customers}
            onNotify={onNotify}
          />
        )}

        {section === 'reports' && (
          <AnalyticsReportsPage
            mode="reports"
            orders={orders}
            products={products}
            categories={categories}
            customers={customers}
            onNotify={onNotify}
          />
        )}

        {section === 'exports' && (
          <ExportsHubPage
            orders={orders}
            products={products}
            categories={categories}
            customers={customers}
            coupons={coupons}
            reviews={reviews}
            onNotify={onNotify}
          />
        )}

        {section === 'settings' && (
          <SettingsPage
            settings={settings}
            auditLogs={auditLogs}
            onSaveSettings={async (next) => {
              try {
                const res = await api.updateSettings(next);
                setSettings(res.data);
                refreshAudit();
              } catch (err) {
                onNotify(`Settings save failed: ${err.message}`);
              }
            }}
            onChangePassword={async (currentPassword, newPassword) => {
              await api.changePassword(currentPassword, newPassword);
              refreshAudit();
              onNotify('Password updated & prior sessions revoked!');
            }}
            onNotify={onNotify}
          />
        )}
      </div>

      {showSalesExport && (
        <ExportModal
          title="Sales Report"
          filename="hangify_sales_report"
          rows={orders}
          columns={[
            { key: 'id', label: 'Order ID' },
            { key: 'createdAt', label: 'Date' },
            { key: 'status', label: 'Status' },
            { key: 'subtotal', label: 'Subtotal', get: (o) => o.payment.subtotal },
            { key: 'discount', label: 'Discount', get: (o) => o.payment.productDiscount + o.payment.couponDiscount },
            { key: 'tax', label: 'Tax', get: (o) => o.payment.taxAmount },
            { key: 'final', label: 'Net Total', get: (o) => o.payment.finalAmount },
            { key: 'method', label: 'Method', get: (o) => o.payment.method },
          ]}
          onClose={() => setShowSalesExport(false)}
          onDone={onNotify}
        />
      )}
    </div>
  );
}
