import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHead } from '../components/Layout.jsx';
import { Card, Kpi, Kpis, Chip, Seg, Table, Btn, KV, Field, Group, Modal, Yellow, Confirm } from '../components/ui.jsx';
import { useStore, vehicleBalance, shopBalance, supplierBalance, vehicleLedger, supplierLedger, createPayment, dayStats, shopName } from '../store.jsx';
import { inr, fmtDate, sum, whatsapp, downloadCSV, addDays } from '../utils.js';
import { PAY_MODES } from './common.js';

export function cashInHand(db) {
  const cash = (m) => m === 'Cash';
  const ins = sum(db.payments.filter((p) => p.partyType !== 'supplier' && cash(p.mode)), (p) => p.amount)
    + sum(db.shopBills.filter((b) => b.mode === 'Cash'), (b) => b.total)
    + sum(db.partnerEntries.filter((e) => (e.kind === 'Capital in' || e.kind === 'Loan to business') && cash(e.mode)), (e) => e.amount)
    + (Number(db.settings.openingCash) || 0);
  const outs = sum(db.expenses.filter((e) => cash(e.mode)), (e) => e.amount)
    + sum(db.payments.filter((p) => p.partyType === 'supplier' && cash(p.mode)), (p) => p.amount)
    + sum(db.purchases.filter((p) => p.payStatus === 'paid' && cash(p.mode)), (p) => p.total)
    + sum(db.partnerEntries.filter((e) => e.kind === 'Drawing' && cash(e.mode)), (e) => e.amount)
    + sum(db.salaryRuns.filter((s) => cash(s.mode)), (s) => s.net);
  return ins - outs;
}

