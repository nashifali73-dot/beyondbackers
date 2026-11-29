import { useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { Chip, Seg, Avatar, Btn } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { useAlerts } from '../components/Layout.jsx';
import { useStore, dayStats, vehicleBalance, supplierBalance, profitLoss, periodFilter, partnerBalance } from '../store.jsx';
import { inr, num, addDays, fmtDate, initials, sum, pct } from '../utils.js';
import { vanToday, returnRate } from './common.js';
import { cashInHand } from './Ledger.jsx';
import MobileTabbar from '../components/MobileTabbar.jsx';
import { useIsMobile } from '../hooks.js';

const NAMES = { home: 'Home', vans: 'Vans', money: 'Money', returns: 'Returns', reports: 'Reports' };

function OwnerBell() {
  const alerts = useAlerts();
  return <Link to="/" state={{ alerts: true }} className="iconbtn iconbtn-white" aria-label={`${alerts.length} alerts`} onClick={(e) => { e.preventDefault(); document.getElementById('owner-alerts')?.scrollIntoView({ behavior: 'smooth' }); }}><Icon name="bell" />{alerts.length ? <span className="badge">{alerts.length}</span> : null}</Link>;
}

const Row = ({ a, b, c, to }) => {
  const inner = <><div className="col"><b className="small">{a}</b>{c && <span className="xs muted">{c}</span>}</div><b className="small">{b}</b></>;
  return to ? <Link to={to} className="row between" style={{ padding: '8px 0', borderBottom: '1px solid var(--line)' }}>{inner}</Link> : <div className="row between" style={{ padding: '8px 0', borderBottom: '1px solid var(--line)' }}>{inner}</div>;
};
const Stat = ({ a, b, note }) => <div className="mcard" style={{ gap: 4, padding: 12 }}><span className="xs muted">{a}</span><b style={{ fontSize: 20 }}>{b}</b>{note && <span className="xs muted">{note}</span>}</div>;

export default function Owner({ tab: forced }) {
  const { db, today } = useStore();
  const params = useParams();
  const tab = NAMES[forced || params.tab || 'home'] || 'Home';
  const mobile = useIsMobile();
  const ctx = useOutletContext() || {};
  const [vanType, setVanType] = useState('All');
  const s = dayStats(db, today);
  const y = dayStats(db, addDays(today, -1));
  const alerts = useAlerts();
  const week = Array.from({ length: 7 }, (_, i) => dayStats(db, addDays(today, i - 6)).sales);
  const mx = Math.max(1, ...week);
  const month = (d) => periodFilter('Month', d, today);
  const owed = db.vehicles.map((v) => ({ v, b: vehicleBalance(db, v.id) })).filter((x) => x.b > 0).sort((a, b) => b.b - a.b);
  const weOwe = db.suppliers.map((x) => ({ x, b: supplierBalance(db, x.id) })).filter((x) => x.b > 0);
  const rets = db.returns.filter((r) => month(r.date));
  const loadedM = sum(db.loads.filter((l) => month(l.date)).flatMap((l) => l.items), (i) => i.qty + (i.free || 0));
  const retPcs = sum(rets.flatMap((r) => r.items), (i) => i.qty);
  const pl = profitLoss(db, 'Month', today);
  const change = y.sales ? ((s.sales - y.sales) / y.sales) * 100 : 0;

  return (
    <div className="phone-wrap">
      <div className="phone">
        <header className="phone-head">
          <Avatar text={initials(db.settings.currentUser)} kind="dark" size={44} />
          <div className="grow"><h1>{tab === 'Home' ? `Hi, ${db.settings.currentUser}` : tab === 'Vans' ? 'Vans today' : tab}</h1><p className="small muted">{fmtDate(today, { weekday: 'long', day: 'numeric', month: 'short' })} · Owner</p></div>
          <OwnerBell />
          {mobile
            ? <button type="button" className="iconbtn iconbtn-white" aria-label="Open full menu" onClick={() => ctx.openMenu?.()}><Icon name="menu" /></button>
            : <Link to="/" className="iconbtn iconbtn-white" aria-label="Open full web app"><Icon name="grid" /></Link>}
        </header>
        <div className="phone-body">
          {tab === 'Home' && <>
            <section className="yellow" style={{ gap: 10 }}>
              <div className="row between"><span className="small b5">Sales today</span><Chip kind="dark">{change >= 0 ? '↗ +' : '↘ '}{change.toFixed(0)}%</Chip></div>
              <span className="big">{inr(s.sales)}</span>
              <div className="mini-bars" role="img" aria-label="Sales last 7 days">{week.map((v, i) => <div key={i} className={i === 6 ? 'pk' : ''} style={{ height: Math.max(4, (v / mx) * 56) }} />)}</div>
              <div className="row between xs">{Array.from({ length: 7 }, (_, i) => <span key={i}>{i === 6 ? 'Today' : fmtDate(addDays(today, i - 6), { weekday: 'short' })}</span>)}</div>
            </section>
            <div className="g2">
              <Stat a="Produced" b={num(s.produced)} note="pcs" />
              <Stat a="Collected" b={inr(s.collected)} note="cash + UPI" />
              <Stat a="Credit due" b={inr(sum(owed, (x) => x.b))} note={`${owed.length} accounts`} />
              <Stat a="Return loss" b={inr(s.returnLoss)} note="today, at cost" />
            </div>
            <div className="mcard" id="owner-alerts">
              <div className="row between"><b>Needs attention</b><Chip kind="lime">{alerts.length}</Chip></div>
              {alerts.length === 0 && <span className="small muted">All clear</span>}
              {alerts.slice(0, 5).map((a, i) => (
                <Link key={i} to={a.to} className="row gap10" style={{ padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
                  <span className={'dot-ic chip-' + a.kind}><Icon name={a.icon} size={15} /></span>
                  <span className="col grow"><b className="small">{a.title}</b><span className="xs muted">{a.text}</span></span>
                  <Icon name="chev" size={15} />
                </Link>
              ))}
            </div>
          </>}

          {tab === 'Vans' && <>
            <Seg options={['All', 'Own', 'Distributor']} value={vanType} onChange={setVanType} label="Type" />
            <div className="g3"><Stat a="Loaded" b={num(s.loaded)} /><Stat a="Sales" b={inr(s.sales)} /><Stat a="Returned" b={num(s.returned)} /></div>
            <div className="mcard" style={{ gap: 0 }}>
              {db.vehicles.filter((v) => v.active && (vanType === 'All' || (vanType === 'Own' ? v.type === 'company' : v.type === 'distributor'))).map((v) => {
                const t = vanToday(db, v, today);
                return (
                  <Link key={v.id} to={`/ledger?party=vehicle:${v.id}`} className="list-row">
                    <Avatar text={<Icon name="van" size={17} />} kind={v.type === 'company' ? 'lime' : 'soft'} size={38} />
                    <div className="grow"><b className="small">{v.name}</b><div className="xs muted">{v.type === 'company' ? 'Own' : v.payMode === 'cash' ? 'Cash daily' : 'Credit'} · {num(t.loaded)} pcs</div></div>
                    <div className="col" style={{ alignItems: 'flex-end', gap: 4 }}><b className="small">{inr(t.value)}</b><Chip kind={t.kind}>{t.status}</Chip></div>
                  </Link>
                );
              })}
            </div>
          </>}

          {tab === 'Money' && <>
            <section className="dark-card"><span className="small dim">Cash in hand</span><span className="big">{inr(cashInHand(db))}</span><div className="row between xs dim"><span>Collected today {inr(s.collected)}</span><span>Spent today {inr(s.expenses)}</span></div></section>
            <div className="mcard" style={{ gap: 2 }}>
              <div className="row between"><b>Owed to us</b><b>{inr(sum(owed, (x) => x.b))}</b></div>
              {owed.map(({ v, b }) => <Row key={v.id} a={v.type === 'company' ? `${v.name} shops` : v.name} b={inr(b)} c={v.creditLimit && b > v.creditLimit ? 'over limit' : v.payMode === 'credit' ? 'credit' : ''} to={`/ledger?party=vehicle:${v.id}`} />)}
            </div>
            <div className="mcard" style={{ gap: 2 }}>
              <div className="row between"><b>We owe</b><b>{inr(sum(weOwe, (x) => x.b))}</b></div>
              {weOwe.map(({ x, b }) => <Row key={x.id} a={x.name} b={inr(b)} to={`/ledger?party=supplier:${x.id}`} />)}
            </div>
          </>}

          {tab === 'Returns' && <>
            <section className="yellow" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <div className="col gap4"><span className="small b5">Return loss · this month</span><span className="big">{inr(sum(rets, (r) => r.lossCost))}</span><span className="xs">at cost · {pct(retPcs, loadedM)}% of all loaded</span></div>
              <Chip kind="dark">{num(retPcs)} pcs</Chip>
            </section>
            <div className="mcard">
              <b>Return rate by van</b>
              {db.vehicles.filter((v) => v.active).map((v) => {
                const r = returnRate(db, v.id, month);
                return <div key={v.id} className="col gap4"><div className="row between small"><span>{v.name}</span><b className={r.rate > 3 ? 'red' : ''}>{r.rate}%</b></div><div className="bar"><div className={r.rate > 3 ? 'danger' : ''} style={{ width: Math.min(100, r.rate * 15) + '%' }} /></div></div>;
              })}
            </div>
            <div className="mcard" style={{ gap: 2 }}>
              <div className="row between"><b>Today</b><Chip kind="ok">{db.returns.filter((r) => r.date === today).length} entries</Chip></div>
              {db.returns.filter((r) => r.date === today).map((r) => <Row key={r.id} a={db.vehicles.find((v) => v.id === r.vehicleId)?.name} b={inr(r.lossCost)} c={`${r.items.map((i) => i.qty).reduce((a, b) => a + b, 0)} pcs · ${r.reason.toLowerCase()}`} />)}
            </div>
          </>}

          {tab === 'Reports' && <>
            <div className="mcard" style={{ gap: 2 }}>
              <b>Profit · this month</b>
              <Row a="Sales" b={inr(pl.sales)} />
              <Row a="Raw material" b={'− ' + inr(pl.material)} />
              <Row a="Expenses" b={'− ' + inr(pl.expenses)} />
              <Row a="Salaries" b={'− ' + inr(pl.wages)} />
              <div className="row between" style={{ background: 'var(--yellow)', borderRadius: 14, padding: 12, marginTop: 6 }}><b>Net profit</b><b style={{ fontSize: 20 }}>{inr(pl.net)}</b></div>
            </div>
            <div className="mcard" style={{ gap: 2 }}>
              <div className="row between"><b>Partner share</b>{db.partners.some((p) => p.equity == null) && <Chip kind="warn">TBC</Chip>}</div>
              {db.partners.map((p) => <Row key={p.id} a={p.name} b={p.equity == null ? 'TBC' : inr((pl.net * (p.profitShare ?? p.equity)) / 100)} c={`capital ${inr(partnerBalance(db, p.id))}`} />)}
            </div>
            <div className="g2">
              {[['Vehicle profit', '/reports'], ['Product profit', '/reports'], ['Raw material', '/production'], ['Payroll', '/employees']].map(([t, to]) => <Link key={t} to={to} className="mcard row between small b5" style={{ flexDirection: 'row' }}>{t}<Icon name="chev" size={14} /></Link>)}
            </div>
            <Btn kind="light" to="/reports">All reports</Btn>
          </>}
        </div>
        {!mobile && <MobileTabbar mobile={false} />}
      </div>
    </div>
  );
}
