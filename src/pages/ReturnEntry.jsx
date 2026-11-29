import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageHead } from '../components/Layout.jsx';
import { Card, Field, Group, Pills, Seg, Btn, KV, Yellow, PhotoInput, IconBtn } from '../components/ui.jsx';
import { useStore, createReturn, productCost } from '../store.jsx';
import { inr, num, sum, addDays } from '../utils.js';
import { RETURN_REASONS } from './common.js';

export default function ReturnEntry() {
  const { db, today, mutate } = useStore();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const vans = db.vehicles.filter((v) => v.active);
  const [f, setF] = useState({ date: today, vehicleId: sp.get('vehicle') || vans[0]?.id, reason: 'Damaged', replace: true, receivedBy: '', note: '', photo: null,
    items: [{ productId: db.products[0]?.id, qty: 1, batchDate: addDays(today, -2) }] });
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));
  const setItem = (i, k, v) => setF((o) => ({ ...o, items: o.items.map((it, j) => (j === i ? { ...it, [k]: v } : it)) }));
  const v = db.vehicles.find((x) => x.id === f.vehicleId);
  const valid = f.items.filter((i) => i.productId && Number(i.qty) > 0);
  const lossCost = sum(valid, (i) => productCost(db, db.products.find((p) => p.id === i.productId)) * i.qty);
  const lossSale = sum(valid, (i) => { const p = db.products.find((x) => x.id === i.productId); return (v?.type === 'company' ? p.shopPrice : p.distPrice) * i.qty; });
  const locked = db.dayCloses.includes(f.date);

  const save = () => {
    mutate((d) => createReturn(d, f), f.replace ? `Return saved · fresh stock will be added free to ${v.name}'s next load` : 'Return saved');
    nav('/returns');
  };

  return (
    <>
      <PageHead back="/returns" title="Record a return" sub="Fresh stock is replaced free · the loss is recorded automatically" />
      <div className="main-side">
        <div className="stack">
          <Card title="Return details">
            <Group label="Vehicle"><Pills options={vans.map((x) => ({ value: x.id, label: x.name }))} value={f.vehicleId} onChange={set('vehicleId')} /></Group>
            <div className="fgrid">
              <Field label="Date"><input type="date" value={f.date} max={today} onChange={(e) => set('date')(e.target.value)} /></Field>
              <Field label="Received by"><input value={f.receivedBy} placeholder="Store keeper" onChange={(e) => set('receivedBy')(e.target.value)} /></Field>
            </div>
            <Group label="Reason"><Seg options={RETURN_REASONS} value={f.reason} onChange={set('reason')} label="Reason" /></Group>
            <Group label="Replacement"><Seg options={[{ value: true, label: 'Replace free on next load' }, { value: false, label: 'No replacement' }]} value={f.replace} onChange={set('replace')} label="Replacement" /></Group>
          </Card>
          <Card title="Returned items" sub="Add each product the van brought back">
            <div className="line-items">
              <div className="li-row xs muted" style={{ gridTemplateColumns: '2fr 1fr 1fr 44px' }}><span>Product</span><span>Qty</span><span>Batch date</span><span /></div>
              {f.items.map((it, i) => (
                <div className="li-row" key={i} style={{ gridTemplateColumns: '2fr 1fr 1fr 44px' }}>
                  <select className="input" aria-label="Product" value={it.productId} onChange={(e) => setItem(i, 'productId', e.target.value)}>{db.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
                  <input className="input" type="number" min="0" aria-label="Quantity" value={it.qty} onChange={(e) => setItem(i, 'qty', e.target.value)} />
                  <input className="input" type="date" aria-label="Batch date" value={it.batchDate} onChange={(e) => setItem(i, 'batchDate', e.target.value)} />
                  <IconBtn icon="trash" label="Remove line" onClick={() => setF((o) => ({ ...o, items: o.items.filter((_, j) => j !== i) }))} />
                </div>
              ))}
            </div>
            <Btn kind="ghost" small onClick={() => setF((o) => ({ ...o, items: [...o.items, { productId: db.products[0]?.id, qty: 1, batchDate: '' }] }))}>+ Add product</Btn>
          </Card>
          <Card title="Photo & note">
            <PhotoInput value={f.photo} onChange={set('photo')} label="Add photo of returned stock" />
            <Field label="Note"><input value={f.note} placeholder="Optional" onChange={(e) => set('note')(e.target.value)} /></Field>
          </Card>
        </div>
        <div className="stack">
          <Yellow label="Loss on this return" value={inr(f.replace ? lossCost : 0)} foot="at production cost" />
          <Card title="Summary">
            <KV k="Vehicle" v={v?.name} />
            <KV k="Reason" v={f.reason} />
            <KV k="Pieces" v={num(sum(valid, (i) => i.qty))} />
            <KV k="Replacement" v={f.replace ? 'Free on next load' : 'None'} />
            <KV k="Lost sales value" v={inr(lossSale)} />
            <KV k="Goes to" v="Waste bin" />
          </Card>
          <Card>
            {locked && <div className="note warn">This day is closed. Reopen it to add returns.</div>}
            <div className="row gap8 wrap">
              <Btn kind="light" className="grow" onClick={() => nav('/returns')}>Cancel</Btn>
              <Btn className="grow" disabled={!valid.length || locked} onClick={save}>Save return</Btn>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
