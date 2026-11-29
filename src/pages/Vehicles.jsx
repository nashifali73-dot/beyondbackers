import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHead } from '../components/Layout.jsx';
import { Card, Kpi, Kpis, Chip, Seg, Btn, KV, Avatar } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { useStore, vehicleBalance, dayStats } from '../store.jsx';
import { inr, num, monthKey } from '../utils.js';
import { vanToday, returnRate } from './common.js';

export default function Vehicles() {
  const { db, today } = useStore();
  const [type, setType] = useState('All');
  const [showOff, setShowOff] = useState(false);
  const list = db.vehicles.filter((v) => (showOff ? true : v.active) && (type === 'All' || (type === 'Company' ? v.type === 'company' : v.type === 'distributor')));
  const s = dayStats(db, today);
  const month = (d) => monthKey(d) === monthKey(today);
  const own = db.vehicles.filter((v) => v.active && v.type === 'company').length;
  const dist = db.vehicles.filter((v) => v.active && v.type === 'distributor').length;
  const allRate = db.vehicles.reduce((a, v) => { const r = returnRate(db, v.id, month); return { l: a.l + r.loaded, r: a.r + r.returned }; }, { l: 0, r: 0 });

  return (
    <>
      <PageHead title="Vehicles" sub={`${own} company vans · ${dist} distributor vans`} cta="Add vehicle" ctaTo="/vehicles/new" />
      <Kpis>
        <Kpi label="Active vehicles" value={own + dist} note={`${own} own · ${dist} distributor`} icon="van" />
        <Kpi label="Loaded today" value={num(s.loaded)} note="pcs" icon="truck" />
        <Kpi label="Billed today" value={inr(s.sales)} note="all vans" icon="chart" />
        <Kpi label="Return rate" value={(allRate.l ? (allRate.r / allRate.l) * 100 : 0).toFixed(1) + '%'} note="this month" icon="undo" hi />
      </Kpis>
      <div className="row gap8 wrap">
        <Seg options={['All', 'Company', 'Distributor']} value={type} onChange={setType} label="Type" />
        <label className="row gap8 small"><input type="checkbox" checked={showOff} onChange={(e) => setShowOff(e.target.checked)} /> Show inactive</label>
      </div>
      <div className="grid3">
        {list.map((v) => {
          const t = vanToday(db, v, today);
          const r = returnRate(db, v.id, month);
          const bal = vehicleBalance(db, v.id);
          return (
            <Card key={v.id}>
              <div className="row gap10">
                <Avatar text={<Icon name="van" size={19} />} kind={v.type === 'company' ? 'lime' : 'soft'} size={44} />
                <div className="grow"><h2 style={{ fontSize: 17 }}>{v.name}</h2><span className="small muted">{v.type === 'company' ? v.driver || 'No driver' : v.owner} · {v.route || '–'}</span></div>
                <Chip kind={v.type === 'company' ? 'dark' : 'soft'}>{v.type === 'company' ? 'Company' : 'Distributor'}</Chip>
              </div>
              {!v.active && <Chip kind="warn">Inactive</Chip>}
              <KV k="Number" v={v.number || '–'} />
              <KV k="Billing" v={v.type === 'company' ? 'Shop sales' : v.payMode === 'cash' ? 'Cash daily' : `Credit · limit ${inr(v.creditLimit)}`} />
              <KV k="Today" v={<><Chip kind={t.kind}>{t.status}</Chip> {num(t.loaded)} pcs</>} />
              <KV k={v.type === 'company' ? 'Shops owe' : 'Balance due'} v={<span className={v.creditLimit && bal > v.creditLimit ? 'red' : ''}>{inr(bal)}</span>} />
              <KV k="Return rate (month)" v={<span className={r.rate > 3 ? 'red' : ''}>{r.rate}%</span>} />
              <div className="row gap8 wrap">
                <Btn kind="light" small className="grow" to={`/dispatch?vehicle=${v.id}`}>Load sheet</Btn>
                <Btn kind="light" small className="grow" to={`/ledger?party=vehicle:${v.id}`}>Ledger</Btn>
                <Btn small className="grow" to={`/vehicles/${v.id}`} icon="edit">Edit</Btn>
              </div>
            </Card>
          );
        })}
        <Link to="/vehicles/new" className="tile-add"><span className="round-yellow" style={{ width: 48, height: 48 }}><Icon name="plus" size={20} /></span>Add a new vehicle<span className="small muted" style={{ fontWeight: 400 }}>Company or distributor</span></Link>
      </div>
    </>
  );
}
