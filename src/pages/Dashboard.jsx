import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHead, useAlerts } from '../components/Layout.jsx';
import { Card, Kpi, Kpis, Chip, Seg, BarChart, Btn, Avatar, KV } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { useStore, dayStats, materialStock, vehicleBalance, pendingReplacements, productName } from '../store.jsx';
import { inr, num, longDate, addDays, fmtDate, sum, initials, pct } from '../utils.js';
import { vanToday } from './common.js';

export default function Dashboard() {
  const { db, today } = useStore();
  const [range, setRange] = useState('7 days');
  const s = dayStats(db, today);
  const y = dayStats(db, addDays(today, -1));
  const alerts = useAlerts();
  const creditDue = db.vehicles.reduce((a, v) => a + Math.max(0, vehicleBalance(db, v.id)), 0);
  const creditAccounts = db.vehicles.filter((v) => vehicleBalance(db, v.id) > 0).length;
  const change = y.sales ? ((s.sales - y.sales) / y.sales) * 100 : 0;

  const days = range === '7 days' ? 7 : 14;
  const chart = Array.from({ length: days }, (_, i) => {
    const d = addDays(today, i - days + 1);
    const v = dayStats(db, d).sales;
    return { label: days === 7 ? fmtDate(d, { weekday: 'short' }) : fmtDate(d, { day: 'numeric' }), value: v, tip: `${fmtDate(d)} · ${inr(v)}` };
  });

  const sold = sum(db.loads.filter((l) => l.date === today && l.kind === 'invoice').flatMap((l) => l.items), (i) => i.qty + (i.free || 0)) +
    sum(db.shopBills.filter((b) => b.date === today).flatMap((b) => b.items), (i) => i.qty);
  const stages = [
    ['Produced', s.produced, 'dark'], ['Packed', s.good, 'soft'], ['Loaded', s.loaded, 'soft'],
    ['Sold / invoiced', sold, 'soft'], ['Returned', s.returned, 'soft'], ['Waste', s.waste + s.returned, 'lime'],
  ];
  const maxStage = Math.max(1, s.produced);

  const pending = db.vehicles.flatMap((v) => pendingReplacements(db, v.id));
  const low = db.materials.map((m) => ({ m, s: materialStock(db, m.id) })).filter((x) => x.s <= x.m.reorder);
  const owing = db.vehicles.map((v) => ({ v, b: vehicleBalance(db, v.id) })).filter((x) => x.b > 0).sort((a, b) => b.b - a.b).slice(0, 3);
  const tomorrow = addDays(today, 1);
  const orders = db.orders[tomorrow] || {};

  return (
    <>
      <PageHead title={`Welcome back, ${db.settings.currentUser}`} sub={`Track production, vans and money · ${longDate(today)}`} cta="New load sheet" ctaTo="/dispatch?new=1" />
      <Kpis>
        <Kpi label="Produced today" value={num(s.produced)} note={`${s.batches} batches`} icon="factory" to="/production" />
        <Kpi label="Dispatched" value={num(s.loaded)} note={`${db.loads.filter((l) => l.date === today).length} vans`} icon="truck" to="/dispatch" />
        <Kpi label="Sales today" value={inr(s.sales)} note={`${change >= 0 ? '↗ +' : '↘ '}${change.toFixed(1)}% from yesterday`} tone={change >= 0 ? 'up' : 'down'} icon="chart" to="/reports" />
        <Kpi label="Collected" value={inr(s.collected)} note="cash + UPI" icon="wallet" to="/ledger" />
        <Kpi label="Credit due" value={inr(creditDue)} note={`${creditAccounts} accounts`} icon="receipt" to="/ledger" />
        <Kpi label="Returns today" value={num(s.returned)} note={`${pct(s.returned, s.loaded)}% of loaded`} icon="undo" to="/returns" />
        <Kpi label="Return loss today" value={inr(s.returnLoss)} note="at production cost" icon="undo" hi to="/returns" />
      </Kpis>

      <Card title="Sales overview" sub="Distributor invoices + company van shop bills" right={<Seg options={['7 days', '14 days']} value={range} onChange={setRange} label="Range" />}>
        <BarChart data={chart} format={inr} peak={chart.length - 1} />
      </Card>

      <Card title="Today's product flow" sub="Every piece from oven to shop · all products">
        <div className="flow">
          {stages.map(([name, v, kind]) => (
            <div className="flow-cell" key={name}>
              <div className="row between gap8"><Chip kind={kind}>{name}</Chip><span className="xs muted">{pct(v, maxStage, 0)}%</span></div>
              <div className="col gap10" style={{ justifyContent: 'flex-end', flex: 1 }}>
                <div className="flow-bar" style={{ height: Math.max(12, (v / maxStage) * 110) }} />
                <div className="row gap8" style={{ alignItems: 'baseline' }}><span style={{ fontSize: 28, fontWeight: 600 }}>{num(v)}</span><span className="xs muted">pcs</span></div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid3">
        <Card title="Vehicles today" right={<Link to="/dispatch" className="small row gap4">Load sheets <Icon name="chev" size={14} /></Link>}>
          <div>
            {db.vehicles.filter((v) => v.active).map((v) => {
              const t = vanToday(db, v, today);
              return (
                <Link to={`/ledger?party=vehicle:${v.id}`} className="list-row" key={v.id}>
                  <Avatar text={<Icon name="van" size={17} />} kind={v.type === 'company' ? 'lime' : 'soft'} size={36} />
                  <div className="grow"><div className="b small">{v.name}</div><div className="xs muted">{v.type === 'company' ? v.route + ' · own' : v.payMode === 'cash' ? 'Cash daily' : 'Credit'} · {inr(t.value)}</div></div>
                  <Chip kind={t.kind}>{t.status}</Chip>
                </Link>
              );
            })}
          </div>
          <div className="row between small" style={{ background: 'var(--soft)', borderRadius: 14, padding: '10px 12px' }}>
            <span className="muted">Add a new vehicle any time</span><Btn kind="light" small to="/vehicles/new">+ Add van</Btn>
          </div>
        </Card>

        <Card title="Returns to replace" sub="Fresh stock goes out free on the next load · loss is recorded" right={<Chip kind="lime">{pending.length} waiting</Chip>}>
          {pending.length === 0 && <p className="muted small">No pending replacements.</p>}
          {pending.slice(0, 4).map((r) => {
            const v = db.vehicles.find((x) => x.id === r.vehicleId);
            return (
              <div className="ret-item" key={r.id}>
                <div className="row gap10">
                  <Avatar text={initials(v?.name)} size={36} />
                  <div className="grow"><div className="b small">{v?.name}</div><div className="xs muted">{r.items.map((i) => `${i.qty} ${productName(db, i.productId)}`).join(', ')}</div></div>
                  <Btn kind="light" small to={`/dispatch?vehicle=${r.vehicleId}&new=1`}>Replace</Btn>
                </div>
                <div className="row gap8 wrap"><Chip kind="lime">{r.reason}</Chip><span className="xs b">{inr(r.lossCost)} loss</span><span className="xs muted" style={{ marginLeft: 'auto' }}>{fmtDate(r.date)}</span></div>
              </div>
            );
          })}
          <Btn kind="light" to="/returns/new" icon="plus">Record return</Btn>
        </Card>

        <div className="stack">
          <Card title="Raw material low stock" right={<Chip>{low.length}</Chip>}>
            {low.length === 0 && <p className="muted small">All materials above reorder level.</p>}
            {low.map(({ m, s: st }) => <KV key={m.id} k={m.name} v={<span className="red">{num(st, 1)} {m.unit} left</span>} />)}
            {low.length > 0 && <Btn kind="light" small to="/purchases/new">New purchase</Btn>}
          </Card>
          <Card title="Credit due" right={<Chip>{inr(creditDue)}</Chip>}>
            {owing.map(({ v, b }) => <Link key={v.id} to={`/ledger?party=vehicle:${v.id}`}><KV k={v.name} v={inr(b)} /></Link>)}
          </Card>
          <Card title="Tomorrow's plan" right={<Link to="/orders" aria-label="Open orders"><Icon name="chev" size={16} /></Link>}>
            <KV k="Orders in" v={`${Object.keys(orders).length} of ${db.vehicles.filter((v) => v.active).length} vans`} />
            <Btn kind="light" small to="/orders">Enter orders &amp; plan</Btn>
          </Card>
          {alerts.length > 0 && (
            <Card title="Needs attention" right={<Chip kind="lime">{alerts.length}</Chip>}>
              {alerts.slice(0, 4).map((a, i) => <Link key={i} to={a.to} className="list-row"><span className={'dot-ic chip-' + a.kind}><Icon name={a.icon} size={14} /></span><span className="col grow"><b className="small">{a.title}</b><span className="xs muted">{a.text}</span></span></Link>)}
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