export default function Ledger() {
  const { db, today, mutate } = useStore();
  const [sp, setSp] = useSearchParams();
  const [filter, setFilter] = useState('All');
  const [group, setGroup] = useState('Vans');
  const [payOpen, setPayOpen] = useState(false);
  const [del, setDel] = useState(null);

  const accounts = useMemo(() => ({
    Vans: db.vehicles.filter((v) => v.active || vehicleBalance(db, v.id) !== 0).map((v) => ({ key: `vehicle:${v.id}`, name: v.type === 'company' ? `${v.name} shops` : v.name, sub: v.type === 'company' ? `${db.shops.filter((s) => s.vehicleId === v.id).length} shops` : v.payMode === 'cash' ? 'Cash daily' : 'Credit', bal: vehicleBalance(db, v.id), phone: v.phone, limit: v.creditLimit })),
    Shops: db.shops.map((s) => ({ key: `shop:${s.id}`, name: s.name, sub: db.vehicles.find((v) => v.id === s.vehicleId)?.name, bal: shopBalance(db, s.id), phone: s.phone })),
    Suppliers: db.suppliers.map((s) => ({ key: `supplier:${s.id}`, name: s.name, sub: 'Supplier', bal: supplierBalance(db, s.id), phone: s.phone })),
  }), [db]);

  const party = sp.get('party') || accounts.Vans[0]?.key;
  const [ptype, pid] = (party || ':').split(':');
  useEffect(() => { setGroup(ptype === 'shop' ? 'Shops' : ptype === 'supplier' ? 'Suppliers' : 'Vans'); }, [ptype]);
  useEffect(() => { if (sp.get('pay') === '1') setPayOpen(true); }, [sp]);
  const acc = [...accounts.Vans, ...accounts.Shops, ...accounts.Suppliers].find((a) => a.key === party);
  const v = ptype === 'vehicle' ? db.vehicles.find((x) => x.id === pid) : null;

  let rows = [];
  if (ptype === 'vehicle') rows = vehicleLedger(db, pid);
  else if (ptype === 'supplier') rows = supplierLedger(db, pid);
  else if (ptype === 'shop') {
    const sh = db.shops.find((s) => s.id === pid);
    const r = [];
    db.shopBills.filter((b) => b.shopId === pid).forEach((b) => r.push({ date: b.date, text: `Bill ${b.no} · ${b.mode}`, debit: b.mode === 'Credit' ? b.total : 0, credit: 0, t: b.createdAt }));
    db.payments.filter((p) => p.partyType === 'shop' && p.partyId === pid).forEach((p) => r.push({ date: p.date, text: `Payment · ${p.mode}`, debit: 0, credit: p.amount, t: p.createdAt, pay: p }));
    r.sort((a, b) => (a.date === b.date ? a.t - b.t : a.date < b.date ? -1 : 1));
    let bal = sh?.opening || 0;
    rows = [{ date: '', text: 'Opening balance', debit: 0, credit: 0, balance: bal }, ...r.map((x) => { bal += x.debit - x.credit; return { ...x, balance: bal }; })];
  }
  const payments = db.payments.filter((p) => `${p.partyType}:${p.partyId}` === party || (ptype === 'vehicle' && v?.type === 'company' && p.partyType === 'shop' && db.shops.find((s) => s.id === p.partyId)?.vehicleId === pid));

  const list = accounts[group].filter((a) => filter === 'All' || a.bal > 0);
  const totalOut = sum(db.vehicles, (x) => Math.max(0, vehicleBalance(db, x.id)));
  const supDue = sum(db.suppliers, (s) => Math.max(0, supplierBalance(db, s.id)));
  const t = dayStats(db, today);
  const oldestUnpaid = (() => {
    if (!acc || acc.bal <= 0) return null;
    let remaining = acc.bal;
    const debits = rows.filter((r) => r.debit > 0).reverse();
    for (const d of debits) { remaining -= d.debit; if (remaining <= 0) return d.date; }
    return debits[debits.length - 1]?.date || null;
  })();
  const days = oldestUnpaid ? Math.round((new Date(today) - new Date(oldestUnpaid)) / 86400000) : 0;

  const shareText = acc ? `${db.settings.businessName} · Statement\n${acc.name}\n` + rows.slice(-8).map((r) => `${r.date ? fmtDate(r.date) : ''} ${r.text} ${r.debit ? '+' + inr(r.debit) : ''}${r.credit ? '−' + inr(r.credit) : ''}`).join('\n') + `\nBalance due: ${inr(acc.bal)}` : '';

  return (
    <>
      <PageHead title="Payments & ledgers" sub="Distributors, company van shops and suppliers" cta="Record payment" onCta={() => setPayOpen(true)} />
      <Kpis>
        <Kpi label="Owed to us" value={inr(totalOut)} note={`${db.vehicles.filter((x) => vehicleBalance(db, x.id) > 0).length} accounts`} icon="wallet" />
        <Kpi label="Collected today" value={inr(t.collected)} note="cash + UPI" icon="wallet" />
        <Kpi label="Cash in hand" value={inr(cashInHand(db))} note="cash in − cash out" icon="wallet" />
        <Kpi label="Supplier dues" value={inr(supDue)} note={`${db.suppliers.filter((s) => supplierBalance(db, s.id) > 0).length} suppliers`} icon="cart" hi />
      </Kpis>
      <div className="main-side" style={{ gridTemplateColumns: 'minmax(260px, 1fr) minmax(0, 2.2fr)' }}>
        <Card title="Accounts" right={<Seg options={['All', 'Due']} value={filter} onChange={setFilter} label="Filter" />}>
          <Seg options={['Vans', 'Shops', 'Suppliers']} value={group} onChange={setGroup} label="Group" />
          <div className="col gap4">
            {list.length === 0 && <p className="muted small">No accounts with a balance.</p>}
            {list.map((a) => (
              <button type="button" key={a.key} className={'tab' + (a.key === party ? ' on' : '')} style={{ borderRadius: 14, justifyContent: 'space-between', width: '100%' }} onClick={() => setSp({ party: a.key })}>
                <span className="col" style={{ alignItems: 'flex-start' }}><b className="small">{a.name}</b><span className="xs" style={{ opacity: 0.7 }}>{a.sub}</span></span>
                <b className="small">{inr(a.bal)}</b>
              </button>
            ))}
          </div>
        </Card>
        <div className="stack">
          {acc ? <>
            <Card title={`${acc.name} · statement`} sub={ptype === 'supplier' ? 'What we owe this supplier' : v?.type === 'company' ? 'Credit given to this van\'s shops' : v?.payMode === 'credit' ? `Credit account${v.creditLimit ? ' · limit ' + inr(v.creditLimit) : ''}` : 'Cash account'}
              right={<>{acc.limit > 0 && acc.bal > acc.limit && <Chip kind="bad">Over limit</Chip>}<Btn kind="light" small icon="download" onClick={() => downloadCSV(`statement-${acc.name}`, [['Date', 'Entry', 'Debit', 'Credit', 'Balance'], ...rows.map((r) => [r.date, r.text, r.debit, r.credit, r.balance])])}>Excel</Btn></>}>
              <Table head={['Date', 'Entry', ptype === 'supplier' ? 'Bill' : 'Bill (debit)', 'Paid (credit)', 'Balance']} right={[2, 3, 4]}
                rows={rows.slice(-40).map((r) => [r.date ? fmtDate(r.date) : '', r.text, r.debit ? inr(r.debit) : '–', r.credit ? inr(r.credit) : '–', inr(r.balance)])} />
              {rows.length > 40 && <p className="xs muted m0">Showing the last 40 entries. Export to Excel for the full statement.</p>}
            </Card>
            <div className="grid2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
              <Card>
                <Yellow label={ptype === 'supplier' ? 'We owe' : 'Balance due'} value={inr(acc.bal)} foot={oldestUnpaid ? `oldest unpaid · ${days} day${days === 1 ? '' : 's'}` : 'nothing pending'} />
                {acc.limit > 0 && <KV k="Credit limit" v={inr(acc.limit)} />}
                <Btn kind="light" icon="share" onClick={() => whatsapp(shareText, acc.phone)}>Send statement on WhatsApp</Btn>
                <Btn onClick={() => setPayOpen(true)}>{ptype === 'supplier' ? 'Pay supplier' : 'Record payment'}</Btn>
              </Card>
              <Card title="Recent payments">
                {payments.length === 0 && <p className="muted small m0">No payments yet.</p>}
                {[...payments].reverse().slice(0, 6).map((p) => (
                  <div className="list-row" key={p.id}>
                    <span className="grow small">{fmtDate(p.date)} · {p.mode}{p.partyType === 'shop' && ptype === 'vehicle' ? ' · ' + shopName(db, p.partyId) : ''}</span>
                    <b className="small">{inr(p.amount)}</b>
                    {!db.dayCloses.includes(p.date) && <Btn kind="light" small icon="trash" aria-label="Delete payment" onClick={() => setDel(p)} />}
                  </div>
                ))}
              </Card>
            </div>
          </> : <Card><p className="muted m0">Pick an account.</p></Card>}
        </div>
      </div>
      <PaymentModal open={payOpen} onClose={() => { setPayOpen(false); if (sp.get('pay')) setSp({ party }); }} party={party} />
      <Confirm open={!!del} danger yes="Delete" title="Delete this payment?" text={del ? `${inr(del.amount)} on ${fmtDate(del.date)} will be removed from the account.` : ''} onNo={() => setDel(null)}
        onYes={() => { mutate((d) => { d.payments = d.payments.filter((x) => x.id !== del.id); }, 'Payment deleted'); setDel(null); }} />
    </>
  );
}

