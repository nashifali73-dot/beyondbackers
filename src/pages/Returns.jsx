import { useState } from 'react';
import { PageHead } from '../components/Layout.jsx';
import { Card, Kpi, Kpis, Chip, Seg, Table, Btn, Bar, Modal, KV, Confirm } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { useStore, periodFilter, productName, vehicleName, productCost } from '../store.jsx';
import { inr, num, fmtDate, sum, downloadCSV } from '../utils.js';
import { returnRate } from './common.js';

export default function Returns() {
  const { db, today, mutate } = useStore();
  const [period, setPeriod] = useState('Month');
  const [type, setType] = useState('All');
  const [view, setView] = useState(null);
  const [del, setDel] = useState(null);
  const f = (d) => periodFilter(period, d, today);
  const rets = db.returns.filter((r) => f(r.date)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt));
  const allLoaded = sum(db.loads.filter((l) => f(l.date)).flatMap((l) => l.items), (i) => i.qty + (i.free || 0));
  const pcs = sum(rets.flatMap((r) => r.items), (i) => i.qty);
  const vans = db.vehicles.filter((v) => type === 'All' || (type === 'Company' ? v.type === 'company' : v.type === 'distributor'));
  const stats = vans.map((v) => ({ v, ...returnRate(db, v.id, f) }));
  const worst = [...stats].sort((a, b) => b.rate - a.rate)[0];
  const avg = allLoaded ? (pcs / allLoaded) * 100 : 0;
  const byProduct = db.products.map((p) => ({ p, q: sum(rets.flatMap((r) => r.items.filter((i) => i.productId === p.id)), (i) => i.qty) })).filter((x) => x.q > 0).sort((a, b) => b.q - a.q);
  const maxP = Math.max(1, ...byProduct.map((x) => x.q));

  const exportCsv = () => downloadCSV(`returns-${period.toLowerCase()}`, [['Date', 'Vehicle', 'Product', 'Qty', 'Reason', 'Replaced', 'Loss at cost', 'Lost sales value'],
    ...rets.flatMap((r) => r.items.map((i) => [r.date, vehicleName(db, r.vehicleId), productName(db, i.productId), i.qty, r.reason, r.replace ? (r.replacedIn ? 'Yes' : 'Waiting') : 'No', Math.round(productCost(db, db.products.find((p) => p.id === i.productId)) * i.qty), '']))]);

  return (
    <>
      <PageHead title="Returns & replacement loss" sub="All vehicles · company and distributor" cta="Record return" ctaTo="/returns/new" />
      <div className="row gap8 wrap"><Seg options={['Today', 'Week', 'Month', 'Year']} value={period} onChange={setPeriod} label="Period" /><Btn kind="light" small icon="download" onClick={exportCsv}>Export Excel</Btn></div>
      <Kpis>
        <Kpi label="Returned" value={num(pcs)} note="pcs" icon="undo" />
        <Kpi label="Loss at cost" value={inr(sum(rets, (r) => r.lossCost))} note="real money spent" icon="wallet" />
        <Kpi label="Lost sales value" value={inr(sum(rets, (r) => r.lossSale))} note="at selling price" icon="chart" />
        <Kpi label="Return rate" value={avg.toFixed(1) + '%'} note="of all loaded" icon="truck" />
        <Kpi label="Highest van" value={worst && worst.rate ? worst.v.name : '–'} note={worst && worst.rate ? worst.rate + '%' : ''} icon="van" hi />
      </Kpis>
      <div className="main-side">
        <div className="stack">
          <Card title="Returns by vehicle" sub="Every vehicle gets free replacement · Beyond Backers takes the loss" right={<Seg options={['All', 'Company', 'Distributor']} value={type} onChange={setType} label="Type" />}>
            <Table head={['Vehicle', 'Type', 'Loaded', 'Returned', 'Return %', 'Loss at cost', 'Status']} right={[2, 3, 5]}
              rows={stats.map((s) => [s.v.name, <Chip>{s.v.type === 'company' ? 'Own' : 'Distributor'}</Chip>, num(s.loaded), num(s.returned),
                <div className="row gap10"><div style={{ width: 120 }}><Bar value={s.rate} max={Math.max(6, avg * 2.5)} danger={s.rate > Math.max(3, avg * 1.8)} /></div><span>{s.rate}%</span></div>,
                inr(s.loss), s.rate > Math.max(3, avg * 1.8) ? <Chip kind="bad">Check</Chip> : <Chip kind="ok">Normal</Chip>])} />
          </Card>
          <Card title="Return entries" sub="Damaged items go to the waste bin, never back to stock" right={<Btn small to="/returns/new" icon="plus">Record return</Btn>}>
            <Table head={['Date', 'Vehicle', 'Items', 'Reason', 'Photo', 'Replacement', 'Loss']} right={[6]} empty="No returns in this period."
              onRow={(i) => setView(rets[i])}
              rows={rets.map((r) => [fmtDate(r.date), vehicleName(db, r.vehicleId), r.items.map((i) => `${productName(db, i.productId)} × ${i.qty}`).join(', '),
                <Chip kind={r.reason === 'Damaged' ? 'lime' : 'soft'}>{r.reason}</Chip>,
                r.photo ? <Icon name="camera" size={16} /> : <span className="muted">–</span>,
                !r.replace ? <Chip>No replacement</Chip> : r.replacedIn ? <Chip kind="ok">Replaced</Chip> : <Chip kind="warn">Waiting</Chip>, inr(r.lossCost)])} />
          </Card>
        </div>
        <div className="stack">
          <Card title="How a return is counted">
            <ol className="small" style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8, lineHeight: 1.45 }}>
              <li>The van brings back damaged or expired stock.</li>
              <li>The same quantity of fresh stock goes out free on its next load sheet.</li>
              <li>The loss is posted automatically at production cost.</li>
            </ol>
            <div className="ret-item small"><b>Example · 2 bread</b><span>Real loss = 2 × production cost ({inr(productCost(db, db.products[0]) * 2, 2)})</span><span>Lost sales value = 2 × {inr(db.products[0]?.distPrice)} = {inr(2 * (db.products[0]?.distPrice || 0))}</span></div>
          </Card>
          <Card title="By product">
            {byProduct.length === 0 && <p className="muted small m0">No returns.</p>}
            {byProduct.map(({ p, q }) => <div className="col gap4" key={p.id}><div className="row between small"><span>{p.name}</span><span className="muted">{num(q)} {p.unit}</span></div><Bar value={q} max={maxP} /></div>)}
          </Card>
        </div>
      </div>

      <Modal open={!!view} onClose={() => setView(null)} title="Return entry" footer={view && <>
        {!view.replacedIn && !db.dayCloses.includes(view.date) && <Btn kind="light" icon="trash" onClick={() => { setDel(view); setView(null); }}>Delete</Btn>}
        {view.replace && !view.replacedIn && <Btn to={`/dispatch?vehicle=${view.vehicleId}&new=1`}>Replace on next load</Btn>}
      </>}>
        {view && <>
          <KV k="Date" v={fmtDate(view.date, { day: 'numeric', month: 'short', year: 'numeric' })} />
          <KV k="Vehicle" v={vehicleName(db, view.vehicleId)} />
          <KV k="Reason" v={view.reason} />
          {view.items.map((i, k) => <KV key={k} k={productName(db, i.productId)} v={`${i.qty}${i.batchDate ? ' · batch ' + fmtDate(i.batchDate) : ''}`} />)}
          <KV k="Loss at cost" v={inr(view.lossCost)} />
          <KV k="Lost sales value" v={inr(view.lossSale)} />
          <KV k="Received by" v={view.receivedBy || '–'} />
          {view.note && <KV k="Note" v={view.note} />}
          {view.photo && <img src={view.photo} alt="Returned stock" style={{ width: '100%', borderRadius: 14 }} />}
        </>}
      </Modal>
      <Confirm open={!!del} danger yes="Delete" title="Delete this return?" text="The loss entry is removed." onNo={() => setDel(null)} onYes={() => { mutate((d) => { d.returns = d.returns.filter((x) => x.id !== del.id); }, 'Return deleted'); setDel(null); }} />
    </>
  );
}
