import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Chip, Seg, Avatar, Btn, Field, Modal, PhotoInput, Empty } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { useStore, createShopBill, createSettlement, createReturn, createPayment, shopBalance, vanCashExpected, productName } from '../store.jsx';
import { inr, num, sum, fmtDate, uid, whatsapp } from '../utils.js';
import { RETURN_REASONS } from './common.js';

const TABS = [['home', 'Home', 'home'], ['bill', 'Bill', 'receipt'], ['returns', 'Returns', 'undo'], ['settle', 'Settle', 'wallet']];

export function DriverPick() {
  const { db } = useStore();
  const vans = db.vehicles.filter((v) => v.active && v.type === 'company');
  return (
    <div className="phone-wrap">
      <div className="phone">
        <header className="phone-head"><span className="logo">BB</span><div className="grow"><h1>Driver app</h1><p className="small muted">Pick your van</p></div></header>
        <div className="phone-body">
          {vans.length === 0 && <Empty title="No company vans" text="Add a company van in Vehicles." action={<Btn to="/vehicles/new">Add vehicle</Btn>} />}
          {vans.map((v) => (
            <Link key={v.id} to={`/driver/${v.id}`} className="mcard row gap10" style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Avatar text={<Icon name="van" size={18} />} kind="lime" size={44} />
              <div className="grow"><b>{v.name}</b><div className="small muted">{v.driver || 'Driver'} · {v.route}</div></div>
              <Icon name="chev" />
            </Link>
          ))}
          <p className="xs muted center">Distributor vans do not use this app · they are billed at dispatch.</p>
        </div>
      </div>
    </div>
  );
}

function vanState(db, vid, date) {
  const loaded = {};
  db.loads.filter((l) => l.vehicleId === vid && l.date === date).forEach((l) => l.items.forEach((i) => { loaded[i.productId] = (loaded[i.productId] || 0) + i.qty + (i.free || 0); }));
  const sold = {};
  db.shopBills.filter((b) => b.vehicleId === vid && b.date === date).forEach((b) => b.items.forEach((i) => { sold[i.productId] = (sold[i.productId] || 0) + i.qty; }));
  const left = Object.fromEntries(db.products.map((p) => [p.id, (loaded[p.id] || 0) - (sold[p.id] || 0)]));
  return { loaded, sold, left, loadedTotal: sum(Object.values(loaded)), soldTotal: sum(Object.values(sold)) };
}

export default function Driver() {
  const { vid, tab = 'home' } = useParams();
  const { db, today } = useStore();
  const nav = useNavigate();
  const v = db.vehicles.find((x) => x.id === vid);
  if (!v) return <Empty title="Van not found" action={<Btn to="/driver">Pick van</Btn>} />;
  const st = vanState(db, vid, today);
  const go = (t) => nav(`/driver/${vid}${t === 'home' ? '' : '/' + t}`);

  return (
    <div className="phone-wrap">
      <div className="phone">
        <header className="phone-head">
          {tab === 'home' ? <Link to="/driver" className="logo" aria-label="Change van">BB</Link> : <button type="button" className="iconbtn iconbtn-white" aria-label="Back" onClick={() => go('home')}><Icon name="back" /></button>}
          <div className="grow"><h1>{{ home: v.name, bill: 'New bill', returns: 'Return entry', settle: 'Evening settlement' }[tab]}</h1><p className="small muted">{v.route} · {fmtDate(today, { day: 'numeric', month: 'short' })} · works offline</p></div>
          <Link to="/" className="iconbtn iconbtn-white" aria-label="Open web app"><Icon name="grid" /></Link>
        </header>
        <div className="phone-body">
          {tab === 'home' && <Home v={v} st={st} go={go} />}
          {tab === 'bill' && <Bill v={v} st={st} />}
          {tab === 'returns' && <Ret v={v} />}
          {tab === 'settle' && <Settle v={v} st={st} />}
        </div>
        <nav className="tabbar" aria-label="Driver app menu">
          {TABS.map(([k, l, ic]) => <button key={k} type="button" className={tab === k ? 'on' : ''} aria-pressed={tab === k} onClick={() => go(k)}><Icon name={ic} size={20} />{l}</button>)}
        </nav>
      </div>
    </div>
  );
}

