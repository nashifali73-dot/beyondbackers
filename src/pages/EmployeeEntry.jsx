import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHead } from '../components/Layout.jsx';
import { Card, Field, Group, Pills, Seg, Btn, KV, Avatar, Confirm, Table } from '../components/ui.jsx';
import { useStore } from '../store.jsx';
import { uid, initials, inr, fmtDate, monthKey } from '../utils.js';

export default function EmployeeEntry() {
  const { id } = useParams();
  const { db, today, mutate } = useStore();
  const nav = useNavigate();
  const existing = db.employees.find((e) => e.id === id);
  const [f, setF] = useState(existing || { name: '', phone: '', address: '', dept: 'Production', wageType: 'Daily', wage: '', joinDate: today, appAccess: 'Attendance only', active: true });
  const [off, setOff] = useState(false);
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));
  const save = () => {
    const rec = { ...f, name: f.name.trim(), wage: Number(f.wage) || 0 };
    mutate((d) => { if (existing) Object.assign(d.employees.find((e) => e.id === id), rec); else d.employees.push({ ...rec, id: 'e-' + uid() }); }, existing ? 'Employee updated' : `${rec.name} added`);
    nav('/employees');
  };
  const month = monthKey(today);
  const days = existing ? Object.entries(db.attendance).filter(([d]) => monthKey(d) === month).sort(([a], [b]) => (a < b ? 1 : -1)) : [];
  const advances = existing ? db.advances.filter((a) => a.empId === id) : [];

  return (
    <>
      <PageHead back="/employees" title={existing ? existing.name : 'Add an employee'} sub="Attendance and salary start from the joining date" />
      <div className="main-side">
        <div className="stack">
          <Card title="Personal details">
            <div className="fgrid">
              <Field label="Full name"><input value={f.name} placeholder="Name" onChange={(e) => set('name')(e.target.value)} /></Field>
              <Field label="Phone"><input type="tel" value={f.phone} placeholder="10-digit mobile" onChange={(e) => set('phone')(e.target.value)} /></Field>
              <Field label="Joining date"><input type="date" value={f.joinDate} onChange={(e) => set('joinDate')(e.target.value)} /></Field>
              <Field label="Address"><input value={f.address || ''} placeholder="Optional" onChange={(e) => set('address')(e.target.value)} /></Field>
            </div>
          </Card>
          <Card title="Work">
            <Group label="Department"><Pills options={['Production', 'Packing', 'Driver', 'Office']} value={f.dept} onChange={set('dept')} /></Group>
            <Group label="Wage type"><Seg options={['Daily', 'Monthly']} value={f.wageType} onChange={set('wageType')} label="Wage type" /></Group>
            <Field label={`Wage (₹ per ${f.wageType === 'Daily' ? 'day' : 'month'})`}><input type="number" value={f.wage} onChange={(e) => set('wage')(e.target.value)} /></Field>
            <Group label="App access"><Seg options={['Attendance only', 'Production entry', 'Driver app', 'None']} value={f.appAccess} onChange={set('appAccess')} label="App access" /></Group>
          </Card>
          {existing && (
            <Card title="This month">
              <Table head={['Date', 'Attendance']} rows={days.map(([d, m]) => [fmtDate(d), m[id] === 'P' ? 'Present' : m[id] === 'L' ? 'Leave' : m[id] === 'A' ? 'Absent' : '–'])} empty="No attendance marked this month." />
              {advances.length > 0 && <Table head={['Advance date', 'Amount', 'Status']} rows={advances.map((a) => [fmtDate(a.date), inr(a.amount), a.deductedIn ? 'Deducted' : 'Open'])} />}
            </Card>
          )}
        </div>
        <div className="stack">
          <Card>
            <div className="row gap10"><Avatar text={initials(f.name || 'New')} kind="soft" size={48} /><div><b>{f.name || 'New employee'}</b><div className="small muted">{f.dept}</div></div></div>
            <KV k="Wage" v={f.wage ? `${inr(f.wage)} / ${f.wageType === 'Daily' ? 'day' : 'month'}` : '–'} />
            <KV k="App access" v={f.appAccess} />
          </Card>
          <Card>
            <div className="row gap8 wrap">
              {existing && <Btn kind="light" onClick={() => setOff(true)}>Remove from staff</Btn>}
              <Btn className="grow" disabled={!f.name.trim()} onClick={save}>{existing ? 'Save changes' : 'Add employee'}</Btn>
            </div>
          </Card>
        </div>
      </div>
      <Confirm open={off} title="Remove from staff?" text="They will no longer appear in attendance or salary sheets. Past records stay." onNo={() => setOff(false)}
        onYes={() => { mutate((d) => { d.employees.find((e) => e.id === id).active = false; }, 'Employee removed'); nav('/employees'); }} />
    </>
  );
}
