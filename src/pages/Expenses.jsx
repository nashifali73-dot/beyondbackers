import { useState } from 'react';
import { PageHead } from '../components/Layout.jsx';
import { Card, Kpi, Kpis, Seg, Table, Btn, KV, BarChart, Confirm, Chip } from '../components/ui.jsx';
import { useStore, periodFilter, vehicleName } from '../store.jsx';
import { inr, fmtDate, sum, downloadCSV, monthKey, addDays } from '../utils.js';
import { EXPENSE_HEADS } from './common.js';

export default function Expenses() {
  const { db, today, mutate } = useStore();
  const [period, setPeriod] = useState('Month');
  const [head, setHead] = useState('All');
  const [del, setDel] = useState(null);
  const f = (d) => periodFilter(period, d, today);
  const list = db.expenses.filter((e) => f(e.date) && (head === 'All' || e.head === head)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt));
  const inPeriod = db.expenses.filter((e) => f(e.date));
  const total = sum(inPeriod, (e) => e.amount);
  const lastMonth = monthKey(addDays(today.slice(0, 8) + '01', -1));
  const prev = sum(db.expenses.filter((e) => monthKey(e.date) === lastMonth), (e) => e.amount);
  const heads = [...new Set([...EXPENSE_HEADS, ...db.expenses.map((e) => e.head)])];
  const byHead = heads.map((h) => ({ label: h, value: sum(inPeriod.filter((e) => e.head === h), (e) => e.amount) })).filter((x) => x.value > 0);
  const wages = sum(db.salaryRuns.filter((s) => f(s.date)), (s) => s.net);
  const targets = ['factory', ...db.vehicles.map((v) => v.id)];

  return (
    <>
      <PageHead title="Expenses" sub="Diesel, power, gas, repairs and more" cta="Add expense" ctaTo="/expenses/new" />
      <div className="row gap8 wrap"><Seg options={['Today', 'Week', 'Month', 'Year']} value={period} onChange={setPeriod} label="Period" /></div>
      <Kpis>
        <Kpi label="Expenses" value={inr(total)} note={period === 'Month' && prev ? `${total >= prev ? '↘ +' : '↗ '}${(((total - prev) / prev) * 100).toFixed(0)}% vs last month` : `${inPeriod.length} entries`} tone={period === 'Month' && prev ? (total > prev ? 'down' : 'up') : ''} icon="receipt" />
        <Kpi label="Diesel" value={inr(sum(inPeriod.filter((e) => e.head === 'Diesel'), (e) => e.amount))} note="company vans" icon="van" />
        <Kpi label="Wages paid" value={inr(wages)} note="salary runs" icon="users" />
        <Kpi label="Other costs" value={inr(sum(inPeriod.filter((e) => e.head !== 'Diesel'), (e) => e.amount))} note="power, gas, repairs" icon="wallet" hi />
      </Kpis>
      <Card title="Expenses by head" sub={period}>
        {byHead.length ? <BarChart data={byHead} format={inr} /> : <p className="muted small m0">No expenses in this period.</p>}
      </Card>
      <div className="main-side">
        <Card title="Expenses" sub="Linked to a van when it applies, so van profit is correct" right={<><select className="input" style={{ width: 160 }} aria-label="Head" value={head} onChange={(e) => setHead(e.target.value)}><option>All</option>{heads.map((h) => <option key={h}>{h}</option>)}</select><Btn kind="light" small icon="download" onClick={() => downloadCSV('expenses', [['Date', 'Head', 'For', 'Amount', 'Paid by', 'Note'], ...list.map((e) => [e.date, e.head, vehicleName(db, e.forId), e.amount, e.mode, e.note])])}>Excel</Btn></>}>
          <Table head={['Date', 'Head', 'For', 'Amount', 'Paid by', 'Note', '']} right={[3]} empty="No expenses."
            rows={list.slice(0, 80).map((e) => [fmtDate(e.date), e.head, vehicleName(db, e.forId), inr(e.amount), e.mode, e.note || '–', db.dayCloses.includes(e.date) ? <Chip>Locked</Chip> : <Btn kind="light" small icon="trash" aria-label="Delete expense" onClick={() => setDel(e)} />])} />
        </Card>
        <div className="stack">
          <Card title="Per vehicle" sub={period}>
            {targets.map((t) => ({ t, v: sum(inPeriod.filter((e) => e.forId === t), (e) => e.amount) })).filter((x) => x.v > 0).map(({ t, v }) => <KV key={t} k={vehicleName(db, t)} v={inr(v)} />)}
          </Card>
          <Btn to="/expenses/new" icon="plus">Add expense</Btn>
        </div>
      </div>
      <Confirm open={!!del} danger yes="Delete" title="Delete expense?" text={del ? `${del.head} · ${inr(del.amount)} on ${fmtDate(del.date)}` : ''} onNo={() => setDel(null)}
        onYes={() => { mutate((d) => { d.expenses = d.expenses.filter((x) => x.id !== del.id); }, 'Expense deleted'); setDel(null); }} />
    </>
  );
}