function Home({ v, st, go }) {
  const { db, today } = useStore();
  const bills = db.shopBills.filter((b) => b.vehicleId === v.id && b.date === today);
  const shops = db.shops.filter((s) => s.vehicleId === v.id);
  const billedIds = new Set(bills.map((b) => b.shopId));
  const load = db.loads.find((l) => l.vehicleId === v.id && l.date === today);
  const settled = db.settlements.some((s) => s.vehicleId === v.id && s.date === today);
  const rets = db.returns.filter((r) => r.vehicleId === v.id && r.date === today);
  return <>
    <section className="yellow" style={{ gap: 12 }}>
      <div className="row between"><span className="small b5">Today's load</span>{load ? <Chip kind="dark">Loaded</Chip> : <Chip>Not loaded yet</Chip>}</div>
      <div className="row gap8" style={{ alignItems: 'baseline' }}><span className="big" style={{ fontSize: 40 }}>{num(st.loadedTotal)}</span><span className="small">pcs on van</span></div>
      <div className="bar" style={{ background: 'rgba(18,18,17,.15)', height: 10 }}><div style={{ height: 10, width: (st.loadedTotal ? (st.soldTotal / st.loadedTotal) * 100 : 0) + '%' }} /></div>
      <div className="row between small"><span>{num(st.soldTotal)} sold</span><span>{num(st.loadedTotal - st.soldTotal)} left</span></div>
    </section>
    <div className="g2">
      <div className="mcard" style={{ gap: 4 }}><span className="xs muted">Cash collected</span><b style={{ fontSize: 20 }}>{inr(sum(bills.filter((b) => b.mode === 'Cash'), (b) => b.total) + sum(db.payments.filter((p) => p.date === today && p.partyType === 'shop' && p.mode === 'Cash' && shops.some((s) => s.id === p.partyId)), (p) => p.amount))}</b></div>
      <div className="mcard" style={{ gap: 4 }}><span className="xs muted">Shop credit</span><b style={{ fontSize: 20 }}>{inr(sum(bills.filter((b) => b.mode === 'Credit'), (b) => b.total))}</b></div>
      <div className="mcard" style={{ gap: 4 }}><span className="xs muted">Shops billed</span><b style={{ fontSize: 20 }}>{billedIds.size} of {shops.length}</b></div>
      <div className="mcard" style={{ gap: 4 }}><span className="xs muted">Returns taken</span><b style={{ fontSize: 20 }}>{num(sum(rets.flatMap((r) => r.items), (i) => i.qty))} pcs</b></div>
    </div>
    <div className="g2">
      <button type="button" className="mcard" style={{ background: 'var(--ink)', color: '#fff', border: 'none', textAlign: 'left', gap: 18 }} onClick={() => go('bill')} disabled={settled}><Icon name="receipt" size={22} /><b>New bill</b></button>
      <button type="button" className="mcard" style={{ border: 'none', textAlign: 'left', gap: 18 }} onClick={() => go('returns')}><Icon name="undo" size={22} /><b>Return entry</b></button>
    </div>
    <div className="mcard">
      <div className="row between"><b>Next shops</b>{settled ? <Chip kind="ok">Settled</Chip> : <Chip kind="ok">Offline ready</Chip>}</div>
      {shops.filter((s) => !billedIds.has(s.id)).slice(0, 5).map((s) => <div key={s.id} className="row between small" style={{ padding: '6px 0', borderBottom: '1px solid var(--line)' }}><span>{s.name}</span><span className="muted">{shopBalance(db, s.id) > 0 ? 'Owes ' + inr(shopBalance(db, s.id)) : 'Cash'}</span></div>)}
      {shops.every((s) => billedIds.has(s.id)) && <span className="small muted">All shops billed today.</span>}
    </div>
    {bills.length > 0 && <div className="mcard" style={{ gap: 2 }}><b>Bills today</b>{[...bills].reverse().map((b) => <div key={b.id} className="row between small" style={{ padding: '6px 0', borderBottom: '1px solid var(--line)' }}><span>{db.shops.find((s) => s.id === b.shopId)?.name} · {b.mode}</span><b>{inr(b.total)}</b></div>)}</div>}
  </>;
}

