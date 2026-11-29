import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PageHead } from '../components/Layout.jsx';
import { Card, Chip, Btn, Table, KV, Yellow, Confirm, Empty, Field } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { useStore, createLoad, pendingReplacements, vehicleBalance, finishedStock, productName, vehicleName } from '../store.jsx';
import { inr, num, longDate, fmtDate, sum, whatsapp } from '../utils.js';
import { vanToday } from './common.js';

export default function Dispatch() {
  const { db, today, mutate } = useStore();
  const [sp, setSp] = useSearchParams();
  const vans = db.vehicles.filter((v) => v.active);
  const vid = sp.get('vehicle') || vans[0]?.id;
  const v = db.vehicles.find((x) => x.id === vid);
  const [date, setDate] = useState(today);
  const sheets = db.loads.filter((l) => l.vehicleId === vid && l.date === date);
  const [creating, setCreating] = useState(sp.get('new') === '1');
  const showForm = creating || sheets.length === 0;

  const prefill = useMemo(() => {
    const ord = db.orders[date]?.[vid];
    if (ord) return ord;
    const last = [...db.loads].filter((l) => l.vehicleId === vid).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt))[0];
    return last ? Object.fromEntries(last.items.map((i) => [i.productId, i.qty])) : {};
  }, [db, vid, date]);
  const [qty, setQty] = useState(prefill);
  useEffect(() => { setQty(prefill); }, [vid, date]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (sheets.length && sp.get('new') !== '1') setCreating(false); }, [vid]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!v) return <Empty title="No vehicles yet" text="Add a vehicle to start loading." action={<Btn to="/vehicles/new">Add vehicle</Btn>} />;

  const pend = pendingReplacements(db, vid);
  const free = {};
  pend.forEach((r) => r.items.forEach((i) => { free[i.productId] = (free[i.productId] || 0) + i.qty; }));
  const isInv = v.type === 'distributor';
  const lines = db.products.map((p) => {
    const q = Number(qty[p.id]) || 0;
    const rate = isInv ? p.distPrice : p.shopPrice;
    return { p, q, fr: free[p.id] || 0, rate, amt: q * rate, stock: finishedStock(db, p.id) };
  });
  const total = sum(lines, (l) => l.amt);
  const freeVal = sum(lines, (l) => l.fr * l.rate);
  const over = lines.filter((l) => l.q + l.fr > l.stock);
  const locked = db.dayCloses.includes(date);
  const bal = vehicleBalance(db, vid);

  const confirm = () => {
    const rec = mutate((d) => createLoad(d, { date, vehicleId: vid, items: lines.map((l) => ({ productId: l.p.id, qty: l.q })) }), `${v.name} loaded · ${isInv ? 'invoice' : 'stock transfer'} saved`);
    setCreating(false);
    setSp({ vehicle: vid });
    return rec;
  };

  return (
    <>
      <PageHead title="Dispatch" sub={`Morning loading · ${longDate(date)}`} cta="New load sheet" onCta={() => setCreating(true)} />
      <div className="row gap8 wrap">
        <input type="date" className="input" style={{ width: 170 }} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Date" />
        {locked && <Chip kind="dark">Day closed</Chip>}
      </div>
      <div className="tabs" role="tablist" aria-label="Vehicles">
        {vans.map((x) => (
          <button key={x.id} type="button" role="tab" aria-selected={x.id === vid} className={'tab' + (x.id === vid ? ' on' : '')} onClick={() => { setSp({ vehicle: x.id }); setCreating(false); }}>
            <Icon name="van" size={16} /> {x.name}
            {db.loads.some((l) => l.vehicleId === x.id && l.date === date) && <Icon name="check" size={14} />}
          </button>
        ))}
        <Btn kind="ghost" to="/vehicles/new">+ New vehicle</Btn>
      </div>

      <div className="main-side">
        <div className="stack">
          {sheets.length > 0 && (
            <Card title={`Load sheets · ${v.name}`} sub={fmtDate(date, { day: 'numeric', month: 'long' })} right={!showForm && !locked && <Btn kind="light" small icon="plus" onClick={() => setCreating(true)}>Extra load</Btn>}>
              <Table head={['Sheet', 'Type', 'Pieces', 'Free', 'Amount', '']} right={[2, 3, 4]}
                rows={sheets.map((l) => [l.no, l.kind === 'invoice' ? 'Invoice' : 'Stock transfer', num(sum(l.items, (i) => i.qty)), num(sum(l.items, (i) => i.free || 0)), inr(l.kind === 'invoice' ? l.total : l.value), <Btn kind="light" small to={`/dispatch/${l.id}`}>Open</Btn>])} />
            </Card>
          )}
          {showForm && (
            <Card title={`New load sheet · ${v.name}`} sub={isInv ? 'Sold at distributor price · their route margin is theirs' : 'Stock transfer to company van · sold to shops at shop price'}
              right={<><Chip kind={isInv ? 'dark' : 'lime'}>{isInv ? 'Invoice' : 'Stock transfer'}</Chip>{db.orders[date]?.[vid] && <Chip kind="ok">From order</Chip>}</>}>
              <Table head={['Product', 'Fresh load', 'Free replacement', 'Total out', 'In factory', isInv ? 'Distributor price' : 'Shop price', 'Amount']} right={[3, 4, 5, 6]}
                rows={lines.map((l) => [
                  l.p.name,
                  <input className="input" type="number" min="0" aria-label={`${l.p.name} quantity`} value={qty[l.p.id] ?? ''} onChange={(e) => setQty((o) => ({ ...o, [l.p.id]: e.target.value }))} />,
                  l.fr ? <Chip kind="lime">+{l.fr} free</Chip> : <span className="muted">–</span>,
                  num(l.q + l.fr),
                  <span className={l.q + l.fr > l.stock ? 'red b' : ''}>{num(l.stock)}</span>,
                  inr(l.rate), inr(l.amt)])}
                foot={['Total', '', '', num(sum(lines, (l) => l.q + l.fr)), '', '', inr(total)]} />
              {over.length > 0 && <div className="note warn"><Icon name="alert" size={16} /> More than the factory has for {over.map((l) => l.p.name).join(', ')}. Enter production first, or the stock will go negative.</div>}
              {locked && <div className="note warn">This day is closed. Reopen it to add load sheets.</div>}
              <div className="row gap8 wrap">
                <Btn kind="light" onClick={() => setQty({})}>Clear</Btn>
                <Btn kind="light" onClick={() => setQty(prefill)}>Reset to {db.orders[date]?.[vid] ? 'order' : 'last load'}</Btn>
                {sheets.length > 0 && <Btn kind="light" onClick={() => setCreating(false)}>Cancel</Btn>}
                <Btn className="grow" disabled={locked || sum(lines, (l) => l.q + l.fr) === 0} onClick={confirm}>Confirm load{isInv ? ' & invoice' : ''}</Btn>
              </div>
            </Card>
          )}
          <Card title="Returns waiting for this van" sub="Recorded before loading · replaced free on the next sheet" right={<Btn kind="light" small to={`/returns/new?vehicle=${vid}`} icon="plus">Record return</Btn>}>
            {pend.length === 0 && <p className="muted small m0">Nothing waiting.</p>}
            {pend.map((r) => r.items.map((i, k) => (
              <div className="list-row" key={r.id + k}><span className="grow small">{productName(db, i.productId)} × {i.qty}</span><Chip>{r.reason}</Chip><b className="small">{inr(r.lossCost / r.items.length)} loss</b></div>
            )))}
          </Card>
        </div>
        <div className="stack">
          <Card title={`Account · ${v.name}`}>
            <KV k="Type" v={isInv ? 'Distributor' : 'Company van'} />
            <KV k="Payment mode" v={v.type === 'company' ? 'Shop sales' : v.payMode === 'cash' ? 'Cash daily' : 'Credit'} />
            <KV k={isInv ? 'Balance due now' : 'Shops owe'} v={inr(bal)} />
            {showForm && <KV k="This sheet" v={inr(total)} />}
            {showForm && <KV k="Free replacement value" v={inr(freeVal)} />}
            {isInv && v.creditLimit > 0 && <KV k="Credit limit" v={inr(v.creditLimit)} />}
            {isInv && <Yellow label={showForm ? 'Due after this sheet' : 'To collect'} value={inr(bal + (showForm ? total : 0))} />}
            <Btn kind="light" to={isInv ? `/ledger?party=vehicle:${vid}&pay=1` : `/driver/${vid}`}>{isInv ? 'Record payment' : 'Open driver app'}</Btn>
          </Card>
          <Card title="Loading status" sub={fmtDate(date, { day: 'numeric', month: 'long' })}>
            {vans.map((x) => {
              const t = date === today ? vanToday(db, x, today) : db.loads.some((l) => l.vehicleId === x.id && l.date === date) ? { status: 'Loaded', kind: 'ok' } : { status: 'Not loaded', kind: 'soft' };
              return <button type="button" key={x.id} className="row between small" style={{ border: 'none', background: 'none', padding: '6px 0' }} onClick={() => setSp({ vehicle: x.id })}><span>{x.name}</span><Chip kind={t.kind}>{t.status}</Chip></button>;
            })}
          </Card>
        </div>
      </div>
    </>
  );
}

