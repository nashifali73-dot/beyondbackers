import { useState } from 'react';
import { PageHead } from '../components/Layout.jsx';
import { Card, Chip, Seg, Table, Btn, KV, Avatar, Confirm } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { useStore, periodFilter } from '../store.jsx';
import { inr, fmtDate, sum, initials } from '../utils.js';

const CHECKS = ['Capital amount for each partner', 'Investment dates', 'Equity % for each partner', 'Profit share same as equity?', 'Salary for working partners', 'Interest on capital', 'Partnership deed signed / registered'];
const effect = (e) => (e.kind === 'Drawing' ? -e.amount : e.kind === 'Loan to business' ? 0 : e.amount);

export default function Partners() {
  const { db, today, mutate } = useStore();
  const [period, setPeriod] = useState('Year');
  const [del, setDel] = useState(null);
  const confirmed = db.partners.every((p) => p.equity !== null && p.equity !== '' && p.equity !== undefined);
  const checks = db.settings.partnerChecklist || {};
  const inP = (d) => periodFilter(period, d, today);
  const start = period === 'Year' ? today.slice(0, 4) + '-01-01' : today.slice(0, 8) + '01';
  const entries = [...db.partnerEntries].sort((a, b) => (a.date < b.date ? 1 : -1));
  const tbc = (v, f = (x) => x) => (v === null || v === undefined || v === '' ? <Chip kind="warn">TBC</Chip> : f(v));

  const stmt = db.partners.map((p) => {
    const mine = db.partnerEntries.filter((e) => e.partnerId === p.id);
    const opening = sum(mine.filter((e) => e.date < start), effect);
    const cur = mine.filter((e) => inP(e.date));
    const added = sum(cur.filter((e) => e.kind === 'Capital in'), (e) => e.amount);
    const profit = sum(cur.filter((e) => e.kind === 'Profit share'), (e) => e.amount);
    const draw = sum(cur.filter((e) => e.kind === 'Drawing'), (e) => e.amount);
    return { p, opening, added, profit, draw, closing: opening + added + profit - draw };
  });

  return (
    <>
      <PageHead title="Partners, capital & equity" sub={db.partners.map((p) => p.name).join(' · ')} cta="Add capital" ctaTo="/partners/entry" />
      {!confirmed && (
        <div className="yellow row gap10 wrap" role="note" style={{ flexDirection: 'row', alignItems: 'center' }}>
          <span className="avatar avatar-dark" style={{ width: 34, height: 34 }}><Icon name="alert" size={16} /></span>
          <div className="grow" style={{ minWidth: 220 }}><b>Capital, equity and dates are not confirmed yet</b><div className="small">Figures show TBC until the partners agree. Enter them here once final.</div></div>
          <Btn to="/partners/entry?tab=equity">Enter confirmed figures</Btn>
        </div>
      )}
      <div className="grid3">
        {db.partners.map((p) => {
          const mine = db.partnerEntries.filter((e) => e.partnerId === p.id);
          const capital = sum(mine.filter((e) => e.kind === 'Capital in'), (e) => e.amount);
          const first = mine.filter((e) => e.kind === 'Capital in').map((e) => e.date).sort()[0];
          const loans = sum(mine.filter((e) => e.kind === 'Loan to business'), (e) => e.amount);
          return (
            <Card key={p.id}>
              <div className="row gap10"><Avatar text={initials(p.name)} kind="dark" size={46} /><div className="grow"><h2>{p.name}</h2><span className="small muted">Partner</span></div>{p.equity == null && <Chip kind="warn">TBC</Chip>}</div>
              <KV k="Capital invested" v={capital ? inr(capital) : <Chip kind="warn">TBC</Chip>} />
              <KV k="Equity %" v={tbc(p.equity, (v) => v + '%')} />
              <KV k="Profit share %" v={tbc(p.profitShare ?? p.equity, (v) => v + '%')} />
              <KV k="Date of investment" v={first ? fmtDate(first, { day: 'numeric', month: 'short', year: 'numeric' }) : <Chip kind="warn">TBC</Chip>} />
              <KV k="Drawings this year" v={inr(sum(mine.filter((e) => e.kind === 'Drawing' && periodFilter('Year', e.date, today)), (e) => e.amount))} />
              {loans > 0 && <KV k="Loan to business" v={inr(loans)} />}
              <div className="row between" style={{ background: 'var(--soft)', borderRadius: 14, padding: 12 }}><span className="small">Capital balance</span><b>{mine.length ? inr(sum(mine, effect)) : 'TBC'}</b></div>
              <Btn kind="light" small to={`/partners/entry?partner=${p.id}`}>New entry for {p.name}</Btn>
            </Card>
          );
        })}
      </div>
      <div className="main-side">
        <div className="stack">
          <Card title="Capital statement" sub="Opening + capital added + profit share − drawings = closing" right={<Seg options={['Month', 'Year']} value={period} onChange={setPeriod} label="Period" />}>
            <Table head={['Partner', 'Opening', 'Capital added', 'Profit share', 'Drawings', 'Closing']} right={[1, 2, 3, 4, 5]}
              rows={stmt.map((s) => [s.p.name, inr(s.opening), inr(s.added), inr(s.profit), inr(s.draw), inr(s.closing)])}
              foot={['Total', inr(sum(stmt, (s) => s.opening)), inr(sum(stmt, (s) => s.added)), inr(sum(stmt, (s) => s.profit)), inr(sum(stmt, (s) => s.draw)), inr(sum(stmt, (s) => s.closing))]} />
          </Card>
          <Card title="Partner entries">
            <Table head={['Date', 'Partner', 'Type', 'Amount', 'Mode', 'Note', '']} right={[3]} empty="No partner entries yet. Add capital once the figures are confirmed."
              rows={entries.map((e) => [fmtDate(e.date), db.partners.find((p) => p.id === e.partnerId)?.name, e.kind, inr(e.amount), e.mode, e.note || '–', <Btn kind="light" small icon="trash" aria-label="Delete entry" onClick={() => setDel(e)} />])} />
          </Card>
        </div>
        <div className="stack">
          <Card title="Partner entries">
            {[['Add capital', 'Capital in'], ['Record drawing', 'Drawing'], ['Partner loan', 'Loan to business'], ['Share profit for period', 'Profit share']].map(([t, k]) => (
              <Btn key={k} kind="light" to={`/partners/entry?kind=${encodeURIComponent(k)}`} className="full" style={{ justifyContent: 'space-between' }}>{t} <Icon name="chev" size={15} /></Btn>
            ))}
            <Btn kind="light" to="/partners/entry?tab=equity" className="full">Set equity &amp; profit share %</Btn>
          </Card>
          <Card title="To confirm with partners" right={<Chip>{Object.values(checks).filter(Boolean).length} / {CHECKS.length}</Chip>}>
            {CHECKS.map((c) => (
              <label key={c} className="row gap10 small" style={{ cursor: 'pointer' }}>
                <input type="checkbox" style={{ width: 18, height: 18 }} checked={!!checks[c]} onChange={(e) => mutate((d) => { d.settings.partnerChecklist = { ...(d.settings.partnerChecklist || {}), [c]: e.target.checked }; })} /> {c}
              </label>
            ))}
          </Card>
        </div>
      </div>
      <Confirm open={!!del} danger yes="Delete" title="Delete partner entry?" text={del ? `${del.kind} · ${inr(del.amount)} on ${fmtDate(del.date)}` : ''} onNo={() => setDel(null)}
        onYes={() => { mutate((d) => { d.partnerEntries = d.partnerEntries.filter((x) => x.id !== del.id); }, 'Entry deleted'); setDel(null); }} />
    </>
  );
}
