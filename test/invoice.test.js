const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

test('invoice matches checkout for mixed GST slabs and a capped coupon', () => {
  const items = [
    { name: 'Rice', sku: 'RICE', price: 560, qty: 2, hsn: '1006' },
    { name: 'Ghee', sku: 'GHEE', price: 560, qty: 2, hsn: '0405' }
  ];
  const coupon = 'SAVE10';
  const checkout = pricing.computeTotals(items, coupon);
  const order = {
    items, coupon, subtotal: checkout.subtotal, discount: checkout.discount,
    tax: checkout.tax, total: checkout.total
  };

  assert.deepStrictEqual(invoice.computeInvoiceFigures(order), {
    subtotal: 2240, discount: 150, tax: 177.65, cgst: 88.83, sgst: 88.82,
    total: 2267.65,
    rows: [
      { name: 'Rice', sku: 'RICE', hsn: '1006', price: 560, qty: 2, gstPercent: 5, line: 1120, lineTax: 52.25 },
      { name: 'Ghee', sku: 'GHEE', hsn: '0405', price: 560, qty: 2, gstPercent: 12, line: 1120, lineTax: 125.4 }
    ]
  });

  // Saved billing figures can differ from a calculation under today's rules.
  const historical = invoice.computeInvoiceFigures({
    ...order, discount: 100, tax: 181.9, total: 2321.9
  });
  assert.strictEqual(historical.subtotal, 2240);
  assert.strictEqual(historical.discount, 100);
  assert.strictEqual(historical.tax, 181.9);
  assert.strictEqual(historical.cgst, 90.95);
  assert.strictEqual(historical.sgst, 90.95);
  assert.strictEqual(historical.total, 2321.9);
});

// Synthetic orders model the scenarios by ID. The all-18% case also covers an explicit rate.
function characterize(name, order, expectedInvoice, expectedCheckout) {
  test(name, () => {
    const { rows, ...invoiceTotals } = invoice.computeInvoiceFigures(order);
    const { lines, ...checkoutTotals } = pricing.computeTotals(order.items, order.coupon);

    assert.deepStrictEqual({
      ...invoiceTotals,
      rows: rows.map(({ hsn, gstPercent, line, lineTax }) => ({ hsn, gstPercent, line, lineTax }))
    }, expectedInvoice);
    assert.deepStrictEqual({
      ...checkoutTotals,
      lines: lines.map(({ gstPercent, tax }) => ({ gstPercent, tax }))
    }, expectedCheckout);
  });
}

characterize('CURRENT BEHAVIOUR: #1001 invoice uses the 5% and 12% HSN slabs', {
  id: 1001,
  coupon: '',
  items: [
    { name: 'Rice', price: 100, qty: 2, hsn: '1006' },
    { name: 'Ghee', price: 100, qty: 1, hsn: '0405' }
  ]
}, {
  subtotal: 300, discount: 0, tax: 22, cgst: 11, sgst: 11, total: 322,
  rows: [
    { hsn: '1006', gstPercent: 5, line: 200, lineTax: 10 },
    { hsn: '0405', gstPercent: 12, line: 100, lineTax: 12 }
  ]
}, {
  subtotal: 300, discount: 0, taxable: 300, tax: 22, cgst: 11, sgst: 11, total: 322,
  lines: [{ gstPercent: 5, tax: 10 }, { gstPercent: 12, tax: 12 }]
});

characterize('CURRENT BEHAVIOUR: #1002 invoice applies SAVE10 before GST', {
  id: 1002,
  coupon: 'SAVE10',
  items: [{ name: 'Tea', price: 300, qty: 2, hsn: '0902' }]
}, {
  subtotal: 600, discount: 60, tax: 97.2, cgst: 48.6, sgst: 48.6, total: 637.2,
  rows: [{ hsn: '0902', gstPercent: 18, line: 600, lineTax: 97.2 }]
}, {
  subtotal: 600, discount: 60, taxable: 540, tax: 97.2, cgst: 48.6, sgst: 48.6,
  total: 637.2,
  lines: [{ gstPercent: 18, tax: 97.2 }]
});

characterize('CURRENT BEHAVIOUR: #1004 invoice applies the SAVE10 cap', {
  id: 1004,
  coupon: 'SAVE10',
  items: [{ name: 'Ghee', price: 560, qty: 4, hsn: '0405' }]
}, {
  subtotal: 2240, discount: 150, tax: 250.8, cgst: 125.4, sgst: 125.4,
  total: 2340.8,
  rows: [{ hsn: '0405', gstPercent: 12, line: 2240, lineTax: 250.8 }]
}, {
  subtotal: 2240, discount: 150, taxable: 2090, tax: 250.8, cgst: 125.4, sgst: 125.4,
  total: 2340.8,
  lines: [{ gstPercent: 12, tax: 250.8 }]
});

characterize('CURRENT BEHAVIOUR: #1008 invoice matches checkout at 18% without a coupon', {
  id: 1008,
  coupon: '',
  items: [
    { name: 'Tea', price: 100, qty: 2, hsn: '0902' },
    { name: 'Coffee', price: 150, qty: 1, hsn: '0901', gstRate: 18 }
  ]
}, {
  subtotal: 350, discount: 0, tax: 63, cgst: 31.5, sgst: 31.5, total: 413,
  rows: [
    { hsn: '0902', gstPercent: 18, line: 200, lineTax: 36 },
    { hsn: '0901', gstPercent: 18, line: 150, lineTax: 27 }
  ]
}, {
  subtotal: 350, discount: 0, taxable: 350, tax: 63, cgst: 31.5, sgst: 31.5, total: 413,
  lines: [{ gstPercent: 18, tax: 36 }, { gstPercent: 18, tax: 27 }]
});
