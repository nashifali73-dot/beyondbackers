import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { PageHead } from '../components/Layout.jsx';
import { Card, Field, Group, Seg, Btn, Table, Modal, Confirm, KV, Chip } from '../components/ui.jsx';
import { useStore, emptyDB, demoDB, productCost } from '../store.jsx';
import { inr, uid, downloadJSON, todayStr } from '../utils.js';

export default function Settings() {
  const { db, mutate, replaceDB, notify } = useStore();
  const loc = useLocation();
  const [biz, setBiz] = useState(db.settings);
  const [prod, setProd] = useState(null);
  const [mat, setMat] = useState(null);
  const [shop, setShop] = useState(null);
  const [user, setUser] = useState(null);
  const [danger, setDanger] = useState(null);
  const fileRef = useRef(null);
  useEffect(() => setBiz(db.settings), [db.settings]);
  useEffect(() => { if (loc.hash) setTimeout(() => document.getElementById(loc.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 50); }, [loc.hash]);
  const setB = (k) => (v) => setBiz((o) => ({ ...o, [k]: v }));
  const saveBiz = () => mutate((d) => { d.settings = { ...d.settings, ...biz }; }, 'Settings saved');

  const importFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const data = JSON.parse(r.result);
        if (!data.products || !data.vehicles) throw new Error('bad');
        replaceDB(data);
        notify('Backup restored');
      } catch { notify('That file is not a Beyond Backers backup', 'bad'); }
    };
    r.readAsText(file);
    e.target.value = '';
  };

  return (
    <>
      <PageHead title="Settings" sub="Business details, prices, recipes, users and data" cta="Save" ctaIcon="check" onCta={saveBiz} />
      <div className="main-side">
        <div className="stack">
          <Card title="Business profile">
            <div className="fgrid">
              <Field label="Business name"><input value={biz.businessName} onChange={(e) => setB('businessName')(e.target.value)} /></Field>
              <Field label="Phone"><input value={biz.phone} placeholder="TBC" onChange={(e) => setB('phone')(e.target.value)} /></Field>
              <Field label="GST number"><input value={biz.gst} placeholder="TBC – if registered" onChange={(e) => setB('gst')(e.target.value.toUpperCase())} /></Field>
              <Field label="Address"><input value={biz.address} placeholder="TBC" onChange={(e) => setB('address')(e.target.value)} /></Field>
              <Field label="Logged-in name"><input value={biz.currentUser} onChange={(e) => setB('currentUser')(e.target.value)} /></Field>
              <Field label="Opening cash in hand (₹)"><input type="number" value={biz.openingCash || ''} placeholder="0" onChange={(e) => setB('openingCash')(e.target.value)} /></Field>
            </div>
            <Btn onClick={saveBiz} style={{ alignSelf: 'flex-start' }}>Save profile</Btn>
          </Card>

          <Card id="products" title="Products & prices" sub="Cost is worked out from the recipe and material rates" right={<Btn kind="light" small icon="plus" onClick={() => setProd({ name: '', unit: 'packs', ppb: 50, distPrice: '', shopPrice: '', mrp: '', gst: 0, shelfLife: 3, recipe: {} })}>Product</Btn>}>
            <Table head={['Product', 'Per batch', 'Cost / pc', 'Distributor', 'Shop', 'MRP', 'GST %', '']} right={[1, 2, 3, 4, 5, 6]} onRow={(i) => setProd(structuredClone(db.products[i]))}
              rows={db.products.map((p) => [p.name, `${p.ppb} ${p.unit}`, inr(productCost(db, p), 2), inr(p.distPrice), inr(p.shopPrice), inr(p.mrp), p.gst + '%', <Chip>Edit</Chip>])} />
            <p className="xs muted m0">Only bread's distributor price (₹26) is confirmed. Tap a product to change its prices and recipe.</p>
          </Card>

          <Card id="materials" title="Raw materials" right={<Btn kind="light" small icon="plus" onClick={() => setMat({ name: '', unit: 'kg', rate: '', reorder: '', opening: '' })}>Material</Btn>}>
            <Table head={['Material', 'Unit', 'Rate', 'Reorder at', 'Opening stock', '']} right={[2, 3, 4]} onRow={(i) => setMat({ ...db.materials[i] })}
              rows={db.materials.map((m) => [m.name, m.unit, inr(m.rate, 2), m.reorder, m.opening, <Chip>Edit</Chip>])} />
          </Card>

          <Card id="shops" title="Shops (company van routes)" right={<Btn kind="light" small icon="plus" onClick={() => setShop({ name: '', vehicleId: db.vehicles.find((v) => v.type === 'company')?.id, phone: '', opening: '' })}>Shop</Btn>}>
            <Table head={['Shop', 'Van', 'Phone', '']} onRow={(i) => setShop({ ...db.shops[i] })}
              rows={db.shops.map((s) => [s.name, db.vehicles.find((v) => v.id === s.vehicleId)?.name || '–', s.phone || '–', <Chip>Edit</Chip>])} />
          </Card>

          <Card title="Users & roles" sub="Logins come with the database phase · this list sets who gets access" right={<Btn kind="light" small icon="plus" onClick={() => setUser({ name: '', role: '', access: 'Web' })}>User</Btn>}>
            <Table head={['User', 'Role', 'Access', '']} onRow={(i) => setUser({ ...db.users[i] })} rows={db.users.map((u) => [u.name, u.role, u.access, <Chip>Edit</Chip>])} />
          </Card>
        </div>

        <div className="stack">
          <Card title="Preferences">
            <Group label="App language"><Seg options={['English', 'Malayalam', 'Both']} value={biz.language} onChange={setB('language')} label="Language" /></Group>
            <Field label="Day close time"><input type="time" value={biz.dayCloseTime} onChange={(e) => setB('dayCloseTime')(e.target.value)} /></Field>
            <Field label="Invoice prefix"><input value={biz.invoicePrefix} onChange={(e) => setB('invoicePrefix')(e.target.value)} /></Field>
            <Group label="Daily backup reminder"><Seg options={[{ value: true, label: 'On' }, { value: false, label: 'Off' }]} value={biz.backup} onChange={setB('backup')} label="Backup" /></Group>
            <Btn onClick={saveBiz}>Save settings</Btn>
          </Card>
          <Card id="data" title="Data" sub="Everything is saved in this browser until the database is connected">
            {db.demo && <div className="note soft">You are looking at sample data.</div>}
            <Btn kind="light" icon="download" onClick={() => downloadJSON(`beyond-backers-backup-${todayStr()}.json`, db)}>Download backup</Btn>
            <input ref={fileRef} type="file" accept="application/json" hidden onChange={importFile} />
            <Btn kind="light" onClick={() => fileRef.current.click()}>Restore from backup</Btn>
            <Btn kind="light" onClick={() => setDanger('demo')}>Load sample data</Btn>
            <Btn kind="danger" onClick={() => setDanger('clear')}>Start with real data (clear entries)</Btn>
            <p className="xs muted m0">Clearing keeps your products, vehicles, staff, suppliers and partners, and removes all sample entries.</p>
          </Card>
        </div>
      </div>

      <ProductModal p={prod} onClose={() => setProd(null)} />

      <Modal open={!!mat} onClose={() => setMat(null)} title={mat?.id ? `Edit ${mat.name}` : 'Add material'}
        footer={<>{mat?.id && !db.products.some((p) => p.recipe[mat.id]) && <Btn kind="light" icon="trash" onClick={() => { mutate((d) => { d.materials = d.materials.filter((x) => x.id !== mat.id); }, 'Material removed'); setMat(null); }}>Remove</Btn>}
          <Btn kind="light" onClick={() => setMat(null)}>Cancel</Btn><Btn disabled={!mat?.name?.trim()} onClick={() => {
            mutate((d) => { const rec = { ...mat, name: mat.name.trim(), rate: Number(mat.rate) || 0, reorder: Number(mat.reorder) || 0, opening: Number(mat.opening) || 0 }; if (rec.id) Object.assign(d.materials.find((x) => x.id === rec.id), rec); else d.materials.push({ ...rec, id: 'm-' + uid() }); }, 'Material saved');
            setMat(null);
          }}>Save</Btn></>}>
        {mat && <div className="fgrid">
          <Field label="Name"><input value={mat.name} onChange={(e) => setMat({ ...mat, name: e.target.value })} /></Field>
          <Field label="Unit"><select value={mat.unit} onChange={(e) => setMat({ ...mat, unit: e.target.value })}>{['kg', 'L', 'pcs', 'bag', 'g'].map((u) => <option key={u}>{u}</option>)}</select></Field>
          <Field label="Rate (₹ per unit)"><input type="number" step="0.01" value={mat.rate} onChange={(e) => setMat({ ...mat, rate: e.target.value })} /></Field>
          <Field label="Reorder at"><input type="number" value={mat.reorder} onChange={(e) => setMat({ ...mat, reorder: e.target.value })} /></Field>
          <Field label="Opening stock"><input type="number" value={mat.opening} onChange={(e) => setMat({ ...mat, opening: e.target.value })} /></Field>
        </div>}
      </Modal>

      <Modal open={!!shop} onClose={() => setShop(null)} title={shop?.id ? 'Edit shop' : 'Add shop'}
        footer={<><Btn kind="light" onClick={() => setShop(null)}>Cancel</Btn><Btn disabled={!shop?.name?.trim()} onClick={() => {
          mutate((d) => { const rec = { ...shop, name: shop.name.trim(), opening: Number(shop.opening) || 0 }; if (rec.id) Object.assign(d.shops.find((x) => x.id === rec.id), rec); else d.shops.push({ ...rec, id: 'sh-' + uid() }); }, 'Shop saved');
          setShop(null);
        }}>Save</Btn></>}>
        {shop && <>
          <Field label="Shop name"><input value={shop.name} onChange={(e) => setShop({ ...shop, name: e.target.value })} /></Field>
          <Field label="Company van"><select value={shop.vehicleId} onChange={(e) => setShop({ ...shop, vehicleId: e.target.value })}>{db.vehicles.filter((v) => v.type === 'company').map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></Field>
          <Field label="Phone"><input type="tel" value={shop.phone} onChange={(e) => setShop({ ...shop, phone: e.target.value })} /></Field>
          <Field label="Opening balance owed (₹)"><input type="number" value={shop.opening || ''} onChange={(e) => setShop({ ...shop, opening: e.target.value })} /></Field>
        </>}
      </Modal>

      <Modal open={!!user} onClose={() => setUser(null)} title={user?.id ? 'Edit user' : 'Add user'}
        footer={<>{user?.id && <Btn kind="light" icon="trash" onClick={() => { mutate((d) => { d.users = d.users.filter((x) => x.id !== user.id); }, 'User removed'); setUser(null); }}>Remove</Btn>}
          <Btn kind="light" onClick={() => setUser(null)}>Cancel</Btn><Btn disabled={!user?.name?.trim()} onClick={() => {
            mutate((d) => { if (user.id) Object.assign(d.users.find((x) => x.id === user.id), user); else d.users.push({ ...user, id: 'u-' + uid() }); }, 'User saved');
            setUser(null);
          }}>Save</Btn></>}>
        {user && <>
          <Field label="Name"><input value={user.name} onChange={(e) => setUser({ ...user, name: e.target.value })} /></Field>
          <Field label="Role"><input value={user.role} placeholder="Partner, Accountant, Driver…" onChange={(e) => setUser({ ...user, role: e.target.value })} /></Field>
          <Group label="Access"><Seg options={['Web + app', 'Web', 'Web, read-only', 'App', 'Driver app']} value={user.access} onChange={(v) => setUser({ ...user, access: v })} label="Access" /></Group>
        </>}
      </Modal>

      <Confirm open={danger === 'clear'} danger yes="Clear entries" title="Start with real data?" text="All production, loads, returns, payments, purchases, expenses, attendance and partner entries are deleted. Products, vehicles, shops, staff, suppliers and partners stay. Download a backup first if you want to keep anything."
        onNo={() => setDanger(null)} onYes={() => {
          const fresh = emptyDB();
          replaceDB({ ...fresh, settings: { ...db.settings, partnerChecklist: db.settings.partnerChecklist }, products: db.products, materials: db.materials.map((m) => ({ ...m, adjustments: [] })), suppliers: db.suppliers, vehicles: db.vehicles, shops: db.shops, employees: db.employees, partners: db.partners, users: db.users, demo: false });
          notify('Sample entries cleared · ready for real data');
          setDanger(null);
        }} />
      <Confirm open={danger === 'demo'} title="Load sample data?" text="This replaces everything in this browser with sample data." onNo={() => setDanger(null)}
        onYes={() => { replaceDB(demoDB()); notify('Sample data loaded'); setDanger(null); }} />
    </>
  );
}

