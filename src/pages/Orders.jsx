import { useEffect, useState } from 'react';
import { PageHead } from '../components/Layout.jsx';
import { Card, Btn, Table, Field, Chip, KV } from '../components/ui.jsx';
import { useStore, finishedStock } from '../store.jsx';
import { addDays, longDate, num } from '../utils.js';

export default function Orders() {
  const { db, today, mutate } = useStore();
  const [date, setDate] = useState(addDays(today, 1));
  const [buffer, setBuffer] = useState(5);
  const vans = db.vehicles.filter((v) => v.active);
  const [grid, setGrid] = useState({});
  useEffect(() => { setGrid(structuredClone(db.orders[date] || {})); }, [date]); // eslint-disable-line react-hooks/exhaustive-deps

  const setQty = (vid, pid, q) => setGrid((g) => ({ ...g, [vid]: { ...(g[vid] || {}), [pid]: q } }));
  const copyLast = (vid) => {
    const last = [...db.loads].filter((l) => l.vehicleId === vid).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    if (last) setGrid((g) => ({ ...g, [vid]: Object.fromEntries(last.items.map((i) => [i.productId, i.qty])) }));
  };
  const totals = Object.fromEntries(db.products.map((p) => [p.id, vans.reduce((s, v) => s + (Number(grid[v.id]?.[p.id]) || 0), 0)]));
  const plan = db.products.map((p) => {
    const need = Math.max(0, Math.ceil(totals[p.id] * (1 + buffer / 100)) - Math.max(0, finishedStock(db, p.id)));
    return { p, need, batches: Math.ceil(need / p.ppb) };
  });
  const save = () => {
    const clean = Object.fromEntries(Object.entries(grid).filter(([, o]) => Object.values(o).some((q) => Number(q) > 0)));
    mutate((d) => { d.orders[date] = clean; }, 'Orders saved');
  };

  return (
    <>
      <PageHead back="/production" title="Orders & production plan" sub={longDate(date)} />
      <div className="row gap8 wrap">
        <Field label="Order date"><input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
        <Field label="Buffer %"><input type="number" value={buffer} onChange={(e) => setBuffer(Number(e.target.value) || 0)} style={{ width: 110 }} /></Field>
      </div>
      <Card title="Van orders" sub="Quantity each van wants · used to pre-fill load sheets on that day" right={<><Chip>{vans.filter((v) => Object.values(grid[v.id] || {}).some((q) => Number(q) > 0)).length} of {vans.length} vans</Chip><Btn small onClick={save}>Save orders</Btn></>}>
        <Table head={['Vehicle', ...db.products.map((p) => p.name), '']}
          rows={vans.map((v) => [v.name, ...db.products.map((p) => (
            <input key={p.id} className="input" type="number" min="0" aria-label={`${v.name} ${p.name}`} value={grid[v.id]?.[p.id] ?? ''} onChange={(e) => setQty(v.id, p.id, e.target.value)} />
          )), <Btn kind="light" small onClick={() => copyLast(v.id)}>Copy last load</Btn>])}
          foot={['Total', ...db.products.map((p) => num(totals[p.id])), '']} />
      </Card>
      <Card title="Suggested production" sub={`Orders + ${buffer}% buffer − stock already in factory`}>
        <Table head={['Product', 'Ordered', 'In factory', 'To make', 'Batches']} right={[1, 2, 3, 4]}
          rows={plan.map(({ p, need, batches }) => [p.name, num(totals[p.id]), num(Math.max(0, finishedStock(db, p.id))), num(need), <b>{batches}</b>])} />
        <KV k="Total batches" v={plan.reduce((s, x) => s + x.batches, 0)} />
        <div className="row gap8 wrap no-print">
          <Btn kind="light" icon="printer" onClick={() => window.print()}>Print plan</Btn>
          <Btn to="/production/new">Start production entry</Btn>
        </div>
      </Card>
    </>
  );
}
