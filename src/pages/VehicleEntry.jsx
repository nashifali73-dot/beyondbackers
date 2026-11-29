import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHead } from '../components/Layout.jsx';
import { Card, Field, Group, Seg, Btn, KV, Avatar, Confirm } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { useStore } from '../store.jsx';
import { uid } from '../utils.js';

export default function VehicleEntry() {
  const { id } = useParams();
  const { db, mutate } = useStore();
  const nav = useNavigate();
  const existing = db.vehicles.find((v) => v.id === id);
  const [f, setF] = useState(existing || { name: '', number: '', type: 'distributor', owner: '', phone: '', driver: '', route: '', payMode: 'cash', creditLimit: '', opening: '', active: true });
  const [off, setOff] = useState(false);
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));
  const nameTaken = db.vehicles.some((v) => v.id !== id && v.name.trim().toLowerCase() === f.name.trim().toLowerCase());
  const valid = f.name.trim() && !nameTaken;

  const save = () => {
    const rec = { ...f, name: f.name.trim(), creditLimit: Number(f.creditLimit) || 0, opening: Number(f.opening) || 0 };
    if (rec.type === 'company') rec.payMode = 'cash';
    mutate((d) => {
      if (existing) Object.assign(d.vehicles.find((v) => v.id === id), rec);
      else d.vehicles.push({ ...rec, id: 'v-' + uid() });
    }, existing ? 'Vehicle updated' : `${rec.name} added · it now has its own load sheet and ledger`);
    nav('/vehicles');
  };

  return (
    <>
      <PageHead back="/vehicles" title={existing ? `Edit ${existing.name}` : 'Add a vehicle'} sub="Company van or distributor van · you can add more any time" />
      <div className="main-side">
        <div className="stack">
          <Card title="Vehicle">
            <Group label="Type"><Seg options={[{ value: 'distributor', label: 'Distributor' }, { value: 'company', label: 'Company' }]} value={f.type} onChange={set('type')} label="Type" /></Group>
            <div className="fgrid">
              <Field label="Display name" error={nameTaken ? 'Another vehicle already has this name' : ''}><input value={f.name} placeholder="e.g. Distributor E" onChange={(e) => set('name')(e.target.value)} /></Field>
              <Field label="Vehicle number"><input value={f.number} placeholder="KL __ __ ____" onChange={(e) => set('number')(e.target.value.toUpperCase())} /></Field>
            </div>
          </Card>
          <Card title="Owner & driver">
            <div className="fgrid">
              <Field label={f.type === 'company' ? 'Owner' : 'Distributor name'}><input value={f.owner} placeholder="Full name" onChange={(e) => set('owner')(e.target.value)} /></Field>
              <Field label="Phone"><input type="tel" value={f.phone} placeholder="10-digit mobile" onChange={(e) => set('phone')(e.target.value)} /></Field>
              <Field label="Driver"><input value={f.driver} placeholder={f.type === 'company' ? 'Driver name' : 'Optional'} onChange={(e) => set('driver')(e.target.value)} /></Field>
              <Field label="Route"><input value={f.route} placeholder="Areas covered" onChange={(e) => set('route')(e.target.value)} /></Field>
            </div>
          </Card>
          <Card title="Billing">
            {f.type === 'distributor' ? <>
              <Group label="Payment"><Seg options={[{ value: 'cash', label: 'Cash daily' }, { value: 'credit', label: 'Credit' }]} value={f.payMode} onChange={set('payMode')} label="Payment" /></Group>
              <div className="fgrid">
                <Field label="Credit limit (₹)" hint="0 = no limit"><input type="number" value={f.creditLimit} placeholder="0" onChange={(e) => set('creditLimit')(e.target.value)} /></Field>
                <Field label="Opening balance (₹)" hint="Amount they already owe"><input type="number" value={f.opening} placeholder="0" onChange={(e) => set('opening')(e.target.value)} /></Field>
              </div>
            </> : <p className="small muted m0">Company vans take stock as a transfer and sell to shops at shop price. Shop bills, cash and credit are entered in the driver app.</p>}
            <KV k="Returns" v="Replaced free · Beyond Backers takes the loss" />
          </Card>
        </div>
        <div className="stack">
          <Card>
            <div className="row gap10"><Avatar text={<Icon name="van" size={20} />} kind="lime" size={48} /><div><b>{f.name || 'New vehicle'}</b><div className="small muted">{f.number || 'Preview'}</div></div></div>
            <KV k="Type" v={f.type === 'company' ? 'Company' : 'Distributor'} />
            <KV k="Sells at" v={f.type === 'company' ? 'Shop price' : 'Distributor price'} />
            <KV k="Payment" v={f.type === 'company' ? 'Shop sales' : f.payMode === 'cash' ? 'Cash daily' : 'Credit'} />
          </Card>
          <Card>
            <p className="small m0" style={{ lineHeight: 1.5 }}>Once saved, the van gets its own load sheet, ledger and return report. Company vans also appear in the driver app.</p>
            <div className="row gap8 wrap">
              {existing && <Btn kind="light" onClick={() => (existing.active ? setOff(true) : mutate((d) => { d.vehicles.find((v) => v.id === id).active = true; }, 'Vehicle active again'))}>{existing.active ? 'Mark inactive' : 'Make active'}</Btn>}
              <Btn className="grow" disabled={!valid} onClick={save}>{existing ? 'Save changes' : 'Add vehicle'}</Btn>
            </div>
          </Card>
        </div>
      </div>
      <Confirm open={off} title="Mark vehicle inactive?" text="It disappears from dispatch and lists, but its history and balance stay. You can make it active again later." onNo={() => setOff(false)}
        onYes={() => { mutate((d) => { d.vehicles.find((v) => v.id === id).active = false; }, 'Vehicle marked inactive'); nav('/vehicles'); }} />
    </>
  );
}
