import { useState } from 'react';
import { PageHead } from '../components/Layout.jsx';
import { Card, Seg, Btn, KV, Modal, Table, Avatar } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { useStore, profitLoss, periodFilter, productCost, dayStats, vehicleBalance, supplierBalance, materialStock, partnerBalance, productName } from '../store.jsx';
import { inr, num, sum, fmtDate, addDays, downloadCSV, monthKey } from '../utils.js';
import { payrollFor } from './Employees.jsx';

function build(db, key, period, today) {
  const f = (d) => periodFilter(period, d, today);
  const cost = (pid) => productCost(db, db.products.find((p) => p.id === pid));
  switch (key) {
    case 'daily': {
      const n = period === 'Week' ? 7 : period === 'Today' ? 1 : period === 'Year' ? 60 : Number(today.slice(8, 10));
      const rows = Array.from({ length: n }, (_, i) => addDays(today, -i)).map((d) => {
        const s = dayStats(db, d);
        const sal = sum(db.salaryRuns.filter((x) => x.date === d), (x) => x.net);
        return [d, s.sales, Math.round(s.prodCost), s.expenses + sal, Math.round(s.sales - s.prodCost - s.expenses - sal)];
      });
      return { head: ['Date', 'Sales', 'Material cost', 'Expenses', 'Profit'], money: [1, 2, 3, 4], rows };
    }
    case 'product': {
      const rows = db.products.map((p) => {
        const inv = db.loads.filter((l) => f(l.date) && l.kind === 'invoice').flatMap((l) => l.items.filter((i) => i.productId === p.id));
        const shop = db.shopBills.filter((b) => f(b.date)).flatMap((b) => b.items.filter((i) => i.productId === p.id));
        const qty = sum(inv, (i) => i.qty) + sum(shop, (i) => i.qty);
        const sales = sum(inv, (i) => i.qty * i.rate) + sum(shop, (i) => i.qty * i.rate);
        const c = qty * cost(p.id);
        return [p.name, qty, sales, Math.round(c), Math.round(sales - c), sales ? (((sales - c) / sales) * 100).toFixed(1) + '%' : '–'];
      });
      return { head: ['Product', 'Sold', 'Sales', 'Cost', 'Profit', 'Margin'], money: [2, 3, 4], rows };
    }
    case 'vehicle': {
      const rows = db.vehicles.map((v) => {
        let sales = 0, goods = 0;
        if (v.type === 'company') {
          const bills = db.shopBills.filter((b) => b.vehicleId === v.id && f(b.date));
          sales = sum(bills, (b) => b.total);
          goods = sum(bills.flatMap((b) => b.items), (i) => i.qty * cost(i.productId));
        } else {
          const inv = db.loads.filter((l) => l.vehicleId === v.id && f(l.date));
          sales = sum(inv, (l) => l.total);
          goods = sum(inv.flatMap((l) => l.items), (i) => i.qty * cost(i.productId));
        }
        const exp = sum(db.expenses.filter((e) => e.forId === v.id && f(e.date)), (e) => e.amount);
        const ret = sum(db.returns.filter((r) => r.vehicleId === v.id && f(r.date)), (r) => r.lossCost);
        return [v.name, sales, Math.round(goods), exp, Math.round(ret), Math.round(sales - goods - exp - ret)];
      });
      return { head: ['Vehicle', 'Sales', 'Cost of goods', 'Van expenses', 'Return loss', 'Profit'], money: [1, 2, 3, 4, 5], rows };
    }
    case 'returns': {
      const rows = db.returns.filter((r) => f(r.date)).flatMap((r) => r.items.map((i) => [r.date, db.vehicles.find((v) => v.id === r.vehicleId)?.name, productName(db, i.productId), i.qty, r.reason, Math.round(cost(i.productId) * i.qty)]));
      return { head: ['Date', 'Vehicle', 'Product', 'Qty', 'Reason', 'Loss at cost'], money: [5], rows };
    }
    case 'material': {
      const rows = db.materials.map((m) => {
        const bought = sum(db.purchases.filter((p) => f(p.date)).flatMap((p) => p.items.filter((i) => i.matId === m.id)), (i) => i.qty);
        const used = sum(db.production.filter((p) => f(p.date)), (p) => p.usage?.[m.id] || 0);
        return [m.name, m.unit, Number(bought.toFixed(1)), Number(used.toFixed(1)), Math.round(used * m.rate), Number(materialStock(db, m.id).toFixed(1))];
      });
      return { head: ['Material', 'Unit', 'Bought', 'Used', 'Cost of use', 'Stock now'], money: [4], rows };
    }
    case 'outstanding': {
      const rows = [
        ...db.vehicles.map((v) => [v.type === 'company' ? `${v.name} shops` : v.name, 'Owes us', vehicleBalance(db, v.id)]),
        ...db.suppliers.map((s) => [s.name, 'We owe', supplierBalance(db, s.id)]),
      ].filter((r) => r[2] !== 0);
      return { head: ['Account', 'Direction', 'Balance'], money: [2], rows };
    }
    case 'payroll': {
      const pr = payrollFor(db, monthKey(today));
      return { head: ['Employee', 'Department', 'Days present', 'Gross', 'Advance', 'Net'], money: [3, 4, 5], rows: pr.map((r) => [r.e.name, r.e.dept, r.present, r.gross, r.adv, r.net]) };
    }
    case 'partners': {
      return { head: ['Partner', 'Equity %', 'Capital in', 'Drawings', 'Profit share', 'Balance'], money: [2, 3, 4, 5], rows: db.partners.map((p) => {
        const m = db.partnerEntries.filter((e) => e.partnerId === p.id);
        return [p.name, p.equity ?? 'TBC', sum(m.filter((e) => e.kind === 'Capital in'), (e) => e.amount), sum(m.filter((e) => e.kind === 'Drawing'), (e) => e.amount), sum(m.filter((e) => e.kind === 'Profit share'), (e) => e.amount), partnerBalance(db, p.id)];
      }) };
    }
    default: return { head: [], rows: [], money: [] };
  }
}