export function PaymentModal({ open, onClose, party }) {
  const { db, today, mutate } = useStore();
  const [ptype, pid] = (party || ':').split(':');
  const v = ptype === 'vehicle' ? db.vehicles.find((x) => x.id === pid) : null;
  const shops = v?.type === 'company' ? db.shops.filter((s) => s.vehicleId === v.id) : [];
  const [f, setF] = useState({ amount: '', mode: 'Cash', date: today, note: '', shopId: '' });
  useEffect(() => { if (open) setF({ amount: '', mode: 'Cash', date: today, note: '', shopId: shops[0]?.id || '' }); }, [open, party]); // eslint-disable-line react-hooks/exhaustive-deps
  const realType = v?.type === 'company' ? 'shop' : ptype;
  const realId = v?.type === 'company' ? f.shopId : pid;
  const bal = realType === 'vehicle' ? vehicleBalance(db, realId) : realType === 'shop' ? shopBalance(db, realId) : supplierBalance(db, realId);
  const name = realType === 'vehicle' ? v?.name : realType === 'shop' ? shopName(db, realId) : db.suppliers.find((s) => s.id === realId)?.name;
  const amt = Number(f.amount) || 0;
  const save = () => {
    mutate((d) => createPayment(d, { date: f.date, partyType: realType, partyId: realId, amount: amt, mode: f.mode, note: f.note }), `${inr(amt)} ${realType === 'supplier' ? 'paid to' : 'received from'} ${name}`);
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title={realType === 'supplier' ? 'Pay supplier' : 'Record payment received'}
      footer={<><Btn kind="light" onClick={onClose}>Cancel</Btn><Btn disabled={!amt || !realId} onClick={save}>Save payment</Btn></>}>
      {shops.length > 0 && <Field label="Shop"><select value={f.shopId} onChange={(e) => setF({ ...f, shopId: e.target.value })}>{shops.map((s) => <option key={s.id} value={s.id}>{s.name} · owes {inr(shopBalance(db, s.id))}</option>)}</select></Field>}
      <KV k={name || 'Account'} v={`${realType === 'supplier' ? 'We owe' : 'Owes'} ${inr(bal)}`} />
      <div className="fgrid">
        <Field label="Amount (₹)"><input type="number" inputMode="decimal" value={f.amount} placeholder="0" onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
        <Field label="Date"><input type="date" value={f.date} max={today} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
      </div>
      <div className="row gap8 wrap">
        {bal > 0 && <Btn kind="light" small onClick={() => setF({ ...f, amount: String(Math.round(bal)) })}>Full {inr(bal)}</Btn>}
        {[1000, 5000, 10000].map((n) => <Btn key={n} kind="light" small onClick={() => setF({ ...f, amount: String(n) })}>{inr(n)}</Btn>)}
      </div>
      <Group label="Mode"><Seg options={PAY_MODES} value={f.mode} onChange={(m) => setF({ ...f, mode: m })} label="Mode" /></Group>
      <Field label="Note"><input value={f.note} placeholder="Ref no. / remark" onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
      {amt > 0 && <KV k="Balance after" v={inr(bal - amt)} />}
    </Modal>
  );
}
