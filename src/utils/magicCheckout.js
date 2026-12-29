import { api } from '../api.js';

const MAGIC_SCRIPT_URL = 'https://checkout.razorpay.com/v1/magic-checkout.js';

function loadMagicScript() {
  if (typeof window !== 'undefined' && typeof window.Razorpay === 'function') {
    return Promise.resolve(true);
  }
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${MAGIC_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => reject(new Error('Failed to load Razorpay Magic Checkout SDK')));
      return;
    }
    const script = document.createElement('script');
    script.src = MAGIC_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error('Failed to load Razorpay Magic Checkout SDK'));
    document.body.appendChild(script);
  });
}

export async function openMagicCheckout({
  items,
  customer,
  notes,
  promoCode,
  onSuccess,
  onError,
  onDismiss,
}) {
  try {
    await loadMagicScript();
    const orderRes = await api.magicCreateOrder({
      items: items.map((i) => ({
        productId: i.id,
        id: i.id,
        title: i.title,
        image: i.image,
        unitPrice: i.price,
        qty: i.qty,
        frameFinish: i.frameFinish || 'Matte Black',
      })),
      customer,
      notes,
      promoCode,
    });

    const options = {
      key: orderRes.key_id,
      one_click_checkout: true,
      show_coupons: true,
      order_id: orderRes.order_id,
      name: 'Hangify',
      description: 'Matte Black A4 Framed Posters',
      prefill: {
        name: customer?.name || '',
        email: customer?.email || '',
        contact: customer?.phone || '',
      },
      theme: {
        color: '#ffc71f',
      },
      handler: async (response) => {
        try {
          const verified = await api.magicVerify({
            razorpay_order_id: response.razorpay_order_id || orderRes.order_id,
            razorpay_payment_id: response.razorpay_payment_id || '',
            razorpay_signature: response.razorpay_signature || '',
          });
          onSuccess?.(verified.data);
        } catch (err) {
          onError?.(err.message || 'Payment verification failed.');
        }
      },
      modal: {
        ondismiss: () => {
          onDismiss?.();
        },
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', (resp) => {
      onError?.(resp?.error?.description || 'Payment failed in Razorpay Magic Checkout.');
    });
    rzp.open();
  } catch (err) {
    onError?.(err.message || 'Could not launch Razorpay Magic Checkout.');
  }
}