const REPORTS = [
  ['daily', 'Daily P&L', 'Sales, costs and profit for each day', 'chart'],
  ['product', 'Product-wise profit', 'Cost vs price for every product', 'factory'],
  ['vehicle', 'Vehicle-wise profit', 'Each van after diesel, expenses and returns', 'van'],
  ['returns', 'Return & replacement loss', 'By vehicle, product and date', 'undo'],
  ['material', 'Raw material use', 'Bought, used and stock now', 'cart'],
  ['outstanding', 'Outstanding', 'Who owes us and whom we owe', 'wallet'],
  ['payroll', 'Payroll', 'Attendance, wages and advances this month', 'users'],
  ['partners', 'Partner capital', 'Capital, drawings and profit share', 'heart'],
];

export default function Reports() {
  const { db, today } = useStore();
  const [period, setPeriod] = useState('Month');
  const [open, setOpen] = useState(null);
  const pl = profitLoss(db, period, today);
  const fmt = (r, money) => r.map((c, i) => (money.includes(i) ? inr(c) : i === 0 && /^\d{4}-\d{2}-\d{2}$/.test(String(c)) ? fmtDate(c, { day: '2-digit', month: 'short', year: 'numeric' }) : typeof c === 'number' ? num(c, 1) : c));
  const exportOne = (key) => { const r = build(db, key, period, today); downloadCSV(`${key}-${period.toLowerCase()}-${today}`, [r.head, ...r.rows]); };
  const cur = open ? build(db, open, period, today) : null;
  const meta = REPORTS.find((r) => r[0] === open);

  return (
    <>
      <PageHead title="Reports" sub="Every report exports to Excel (CSV) or prints to PDF" cta="Export all" ctaIcon="download" onCta={() => REPORTS.forEach(([k]) => exportOne(k))} />
      <Seg options={['Today', 'Week', 'Month', 'Year']} value={period} onChange={setPeriod} label="Period" />
      <Card title={`Profit & loss · ${period}`} sub="From entries in the app">
        <KV k="Sales (distributor invoices + shop bills)" v={inr(pl.sales)} />
        <KV k="Raw material used in production" v={'− ' + inr(pl.material)} />
        <KV k="Expenses (diesel, power, advances…)" v={'− ' + inr(pl.expenses)} />
        <KV k="Salaries paid" v={'− ' + inr(pl.wages)} />
        <KV k="Return & replacement loss (included in material)" v={inr(pl.returnLoss)} strong={false} />
        <div className="row between" style={{ background: 'var(--yellow)', borderRadius: 14, padding: 14 }}><b>Net profit</b><b style={{ fontSize: 22 }}>{inr(pl.net)}</b></div>
      </Card>
      <div className="grid3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
        {REPORTS.map(([k, t, d, ic]) => (
          <Card key={k}>
            <Avatar text={<Icon name={ic} size={19} />} size={42} />
            <div><h2 style={{ fontSize: 16 }}>{t}</h2><p className="small muted" style={{ marginTop: 4 }}>{d}</p></div>
            <div className="row gap8">
              <Btn small className="grow" onClick={() => setOpen(k)}>Open</Btn>
              <Btn kind="light" small onClick={() => { setOpen(k); setTimeout(() => window.print(), 300); }}>PDF</Btn>
              <Btn kind="light" small onClick={() => exportOne(k)}>Excel</Btn>
            </div>
          </Card>
        ))}
      </div>
      <Modal open={!!open} onClose={() => setOpen(null)} wide title={meta ? `${meta[1]} · ${period}` : ''}
        footer={<><Btn kind="light" icon="printer" onClick={() => window.print()}>Print / PDF</Btn><Btn kind="light" icon="download" onClick={() => exportOne(open)}>Excel</Btn><Btn onClick={() => setOpen(null)}>Close</Btn></>}>
        {cur && <Table head={cur.head} right={cur.money} rows={cur.rows.map((r) => fmt(r, cur.money))} empty="No data for this period."
          foot={cur.money.length && cur.rows.length > 1 ? cur.head.map((_, i) => (i === 0 ? 'Total' : cur.money.includes(i) ? inr(sum(cur.rows, (r) => r[i])) : '')) : undefined} />}
      </Modal>
    </>
  );
}
