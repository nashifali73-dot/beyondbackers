import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHead } from '../components/Layout.jsx';
import { Card, Field, Group, Pills, Seg, Stepper, Btn, KV, Chip, Table } from '../components/ui.jsx';
import { useStore, createProduction, productCost, materialStock, productName } from '../store.jsx';
import { inr, num } from '../utils.js';
import { SHIFTS } from './common.js';

export default function ProductionEntry() {
  const { db, today, mutate } = useStore();
  const nav = useNavigate();
  const prodStaff = db.employees.filter((e) => e.active && e.dept === 'Production');
  const [f, setF] = useState({ date: today, shift: 'Morning', productId: db.products[0]?.id, batches: 4, waste: 0, staff: prodStaff.slice(0, 4).map((e) => e.id), note: '', supervisor: '' });
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));
  const p = db.products.find((x) => x.id === f.productId);
  const batches = Number(f.batches) || 0;
  const total = p ? p.ppb * batches : 0;
  const waste = Math.min(total, Number(f.waste) || 0);
  const good = total - waste;
  const cost = p ? productCost(db, p) * total : 0;
  const mats = p ? Object.entries(p.recipe).map(([mid, q]) => {
    const m = db.materials.find((x) => x.id === mid);
    const use = q * batches;
    const after = materialStock(db, mid) - use;
    return { m, use, after };
  }) : [];
  const short = mats.filter((x) => x.after < 0);
  const locked = db.dayCloses.includes(f.date);
  const todays = db.production.filter((x) => x.date === f.date);

  const save = (again) => {
    mutate((d) => createProduction(d, { ...f, batches, waste }), `${p.name}: ${num(good)} ${p.unit} sent to packing`);
    if (again) setF((o) => ({ ...o, batches: 4, waste: 0, note: '' }));
    else nav('/production');
  };

  return (
    <>
      <PageHead back="/production" title="New production entry" sub="Record batches made · raw material is deducted from the recipe automatically" />
      <div className="main-side">
        <div className="stack">
          <Card title="Batch details" sub="One entry per product per shift">
            <div className="fgrid">
              <Field label="Date"><input type="date" value={f.date} max={today} onChange={(e) => set('date')(e.target.value)} /></Field>
              <Group label="Shift"><Seg options={SHIFTS} value={f.shift} onChange={set('shift')} label="Shift" /></Group>
              <Field label="Supervisor"><input value={f.supervisor} placeholder="Name" onChange={(e) => set('supervisor')(e.target.value)} /></Field>
            </div>
            <Group label="Product"><Pills options={db.products.map((x) => ({ value: x.id, label: x.name }))} value={f.productId} onChange={set('productId')} /></Group>
            <div className="fgrid">
              <Group label="Batches" hint="batches made this shift"><Stepper label="batches" value={f.batches} min={1} onChange={set('batches')} /></Group>
              <Group label="Per batch" hint="from the recipe (change in Settings)">
                <div className="stepper" style={{ background: 'var(--soft)', padding: '6px 14px', height: 54, justifyContent: 'space-between' }}><b style={{ fontSize: 20, color: 'var(--ink)' }}>{p?.ppb}</b><span>{p?.unit}</span></div>
              </Group>
              <Group label="Damaged in production" hint="burnt, broken, bad shape"><Stepper label="damaged" value={f.waste} onChange={set('waste')} /></Group>
            </div>
            <Group label="Staff on this batch">
              <Pills multi options={prodStaff.map((e) => ({ value: e.id, label: e.name }))} value={f.staff} onChange={set('staff')} />
            </Group>
            <Field label="Note"><input value={f.note} placeholder="Oven issue, power cut, extra batch…" onChange={(e) => set('note')(e.target.value)} /></Field>
          </Card>
          <Card title="Entries on this day" right={<Chip>{todays.length} entries</Chip>}>
            <Table head={['Product', 'Shift', 'Batches', 'Good pieces', 'Damaged']} right={[2, 3, 4]} empty="No entries yet for this day."
              rows={todays.map((x) => [productName(db, x.productId), x.shift, x.batches, num(x.good), num(x.waste)])} />
          </Card>
        </div>
        <div className="stack">
          <section className="yellow">
            <span className="small b5">Good pieces to packing</span>
            <span className="big">{num(good)} <span style={{ fontSize: 15, fontWeight: 500 }}>{p?.unit}</span></span>
            <div className="row between xs" style={{ borderTop: '1px solid rgba(18,18,17,.2)', paddingTop: 8 }}><span>Total made · {num(total)}</span><span>Damaged · {num(waste)}</span></div>
          </section>
          <Card title="Raw material used" sub="Batches × recipe · stock after this entry">
            <Table head={['Material', 'Use', 'Stock after', '']} right={[1, 2]}
              rows={mats.map(({ m, use, after }) => [m.name, `${num(use, 2)} ${m.unit}`, `${num(after, 1)} ${m.unit}`,
                <Chip kind={after < 0 ? 'bad' : after < m.reorder ? 'warn' : 'ok'}>{after < 0 ? 'Not enough' : after < m.reorder ? 'Low after' : 'OK'}</Chip>])} />
          </Card>
          <Card title="Cost estimate">
            <KV k="Material cost" v={inr(cost)} />
            <KV k="Cost per good piece" v={good ? inr(cost / good, 2) : '–'} />
            {short.length > 0 && <div className="note bad">Not enough {short.map((x) => x.m.name).join(', ')} in stock. You can still save; stock will show negative until a purchase is entered.</div>}
            {locked && <div className="note warn">This day is closed. Reopen it from Day close to add entries.</div>}
            <div className="row gap8 wrap">
              <Btn kind="light" className="grow" disabled={!batches || locked} onClick={() => save(true)}>Save &amp; add another</Btn>
              <Btn className="grow" disabled={!batches || locked} onClick={() => save(false)}>Save entry</Btn>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
