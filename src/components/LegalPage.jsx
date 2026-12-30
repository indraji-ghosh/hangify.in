import { ArrowLeft, Mail, MessageCircle, Phone, ShieldCheck, Truck, Undo2, FileText } from 'lucide-react';

const SUPPORT_EMAIL = 'contact@hangify.in';
const SUPPORT_PHONE = '9382013904';
const SUPPORT_PHONE_DISPLAY = '+91 93820 13904';
const LAST_UPDATED = 'December 30, 2026';

const LEGAL_PAGES = {
  'privacy-policy': {
    title: 'Privacy Policy',
    subtitle: 'How Hangify collects, uses, and protects your personal information.',
    icon: ShieldCheck,
    sections: [
      {
        heading: '1. Information We Collect',
        body: [
          'When you browse Hangify or place an order, we collect the information you provide directly: your full name, email address, phone number, shipping and billing address, and order details.',
          'For online payments, transactions are processed securely through Razorpay. Hangify does not store your credit/debit card numbers, CVV, UPI PIN, or net banking credentials on our servers.',
          'We may also collect anonymous analytics data (such as pages viewed, cart activity, device type, and approximate region) to improve our storefront and measure marketing performance using first-party analytics and Meta Pixel.',
        ],
      },
      {
        heading: '2. How We Use Your Information',
        body: [
          'We use your information to process and deliver your A4 poster frame orders, share order confirmations and tracking/AWB details, handle returns or replacements, prevent fraud, and improve our products and website experience.',
          'We never sell, rent, or trade your personal contact details to third parties.',
        ],
      },
      {
        heading: '3. Sharing With Trusted Partners',
        body: [
          'We share only the minimum required data with trusted service providers strictly to fulfill your order: payment processing (Razorpay), courier and delivery partners (for shipping labels and delivery), and essential cloud hosting providers.',
        ],
      },
      {
        heading: '4. Cookies & Tracking',
        body: [
          'We use browser storage and cookies to remember your shopping bag, wishlist, checkout preferences, and to understand store performance (including Meta Pixel). You can disable cookies in your browser settings at any time, though cart features may be affected.',
        ],
      },
      {
        heading: '5. Your Rights & Contact',
        body: [
          `You may request access to, correction of, or deletion of your personal information by emailing us at ${SUPPORT_EMAIL} or calling ${SUPPORT_PHONE_DISPLAY}.`,
        ],
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    subtitle: 'Clear terms governing orders, pricing, and use of the Hangify storefront.',
    icon: FileText,
    sections: [
      {
        heading: '1. General',
        body: [
          'By accessing or placing an order on Hangify, you agree to be bound by these Terms & Conditions. These terms apply to all visitors, customers, and users of the website.',
        ],
      },
      {
        heading: '2. Products & Pricing',
        body: [
          'All Hangify wall frames are crafted as A4 (21 × 29.7 cm) framed prints unless stated otherwise. We make every effort to display accurate colors and frame finishes; minor variations may occur due to screen brightness and calibration.',
          'All prices are listed in Indian Rupees (INR) and are inclusive of applicable taxes. We reserve the right to update prices, offers, or product availability without prior notice.',
        ],
      },
      {
        heading: '3. Orders & Payment',
        body: [
          'Orders can be paid online via Razorpay (UPI, cards, net banking, wallets) or via Cash on Delivery (COD) where enabled. An order is confirmed once payment is verified or the COD order is accepted.',
          'We reserve the right to cancel any order in cases of pricing errors, suspected fraud, or unserviceable delivery addresses, with a full refund issued for prepaid orders.',
        ],
      },
      {
        heading: '4. Intellectual Property',
        body: [
          'All website content, branding, Hangify logos, product mockups, and layout elements belong to Hangify and may not be reproduced or redistributed commercially without written permission.',
        ],
      },
      {
        heading: '5. Governing Law & Support',
        body: [
          `These terms are governed by the laws of India. For any questions, reach us at ${SUPPORT_EMAIL} or ${SUPPORT_PHONE_DISPLAY}.`,
        ],
      },
    ],
  },
  'shipping-policy': {
    title: 'Shipping & Delivery Policy',
    subtitle: 'Dispatch timelines, shipping rates, protective packaging, and tracking.',
    icon: Truck,
    sections: [
      {
        heading: '1. Delivery Coverage & Charges',
        body: [
          'Hangify ships across India using reliable third-party courier partners.',
          'Free delivery is applied automatically on eligible orders above ₹799. For orders below ₹799, standard shipping charges (and any applicable COD fee) are shown clearly at checkout before you confirm your order.',
        ],
      },
      {
        heading: '2. Dispatch & Delivery Timeline',
        body: [
          'Orders are carefully inspected, packed with protective corner guards, and dispatched within 1–3 business days.',
          'Estimated delivery takes 3–7 business days depending on your city and PIN code. Remote locations or peak festival periods may occasionally take 1–2 extra days.',
        ],
      },
      {
        heading: '3. Packaging Protection',
        body: [
          'Every A4 poster frame is fitted with shatterproof acrylic glazing and shipped inside rigid protective packaging designed to survive transit safely.',
        ],
      },
      {
        heading: '4. Tracking & Delivery Updates',
        body: [
          `Once your parcel is dispatched, an AWB / tracking number is assigned to your order. If you need help tracking your package or updating your delivery address before dispatch, contact us at ${SUPPORT_EMAIL} or ${SUPPORT_PHONE_DISPLAY}.`,
        ],
      },
    ],
  },
  'refund-policy': {
    title: 'Refund, Return & Cancellation Policy',
    subtitle: 'Hassle-free 7-day support for damaged items, replacements, and cancellations.',
    icon: Undo2,
    sections: [
      {
        heading: '1. Order Cancellation',
        body: [
          `You may request an order cancellation before your order is dispatched by contacting ${SUPPORT_EMAIL} or calling ${SUPPORT_PHONE_DISPLAY} with your Order ID. Once a shipment has been handed over to the courier, it cannot be cancelled mid-transit.`,
        ],
      },
      {
        heading: '2. 7-Day Easy Return & Replacement',
        body: [
          'If your framed poster arrives damaged, cracked, defective, or incorrect, notify us within 7 days of delivery with clear photos or a short unboxing video showing the outer box and frame.',
          'Once verified, we will send a free replacement or issue a full refund at no additional cost to you.',
        ],
      },
      {
        heading: '3. Non-Returnable Conditions',
        body: [
          'Items returned without prior approval, damaged after delivery due to improper handling, or showing signs of mounting/alteration may not qualify for a return or refund.',
        ],
      },
      {
        heading: '4. Refund Timeline',
        body: [
          'Approved refunds for prepaid Razorpay orders are initiated within 1–2 business days and typically reflect in your original payment method (UPI/card/bank account) within 5–7 business days depending on your bank.',
          'For eligible COD order refunds, we will collect your UPI ID or bank details securely over email/phone and transfer the amount within 3–5 business days.',
        ],
      },
    ],
  },
  contact: {
    title: 'Contact Us',
    subtitle: 'Need help with an order, bulk wall setup, or tracking? We reply quickly.',
    icon: Mail,
    sections: [
      {
        heading: 'Reach Hangify Support',
        body: [
          'Share your Order ID (e.g. HG-2755) when reaching out about an existing order so our team can assist you immediately.',
        ],
      },
      {
        heading: 'Response Hours',
        body: [
          'Monday to Saturday: 10:00 AM – 7:00 PM IST. Messages received on Sundays or public holidays are answered the next business day.',
        ],
      },
      {
        heading: 'Damaged Delivery or Returns',
        body: [
          `For fastest resolution on transit damage, please email photos/video of the package and frame to ${SUPPORT_EMAIL} within 7 days of delivery.`,
        ],
      },
    ],
  },
};

export const LEGAL_ROUTES = [
  { key: 'privacy-policy', label: 'Privacy Policy' },
  { key: 'terms', label: 'Terms & Conditions' },
  { key: 'shipping-policy', label: 'Shipping Policy' },
  { key: 'refund-policy', label: 'Refund & Returns' },
  { key: 'contact', label: 'Contact Us' },
];

export default function LegalPage({ pageKey, onBack, onNavigate }) {
  const page = LEGAL_PAGES[pageKey] || LEGAL_PAGES['privacy-policy'];
  const Icon = page.icon;

  return (
    <section className="section" style={{ paddingTop: 28, paddingBottom: 60 }}>
      <div className="container" style={{ maxWidth: 860 }}>
        <button
          type="button"
          className="btn-ghost-dark"
          style={{ marginBottom: 18, display: 'inline-flex', alignItems: 'center', gap: 6 }}
          onClick={onBack}
        >
          <ArrowLeft size={14} /> Back to Store
        </button>

        {/* Quick Policy Switcher */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
          {LEGAL_ROUTES.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => onNavigate(r.key)}
              className={`filter-chip ${pageKey === r.key ? 'active' : ''}`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <article
          style={{
            background: '#fff',
            border: '2px solid #161616',
            borderRadius: 18,
            padding: '28px 26px',
            boxShadow: '4px 4px 0 #161616',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <span
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: '#ffc71f',
                border: '1.5px solid #161616',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Icon size={20} color="#161616" />
            </span>
            <div>
              <h1 className="comic-title" style={{ margin: 0, fontSize: 30, lineHeight: 1.05 }}>
                {page.title}
              </h1>
              <p style={{ margin: '4px 0 0', fontSize: 13.5, color: '#5a554c' }}>{page.subtitle}</p>
            </div>
          </div>

          <div style={{ fontSize: 11.5, color: '#787166', fontWeight: 700, marginBottom: 22 }}>
            Last updated: {LAST_UPDATED}
          </div>

          {/* Direct Contact Card on Contact Us (and compact footer on all policies) */}
          {pageKey === 'contact' && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: 12,
                marginBottom: 24,
              }}
            >
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                style={{
                  textDecoration: 'none',
                  color: '#161616',
                  background: '#fbf7ef',
                  border: '1.5px solid #161616',
                  borderRadius: 14,
                  padding: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <Mail size={18} />
                <span style={{ fontSize: 11, fontWeight: 800, color: '#6b655b', textTransform: 'uppercase' }}>Email Us</span>
                <strong style={{ fontSize: 14.5 }}>{SUPPORT_EMAIL}</strong>
              </a>
              <a
                href={`tel:+91${SUPPORT_PHONE}`}
                style={{
                  textDecoration: 'none',
                  color: '#161616',
                  background: '#fbf7ef',
                  border: '1.5px solid #161616',
                  borderRadius: 14,
                  padding: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <Phone size={18} />
                <span style={{ fontSize: 11, fontWeight: 800, color: '#6b655b', textTransform: 'uppercase' }}>Call Us</span>
                <strong style={{ fontSize: 14.5 }}>{SUPPORT_PHONE_DISPLAY}</strong>
              </a>
              <a
                href={`https://wa.me/91${SUPPORT_PHONE}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  textDecoration: 'none',
                  color: '#161616',
                  background: '#fff8db',
                  border: '1.5px solid #161616',
                  borderRadius: 14,
                  padding: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <MessageCircle size={18} />
                <span style={{ fontSize: 11, fontWeight: 800, color: '#6b655b', textTransform: 'uppercase' }}>WhatsApp</span>
                <strong style={{ fontSize: 14.5 }}>Chat on WhatsApp</strong>
              </a>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {page.sections.map((sec) => (
              <div key={sec.heading}>
                <h2 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 800, color: '#161616' }}>
                  {sec.heading}
                </h2>
                {sec.body.map((p, idx) => (
                  <p
                    key={idx}
                    style={{ margin: '0 0 8px', fontSize: 14, lineHeight: 1.65, color: '#3f3a33' }}
                  >
                    {p}
                  </p>
                ))}
              </div>
            ))}
          </div>

          <div
            style={{
              marginTop: 26,
              paddingTop: 16,
              borderTop: '1.5px dashed #d7cebc',
              display: 'flex',
              flexWrap: 'wrap',
              gap: 16,
              fontSize: 13,
              color: '#3f3a33',
              fontWeight: 700,
            }}
          >
            <span>
              Support Email:{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} style={{ color: '#161616' }}>
                {SUPPORT_EMAIL}
              </a>
            </span>
            <span>
              Phone:{' '}
              <a href={`tel:+91${SUPPORT_PHONE}`} style={{ color: '#161616' }}>
                {SUPPORT_PHONE_DISPLAY}
              </a>
            </span>
          </div>
        </article>
      </div>
    </section>
  );
}
