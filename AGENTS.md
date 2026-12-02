# ShopLedger

## Stack

- Node.js with CommonJS, Express `^4.17.1`, and `body-parser` `^1.19.0`.
- `server.js` serves the POS UI from `public/`, mounts the routers at `/api`, and serves printable HTML invoices.
- The browser UI uses plain HTML, CSS, and JavaScript. Persistence uses a single JSON file at `data/db.json`.

## Module map

- `routes/customers.js` lists Khata customers and recent settlements and records settlements.
- `routes/orders.js` lists, retrieves, places, and cancels orders.
- `routes/products.js` serves the product catalog and active coupons.
- `routes/reports.js` serves dashboard and GST reconciliation reports, pricing previews, and admin export.
- `lib/coupons.js` normalizes and validates coupon codes, calculates discounts, and lists active coupons.
- `lib/dates.js` formats dates, normalizes date strings, and derives fiscal years.
- `lib/inventory.js` looks up products, checks sellable stock, applies stock changes, and summarizes inventory.
- `lib/invoice.js` recalculates invoice figures and renders printable HTML.
- `lib/ledger.js` looks up customers and handles Khata charges, reversals, and settlements.
- `lib/orders.js` creates, retrieves, cancels, and filters orders in memory.
- `lib/pricing.js` computes checkout subtotals, allocates coupon discounts, and calculates GST and totals.
- `lib/reports.js` builds dashboard totals and compares saved orders with invoice figures.
- `lib/store.js` reads and writes the JSON database synchronously and maintains the audit log.
- `lib/tax.js` resolves item GST rates and splits GST into CGST and SGST.

## Commands

- Start the app with `node server.js`.
- Run tests with `node --test`. The repository currently has no test files, and the `npm test` script is a failing placeholder.

## Rules

1. Write characterization tests before changing behaviour.
2. Change only the module or modules the ticket is about.
3. Use in-memory data in tests. Tests must never read or write `data/db.json`.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket

Invoice total and GST breakdown do not match what the customer was billed. Checkout saves its totals on the order, and the printable invoice recalculates them separately.

Allowed files are `lib/invoice.js` and, only if truly needed, `lib/tax.js`.