export function LoadSheetView() {
  const { id } = useParams();
  const { db, mutate } = useStore();
  const nav = useNavigate();
  const [del, setDel] = useState(false);
  const l = db.loads.find((x) => x.id === id);
  if (!l) return <Empty title="Load sheet not found" action={<Btn to="/dispatch">Back to dispatch</Btn>} />;
  const v = db.vehicles.find((x) => x.id === l.vehicleId);
  const isInv = l.kind === 'invoice';
  const locked = db.dayCloses.includes(l.date);
  const text = `${db.settings.businessName} · ${isInv ? 'Invoice' : 'Load sheet'} ${l.no}\n${v?.name} · ${fmtDate(l.date, { day: 'numeric', month: 'short', year: 'numeric' })}\n` +
    l.items.map((i) => `${productName(db, i.productId)}: ${i.qty}${i.free ? ` + ${i.free} free` : ''}${isInv ? ` × ₹${i.rate} = ₹${i.qty * i.rate}` : ''}`).join('\n') +
    (isInv ? `\nTotal: ${inr(l.total)}\nBalance due: ${inr(vehicleBalance(db, l.vehicleId))}` : '');
  return (
    <>
      <PageHead back={`/dispatch?vehicle=${l.vehicleId}`} title={`${isInv ? 'Invoice' : 'Load sheet'} ${l.no}`} sub={`${v?.name} · ${longDate(l.date)}`} />
      <Card title={db.settings.businessName} sub={[db.settings.address, db.settings.phone, db.settings.gst && 'GST ' + db.settings.gst].filter(Boolean).join(' · ') || 'Bakery manufacturer'} right={<Chip kind={isInv ? 'dark' : 'lime'}>{isInv ? 'Invoice' : 'Stock transfer'}</Chip>}>
        <div className="fgrid">
          <KV k="Number" v={l.no} /><KV k="Date" v={fmtDate(l.date, { day: 'numeric', month: 'short', year: 'numeric' })} /><KV k="Vehicle" v={v?.name} /><KV k="Owner" v={v?.owner || '–'} />
        </div>
        <Table head={['Product', 'Qty', 'Free replacement', 'Rate', 'Amount']} right={[1, 2, 3, 4]}
          rows={l.items.map((i) => [productName(db, i.productId), num(i.qty), i.free ? num(i.free) : '–', inr(i.rate), isInv ? inr(i.qty * i.rate) : '–'])}
          foot={['Total', num(sum(l.items, (i) => i.qty)), num(sum(l.items, (i) => i.free || 0)), '', isInv ? inr(l.total) : `Value ${inr(l.value)}`]} />
        {isInv && <KV k="Balance due on account" v={inr(vehicleBalance(db, l.vehicleId))} />}
        <div className="row gap8 wrap no-print">
          <Btn kind="light" icon="printer" onClick={() => window.print()}>Print / PDF</Btn>
          <Btn kind="light" icon="share" onClick={() => whatsapp(text, v?.phone)}>WhatsApp</Btn>
          {isInv && <Btn kind="light" to={`/ledger?party=vehicle:${l.vehicleId}&pay=1`}>Record payment</Btn>}
          {!locked && <Btn kind="light" icon="trash" onClick={() => setDel(true)}>Delete</Btn>}
        </div>
      </Card>
      <Confirm open={del} danger yes="Delete" title="Delete this load sheet?" text="The stock goes back to the factory, any free replacements on it go back to waiting, and the invoice amount is removed from the account."
        onNo={() => setDel(false)} onYes={() => {
          mutate((d) => { d.loads = d.loads.filter((x) => x.id !== l.id); d.returns.forEach((r) => { if (r.replacedIn === l.id) r.replacedIn = null; }); }, 'Load sheet deleted');
          nav(`/dispatch?vehicle=${l.vehicleId}`);
        }} />
      <p className="xs muted">Vehicle: <Link className="u" to={`/ledger?party=vehicle:${l.vehicleId}`}>{vehicleName(db, l.vehicleId)} ledger</Link></p>
    </>
  );
}
