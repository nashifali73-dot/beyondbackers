import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHead } from '../components/Layout.jsx';
import { Card, Field, Group, Seg, Btn, KV, Yellow, PhotoInput, IconBtn } from '../components/ui.jsx';
import { useStore, createPurchase, materialStock, supplierBalance } from '../store.jsx';
import { inr, num, sum } from '../utils.js';
import { PAY_MODES } from './common.js';

export default function PurchaseEntry() {
  const { db, today, mutate } = useStore();
  const nav = useNavigate();
  const [f, setF] = useState({ date: today, supplierId: db.suppliers[0]?.id, billNo: '', payStatus: 'credit', mode: 'UPI', photo: null,
    items: [{ matId: db.materials[0]?.id, qty: '', rate: db.materials[0]?.rate }] });
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));
  const setItem = (i, k, v) => setF((o) => ({ ...o, items: o.items.map((it, j) => {
    if (j !== i) return it;
    const n = { ...it, [k]: v };
    if (k === 'matId') n.rate = db.materials.find((m) => m.id === v)?.rate ?? n.rate;
    return n;
  }) }));
  const valid = f.items.filter((i) => i.matId && Number(i.qty) > 0);
  const total = sum(valid, (i) => i.qty * (Number(i.rate) || 0));
  const supBal = supplierBalance(db, f.supplierId);

  const save = () => {
    mutate((d) => { const r = createPurchase(d, f); r.photo = f.photo; return r; }, `Purchase saved · ${inr(total)} · stock updated`);
    nav('/purchases');
  };

  return (
    <>
      <PageHead back="/purchases" title="New purchase" sub="Raw material comes into the store · supplier ledger updates" />
      <div className="main-side">
        <div className="stack">
          <Card title="Bill details">
            <div className="fgrid">
              <Field label="Supplier"><select value={f.supplierId} onChange={(e) => set('supplierId')(e.target.value)}>{db.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
              <Field label="Supplier bill no."><input value={f.billNo} placeholder="e.g. 2291" onChange={(e) => set('billNo')(e.target.value)} /></Field>
              <Field label="Bill date"><input type="date" value={f.date} max={today} onChange={(e) => set('date')(e.target.value)} /></Field>
            </div>
            <Group label="Payment"><Seg options={[{ value: 'credit', label: 'On credit' }, { value: 'paid', label: 'Paid now' }]} value={f.payStatus} onChange={set('payStatus')} label="Payment" /></Group>
            {f.payStatus === 'paid' && <Group label="Paid by"><Seg options={PAY_MODES} value={f.mode} onChange={set('mode')} label="Paid by" /></Group>}
          </Card>
          <Card title="Items">
            <div className="line-items">
              <div className="li-row xs muted" style={{ gridTemplateColumns: '2fr 1fr 60px 1fr 1fr 44px' }}><span>Material</span><span>Qty</span><span>Unit</span><span>Rate (₹)</span><span className="r">Amount</span><span /></div>
              {f.items.map((it, i) => {
                const m = db.materials.find((x) => x.id === it.matId);
                return (
                  <div className="li-row" key={i} style={{ gridTemplateColumns: '2fr 1fr 60px 1fr 1fr 44px' }}>
                    <select className="input" aria-label="Material" value={it.matId} onChange={(e) => setItem(i, 'matId', e.target.value)}>{db.materials.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
                    <input className="input" type="number" min="0" aria-label="Quantity" value={it.qty} onChange={(e) => setItem(i, 'qty', e.target.value)} />
                    <span className="small muted">{m?.unit}</span>
                    <input className="input" type="number" min="0" step="0.01" aria-label="Rate" value={it.rate} onChange={(e) => setItem(i, 'rate', e.target.value)} />
                    <b className="small r">{inr((Number(it.qty) || 0) * (Number(it.rate) || 0))}</b>
                    <IconBtn icon="trash" label="Remove item" onClick={() => setF((o) => ({ ...o, items: o.items.filter((_, j) => j !== i) }))} />
                  </div>
                );
              })}
            </div>
            <Btn kind="ghost" small onClick={() => setF((o) => ({ ...o, items: [...o.items, { matId: db.materials[0]?.id, qty: '', rate: db.materials[0]?.rate }] }))}>+ Add item</Btn>
            <p className="xs muted m0">New materials can be added in Settings → Raw materials.</p>
          </Card>
          <Card title="Bill photo"><PhotoInput value={f.photo} onChange={set('photo')} label="Attach bill photo" /></Card>
        </div>
        <div className="stack">
          <Yellow label="Bill total" value={inr(total)} foot={`${valid.length} item${valid.length === 1 ? '' : 's'}`} />
          <Card title="After saving">
            <KV k="Payment" v={f.payStatus === 'paid' ? `Paid · ${f.mode}` : 'On credit'} />
            {valid.map((i, k) => { const m = db.materials.find((x) => x.id === i.matId); const s = materialStock(db, m.id); return <KV key={k} k={`${m.name} stock`} v={`${num(s, 1)} → ${num(s + Number(i.qty), 1)} ${m.unit}`} />; })}
            <KV k="Supplier due" v={f.payStatus === 'credit' ? `${inr(supBal)} → ${inr(supBal + total)}` : inr(supBal)} />
          </Card>
          <Card>
            <div className="row gap8 wrap">
              <Btn kind="light" className="grow" onClick={() => nav('/purchases')}>Cancel</Btn>
              <Btn className="grow" disabled={!valid.length || !f.supplierId} onClick={save}>Save purchase</Btn>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
