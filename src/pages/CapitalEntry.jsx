import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageHead } from '../components/Layout.jsx';
import { Card, Field, Group, Pills, Seg, Btn, KV, Table } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { useStore, partnerBalance, profitLoss } from '../store.jsx';
import { inr, uid, fmtDate, sum } from '../utils.js';
import { PAY_MODES } from './common.js';

const KINDS = ['Capital in', 'Drawing', 'Loan to business', 'Profit share'];

export default function CapitalEntry() {
  const { db, today, mutate } = useStore();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const [tab, setTab] = useState(sp.get('tab') === 'equity' ? 'Equity %' : 'Entry');
  const [f, setF] = useState({ partnerId: sp.get('partner') || db.partners[0]?.id, kind: sp.get('kind') || 'Capital in', amount: '', date: today, mode: 'Bank', note: '' });
  const [eq, setEq] = useState(Object.fromEntries(db.partners.map((p) => [p.id, { equity: p.equity ?? '', profitShare: p.profitShare ?? '' }])));
  const [split, setSplit] = useState('Month');
  useEffect(() => {
    setTab(sp.get('tab') === 'equity' ? 'Equity %' : sp.get('tab') === 'profit' ? 'Share profit' : 'Entry');
    setF((o) => ({ ...o, partnerId: sp.get('partner') || o.partnerId, kind: sp.get('kind') || o.kind }));
  }, [sp]);
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));
  const p = db.partners.find((x) => x.id === f.partnerId);
  const amt = Number(f.amount) || 0;
  const bal = partnerBalance(db, f.partnerId);
  const after = f.kind === 'Drawing' ? bal - amt : f.kind === 'Loan to business' ? bal : bal + amt;
  const eqTotal = Math.round(sum(Object.values(eq), (x) => Number(x.equity) || 0) * 100) / 100;
  const eqOk = eqTotal === 0 || Math.abs(eqTotal - 100) < 0.05;
  const psTotal = Math.round(sum(Object.values(eq), (x) => Number(x.profitShare === '' ? x.equity : x.profitShare) || 0) * 100) / 100;
  const pl = profitLoss(db, split, today);
  const shares = db.partners.map((x) => ({ x, pct: Number(x.profitShare ?? x.equity) || 0 }));
  const sharesReady = shares.every((s) => s.pct > 0) && Math.abs(sum(shares, (s) => s.pct) - 100) < 0.05;

  const saveEntry = () => {
    mutate((d) => { d.partnerEntries.push({ id: uid(), createdAt: Date.now(), ...f, amount: amt }); }, `${f.kind} · ${inr(amt)} for ${p.name} saved`);
    nav('/partners');
  };
  const saveEquity = () => {
    mutate((d) => {
      d.partners.forEach((x) => {
        const v = eq[x.id];
        x.equity = v.equity === '' ? null : Number(v.equity);
        x.profitShare = v.profitShare === '' ? null : Number(v.profitShare);
      });
      d.equityHistory = [...(d.equityHistory || []), { date: today, values: eq }];
    }, 'Equity and profit share saved');
    nav('/partners');
  };
  const splitProfit = () => {
    mutate((d) => { shares.forEach((s) => d.partnerEntries.push({ id: uid(), createdAt: Date.now(), partnerId: s.x.id, kind: 'Profit share', amount: Math.round((pl.net * s.pct) / 100), date: today, mode: 'Bank', note: `Profit share · ${split.toLowerCase()} to ${fmtDate(today)}` })); }, 'Profit shared to partner accounts');
    nav('/partners');
  };

  return (
    <>
      <PageHead back="/partners" title="Partner capital entry" sub="Capital in, drawings, loans, profit share and equity %" />
      <Seg options={['Entry', 'Equity %', 'Share profit']} value={tab} onChange={setTab} label="Section" />
      <div className="yellow row gap10" role="note" style={{ flexDirection: 'row', alignItems: 'center', padding: '14px 18px' }}>
        <span className="avatar avatar-dark" style={{ width: 32, height: 32 }}><Icon name="alert" size={15} /></span>
        <span className="small b5">Enter only figures the partners have agreed.</span>
      </div>

      {tab === 'Entry' && (
        <div className="main-side">
          <Card title="Entry">
            <Group label="Partner"><Pills options={db.partners.map((x) => ({ value: x.id, label: x.name }))} value={f.partnerId} onChange={set('partnerId')} /></Group>
            <Group label="Type"><Pills options={KINDS} value={f.kind} onChange={set('kind')} /></Group>
            <div className="fgrid">
              <Field label="Amount (₹)"><input type="number" value={f.amount} placeholder="0" onChange={(e) => set('amount')(e.target.value)} /></Field>
              <Field label="Date"><input type="date" value={f.date} onChange={(e) => set('date')(e.target.value)} /></Field>
            </div>
            <Group label="Mode"><Seg options={PAY_MODES} value={f.mode} onChange={set('mode')} label="Mode" /></Group>
            <Field label="Purpose / note"><input value={f.note} placeholder="Machinery, vehicle, working capital…" onChange={(e) => set('note')(e.target.value)} /></Field>
          </Card>
          <div className="stack">
            <Card title="Summary">
              <KV k="Partner" v={p?.name} />
              <KV k="Type" v={f.kind} />
              <KV k="Mode" v={f.mode} />
              <KV k="Capital balance now" v={inr(bal)} />
              <KV k="Balance after" v={inr(after)} />
              {f.kind === 'Loan to business' && <p className="xs muted m0">Loans are kept separate from capital.</p>}
            </Card>
            <Card><div className="row gap8"><Btn kind="light" className="grow" onClick={() => nav('/partners')}>Cancel</Btn><Btn className="grow" disabled={!amt || !f.partnerId} onClick={saveEntry}>Save entry</Btn></div></Card>
          </div>
        </div>
      )}

      {tab === 'Equity %' && (
        <div className="main-side">
          <Card title="Equity & profit share" sub="Changes are saved with today's date so past figures stay correct">
            <Table head={['Partner', 'Equity %', 'Profit share % (blank = same as equity)']}
              rows={db.partners.map((x) => [x.name,
                <input className="input" type="number" min="0" max="100" aria-label={`${x.name} equity`} value={eq[x.id].equity} placeholder="TBC" onChange={(e) => setEq({ ...eq, [x.id]: { ...eq[x.id], equity: e.target.value } })} />,
                <input className="input" type="number" min="0" max="100" aria-label={`${x.name} profit share`} value={eq[x.id].profitShare} placeholder="Same" onChange={(e) => setEq({ ...eq, [x.id]: { ...eq[x.id], profitShare: e.target.value } })} />])}
              foot={['Total', eqTotal + '%', psTotal + '%']} />
            {!eqOk && <div className="note warn">Equity must total 100%. Now {eqTotal}%.</div>}
            <div className="row gap8"><Btn kind="light" onClick={() => { const n = db.partners.length; const each = Math.floor(10000 / n) / 100; setEq(Object.fromEntries(db.partners.map((x, i) => [x.id, { equity: String(i === n - 1 ? Number((100 - each * (n - 1)).toFixed(2)) : each), profitShare: '' }]))); }}>Equal split</Btn><Btn className="grow" disabled={!eqOk} onClick={saveEquity}>Save</Btn></div>
          </Card>
          <Card title="History">
            {(db.equityHistory || []).length === 0 && <p className="muted small m0">No changes saved yet.</p>}
            {[...(db.equityHistory || [])].reverse().map((h, i) => <KV key={i} k={fmtDate(h.date, { day: 'numeric', month: 'short', year: 'numeric' })} v={db.partners.map((x) => `${x.name} ${h.values[x.id]?.equity || 'TBC'}%`).join(' · ')} strong={false} />)}
          </Card>
        </div>
      )}

      {tab === 'Share profit' && (
        <div className="main-side">
          <Card title="Share net profit" sub="Splits the period's net profit by profit share %" right={<Seg options={['Month', 'Year']} value={split} onChange={setSplit} label="Period" />}>
            <KV k="Sales" v={inr(pl.sales)} />
            <KV k="Material cost" v={'− ' + inr(pl.material)} />
            <KV k="Expenses" v={'− ' + inr(pl.expenses)} />
            <KV k="Salaries" v={'− ' + inr(pl.wages)} />
            <KV k="Net profit" v={inr(pl.net)} />
            {!sharesReady && <div className="note warn">Set the profit share % for every partner (total 100%) first.</div>}
            {sharesReady && <Table head={['Partner', 'Share %', 'Amount']} right={[1, 2]} rows={shares.map((s) => [s.x.name, s.pct + '%', inr((pl.net * s.pct) / 100)])} />}
            <Btn disabled={!sharesReady || pl.net <= 0} onClick={splitProfit}>Post profit share</Btn>
          </Card>
        </div>
      )}
    </>
  );
}
