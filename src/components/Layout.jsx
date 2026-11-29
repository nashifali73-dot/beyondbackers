import { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Icon from './Icon.jsx';
import { Btn, IconBtn, Modal, KV, Chip } from './ui.jsx';
import { useStore, dayStats, materialStock, vehicleBalance, pendingReplacements, productName } from '../store.jsx';
import { inr, num, longDate, initials } from '../utils.js';
import MobileTabbar from './MobileTabbar.jsx';
import { useIsMobile } from '../hooks.js';

const NAV = [
  ['Operations', [
    ['Dashboard', 'grid', '/dashboard'],
    ['Production', 'factory', '/production'],
    ['Dispatch', 'truck', '/dispatch'],
    ['Returns', 'undo', '/returns'],
    ['Vehicles', 'van', '/vehicles'],
  ]],
  ['Money', [
    ['Payments & ledgers', 'wallet', '/ledger'],
    ['Purchases', 'cart', '/purchases'],
    ['Expenses', 'receipt', '/expenses'],
  ]],
  ['Team', [
    ['Employees', 'users', '/employees'],
    ['Partners', 'heart', '/partners'],
  ]],
  ['Apps', [
    ['Owner mobile', 'phone', '/owner'],
    ['Driver app', 'van', '/driver'],
  ]],
  ['System', [
    ['Reports', 'chart', '/reports'],
    ['Settings', 'gear', '/settings'],
  ]],
];

export function useAlerts() {
  const { db, today } = useStore();
  return useMemo(() => {
    const a = [];
    db.materials.forEach((m) => {
      const s = materialStock(db, m.id);
      if (s <= m.reorder) a.push({ icon: 'cart', kind: s <= 0 ? 'bad' : 'warn', title: `${m.name} low`, text: `${num(s, 1)} ${m.unit} left`, to: '/purchases/new' });
    });
    db.vehicles.filter((v) => v.active && v.type === 'distributor' && v.creditLimit > 0).forEach((v) => {
      const b = vehicleBalance(db, v.id);
      if (b > v.creditLimit) a.push({ icon: 'wallet', kind: 'bad', title: `${v.name} over credit limit`, text: `${inr(b)} · limit ${inr(v.creditLimit)}`, to: `/ledger?party=vehicle:${v.id}` });
    });
    db.vehicles.filter((v) => v.active && v.type === 'company').forEach((v) => {
      const loaded = db.loads.some((l) => l.date === today && l.vehicleId === v.id);
      const settled = db.settlements.some((s) => s.date === today && s.vehicleId === v.id);
      if (loaded && !settled) a.push({ icon: 'van', kind: 'warn', title: `${v.name} not settled`, text: 'Evening settlement pending', to: `/driver/${v.id}/settle` });
    });
    db.vehicles.filter((v) => v.active && v.type === 'distributor' && v.payMode === 'cash').forEach((v) => {
      const inv = db.loads.filter((l) => l.date === today && l.vehicleId === v.id);
      if (inv.length && vehicleBalance(db, v.id) > 0) a.push({ icon: 'wallet', kind: 'warn', title: `${v.name} payment due`, text: inr(vehicleBalance(db, v.id)), to: `/ledger?party=vehicle:${v.id}` });
    });
    const pend = db.vehicles.flatMap((v) => pendingReplacements(db, v.id));
    if (pend.length) a.push({ icon: 'undo', kind: 'soft', title: `${pend.length} return${pend.length > 1 ? 's' : ''} to replace`, text: 'Added free on the next load sheet', to: '/returns' });
    return a;
  }, [db, today]);
}

function Search() {
  const { db } = useStore();
  const [q, setQ] = useState('');
  const nav = useNavigate();
  const res = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (t.length < 2) return [];
    const r = [];
    db.vehicles.forEach((v) => (v.name + ' ' + v.number + ' ' + v.owner).toLowerCase().includes(t) && r.push({ l: v.name, s: 'Vehicle', to: `/ledger?party=vehicle:${v.id}` }));
    db.products.forEach((p) => p.name.toLowerCase().includes(t) && r.push({ l: p.name, s: 'Product', to: '/settings#products' }));
    db.loads.forEach((l) => l.no.toLowerCase().includes(t) && r.push({ l: l.no, s: 'Load sheet / invoice', to: `/dispatch/${l.id}` }));
    db.purchases.forEach((p) => (p.no + ' ' + p.billNo).toLowerCase().includes(t) && r.push({ l: p.no, s: 'Purchase', to: '/purchases' }));
    db.shops.forEach((s) => s.name.toLowerCase().includes(t) && r.push({ l: s.name, s: 'Shop', to: `/ledger?party=shop:${s.id}` }));
    db.suppliers.forEach((s) => s.name.toLowerCase().includes(t) && r.push({ l: s.name, s: 'Supplier', to: `/ledger?party=supplier:${s.id}` }));
    db.employees.forEach((e) => e.name.toLowerCase().includes(t) && r.push({ l: e.name, s: 'Employee', to: `/employees/${e.id}` }));
    return r.slice(0, 8);
  }, [q, db]);
  return (
    <div className="search">
      <label className="search-box">
        <Icon name="search" size={17} />
        <span className="sr">Search</span>
        <input type="search" placeholder="Search bills, vans, shops" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && res[0]) { nav(res[0].to); setQ(''); } }} />
      </label>
      {res.length > 0 && (
        <div className="dropdown">
          {res.map((r, i) => (
            <Link key={i} to={r.to} onClick={() => setQ('')} className="dd-item"><b>{r.l}</b><span className="muted xs">{r.s}</span></Link>
          ))}
        </div>
      )}
      {q.trim().length >= 2 && res.length === 0 && <div className="dropdown"><span className="dd-item muted">No match</span></div>}
    </div>
  );
}