function ProductModal({ p, onClose }) {
  const { db, mutate } = useStore();
  const [f, setF] = useState(p);
  useEffect(() => setF(p), [p]);
  if (!f) return null;
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));
  const cost = productCost(db, { ...f, ppb: Number(f.ppb) || 0, recipe: Object.fromEntries(Object.entries(f.recipe).map(([k, v]) => [k, Number(v) || 0])) });
  const save = () => {
    const rec = { ...f, name: f.name.trim(), ppb: Number(f.ppb) || 1, distPrice: Number(f.distPrice) || 0, shopPrice: Number(f.shopPrice) || 0, mrp: Number(f.mrp) || 0, gst: Number(f.gst) || 0, shelfLife: Number(f.shelfLife) || 0,
      recipe: Object.fromEntries(Object.entries(f.recipe).filter(([, v]) => Number(v) > 0).map(([k, v]) => [k, Number(v)])) };
    mutate((d) => { if (rec.id) Object.assign(d.products.find((x) => x.id === rec.id), rec); else d.products.push({ ...rec, id: 'p-' + uid() }); }, `${rec.name} saved`);
    onClose();
  };
  return (
    <Modal open onClose={onClose} wide title={f.id ? `Edit ${f.name}` : 'Add product'}
      footer={<><Btn kind="light" onClick={onClose}>Cancel</Btn><Btn disabled={!f.name.trim()} onClick={save}>Save product</Btn></>}>
      <div className="fgrid">
        <Field label="Name"><input value={f.name} onChange={(e) => set('name')(e.target.value)} /></Field>
        <Field label="Unit"><input value={f.unit} placeholder="loaves, packs" onChange={(e) => set('unit')(e.target.value)} /></Field>
        <Field label="Pieces per batch"><input type="number" value={f.ppb} onChange={(e) => set('ppb')(e.target.value)} /></Field>
        <Field label="Shelf life (days)"><input type="number" value={f.shelfLife} onChange={(e) => set('shelfLife')(e.target.value)} /></Field>
        <Field label="Distributor price (₹)"><input type="number" value={f.distPrice} onChange={(e) => set('distPrice')(e.target.value)} /></Field>
        <Field label="Shop price (₹)"><input type="number" value={f.shopPrice} onChange={(e) => set('shopPrice')(e.target.value)} /></Field>
        <Field label="MRP (₹)"><input type="number" value={f.mrp} onChange={(e) => set('mrp')(e.target.value)} /></Field>
        <Field label="GST %"><input type="number" value={f.gst} onChange={(e) => set('gst')(e.target.value)} /></Field>
      </div>
      <b className="small">Recipe per batch</b>
      <Table head={['Material', 'Quantity per batch', 'Unit']} rows={db.materials.map((m) => [m.name,
        <input className="input" type="number" step="0.01" min="0" aria-label={`${m.name} per batch`} value={f.recipe[m.id] ?? ''} placeholder="0" onChange={(e) => setF((o) => ({ ...o, recipe: { ...o.recipe, [m.id]: e.target.value } }))} />, m.unit])} />
      <KV k="Cost per piece" v={inr(cost, 2)} />
      <KV k="Margin at distributor price" v={f.distPrice ? inr((Number(f.distPrice) || 0) - cost, 2) : '–'} />
    </Modal>
  );
}
