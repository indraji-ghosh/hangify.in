import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';

const SETTING_TABS = [
  { id: 'general', label: 'General' },
  { id: 'store', label: 'Storefront' },
  { id: 'payments', label: 'Payments' },
  { id: 'shipping', label: 'Shipping' },
  { id: 'tax', label: 'Tax (GST)' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'admin', label: 'Admin & Security' },
];

export default function SettingsPage({ settings, auditLogs, onSaveSettings, onChangePassword, onNotify }) {
  const [subTab, setSubTab] = useState('general');
  const [draft, setDraft] = useState(settings);
  useEffect(() => {
    setDraft(settings);
  }, [settings]);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwMsg, setPwMsg] = useState({ ok: false, text: '' });

  const update = (section, key, val) => {
    setDraft((prev) => ({
      ...prev,
      [section]: { ...prev[section], [key]: val },
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    onSaveSettings(draft);
    onNotify(`${subTab.charAt(0).toUpperCase() + subTab.slice(1)} settings saved!`);
  };

  return (
    <div className="dash-content">
      <div className="filter-chips">
        {SETTING_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`filter-chip ${subTab === t.id ? 'active' : ''}`}
            onClick={() => setSubTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <form className="dash-panel dash-form" onSubmit={handleSave}>
        {subTab === 'general' && (
          <>
            <h2 style={{ margin: 0, fontSize: 16 }}>General Store Settings</h2>
            <div className="dash-form-2">
              <label>Store Name<input value={draft.general.storeName} onChange={(e) => update('general', 'storeName', e.target.value)} /></label>
              <label>Logo Text<input value={draft.general.logoText} onChange={(e) => update('general', 'logoText', e.target.value)} /></label>
              <label>Support Email<input type="email" value={draft.general.email} onChange={(e) => update('general', 'email', e.target.value)} /></label>
              <label>Contact Phone<input value={draft.general.phone} onChange={(e) => update('general', 'phone', e.target.value)} /></label>
              <label>Currency<input value={draft.general.currency} onChange={(e) => update('general', 'currency', e.target.value)} /></label>
              <label>Timezone<input value={draft.general.timezone} onChange={(e) => update('general', 'timezone', e.target.value)} /></label>
            </div>
            <label>Store Address<input value={draft.general.address} onChange={(e) => update('general', 'address', e.target.value)} /></label>
          </>
        )}

        {subTab === 'store' && (
          <>
            <h2 style={{ margin: 0, fontSize: 16 }}>Storefront Appearance</h2>
            <label>Announcement Bar Text<input value={draft.store.announcementText} onChange={(e) => update('store', 'announcementText', e.target.value)} /></label>
            <label>Featured Collections<input value={draft.store.featuredCollections} onChange={(e) => update('store', 'featuredCollections', e.target.value)} /></label>
            <div className="dash-form-2">
              <label>Instagram URL<input value={draft.store.instagram} onChange={(e) => update('store', 'instagram', e.target.value)} /></label>
              <label>YouTube URL<input value={draft.store.youtube} onChange={(e) => update('store', 'youtube', e.target.value)} /></label>
            </div>
            <label>Footer Tagline<input value={draft.store.footerTagline} onChange={(e) => update('store', 'footerTagline', e.target.value)} /></label>
            <label className="adm-toggle-row"><input type="checkbox" checked={draft.store.showBestSellers} onChange={(e) => update('store', 'showBestSellers', e.target.checked)} /><span>Show Best Sellers Section</span></label>
            <label className="adm-toggle-row"><input type="checkbox" checked={draft.store.showNewLaunches} onChange={(e) => update('store', 'showNewLaunches', e.target.checked)} /><span>Show New Launches Section</span></label>
          </>
        )}

        {subTab === 'payments' && (
          <>
            <h2 style={{ margin: 0, fontSize: 16 }}>Payment Gateways &amp; COD</h2>
            <div className="adm-rate-box" style={{ margin: 0 }}>
              <ShieldCheck size={14} style={{ verticalAlign: 'middle' }} /> Security note: API secrets &amp; Razorpay secret keys must be stored on your backend environment, never in frontend code.
            </div>
            <label>Razorpay Key Placeholder<input disabled value={draft.payments.keyIdPlaceholder} /></label>
            <label className="adm-toggle-row"><input type="checkbox" checked={draft.payments.razorpayEnabled} onChange={(e) => update('payments', 'razorpayEnabled', e.target.checked)} /><span>Enable Razorpay Checkout</span></label>
            <label className="adm-toggle-row"><input type="checkbox" checked={draft.payments.upiEnabled} onChange={(e) => update('payments', 'upiEnabled', e.target.checked)} /><span>UPI Payments</span></label>
            <label className="adm-toggle-row"><input type="checkbox" checked={draft.payments.cardsEnabled} onChange={(e) => update('payments', 'cardsEnabled', e.target.checked)} /><span>Credit / Debit Cards</span></label>
            <label className="adm-toggle-row"><input type="checkbox" checked={draft.payments.netBankingEnabled} onChange={(e) => update('payments', 'netBankingEnabled', e.target.checked)} /><span>Net Banking</span></label>
            <label className="adm-toggle-row"><input type="checkbox" checked={draft.payments.codEnabled} onChange={(e) => update('payments', 'codEnabled', e.target.checked)} /><span>Cash on Delivery (COD)</span></label>
            <label>COD Handling Fee (₹)<input type="number" value={draft.payments.codCharge} onChange={(e) => update('payments', 'codCharge', Number(e.target.value))} /></label>
          </>
        )}

        {subTab === 'shipping' && (
          <>
            <h2 style={{ margin: 0, fontSize: 16 }}>Shipping Rules &amp; Package Defaults</h2>
            <div className="dash-form-2">
              <label>Free Shipping Threshold (₹)<input type="number" value={draft.shipping.freeShippingThreshold} onChange={(e) => update('shipping', 'freeShippingThreshold', Number(e.target.value))} /></label>
              <label>Standard Shipping Charge (₹)<input type="number" value={draft.shipping.standardCharge} onChange={(e) => update('shipping', 'standardCharge', Number(e.target.value))} /></label>
              <label>Default Package Weight (kg)<input type="number" step="0.1" value={draft.shipping.defaultWeightKg} onChange={(e) => update('shipping', 'defaultWeightKg', Number(e.target.value))} /></label>
              <label>Default Dimensions<input value={draft.shipping.defaultDimensions} onChange={(e) => update('shipping', 'defaultDimensions', e.target.value)} /></label>
            </div>
            <label className="adm-toggle-row"><input type="checkbox" checked={draft.shipping.shiprocketConnected} onChange={(e) => update('shipping', 'shiprocketConnected', e.target.checked)} /><span>Shiprocket Integration Enabled</span></label>
          </>
        )}

        {subTab === 'tax' && (
          <>
            <h2 style={{ margin: 0, fontSize: 16 }}>Tax &amp; GST Configuration</h2>
            <label className="adm-toggle-row"><input type="checkbox" checked={draft.tax.gstEnabled} onChange={(e) => update('tax', 'gstEnabled', e.target.checked)} /><span>Enable GST Invoices</span></label>
            <div className="dash-form-2">
              <label>GSTIN<input value={draft.tax.gstNumber} onChange={(e) => update('tax', 'gstNumber', e.target.value)} /></label>
              <label>Default GST Rate (%)<input type="number" value={draft.tax.defaultRate} onChange={(e) => update('tax', 'defaultRate', Number(e.target.value))} /></label>
              <label>Invoice Prefix<input value={draft.tax.invoicePrefix} onChange={(e) => update('tax', 'invoicePrefix', e.target.value)} /></label>
            </div>
            <label className="adm-toggle-row"><input type="checkbox" checked={draft.tax.inclusivePricing} onChange={(e) => update('tax', 'inclusivePricing', e.target.checked)} /><span>Prices are Tax-Inclusive</span></label>
          </>
        )}

        {subTab === 'notifications' && (
          <>
            <h2 style={{ margin: 0, fontSize: 16 }}>Email &amp; Order Notifications</h2>
            {[
              ['orderConfirmation', 'Order Confirmation Email'],
              ['paymentConfirmation', 'Payment Received Alert'],
              ['shippingAlert', 'Shipment Dispatched & AWB Alert'],
              ['deliveryAlert', 'Order Delivered Alert'],
              ['cancellationAlert', 'Order Cancellation Alert'],
              ['refundAlert', 'Refund Processed Alert'],
            ].map(([k, label]) => (
              <label key={k} className="adm-toggle-row">
                <input type="checkbox" checked={draft.notifications[k]} onChange={(e) => update('notifications', k, e.target.checked)} />
                <span>{label}</span>
              </label>
            ))}
          </>
        )}

        {subTab === 'admin' && (
          <>
            <h2 style={{ margin: 0, fontSize: 16 }}>Admin Profile, RBAC &amp; Audit Trail</h2>
            <div className="dash-form-2">
              <label>Admin Name<input value={draft.admin.name} onChange={(e) => update('admin', 'name', e.target.value)} /></label>
              <label>Admin Email<input type="email" value={draft.admin.email} onChange={(e) => update('admin', 'email', e.target.value)} /></label>
              <label>
                Role
                <select value={draft.admin.role} onChange={(e) => update('admin', 'role', e.target.value)}>
                  <option>Super Admin</option><option>Operations Manager</option><option>Support Agent</option>
                </select>
              </label>
            </div>
            <label className="adm-toggle-row"><input type="checkbox" checked={draft.admin.twoFactor} onChange={(e) => update('admin', 'twoFactor', e.target.checked)} /><span>Require Two-Factor Authentication (2FA)</span></label>

            <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px dashed #d5ccb9' }}>
              <h3 style={{ fontSize: 13.5, margin: '0 0 8px' }}>Change Admin Password</h3>
              <div className="dash-form-2">
                <label>
                  Current Password
                  <input
                    type="password"
                    value={pwForm.currentPassword}
                    onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                  />
                </label>
                <label>
                  New Password (8+ chars)
                  <input
                    type="password"
                    value={pwForm.newPassword}
                    onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                  />
                </label>
                <label>
                  Confirm New Password
                  <input
                    type="password"
                    value={pwForm.confirmPassword}
                    onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                  />
                </label>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
                <button
                  type="button"
                  className="btn-ghost-dark"
                  onClick={async () => {
                    setPwMsg({ ok: false, text: '' });
                    if (pwForm.newPassword.length < 8) {
                      setPwMsg({ ok: false, text: 'New password must be at least 8 characters.' });
                      return;
                    }
                    if (pwForm.newPassword !== pwForm.confirmPassword) {
                      setPwMsg({ ok: false, text: 'Passwords do not match.' });
                      return;
                    }
                    try {
                      await onChangePassword?.(pwForm.currentPassword, pwForm.newPassword);
                      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                      setPwMsg({ ok: true, text: 'Password updated successfully.' });
                    } catch (err) {
                      setPwMsg({ ok: false, text: err.message });
                    }
                  }}
                >
                  Update Password
                </button>
                {pwMsg.text && (
                  <span style={{ fontSize: 12, fontWeight: 700, color: pwMsg.ok ? '#15803d' : '#b91c1c' }}>
                    {pwMsg.text}
                  </span>
                )}
              </div>
            </div>

            <div style={{ marginTop: 14 }}>
              <h3 style={{ fontSize: 13.5, margin: '0 0 8px' }}>Recent Admin Activity Log</h3>
              <div className="adm-feed">
                {auditLogs.slice(0, 10).map((log) => (
                  <div className="adm-note-item" key={log.id}>
                    <p style={{ margin: 0, fontWeight: 700 }}>{log.action}</p>
                    <span>{log.actor} · {log.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        <div style={{ marginTop: 8 }}>
          <button type="submit" className="btn-comic">Save Settings</button>
        </div>
      </form>
    </div>
  );
}
