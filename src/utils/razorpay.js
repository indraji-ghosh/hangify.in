import { api } from '../api.js';

const RAZORPAY_SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js';

function loadRazorpaySdk() {
  if (typeof window !== 'undefined' && typeof window.Razorpay === 'function') {
    return Promise.resolve(true);
  }
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => reject(new Error('Failed to load Razorpay SDK.')));
      return;
    }
    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error('Failed to load Razorpay SDK.'));
    document.body.appendChild(script);
  });
}

export async function payOnlineWithRazorpay({
  items,
  customer,
  shippingAddress,
  promoCode,
  notes,
  tracking,
  onSuccess,
  onError,
  onDismiss,
}) {
  try {
    await loadRazorpaySdk();

    const rzpOrder = await api.createRazorpayOrder({
      items,
      customer,
      shippingAddress,
      promoCode,
    });

    const options = {
      key: rzpOrder.key_id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency || 'INR',
      name: 'Hangify',
      description: 'Matte Black A4 Framed Posters',
      order_id: rzpOrder.order_id,
      prefill: {
        name: customer.name,
        email: customer.email,
        contact: customer.phone,
      },
      notes: {
        city: shippingAddress.city,
        pincode: shippingAddress.pincode,
      },
      theme: {
        color: '#ffc71f',
      },
      handler: async (response) => {
        try {
          const verified = await api.verifyRazorpayPayment({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            items,
            customer,
            shippingAddress,
            promoCode,
            notes,
            tracking,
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
      onError?.(resp?.error?.description || 'Payment failed. Please try again or choose COD.');
    });
    rzp.open();
  } catch (err) {
    onError?.(err.message || 'Could not start Razorpay payment.');
  }
}
