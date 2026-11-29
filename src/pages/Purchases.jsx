import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHead } from '../components/Layout.jsx';
import { Card, Kpi, Kpis, Chip, Seg, Table, Btn, KV, Modal, Field, Confirm } from '../components/ui.jsx';
import { useStore, supplierBalance, materialStock, periodFilter } from '../store.jsx';
import { inr, num, fmtDate, sum, uid, downloadCSV } from '../utils.js';
import { PaymentModal } from './Ledger.jsx';

export default function Purchases() {
  const { db, today, mutate } = useStore();
  const [filter, setFilter] = useState('All');
  const [view, setView] = useState(null);
  const [supModal, setSupModal] = useState(null);
  const [pay, setPay] = useState(null);
  const [del, setDel] = useState(null);
  const month = (d) => periodFilter('Month', d, today);
  const bills = db.purchases.filter((p) => filter === 'All' || (filter === 'Credit' ? p.payStatus === 'credit' : p.payStatus === 'paid')).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt));
  const monthBills = db.purchases.filter((p) => month(p.date));
  const due = sum(db.suppliers, (s) => Math.max(0, supplierBalance(db, s.id)));
  const low = db.materials.filter((m) => materialStock(db, m.id) <= m.reorder);
  const supName = (id) => db.suppliers.find((s) => s.id === id)?.name || '–';
  const matName = (id) => db.materials.find((m) => m.id === id)?.name || '–';

  return (
    <>
      <PageHead title="Purchases" sub="Raw material bills and supplier dues" cta="Purchase entry" ctaTo="/purchases/new" />
      <Kpis>
        <Kpi label="Purchases this month" value={inr(sum(monthBills, (p) => p.total))} note={`${monthBills.length} bills`} icon="cart" />
        <Kpi label="Supplier dues" value={inr(due)} note={`${db.suppliers.filter((s) => supplierBalance(db, s.id) > 0).length} suppliers`} icon="wallet" />
        <Kpi label="Paid this month" value={inr(sum(db.payments.filter((p) => p.partyType === 'supplier' && month(p.date)), (p) => p.amount) + sum(monthBills.filter((p) => p.payStatus === 'paid'), (p) => p.total))} note="cash + bank" icon="wallet" />
        <Kpi label="Low stock items" value={low.length} note="order soon" icon="alert" hi />
      </Kpis>
      <div className="main-side">
        <Card title="Purchase bills" sub="Every bill adds raw material to stock" right={<><Seg options={['All', 'Credit', 'Paid']} value={filter} onChange={setFilter} label="Filter" /><Btn kind="light" small icon="download" onClick={() => downloadCSV('purchases', [['No', 'Date', 'Supplier', 'Supplier bill', 'Items', 'Amount', 'Status'], ...bills.map((b) => [b.no, b.date, supName(b.supplierId), b.billNo, b.items.map((i) => `${matName(i.matId)} ${i.qty}`).join('; '), b.total, b.payStatus])])}>Excel</Btn></>}>
          <Table head={['Bill no.', 'Date', 'Supplier', 'Items', 'Amount', 'Status']} right={[4]} empty="No purchases yet." onRow={(i) => setView(bills[i])}
            rows={bills.slice(0, 60).map((b) => [b.no, fmtDate(b.date), supName(b.supplierId), b.items.map((i) => `${matName(i.matId)} × ${num(i.qty)}`).join(', '), inr(b.total), <Chip kind={b.payStatus === 'paid' ? 'ok' : 'warn'}>{b.payStatus === 'paid' ? 'Paid' : 'Credit'}</Chip>])} />
        </Card>
        <div className="stack">
          <Card title="Suppliers" right={<Btn kind="light" small icon="plus" onClick={() => setSupModal({ name: '', phone: '', opening: '' })}>Supplier</Btn>}>
            {db.suppliers.map((s) => (
              <div className="list-row" key={s.id}>
                <Link to={`/ledger?party=supplier:${s.id}`} className="grow"><b className="small">{s.name}</b><div className="xs muted">{supplierBalance(db, s.id) > 0 ? inr(supplierBalance(db, s.id)) + ' due' : 'Nothing due'}</div></Link>
                {supplierBalance(db, s.id) > 0 && <Btn kind="light" small onClick={() => setPay(`supplier:${s.id}`)}>Pay</Btn>}
                <Btn kind="light" small icon="edit" aria-label="Edit supplier" onClick={() => setSupModal(s)} />
              </div>
            ))}
          </Card>
          <Card title="Reorder soon">
            {low.length === 0 && <p className="muted small m0">Nothing below reorder level.</p>}
            {low.map((m) => <KV key={m.id} k={m.name} v={<span className="red">{num(materialStock(db, m.id), 1)} {m.unit} left</span>} />)}
            <Btn to="/purchases/new">New purchase</Btn>
          </Card>
        </div>
      </div>

      <Modal open={!!view} onClose={() => setView(null)} title={view ? `Purchase ${view.no}` : ''} footer={view && !db.dayCloses.includes(view.date) && <Btn kind="light" icon="trash" onClick={() => { setDel(view); setView(null); }}>Delete</Btn>}>
        {view && <>
          <KV k="Supplier" v={supName(view.supplierId)} />
          <KV k="Date" v={fmtDate(view.date, { day: 'numeric', month: 'short', year: 'numeric' })} />
          <KV k="Supplier bill no." v={view.billNo || '–'} />
          <Table head={['Material', 'Qty', 'Rate', 'Amount']} right={[1, 2, 3]} rows={view.items.map((i) => [matName(i.matId), num(i.qty), inr(i.rate, 2), inr(i.qty * i.rate)])} foot={['Total', '', '', inr(view.total)]} />
          <KV k="Payment" v={view.payStatus === 'paid' ? `Paid · ${view.mode}` : 'On credit'} />
          {view.photo && <img src={view.photo} alt="Bill" style={{ width: '100%', borderRadius: 14 }} />}
        </>}
      </Modal>
      <Modal open={!!supModal} onClose={() => setSupModal(null)} title={supModal?.id ? 'Edit supplier' : 'Add supplier'}
        footer={<><Btn kind="light" onClick={() => setSupModal(null)}>Cancel</Btn><Btn disabled={!supModal?.name?.trim()} onClick={() => {
          mutate((d) => { const rec = { ...supModal, name: supModal.name.trim(), opening: Number(supModal.opening) || 0 }; if (rec.id) Object.assign(d.suppliers.find((s) => s.id === rec.id), rec); else d.suppliers.push({ ...rec, id: 's-' + uid() }); }, 'Supplier saved');
          setSupModal(null);
        }}>Save</Btn></>}>
        {supModal && <>
          <Field label="Name"><input value={supModal.name} onChange={(e) => setSupModal({ ...supModal, name: e.target.value })} /></Field>
          <Field label="Phone"><input type="tel" value={supModal.phone} onChange={(e) => setSupModal({ ...supModal, phone: e.target.value })} /></Field>
          <Field label="Opening balance we owe (₹)"><input type="number" value={supModal.opening} onChange={(e) => setSupModal({ ...supModal, opening: e.target.value })} /></Field>
        </>}
      </Modal>
      <PaymentModal open={!!pay} party={pay} onClose={() => setPay(null)} />
      <Confirm open={!!del} danger yes="Delete" title="Delete this purchase?" text="The materials come out of stock and the amount is removed from the supplier account." onNo={() => setDel(null)}
        onYes={() => { mutate((d) => { d.purchases = d.purchases.filter((x) => x.id !== del.id); }, 'Purchase deleted'); setDel(null); }} />
    </>
  );
}