function Bill({ v, st }) {
  const { db, today, mutate, notify } = useStore();
  const shops = db.shops.filter((s) => s.vehicleId === v.id);
  const [shopId, setShopId] = useState(shops[0]?.id || '');
  const [qty, setQty] = useState({});
  const [mode, setMode] = useState('Cash');
  const [collect, setCollect] = useState('');
  const [newShop, setNewShop] = useState(null);
  const [done, setDone] = useState(null);
  const settled = db.settlements.some((s) => s.vehicleId === v.id && s.date === today);
  const lines = db.products.map((p) => ({ p, q: Number(qty[p.id]) || 0, left: st.left[p.id] || 0 }));
  const total = sum(lines, (l) => l.q * l.p.shopPrice);
  const bal = shopBalance(db, shopId);
  const over = lines.some((l) => l.q > l.left);
  const shop = db.shops.find((s) => s.id === shopId);

  const save = () => {
    const bill = mutate((d) => {
      const b = createShopBill(d, { date: today, vehicleId: v.id, shopId, mode, items: lines.map((l) => ({ productId: l.p.id, qty: l.q, rate: l.p.shopPrice })) });
      if (Number(collect) > 0) createPayment(d, { date: today, partyType: 'shop', partyId: shopId, amount: Number(collect), mode: 'Cash', note: 'Old balance' });
      return b;
    }, `Bill saved · ${inr(total)}`);
    setDone(bill);
    setQty({}); setCollect('');
    const i = shops.findIndex((s) => s.id === shopId);
    if (shops[i + 1]) setShopId(shops[i + 1].id);
  };
  const billText = (b) => `${db.settings.businessName}\nBill ${b.no} · ${fmtDate(b.date)}\n${db.shops.find((s) => s.id === b.shopId)?.name}\n` + b.items.map((i) => `${productName(db, i.productId)} ${i.qty} × ₹${i.rate} = ₹${i.qty * i.rate}`).join('\n') + `\nTotal ${inr(b.total)} · ${b.mode}`;

  if (settled) return <div className="mcard"><b>Van already settled today</b><span className="small muted">Bills can't be added after settlement.</span></div>;
  if (!st.loadedTotal) return <div className="mcard"><b>Van not loaded yet</b><span className="small muted">The office loads the van from Dispatch first.</span><Btn to={`/dispatch?vehicle=${v.id}&new=1`} kind="light">Open dispatch</Btn></div>;

  return <>
    <div className="mcard">
      <span className="xs muted">Shop</span>
      <div className="row gap8">
        <select className="input grow" aria-label="Shop" value={shopId} onChange={(e) => setShopId(e.target.value)}>{shops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <Btn kind="light" small icon="plus" aria-label="New shop" onClick={() => setNewShop({ name: '', phone: '' })} />
      </div>
      <div className="row between small"><span className="muted">Old balance</span><b>{inr(bal)}</b></div>
    </div>
    <div className="mcard" style={{ gap: 0 }}>
      <div className="row between" style={{ paddingBottom: 6 }}><b>Items</b><span className="xs muted">left on van</span></div>
      {lines.map(({ p, q, left }) => (
        <div className="qty-row" key={p.id}>
          <div className="grow"><b className="small">{p.name}</b><div className={'xs ' + (q > left ? 'red' : 'muted')}>{inr(p.shopPrice)} · {num(left)} left</div></div>
          <div className="qty-ctrl">
            <button type="button" aria-label={`Less ${p.name}`} onClick={() => setQty((o) => ({ ...o, [p.id]: Math.max(0, (Number(o[p.id]) || 0) - 1) }))}><Icon name="minus" size={14} /></button>
            <input type="number" inputMode="numeric" aria-label={`${p.name} quantity`} value={qty[p.id] ?? 0} onChange={(e) => setQty((o) => ({ ...o, [p.id]: Math.max(0, Number(e.target.value) || 0) }))} />
            <button type="button" className="dark" aria-label={`More ${p.name}`} onClick={() => setQty((o) => ({ ...o, [p.id]: (Number(o[p.id]) || 0) + 1 }))}><Icon name="plus" size={14} /></button>
          </div>
        </div>
      ))}
    </div>
    <Seg options={['Cash', 'UPI', 'Credit']} value={mode} onChange={setMode} label="Payment" />
    {bal > 0 && <Field label={`Collect old balance (${inr(bal)}) in cash`}><input type="number" value={collect} placeholder="0" onChange={(e) => setCollect(e.target.value)} /></Field>}
    {over && <div className="note bad">More than what's left on the van.</div>}
    <section className="yellow" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 }}>
      <div className="grow"><div className="xs">Bill total</div><b style={{ fontSize: 24 }}>{inr(total)}</b></div>
      <Btn icon="check" disabled={!total || over || !shopId} onClick={save}>Save bill</Btn>
    </section>

    <Modal open={!!done} onClose={() => setDone(null)} title={done ? `Bill ${done.no} saved` : ''} footer={done && <><Btn kind="light" icon="printer" onClick={() => window.print()}>Print</Btn><Btn kind="light" icon="share" onClick={() => whatsapp(billText(done), db.shops.find((s) => s.id === done.shopId)?.phone)}>WhatsApp</Btn><Btn onClick={() => setDone(null)}>Next shop</Btn></>}>
      {done && <>{done.items.map((i) => <div key={i.productId} className="kv"><span>{productName(db, i.productId)} × {i.qty}</span><b>{inr(i.qty * i.rate)}</b></div>)}<div className="kv"><b>Total · {done.mode}</b><b>{inr(done.total)}</b></div></>}
    </Modal>
    <Modal open={!!newShop} onClose={() => setNewShop(null)} title="Add shop" footer={<><Btn kind="light" onClick={() => setNewShop(null)}>Cancel</Btn><Btn disabled={!newShop?.name?.trim()} onClick={() => {
      const id = 'sh-' + uid();
      mutate((d) => { d.shops.push({ id, name: newShop.name.trim(), phone: newShop.phone, vehicleId: v.id, opening: 0 }); });
      setShopId(id); setNewShop(null); notify('Shop added');
    }}>Add</Btn></>}>
      {newShop && <><Field label="Shop name"><input value={newShop.name} onChange={(e) => setNewShop({ ...newShop, name: e.target.value })} /></Field><Field label="Phone"><input type="tel" value={newShop.phone} onChange={(e) => setNewShop({ ...newShop, phone: e.target.value })} /></Field></>}
    </Modal>
    {shop && <span className="xs muted center">Billing {shop.name}</span>}
  </>;
}

