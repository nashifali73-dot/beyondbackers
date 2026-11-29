import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHead } from '../components/Layout.jsx';
import { Card, Field, Group, Pills, Seg, Btn, KV, Yellow, PhotoInput } from '../components/ui.jsx';
import { useStore, createExpense, periodFilter } from '../store.jsx';
import { inr, sum } from '../utils.js';
import { EXPENSE_HEADS, PAY_MODES } from './common.js';

export default function ExpenseEntry() {
  const { db, today, mutate } = useStore();
  const nav = useNavigate();
  const [f, setF] = useState({ date: today, head: 'Diesel', customHead: '', forId: db.vehicles.find((v) => v.type === 'company')?.id || 'factory', amount: '', mode: 'Cash', note: '', photo: null });
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));
  const head = f.head === 'Other' && f.customHead.trim() ? f.customHead.trim() : f.head;
  const amt = Number(f.amount) || 0;
  const month = sum(db.expenses.filter((e) => periodFilter('Month', e.date, today)), (e) => e.amount);
  const locked = db.dayCloses.includes(f.date);
  const forOpts = [{ value: 'factory', label: 'Factory' }, ...db.vehicles.filter((v) => v.active && v.type === 'company').map((v) => ({ value: v.id, label: v.name }))];

  const save = (again) => {
    mutate((d) => { const r = createExpense(d, { ...f, head }); r.photo = f.photo; return r; }, `${head} · ${inr(amt)} saved`);
    if (again) setF((o) => ({ ...o, amount: '', note: '', photo: null }));
    else nav('/expenses');
  };

  return (
    <>
      <PageHead back="/expenses" title="Add expense" sub="Link it to a van so vehicle profit is correct" />
      <div className="main-side">
        <div className="stack">
          <Card title="Expense details">
            <Group label="Expense head"><Pills options={EXPENSE_HEADS} value={f.head} onChange={set('head')} /></Group>
            {f.head === 'Other' && <Field label="Describe"><input value={f.customHead} placeholder="e.g. Water, stationery" onChange={(e) => set('customHead')(e.target.value)} /></Field>}
            <div className="fgrid">
              <Field label="Amount (₹)"><input type="number" inputMode="decimal" value={f.amount} placeholder="0" onChange={(e) => set('amount')(e.target.value)} /></Field>
              <Field label="Date"><input type="date" value={f.date} max={today} onChange={(e) => set('date')(e.target.value)} /></Field>
            </div>
            <Group label="For"><Pills options={forOpts} value={f.forId} onChange={set('forId')} /></Group>
            <Group label="Paid by"><Seg options={PAY_MODES} value={f.mode} onChange={set('mode')} label="Paid by" /></Group>
            <Field label="Note"><input value={f.note} placeholder="Bill no., litres, what was repaired…" onChange={(e) => set('note')(e.target.value)} /></Field>
          </Card>
          <Card title="Receipt"><PhotoInput value={f.photo} onChange={set('photo')} label="Attach receipt photo" /></Card>
        </div>
        <div className="stack">
          <Card title="Summary">
            <KV k="Head" v={head} />
            <KV k="For" v={forOpts.find((o) => o.value === f.forId)?.label} />
            <KV k="Paid by" v={f.mode} />
            <KV k="Amount" v={inr(amt)} />
          </Card>
          <Yellow label="Expenses this month" value={inr(month + amt)} foot="including this one" />
          <Card>
            {locked && <div className="note warn">This day is closed. Reopen it to add expenses.</div>}
            <div className="row gap8 wrap">
              <Btn kind="light" className="grow" disabled={!amt || locked} onClick={() => save(true)}>Save &amp; add another</Btn>
              <Btn className="grow" disabled={!amt || locked} onClick={() => save(false)}>Save expense</Btn>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
