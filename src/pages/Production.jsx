import { useState } from 'react';
import { PageHead } from '../components/Layout.jsx';
import { Card, Kpi, Kpis, Chip, Seg, Table, Btn, Bar, KV, Confirm, Modal, Field } from '../components/ui.jsx';
import { useStore, dayStats, materialStock, finishedStock, productName } from '../store.jsx';
import { inr, num, longDate, fmtDate, addDays, uid } from '../utils.js';

export default function Production() {
  const { db, today, mutate } = useStore();
  const [date, setDate] = useState(today);
  const [del, setDel] = useState(null);
  const [adj, setAdj] = useState(null);
  const s = dayStats(db, date);
  const rows = db.production.filter((p) => p.date === date).sort((a, b) => a.createdAt - b.createdAt);
  const att = db.attendance[date] || {};
  const dept = (d) => {
    const list = db.employees.filter((e) => e.active && e.dept === d);
    return `${list.filter((e) => att[e.id] === 'P').length} of ${list.length} present`;
  };
  const locked = db.dayCloses.includes(date);

  return (
    <>
      <PageHead title="Production & store" sub={longDate(date)} cta="Production entry" ctaTo="/production/new" />
      <div className="row gap8 wrap">
        <Btn kind="light" small icon="back" onClick={() => setDate(addDays(date, -1))}>Previous day</Btn>
        <input type="date" className="input" style={{ width: 170 }} value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Date" />
        <Btn kind="light" small disabled={date >= today} onClick={() => setDate(addDays(date, 1))}>Next day</Btn>
        {locked && <Chip kind="dark">Day closed</Chip>}
      </div>
      <Kpis>
        <Kpi label="Batches" value={num(s.batches)} note={`${rows.length} entries`} icon="factory" />
        <Kpi label="Produced" value={num(s.produced)} note="pcs" icon="factory" />
        <Kpi label="Good to packing" value={num(s.good)} note="pcs" icon="check" />
        <Kpi label="Production waste" value={num(s.waste)} note="burnt, broken" icon="alert" />
        <Kpi label="Material cost" value={inr(s.prodCost)} note="from recipes" icon="wallet" hi />
      </Kpis>
      <div className="main-side">
        <div className="stack">
          <Card title="Batches" sub="Raw material is deducted from each recipe automatically" right={<Btn small to="/production/new" icon="plus">Production entry</Btn>}>
            <Table head={['Product', 'Shift', 'Batches', 'Made', 'Damaged', 'Good', 'Cost', '']} right={[2, 3, 4, 5, 6]}
              empty="No production entered for this day."
              rows={rows.map((p) => [productName(db, p.productId), p.shift, p.batches, num(p.total), num(p.waste), num(p.good), inr(p.cost),
                locked ? <Chip>Locked</Chip> : <Btn kind="light" small icon="trash" aria-label="Delete entry" onClick={() => setDel(p)} />])} />
          </Card>
          <Card title="Raw material store" right={<Btn kind="light" small to="/purchases/new" icon="plus">Purchase entry</Btn>}>
            <div className="grid3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
              {db.materials.map((m) => {
                const st = materialStock(db, m.id);
                const low = st <= m.reorder;
                return (
                  <button type="button" key={m.id} className="ret-item" style={{ border: 'none', textAlign: 'left' }} onClick={() => setAdj({ m, qty: '', note: '' })}>
                    <div className="row between"><b className="small">{m.name}</b>{low && <Chip kind="bad">Low</Chip>}</div>
                    <span style={{ fontSize: 20, fontWeight: 600 }}>{num(st, 1)} {m.unit}</span>
                    <Bar value={st} max={m.reorder * 4} danger={low} />
                    <span className="xs muted">Reorder at {num(m.reorder)} · {inr(m.rate, m.rate < 5 ? 2 : 0)}/{m.unit}</span>
                  </button>
                );
              })}
            </div>
            <p className="xs muted m0">Tap a material to correct its stock after a physical count.</p>
          </Card>
        </div>
        <div className="stack">
          <Card title="Finished goods in factory" sub="Good pieces made − loaded on vans">
            {db.products.map((p) => <KV key={p.id} k={p.name} v={`${num(finishedStock(db, p.id))} ${p.unit}`} />)}
          </Card>
          <Card title="Staff on shift" sub="From attendance" right={<Btn kind="light" small to="/employees?attendance=1">Mark</Btn>}>
            <KV k="Production team" v={dept('Production')} />
            <KV k="Packing team" v={dept('Packing')} />
            <KV k="Drivers" v={dept('Driver')} />
          </Card>
          <Card title="Tomorrow's plan" sub="Built from van orders + buffer">
            <Btn to="/orders" className="full">Orders &amp; production plan</Btn>
          </Card>
        </div>
      </div>

      <Confirm open={!!del} title="Delete production entry?" text={del ? `${productName(db, del.productId)} · ${del.batches} batches on ${fmtDate(del.date)}. Raw material used will go back to stock.` : ''}
        danger yes="Delete" onNo={() => setDel(null)} onYes={() => { mutate((d) => { d.production = d.production.filter((x) => x.id !== del.id); }, 'Production entry deleted'); setDel(null); }} />

      <Modal open={!!adj} onClose={() => setAdj(null)} title={adj ? `Correct stock · ${adj.m.name}` : ''}
        footer={<><Btn kind="light" onClick={() => setAdj(null)}>Cancel</Btn><Btn disabled={adj?.qty === '' || adj?.qty === undefined} onClick={() => {
          const target = Number(adj.qty);
          const diff = target - materialStock(db, adj.m.id);
          mutate((d) => { const m = d.materials.find((x) => x.id === adj.m.id); m.adjustments = [...(m.adjustments || []), { id: uid(), date: today, qty: diff, note: adj.note }]; }, `${adj.m.name} stock set to ${num(target, 1)} ${adj.m.unit}`);
          setAdj(null);
        }}>Save count</Btn></>}>
        {adj && <>
          <KV k="System stock" v={`${num(materialStock(db, adj.m.id), 1)} ${adj.m.unit}`} />
          <Field label={`Counted stock (${adj.m.unit})`}><input type="number" value={adj.qty} onChange={(e) => setAdj({ ...adj, qty: e.target.value })} /></Field>
          <Field label="Reason"><input value={adj.note} placeholder="Physical count, spillage…" onChange={(e) => setAdj({ ...adj, note: e.target.value })} /></Field>
        </>}
      </Modal>
    </>
  );
}