function Bell() {
  const alerts = useAlerts();
  const [open, setOpen] = useState(false);
  return (
    <div className="search">
      <IconBtn icon="bell" label="Notifications" onClick={() => setOpen((o) => !o)} badge={alerts.length || null} />
      {open && (
        <div className="dropdown right" onMouseLeave={() => setOpen(false)}>
          <b className="dd-title">Needs attention</b>
          {alerts.length === 0 && <span className="dd-item muted">All clear</span>}
          {alerts.map((a, i) => (
            <Link key={i} to={a.to} className="dd-item row gap8" onClick={() => setOpen(false)}>
              <span className={'dot-ic chip-' + a.kind}><Icon name={a.icon} size={14} /></span>
              <span className="col"><b>{a.title}</b><span className="muted xs">{a.text}</span></span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function PageHead({ title, sub, cta, ctaTo, ctaIcon = 'plus', onCta, back, children }) {
  const nav = useNavigate();
  return (
    <header className="pagehead">
      {back && <IconBtn icon="back" label="Back" onClick={() => (typeof back === 'string' ? nav(back) : nav(-1))} />}
      <div className="ph-title">
        <h1>{title}</h1>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {children}
      {!back && <Search />}
      {!back && <Bell />}
      {cta && <Btn icon={ctaIcon} to={ctaTo} onClick={onCta}>{cta}</Btn>}
    </header>
  );
}

function DayClose({ open, onClose }) {
  const { db, today, mutate } = useStore();
  const s = dayStats(db, today);
  const closed = db.dayCloses.includes(today);
  const unsettled = db.vehicles.filter((v) => v.type === 'company' && db.loads.some((l) => l.date === today && l.vehicleId === v.id) && !db.settlements.some((x) => x.date === today && x.vehicleId === v.id));
  return (
    <Modal open={open} onClose={onClose} title={closed ? 'Day closed' : 'Review & close day'}
      footer={closed ? <Btn kind="light" onClick={() => { mutate((d) => { d.dayCloses = d.dayCloses.filter((x) => x !== today); }, 'Day reopened'); onClose(); }}>Reopen day</Btn> : <>
        <Btn kind="light" onClick={onClose}>Not yet</Btn>
        <Btn icon="lock" onClick={() => { mutate((d) => { d.dayCloses.push(today); }, 'Day closed and locked'); onClose(); }}>Close day</Btn>
      </>}>
      <p className="muted m0">{longDate(today)}</p>
      <KV k="Produced" v={num(s.produced) + ' pcs'} />
      <KV k="Loaded on vans" v={num(s.loaded) + ' pcs'} />
      <KV k="Sales" v={inr(s.sales)} />
      <KV k="Collected" v={inr(s.collected)} />
      <KV k="Returns" v={`${num(s.returned)} pcs · ${inr(s.returnLoss)} loss`} />
      <KV k="Expenses" v={inr(s.expenses)} />
      {unsettled.length > 0 && !closed && <div className="note warn"><Icon name="alert" size={16} /> {unsettled.map((v) => v.name).join(', ')} not settled yet</div>}
    </Modal>
  );
}

export default function Layout() {
  const { db, today, toast } = useStore();
  const [menu, setMenu] = useState(false);
  const [dc, setDc] = useState(false);
  const loc = useLocation();
  const unsettled = db.vehicles.filter((v) => v.type === 'company' && db.loads.some((l) => l.date === today && l.vehicleId === v.id) && !db.settlements.some((x) => x.date === today && x.vehicleId === v.id));
  const closed = db.dayCloses.includes(today);
  const mobile = useIsMobile();
  const isOwner = loc.pathname.startsWith('/owner') || (mobile && loc.pathname === '/');
  const isDriver = loc.pathname.startsWith('/driver');
  const isApp = isOwner || loc.pathname.startsWith('/driver/');

  return (
    <div className={'shell' + (isApp ? ' shell-app' : '') + (mobile && !isDriver ? ' has-tabbar' : '')}>
      {!isApp && (
        <div className="mobilebar">
          <button type="button" className="iconbtn iconbtn-white" aria-label="Open menu" onClick={() => setMenu(true)}><Icon name="menu" /></button>
          <Link to="/" className="row gap8 brand-sm"><span className="logo">BB</span><b>Beyond Backers</b></Link>
          <Link to="/dashboard" className="iconbtn iconbtn-white" aria-label="Full dashboard"><Icon name="grid" /></Link>
        </div>
      )}
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}
      <nav className={'sidebar' + (menu ? ' open' : '')} aria-label="Main menu">
        <div className="brand">
          <span className="logo">BB</span>
          <b>{db.settings.businessName || 'Beyond Backers'}</b>
          <button type="button" className="iconbtn iconbtn-dark close-menu" aria-label="Close menu" onClick={() => setMenu(false)}><Icon name="x" /></button>
        </div>
        {NAV.map(([sec, items]) => (
          <div key={sec} className="nav-sec">
            <p className="nav-label">{sec}</p>
            {items.map(([label, icon, to]) => {
              const count = label === 'Dispatch' ? db.vehicles.filter((v) => v.active).length
                : label === 'Returns' ? db.returns.filter((r) => r.date === today).reduce((s, r) => s + r.items.reduce((a, i) => a + i.qty, 0), 0) || null
                : label === 'Vehicles' ? db.vehicles.filter((v) => v.active).length
                : label === 'Employees' ? db.employees.filter((e) => e.active).length
                : label === 'Partners' ? db.partners.length : null;
              return (
                <NavLink key={to} to={to} className={({ isActive }) => 'nav-item' + ((to === '/dashboard' ? isActive || (!mobile && loc.pathname === '/') : to === '/owner' ? isOwner : isActive) ? ' active' : '')} onClick={() => setMenu(false)}>
                  <Icon name={icon} size={17} /><span>{label}</span>{count ? <span className="nav-count">{count}</span> : null}
                </NavLink>
              );
            })}
          </div>
        ))}
        <div className="dayclose">
          <span className="nav-label m0">Day close</span>
          <div className="row gap10">
            <div className="grow">
              <b>{closed ? 'Today is closed' : unsettled.length ? `${unsettled.length} van${unsettled.length > 1 ? 's' : ''} not settled` : 'Ready to close'}</b>
              <div className="xs dim">{closed ? 'Entries are locked' : unsettled.map((v) => v.name).join(' · ') || 'All vans settled'}</div>
            </div>
            <button type="button" className="round-yellow" aria-label="Review and close day" onClick={() => setDc(true)}><Icon name="chev" size={16} /></button>
          </div>
        </div>
        <div className="me">
          <span className="avatar avatar-dim">{initials(db.settings.currentUser)}</span>
          <div><b>{db.settings.currentUser}</b><div className="xs dim">Partner · Admin</div></div>
        </div>
      </nav>
      <main className="panel">
        {db.demo && !isApp && <div className="demo-bar"><Chip kind="lime">Sample data</Chip><span className="small demo-text">The numbers are made up so you can try every screen. Clear them in <Link to="/settings#data" className="u">Settings</Link> when you're ready to use real data.</span></div>}
        <Outlet context={{ openMenu: () => setMenu(true) }} />
      </main>
      {mobile && !isDriver && <MobileTabbar mobile fixed />}
      <DayClose open={dc} onClose={() => setDc(false)} />
      {toast && <div className={'toast ' + (toast.kind || 'ok')} role="status" key={toast.id}><Icon name={toast.kind === 'bad' ? 'alert' : 'check'} size={16} /> {toast.msg}</div>}
    </div>
  );
}

export { productName };
