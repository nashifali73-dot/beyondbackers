import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageHead } from '../components/Layout.jsx';
import { Card, Kpi, Kpis, Chip, Seg, Table, Btn, KV, Modal, Field, Group } from '../components/ui.jsx';
import { useStore, createExpense } from '../store.jsx';
import { inr, fmtDate, sum, uid, monthKey, downloadCSV } from '../utils.js';
import { PAY_MODES } from './common.js';

const DEPTS = ['Production', 'Packing', 'Driver', 'Office'];

export function payrollFor(db, month) {
  const dates = Object.keys(db.attendance).filter((d) => monthKey(d) === month);
  return db.employees.filter((e) => e.active).map((e) => {
    const present = dates.filter((d) => db.attendance[d]?.[e.id] === 'P').length;
    const gross = e.wageType === 'Daily' ? present * (Number(e.wage) || 0) : Number(e.wage) || 0;
    const adv = sum(db.advances.filter((a) => a.empId === e.id && !a.deductedIn), (a) => a.amount);
    return { e, present, gross, adv, net: Math.max(0, gross - adv) };
  });
}

export default function Employees() {
  const { db, today, mutate } = useStore();
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const [dept, setDept] = useState('All');
  const [att, setAtt] = useState(null);
  const [adv, setAdv] = useState(null);
  const [run, setRun] = useState(null);
  useEffect(() => { if (sp.get('attendance') === '1') { openAtt(today); setSp({}); } }, [sp]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = db.employees.filter((e) => e.active && (dept === 'All' || e.dept === dept));
  const todayAtt = db.attendance[today] || {};
  const active = db.employees.filter((e) => e.active);
  const present = active.filter((e) => todayAtt[e.id] === 'P').length;
  const month = monthKey(today);
  const pr = payrollFor(db, month);
  const paidThisMonth = db.salaryRuns.filter((s) => s.month === month);
  const advOpen = sum(db.advances.filter((a) => !a.deductedIn), (a) => a.amount);

  function openAtt(date) {
    setAtt({ date, marks: { ...Object.fromEntries(db.employees.filter((e) => e.active).map((e) => [e.id, 'P'])), ...(db.attendance[date] || {}) } });
  }
  const deptCount = (d) => { const l = active.filter((e) => e.dept === d); return `${l.filter((e) => todayAtt[e.id] === 'P').length} of ${l.length}`; };

  return (
    <>
      <PageHead title="Employees" sub="Production, packing, drivers and office" cta="Add employee" ctaTo="/employees/new" />
      <Kpis>
        <Kpi label="Total staff" value={active.length} note={DEPTS.map((d) => `${active.filter((e) => e.dept === d).length} ${d.toLowerCase()}`).filter((x) => !x.startsWith('0')).join(' · ')} icon="users" />
        <Kpi label="Present today" value={db.attendance[today] ? present : '–'} note={db.attendance[today] ? `${active.length - present} absent / leave` : 'not marked yet'} icon="check" />
        <Kpi label="Wages this month" value={inr(sum(pr, (r) => r.gross))} note="earned so far" icon="wallet" />
        <Kpi label="Advances open" value={inr(advOpen)} note="to be deducted" icon="receipt" hi />
      </Kpis>
      <div className="main-side">
        <Card title="Staff" right={<><Seg options={['All', ...DEPTS]} value={dept} onChange={setDept} label="Department" /><Btn kind="light" small icon="download" onClick={() => downloadCSV('employees', [['Name', 'Department', 'Phone', 'Wage type', 'Wage', 'Joined'], ...list.map((e) => [e.name, e.dept, e.phone, e.wageType, e.wage, e.joinDate])])}>Excel</Btn></>}>
          <Table head={['Name', 'Department', 'Wage', 'Today', 'Days this month', 'Advance']} right={[2, 4, 5]} empty="No staff." onRow={(i) => nav(`/employees/${list[i].id}`)}
            rows={list.map((e) => {
              const r = pr.find((x) => x.e.id === e.id);
              const m = todayAtt[e.id];
              return [e.name, e.dept, `${inr(e.wage)}/${e.wageType === 'Daily' ? 'day' : 'month'}`,
                m === 'P' ? <Chip kind="ok">Present</Chip> : m === 'L' ? <Chip kind="warn">Leave</Chip> : m === 'A' ? <Chip kind="bad">Absent</Chip> : <Chip>Not marked</Chip>,
                r?.present ?? 0, r?.adv ? inr(r.adv) : '–'];
            })} />
          <p className="xs muted m0">Tap a row to edit the employee.</p>
        </Card>
        <div className="stack">
          <Card title={`Attendance · ${fmtDate(today)}`} right={<Chip kind="lime">{db.attendance[today] ? `${present} / ${active.length}` : 'Not marked'}</Chip>}>
            {DEPTS.filter((d) => active.some((e) => e.dept === d)).map((d) => <KV key={d} k={d} v={deptCount(d)} />)}
            <Btn kind="light" onClick={() => openAtt(today)}>Mark attendance</Btn>
          </Card>
          <Card title={`Salary · ${fmtDate(today + '', { month: 'long', year: 'numeric' })}`}>
            <KV k="Gross earned" v={inr(sum(pr, (r) => r.gross))} />
            <KV k="Advances to deduct" v={inr(sum(pr, (r) => r.adv))} />
            <KV k="Net to pay" v={inr(sum(pr, (r) => r.net))} />
            {paidThisMonth.length > 0 && <div className="note ok">Salary paid {paidThisMonth.length > 1 ? paidThisMonth.length + ' times' : ''} this month · {inr(sum(paidThisMonth, (s) => s.net))}</div>}
            <Btn kind="light" onClick={() => setAdv({ empId: active[0]?.id, amount: '', mode: 'Cash', date: today, note: '' })}>Give advance</Btn>
            <Btn onClick={() => setRun({ mode: 'Cash' })}>Prepare salary sheet</Btn>
          </Card>
        </div>
      </div>

      <Modal open={!!att} onClose={() => setAtt(null)} title="Mark attendance" wide
        footer={<><Btn kind="light" onClick={() => setAtt(null)}>Cancel</Btn><Btn onClick={() => { mutate((d) => { d.attendance[att.date] = att.marks; }, 'Attendance saved'); setAtt(null); }}>Save attendance</Btn></>}>
        {att && <>
          <Field label="Date"><input type="date" value={att.date} max={today} onChange={(e) => e.target.value && openAtt(e.target.value)} /></Field>
          <div className="row gap8 wrap"><Btn kind="light" small onClick={() => setAtt({ ...att, marks: Object.fromEntries(Object.keys(att.marks).map((k) => [k, 'P'])) })}>All present</Btn></div>
          {active.map((e) => (
            <div className="list-row" key={e.id}>
              <span className="grow"><b className="small">{e.name}</b><div className="xs muted">{e.dept}</div></span>
              <Seg options={[{ value: 'P', label: 'Present' }, { value: 'L', label: 'Leave' }, { value: 'A', label: 'Absent' }]} value={att.marks[e.id]} onChange={(v) => setAtt({ ...att, marks: { ...att.marks, [e.id]: v } })} label={e.name} />
            </div>
          ))}
        </>}
      </Modal>

      <Modal open={!!adv} onClose={() => setAdv(null)} title="Give salary advance"
        footer={<><Btn kind="light" onClick={() => setAdv(null)}>Cancel</Btn><Btn disabled={!Number(adv?.amount)} onClick={() => {
          const emp = db.employees.find((e) => e.id === adv.empId);
          mutate((d) => { d.advances.push({ id: uid(), date: adv.date, empId: adv.empId, amount: Number(adv.amount), note: adv.note }); createExpense(d, { date: adv.date, head: 'Salary advance', forId: 'factory', amount: Number(adv.amount), mode: adv.mode, note: emp?.name }); }, `Advance of ${inr(adv.amount)} to ${emp?.name} saved`);
          setAdv(null);
        }}>Save advance</Btn></>}>
        {adv && <>
          <Field label="Employee"><select value={adv.empId} onChange={(e) => setAdv({ ...adv, empId: e.target.value })}>{active.map((e) => <option key={e.id} value={e.id}>{e.name} · {e.dept}</option>)}</select></Field>
          <div className="fgrid">
            <Field label="Amount (₹)"><input type="number" value={adv.amount} onChange={(e) => setAdv({ ...adv, amount: e.target.value })} /></Field>
            <Field label="Date"><input type="date" value={adv.date} max={today} onChange={(e) => setAdv({ ...adv, date: e.target.value })} /></Field>
          </div>
          <Group label="Paid by"><Seg options={PAY_MODES} value={adv.mode} onChange={(m) => setAdv({ ...adv, mode: m })} label="Paid by" /></Group>
          <p className="xs muted m0">It is deducted automatically in the next salary sheet.</p>
        </>}
      </Modal>

      <Modal open={!!run} onClose={() => setRun(null)} wide title={`Salary sheet · ${fmtDate(today, { month: 'long', year: 'numeric' })}`}
        footer={<><Btn kind="light" icon="printer" onClick={() => window.print()}>Print</Btn><Btn kind="light" onClick={() => setRun(null)}>Cancel</Btn><Btn disabled={!sum(pr, (r) => r.net) && !sum(pr, (r) => r.adv)} onClick={() => {
          const id = uid();
          mutate((d) => {
            d.salaryRuns.push({ id, date: today, month, mode: run.mode, net: sum(pr, (r) => r.net), gross: sum(pr, (r) => r.gross), lines: pr.map((r) => ({ empId: r.e.id, present: r.present, gross: r.gross, adv: r.adv, net: r.net })) });
            d.advances.forEach((a) => { if (!a.deductedIn) a.deductedIn = id; });
          }, 'Salary paid and recorded');
          setRun(null);
        }}>Mark salary paid</Btn></>}>
        {run && <>
          <Table head={['Employee', 'Days', 'Wage', 'Gross', 'Advance', 'Net pay']} right={[1, 3, 4, 5]}
            rows={pr.map((r) => [r.e.name, r.e.wageType === 'Daily' ? r.present : 'Monthly', inr(r.e.wage), inr(r.gross), r.adv ? '− ' + inr(r.adv) : '–', inr(r.net)])}
            foot={['Total', '', '', inr(sum(pr, (r) => r.gross)), inr(sum(pr, (r) => r.adv)), inr(sum(pr, (r) => r.net))]} />
          <Group label="Paid by"><Seg options={PAY_MODES} value={run.mode} onChange={(m) => setRun({ mode: m })} label="Paid by" /></Group>
          <p className="xs muted m0">Daily wages use days marked present this month. Monthly staff get the full wage.</p>
        </>}
      </Modal>
    </>
  );
}
