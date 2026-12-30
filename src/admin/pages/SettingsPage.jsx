import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, RotateCcw, ShieldCheck, Trash2, UploadCloud } from 'lucide-react';
import { api } from '../../api.js';
import { HERO_SLIDES } from '../../data/storeData.js';

const SETTING_TABS = [
  { id: 'general', label: 'General' },
  { id: 'banners', label: 'Banners' },
  { id: 'store', label: 'Storefront' },
  { id: 'payments', label: 'Payments' },
  { id: 'shipping', label: 'Shipping' },
  { id: 'tax', label: 'Tax (GST)' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'admin', label: 'Admin & Security' },
];

async function compressBannerFile(file) {
  const rawUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1800 / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

export default function SettingsPage({ settings, auditLogs, onSaveSettings, onChangePassword, onNotify }) {
  const [subTab, setSubTab] = useState('general');
  const [draft, setDraft] = useState(settings);
  useEffect(() => {
    setDraft(settings);
  }, [settings]);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwMsg, setPwMsg] = useState({ ok: false, text: '' });
  const [uploadingBannerIdx, setUploadingBannerIdx] = useState(-1);
  const [bannerError, setBannerError] = useState('');

  const bannerList =
    Array.isArray(draft.store?.heroBanners) && draft.store.heroBanners.length > 0
      ? draft.store.heroBanners
      : HERO_SLIDES;

  const setBannerList = (nextList) => {
    setDraft((prev) => ({
      ...prev,
      store: { ...prev.store, heroBanners: nextList },
    }));
  };

  const updateBanner = (idx, key, val) => {
    setBannerList(bannerList.map((b, i) => (i === idx ? { ...b, [key]: val } : b)));
  };

  const moveBanner = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= bannerList.length) return;
    const copy = [...bannerList];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setBannerList(copy);
  };

  const removeBanner = (idx) => {
    if (bannerList.length <= 1) return;
    setBannerList(bannerList.filter((_, i) => i !== idx));
  };

  const addBanner = () => {
    setBannerList([
      ...bannerList,
      {
        id: `banner-${Date.now()}`,
        image: '',
        theme: 'light',
        line1: 'NEW',
        line2: 'DROP.',
        subtitle: 'Fresh A4 framed art ready to hang.',
        ctaLabel: 'SHOP COLLECTION',
        action: 'scroll-catalog',
        alt: 'Hangify hero banner',
      },
    ]);
  };

  const handleUploadBannerImage = async (idx, file) => {
    if (!file) return;
    setBannerError('');
    setUploadingBannerIdx(idx);
    try {
      const dataUrl = await compressBannerFile(file);
      const res = await api.uploadImage(dataUrl, 'banners', file.name);
      if (!res?.data?.url) throw new Error('No URL returned');
      updateBanner(idx, 'image', res.data.url);
      onNotify(
        res.data.provider === 'cloudinary'
          ? 'Banner uploaded to Cloudinary! Click Save Settings to apply.'
          : 'Banner uploaded! Click Save Settings to apply.'
      );
    } catch (err) {
      setBannerError(err.message || 'Banner upload failed');
    } finally {
      setUploadingBannerIdx(-1);
    }
  };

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

        {subTab === 'banners' && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 16 }}>Homepage Hero Banners ({bannerList.length})</h2>
                <p style={{ margin: '3px 0 0', fontSize: 12, color: '#5a554c' }}>
                  Upload banner photos, edit headlines &amp; CTA buttons, reorder slides, then click <strong>Save Settings</strong>.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn-ghost-dark"
                  onClick={() => setBannerList(HERO_SLIDES)}
                >
                  <RotateCcw size={13} /> Reset Defaults
                </button>
                <button
                  type="button"
                  className="btn-comic"
                  style={{ padding: '7px 13px', fontSize: 11.5 }}
                  onClick={addBanner}
                >
                  <Plus size={14} /> Add Slide
                </button>
              </div>
            </div>

            {bannerError && (
              <div style={{ background: '#fef2f2', border: '1.5px solid #dc2626', color: '#991b1b', borderRadius: 10, padding: '8px 12px', fontSize: 12, fontWeight: 700 }}>
                {bannerError}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {bannerList.map((slide, idx) => (
                <div
                  key={slide.id || idx}
                  style={{
                    background: '#fbf7ef',
                    border: '1.5px solid #161616',
                    borderRadius: 14,
                    padding: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <strong style={{ fontSize: 13 }}>Slide #{idx + 1}</strong>
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} disabled={idx === 0} onClick={() => moveBanner(idx, -1)} aria-label="Move slide up"><ArrowUp size={13} /></button>
                      <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} disabled={idx === bannerList.length - 1} onClick={() => moveBanner(idx, 1)} aria-label="Move slide down"><ArrowDown size={13} /></button>
                      <button type="button" className="icon-btn" style={{ width: 28, height: 28, color: '#b91c1c' }} disabled={bannerList.length <= 1} onClick={() => removeBanner(idx)} aria-label="Delete slide"><Trash2 size={13} /></button>
                    </div>
                  </div>

                  {slide.image && (
                    <div style={{ width: '100%', maxHeight: 190, aspectRatio: '16 / 6', borderRadius: 10, overflow: 'hidden', border: '1.5px solid #d5ccb9', background: '#161616' }}>
                      <img src={slide.image} alt={slide.alt || `Slide ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    <label className="btn-ghost-dark" style={{ cursor: 'pointer', fontSize: 11.5 }}>
                      <UploadCloud size={14} />
                      {uploadingBannerIdx === idx ? 'Uploading...' : 'Upload Banner Image'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        hidden
                        disabled={uploadingBannerIdx !== -1}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (f) handleUploadBannerImage(idx, f);
                        }}
                      />
                    </label>
                    <input
                      style={{ flex: 1, minWidth: 200 }}
                      placeholder="Or paste banner image URL"
                      value={slide.image || ''}
                      onChange={(e) => updateBanner(idx, 'image', e.target.value)}
                    />
                  </div>

                  <div className="dash-form-2">
                    <label>Headline Line 1<input value={slide.line1 || ''} onChange={(e) => updateBanner(idx, 'line1', e.target.value)} /></label>
                    <label>Headline Line 2 (Yellow)<input value={slide.line2 || ''} onChange={(e) => updateBanner(idx, 'line2', e.target.value)} /></label>
                    <label>Button Text<input value={slide.ctaLabel || ''} onChange={(e) => updateBanner(idx, 'ctaLabel', e.target.value)} /></label>
                    <label>
                      Button Action
                      <select value={slide.action || 'scroll-catalog'} onChange={(e) => updateBanner(idx, 'action', e.target.value)}>
                        <option value="scroll-catalog">Scroll to Full Collection</option>
                        <option value="scroll-bestsellers">Scroll to Best Sellers</option>
                        <option value="scroll-launches">Scroll to New Launches</option>
                      </select>
                    </label>
                    <label>
                      Text Theme
                      <select value={slide.theme || 'light'} onChange={(e) => updateBanner(idx, 'theme', e.target.value)}>
                        <option value="light">Light Overlay</option>
                        <option value="dark">Dark Overlay</option>
                      </select>
                    </label>
                    <label>Alt Text<input value={slide.alt || ''} onChange={(e) => updateBanner(idx, 'alt', e.target.value)} /></label>
                  </div>
                  <label>Subtitle<input value={slide.subtitle || ''} onChange={(e) => updateBanner(idx, 'subtitle', e.target.value)} /></label>
                </div>
              ))}
            </div>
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