function Ret({ v }) {
  const { db, today, mutate } = useStore();
  const [f, setF] = useState({ productId: db.products[0]?.id, qty: 1, reason: 'Damaged', replace: true, photo: null });
  const p = db.products.find((x) => x.id === f.productId);
  const todays = db.returns.filter((r) => r.vehicleId === v.id && r.date === today);
  return <>
    <div className="mcard">
      <span className="xs muted">Product</span>
      <select className="input" aria-label="Product" value={f.productId} onChange={(e) => setF({ ...f, productId: e.target.value })}>{db.products.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
      <div className="row between" style={{ marginTop: 6 }}>
        <b>Quantity</b>
        <div className="qty-ctrl">
          <button type="button" aria-label="Less" onClick={() => setF({ ...f, qty: Math.max(1, f.qty - 1) })}><Icon name="minus" size={14} /></button>
          <input type="number" aria-label="Quantity" value={f.qty} onChange={(e) => setF({ ...f, qty: Math.max(0, Number(e.target.value) || 0) })} />
          <button type="button" className="dark" aria-label="More" onClick={() => setF({ ...f, qty: f.qty + 1 })}><Icon name="plus" size={14} /></button>
        </div>
      </div>
      <span className="xs muted">Reason</span>
      <Seg options={RETURN_REASONS} value={f.reason} onChange={(r) => setF({ ...f, reason: r })} label="Reason" />
      <PhotoInput value={f.photo} onChange={(ph) => setF({ ...f, photo: ph })} />
    </div>
    <div className="mcard">
      <label className="row between"><span><b>Replace with fresh</b><div className="xs muted">Added free to next load</div></span><input type="checkbox" style={{ width: 22, height: 22 }} checked={f.replace} onChange={(e) => setF({ ...f, replace: e.target.checked })} /></label>
      <div className="row between small" style={{ background: 'var(--soft)', borderRadius: 12, padding: '10px 12px' }}><span>Lost sales value</span><b>{f.qty} × {inr(p?.shopPrice)} = {inr(f.qty * (p?.shopPrice || 0))}</b></div>
    </div>
    <Btn disabled={!f.qty} onClick={() => { mutate((d) => createReturn(d, { date: today, vehicleId: v.id, reason: f.reason, replace: f.replace, photo: f.photo, receivedBy: v.driver, items: [{ productId: f.productId, qty: f.qty }] }), 'Return saved'); setF({ ...f, qty: 1, photo: null }); }}>Save return</Btn>
    {todays.length > 0 && <div className="mcard" style={{ gap: 2 }}><b>Today</b>{todays.map((r) => <div key={r.id} className="row between small" style={{ padding: '6px 0', borderBottom: '1px solid var(--line)' }}><span>{r.items.map((i) => `${productName(db, i.productId)} × ${i.qty}`).join(', ')}</span><Chip>{r.reason}</Chip></div>)}</div>}
  </>;
}

function Settle({ v, st }) {
  const { db, today, mutate } = useStore();
  const existing = db.settlements.find((s) => s.vehicleId === v.id && s.date === today);
  const bills = db.shopBills.filter((b) => b.vehicleId === v.id && b.date === today);
  const cashBills = sum(bills.filter((b) => b.mode === 'Cash'), (b) => b.total);
  const oldCollected = sum(db.payments.filter((p) => p.date === today && p.partyType === 'shop' && p.mode === 'Cash' && db.shops.find((s) => s.id === p.partyId)?.vehicleId === v.id), (p) => p.amount);
  const expected = vanCashExpected(db, v.id, today) + oldCollected;
  const [counted, setCounted] = useState(existing ? String(existing.cashCounted) : String(expected));
  const diff = (Number(counted) || 0) - expected;
  const returned = sum(db.returns.filter((r) => r.vehicleId === v.id && r.date === today).flatMap((r) => r.items), (i) => i.qty);
  return <>
    <div className="mcard" style={{ gap: 2 }}>
      <b>Stock check</b>
      {[['Loaded', st.loadedTotal], ['Sold', st.soldTotal], ['Returns taken from shops', returned], ['Left on van', st.loadedTotal - st.soldTotal]].map(([a, b]) => <div key={a} className="kv"><span className="muted">{a}</span><b>{num(b)} pcs</b></div>)}
    </div>
    <div className="mcard" style={{ gap: 2 }}>
      <b>Money</b>
      <div className="kv"><span className="muted">Cash bills</span><b>{inr(cashBills)}</b></div>
      <div className="kv"><span className="muted">Old balance collected</span><b>{inr(oldCollected)}</b></div>
      <div className="kv"><span className="muted">UPI</span><b>{inr(sum(bills.filter((b) => b.mode === 'UPI'), (b) => b.total))}</b></div>
      <div className="kv"><span className="muted">Shop credit</span><b>{inr(sum(bills.filter((b) => b.mode === 'Credit'), (b) => b.total))}</b></div>
      <Field label="Cash counted"><input type="number" value={counted} onChange={(e) => setCounted(e.target.value)} style={{ fontSize: 18, fontWeight: 600 }} /></Field>
    </div>
    <section className="yellow" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <div><div className="xs">Hand over to office</div><b style={{ fontSize: 26 }}>{inr(Number(counted) || 0)}</b></div>
      <Chip kind={diff === 0 ? 'dark' : diff < 0 ? 'bad' : 'ok'}>{diff === 0 ? 'No shortage' : diff < 0 ? `Short ${inr(-diff)}` : `Extra ${inr(diff)}`}</Chip>
    </section>
    <Btn disabled={!st.loadedTotal} onClick={() => mutate((d) => { const s = createSettlement(d, { date: today, vehicleId: v.id, cashCounted: counted, unsold: st.left }); s.expected = expected; s.diff = (Number(counted) || 0) - expected; }, existing ? 'Settlement updated' : 'Settlement submitted')}>{existing ? 'Update settlement' : 'Submit settlement'}</Btn>
    {existing && <div className="note ok"><Icon name="check" size={16} /> Settled at {new Date(existing.createdAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</div>}
  </>;
}
