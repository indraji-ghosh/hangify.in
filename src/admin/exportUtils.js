function escapeCsv(val) {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCSV(rows, columns, filename) {
  const header = columns.map((c) => escapeCsv(c.label)).join(',');
  const body = rows.map((row) =>
    columns.map((c) => escapeCsv(typeof c.get === 'function' ? c.get(row) : row[c.key])).join(',')
  );
  const blob = new Blob([[header, ...body].join('\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `${filename}.csv`);
}

export function downloadExcel(rows, columns, filename) {
  const ths = columns.map((c) => `<th style="background:#ffc71f;border:1px solid #111;padding:6px 8px;font-weight:bold;">${escHtml(c.label)}</th>`).join('');
  const trs = rows
    .map((row) => {
      const tds = columns
        .map((c) => `<td style="border:1px solid #ccc;padding:5px 8px;">${escHtml(typeof c.get === 'function' ? c.get(row) : row[c.key])}</td>`)
        .join('');
      return `<tr>${tds}</tr>`;
    })
    .join('');

  const html = `<!doctype html><html><head><meta charset="utf-8"></head><body><table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></body></html>`;
  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  triggerDownload(blob, `${filename}.xls`);
}

export function printTableReport(title, rows, columns) {
  const win = window.open('', '_blank', 'width=980,height=720');
  if (!win) return;
  const ths = columns.map((c) => `<th>${escHtml(c.label)}</th>`).join('');
  const trs = rows
    .map((r) => `<tr>${columns.map((c) => `<td>${escHtml(typeof c.get === 'function' ? c.get(r) : r[c.key])}</td>`).join('')}</tr>`)
    .join('');
  win.document.write(`<!doctype html><html><head><title>${escHtml(title)}</title>
    <style>
      body{font-family:system-ui,sans-serif;padding:28px;color:#111}
      h1{margin:0 0 4px;font-size:22px}
      .sub{color:#555;font-size:12px;margin-bottom:18px}
      table{width:100%;border-collapse:collapse;font-size:12px}
      th,td{border:1px solid #ddd;padding:7px 9px;text-align:left}
      th{background:#ffc71f;border-color:#111}
      @media print{.no-print{display:none}}
    </style></head><body>
    <button class="no-print" onclick="window.print()" style="float:right;padding:8px 14px;background:#ffc71f;border:2px solid #111;font-weight:bold;cursor:pointer;">Print / Save PDF</button>
    <h1>Hangify — ${escHtml(title)}</h1>
    <div class="sub">Generated on ${new Date().toLocaleString()} · ${rows.length} rows</div>
    <table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>
    </body></html>`);
  win.document.close();
}

export function printOrderDocument(type, order, customer, settings) {
  const win = window.open('', '_blank', 'width=860,height=720');
  if (!win) return;
  const addr = order.shippingAddressOverride || customer?.shippingAddress || { line1: 'Online Address', city: '', state: '', pincode: '', country: 'India' };
  const titleMap = {
    invoice: 'TAX INVOICE',
    label: 'SHIPPING LABEL',
    slip: 'PACKING SLIP',
  };
  const docTitle = titleMap[type] || 'ORDER DOCUMENT';
  const courierName = order.shipping?.provider || 'Courier';
  const awbCode = order.shipping?.awb || '';
  const isCod = order.payment?.method === 'COD';
  const totalQty = (order.items || []).reduce((s, i) => s + Number(i.qty || 1), 0);

  const itemsHtml = order.items
    .map(
      (i) =>
        `<tr><td>${escHtml(i.title)} (${escHtml(i.size)} ${escHtml(i.frame)} · ${escHtml(i.variant)})</td><td>${escHtml(i.sku)}</td><td>${i.qty}</td><td>₹${i.unitPrice}</td><td>₹${i.unitPrice * i.qty}</td></tr>`
    )
    .join('');

  win.document.write(`<!doctype html><html><head><title>${docTitle} - ${escHtml(order.id)}</title>
    <style>
      body{font-family:system-ui,sans-serif;padding:28px;color:#111;max-width:780px;margin:0 auto}
      .hdr{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #111;padding-bottom:14px;margin-bottom:16px}
      .badge{background:#ffc71f;border:2px solid #111;padding:4px 10px;font-weight:800;font-size:12px}
      .pay-pill{display:inline-block;padding:6px 12px;border:2px solid #111;border-radius:6px;font-weight:900;font-size:13px;background:${isCod ? '#ffc71f' : '#dcfce7'}}
      .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:16px;font-size:13px;line-height:1.5}
      .box{border:1.5px solid #111;padding:12px;border-radius:8px}
      table{width:100%;border-collapse:collapse;font-size:12.5px;margin-bottom:14px}
      th,td{border:1px solid #ddd;padding:8px;text-align:left}
      th{background:#f7f1e5}
      .tot{text-align:right;font-size:13px;line-height:1.7}
      .awb{font-family:monospace;font-size:21px;font-weight:900;letter-spacing:2px;text-align:center;border:2.5px dashed #111;padding:12px;margin:14px 0;background:#fbf7ef}
      .from-box{border-top:1.5px solid #111;padding-top:10px;margin-top:14px;font-size:11.5px;color:#333;display:flex;justify-content:space-between;gap:12px}
      @media print{.no-print{display:none}}
    </style></head><body>
    <div class="no-print" style="text-align:right;margin-bottom:12px">
      <button onclick="window.print()" style="padding:8px 16px;background:#ffc71f;border:2px solid #111;font-weight:800;cursor:pointer;">Print / Save as PDF</button>
    </div>
    <div class="hdr">
      <div><h1 style="margin:0;font-size:24px;">${escHtml(settings?.general?.storeName || 'Hangify')}</h1><div style="font-size:12px;color:#555;">${escHtml(settings?.general?.address || 'India')}<br/>Email: ${escHtml(settings?.general?.email || 'contact@hangify.in')} · Ph: ${escHtml(settings?.general?.phone || '9382013904')}<br/>GSTIN: ${escHtml(settings?.tax?.gstNumber || 'N/A')}</div></div>
      <div style="text-align:right;"><div class="badge">${docTitle}</div><div style="font-size:12px;margin-top:6px;"><strong>${escHtml(order.id)}</strong><br/>${escHtml(order.createdAt)}</div></div>
    </div>
    ${type === 'label' ? `<div class="awb">${escHtml(courierName.toUpperCase())} · AWB: ${escHtml(awbCode || 'ENTER AWB')}</div>` : ''}
    <div class="grid">
      <div class="box"><strong>Deliver To:</strong><br/><strong>${escHtml(customer?.name || 'Guest')}</strong><br/>Ph: ${escHtml(customer?.phone || '')}<br/>${escHtml(addr.line1)}<br/>${escHtml(addr.city)}, ${escHtml(addr.state)} - <strong>${escHtml(addr.pincode)}</strong><br/>${escHtml(addr.country || 'India')}</div>
      <div class="box"><strong>Shipment &amp; Payment:</strong><br/><span class="pay-pill" style="margin:4px 0 6px;">${isCod ? `COD — COLLECT ₹${order.payment.finalAmount}` : 'PREPAID — DO NOT COLLECT CASH'}</span><br/>Courier: ${escHtml(courierName)}${order.shipping?.mode ? ` (${escHtml(order.shipping.mode)})` : ''}<br/>Items: ${totalQty} · Weight: ${order.shipping.weightKg} kg<br/>Box: ${escHtml(order.shipping.dimensions)}</div>
    </div>
    <table><thead><tr><th>Item</th><th>SKU</th><th>Qty</th><th>Unit</th><th>Total</th></tr></thead><tbody>${itemsHtml}</tbody></table>
    ${type === 'label' ? `<div class="from-box"><div><strong>Return Address (If Undelivered):</strong><br/>${escHtml(settings?.general?.storeName || 'Hangify')} · ${escHtml(settings?.general?.address || 'India')}<br/>Email: ${escHtml(settings?.general?.email || 'contact@hangify.in')} · Ph: ${escHtml(settings?.general?.phone || '9382013904')}</div><div style="text-align:right;"><strong>FRAGILE — GLASS / FRAME</strong><br/>Handle with care${order.shipping?.trackingUrl ? `<br/>Track: ${escHtml(order.shipping.trackingUrl)}` : ''}</div></div>` : ''}
    ${type === 'invoice' ? `<div class="tot">Subtotal: ₹${order.payment.subtotal}<br/>Discount: −₹${order.payment.productDiscount + order.payment.couponDiscount}<br/>Shipping: ₹${order.payment.shippingCharge} · COD: ₹${order.payment.codCharge}<br/>Included Tax (GST): ₹${order.payment.taxAmount}<br/><strong style="font-size:16px;">Total Payable: ₹${order.payment.finalAmount}</strong></div>` : ''}
    ${type === 'slip' ? '<p style="font-size:12px;color:#555;">Verify acrylic peel-off film and corner guards before sealing.</p>' : ''}
    </body></html>`);
  win.document.close();
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escHtml(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
