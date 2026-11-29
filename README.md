# Beyond Backers ERP

Business software for Beyond Backers, a bakery manufacturer. It covers production, dispatch to company and distributor vans, returns and replacement loss, payments, purchases, expenses, staff, partners and reports.

This is the **web application (phase 1)**. It has no database yet: all data is saved in the browser's local storage. Use **Settings → Data → Download backup** to keep a copy.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

The app uses hash routing (`/#/dispatch`), so the `dist/` folder works on any static host: Vercel, Netlify, GitHub Pages or a plain web server.

## Screens

| Area | What it does |
|---|---|
| Dashboard | Today's KPIs, 7/14-day sales chart, oven-to-shop flow, van status, returns waiting, low stock, credit due, alerts |
| Production | Batches by day, raw material stock (with stock correction), finished goods, staff on shift |
| Production entry | Product, batches, damage and staff. It deducts raw material from the recipe and shows the cost per piece |
| Orders & plan | Each van's order for tomorrow and the suggested batches (orders + buffer − stock). Orders pre-fill load sheets |
| Dispatch | One load sheet per van. Distributor vans get an **invoice** at the distributor price. Company vans get a **stock transfer**. Pending returns are added as **free replacement** automatically |
| Load sheet / invoice | Print to PDF, share on WhatsApp, record payment, delete |
| Returns | Return rate by van, loss at production cost, lost sales value, by product, photo |
| Vehicles | Add, edit or deactivate company and distributor vans: payment mode, credit limit, opening balance |
| Payments & ledgers | Statements for vans, shops and suppliers, payment entry, WhatsApp statement, Excel export, cash in hand |
| Purchases | Supplier bills (credit or paid). They add to stock and update the supplier ledger. Includes supplier add/edit and pay supplier |
| Expenses | By head and by van, with a chart and receipt photo |
| Employees | Staff list, attendance, salary advances, monthly salary sheet (daily or monthly wage, advances deducted) |
| Partners | Khader, Risvan and Faisal: capital in, drawings, loans, profit share, equity % with dated history, capital statement, checklist. Unconfirmed figures show **TBC** |
| Reports | Profit & loss plus 8 reports, each exporting to Excel (CSV) or printing to PDF |
| Settings | Business profile, products, prices and **recipes**, raw materials, shops, users, preferences, backup/restore, sample data, clear entries |
| Owner mobile (`/#/owner`) | Phone view: Home, Vans, Money, Returns, Reports. **On a phone the app opens straight into it**, and the bottom menu stays on every page. The ☰ button opens the full menu |
| Driver app (`/#/driver`) | Company van driver: shop billing (cash/UPI/credit), returns, evening settlement with cash check |

## On a phone

Below 900 px wide, the app switches to the owner mobile app: Home is the owner home screen, the dark bottom menu (Home · Vans · Money · Returns · Reports) stays on every page, and the full menu (☰) reaches every other screen. On a computer, `/` is the dashboard and `/#/owner` previews the phone view.

## Business rules built in

- **Distributor vans** buy at the distributor price (bread ₹26). Their route margin is theirs and is not counted.
- **Company vans** sell to shops at the shop price, so the full margin belongs to Beyond Backers.
- **Returns from any van** are replaced free on the next load sheet. The loss is posted at **production cost**, and the lost sales value is shown alongside it. Returned stock goes to waste, never back to saleable stock.
- Product cost comes from the **recipe × material rate**. A purchase updates the material rate.
- **Day close** locks the day's entries. It can be reopened.

## Sample data

The first visit loads 7 days of sample data so every screen can be tried. Prices other than bread's ₹26, recipes, staff names and partner figures are placeholders. Go to **Settings → Data → Start with real data** to clear the sample entries while keeping products, vans, staff, suppliers and partners.

## Next phase

Connect a database (e.g. Supabase/PostgreSQL) with logins and roles. The data shapes and calculations are in `src/store.jsx`.

## Structure

```
src/
  store.jsx          data model, sample data, calculations, local storage
  utils.js           formatting, CSV/JSON export, WhatsApp share
  components/        Layout (sidebar, search, alerts, day close), ui kit, icons
  pages/             one file per screen
  styles.css         design (dark sidebar, white panel, yellow accent), responsive + print
```
