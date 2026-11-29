import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { uid, todayStr, addDays, sum, monthKey } from './utils.js';

// All data lives in the browser (localStorage) until a database is added.
const KEY = 'beyond-backers-erp-v1';

// ---------------------------------------------------------------- seed data
const MATERIALS = [
  { id: 'm-maida', name: 'Maida', unit: 'kg', rate: 38, reorder: 250, opening: 600 },
  { id: 'm-sugar', name: 'Sugar', unit: 'kg', rate: 42, reorder: 60, opening: 220 },
  { id: 'm-yeast', name: 'Yeast', unit: 'kg', rate: 180, reorder: 6, opening: 22 },
  { id: 'm-cream', name: 'Cream', unit: 'kg', rate: 160, reorder: 20, opening: 90 },
  { id: 'm-oil', name: 'Oil / fat', unit: 'L', rate: 130, reorder: 30, opening: 150 },
  { id: 'm-filling', name: 'Samosa filling', unit: 'kg', rate: 90, reorder: 20, opening: 120 },
  { id: 'm-bcover', name: 'Bread covers', unit: 'pcs', rate: 0.8, reorder: 2000, opening: 9000 },
  { id: 'm-buncover', name: 'Bun covers', unit: 'pcs', rate: 0.6, reorder: 2000, opening: 9000 },
];

const PRODUCTS = [
  { id: 'p-bread', name: 'Bread', unit: 'loaves', ppb: 120, distPrice: 26, shopPrice: 30, mrp: 35, gst: 0, shelfLife: 3,
    recipe: { 'm-maida': 25, 'm-sugar': 1.5, 'm-yeast': 0.5, 'm-oil': 1, 'm-bcover': 120 } },
  { id: 'p-creambun', name: 'Cream bun', unit: 'buns', ppb: 120, distPrice: 9, shopPrice: 11, mrp: 12, gst: 0, shelfLife: 3,
    recipe: { 'm-maida': 10, 'm-sugar': 2, 'm-yeast': 0.3, 'm-cream': 4, 'm-oil': 0.8, 'm-buncover': 120 } },
  { id: 'p-creambun4', name: 'Cream bun · 4 pack', unit: 'packs', ppb: 30, distPrice: 34, shopPrice: 40, mrp: 45, gst: 0, shelfLife: 3,
    recipe: { 'm-maida': 10, 'm-sugar': 2, 'm-yeast': 0.3, 'm-cream': 4, 'm-oil': 0.8, 'm-buncover': 30 } },
  { id: 'p-bun5', name: 'Bun · 5 piece', unit: 'packs', ppb: 24, distPrice: 28, shopPrice: 34, mrp: 38, gst: 0, shelfLife: 3,
    recipe: { 'm-maida': 8, 'm-sugar': 1.5, 'm-yeast': 0.25, 'm-oil': 0.6, 'm-buncover': 24 } },
  { id: 'p-bun2', name: 'Bun · 2 piece', unit: 'packs', ppb: 60, distPrice: 12, shopPrice: 15, mrp: 18, gst: 0, shelfLife: 3,
    recipe: { 'm-maida': 8, 'm-sugar': 1.5, 'm-yeast': 0.25, 'm-oil': 0.6, 'm-buncover': 60 } },
  { id: 'p-samosa4', name: 'Samosa · 4 pack', unit: 'packs', ppb: 55, distPrice: 30, shopPrice: 36, mrp: 40, gst: 0, shelfLife: 2,
    recipe: { 'm-maida': 6, 'm-oil': 3, 'm-filling': 8, 'm-buncover': 55 } },
];

const VEHICLES = [
  { id: 'v-c1', name: 'Company Van 1', number: '', type: 'company', owner: 'Beyond Backers', phone: '', driver: 'Driver 1', route: 'Route 1', payMode: 'cash', creditLimit: 0, opening: 0, active: true },
  { id: 'v-c2', name: 'Company Van 2', number: '', type: 'company', owner: 'Beyond Backers', phone: '', driver: 'Driver 2', route: 'Route 2', payMode: 'cash', creditLimit: 0, opening: 0, active: true },
  { id: 'v-da', name: 'Distributor A', number: '', type: 'distributor', owner: 'Distributor A', phone: '', driver: '', route: 'Own route', payMode: 'cash', creditLimit: 0, opening: 0, active: true },
  { id: 'v-db', name: 'Distributor B', number: '', type: 'distributor', owner: 'Distributor B', phone: '', driver: '', route: 'Own route', payMode: 'credit', creditLimit: 60000, opening: 0, active: true },
  { id: 'v-dc', name: 'Distributor C', number: '', type: 'distributor', owner: 'Distributor C', phone: '', driver: '', route: 'Own route', payMode: 'credit', creditLimit: 50000, opening: 15000, active: true },
  { id: 'v-dd', name: 'Distributor D', number: '', type: 'distributor', owner: 'Distributor D', phone: '', driver: '', route: 'Own route', payMode: 'cash', creditLimit: 0, opening: 0, active: true },
];

const SUPPLIERS = [
  { id: 's-flour', name: 'Flour supplier', phone: '', opening: 20000 },
  { id: 's-grocery', name: 'Grocery supplier', phone: '', opening: 8000 },
  { id: 's-dairy', name: 'Dairy supplier', phone: '', opening: 0 },
  { id: 's-oil', name: 'Oil supplier', phone: '', opening: 0 },
  { id: 's-pack', name: 'Packing supplier', phone: '', opening: 0 },
];

function seedEmployees() {
  const e = [];
  for (let i = 1; i <= 5; i++) e.push({ id: 'e-pr' + i, name: 'Production ' + i, phone: '', dept: 'Production', wageType: 'Daily', wage: 700, joinDate: '2026-01-01', appAccess: i === 1 ? 'Production entry' : 'Attendance only', active: true });
  for (let i = 1; i <= 4; i++) e.push({ id: 'e-pk' + i, name: 'Packing ' + i, phone: '', dept: 'Packing', wageType: 'Daily', wage: 600, joinDate: '2026-01-01', appAccess: 'Attendance only', active: true });
  for (let i = 1; i <= 2; i++) e.push({ id: 'e-dr' + i, name: 'Driver ' + i, phone: '', dept: 'Driver', wageType: 'Monthly', wage: 18000, joinDate: '2026-01-01', appAccess: 'Driver app', active: true });
  return e;
}

function seedShops() {
  const s = [];
  for (let i = 1; i <= 8; i++) s.push({ id: 'sh-1-' + i, name: 'Shop ' + i + ' (Route 1)', vehicleId: 'v-c1', phone: '' });
  for (let i = 1; i <= 6; i++) s.push({ id: 'sh-2-' + i, name: 'Shop ' + i + ' (Route 2)', vehicleId: 'v-c2', phone: '' });
  return s;
}

export function emptyDB() {
  return {
    version: 1,
    settings: { businessName: 'Beyond Backers', phone: '', gst: '', address: '', invoicePrefix: 'BB-', language: 'English', dayCloseTime: '21:00', backup: true, currentUser: 'Khader' },
    products: PRODUCTS.map((p) => ({ ...p, recipe: { ...p.recipe } })),
    materials: MATERIALS.map((m) => ({ ...m })),
    suppliers: SUPPLIERS.map((s) => ({ ...s })),
    vehicles: VEHICLES.map((v) => ({ ...v })),
    shops: seedShops(),
    employees: seedEmployees(),
    partners: [
      { id: 'pt-khader', name: 'Khader', phone: '', equity: null, profitShare: null },
      { id: 'pt-risvan', name: 'Risvan', phone: '', equity: null, profitShare: null },
      { id: 'pt-faisal', name: 'Faisal', phone: '', equity: null, profitShare: null },
    ],
    users: [
      { id: 'u1', name: 'Khader', role: 'Partner · Admin', access: 'Web + app' },
      { id: 'u2', name: 'Risvan', role: 'Partner', access: 'Web, read-only' },
      { id: 'u3', name: 'Faisal', role: 'Partner', access: 'Web, read-only' },
      { id: 'u4', name: 'Office', role: 'Accountant', access: 'Web' },
      { id: 'u5', name: 'Supervisor', role: 'Production', access: 'App' },
      { id: 'u6', name: 'Driver 1', role: 'Company Van 1', access: 'Driver app' },
      { id: 'u7', name: 'Driver 2', role: 'Company Van 2', access: 'Driver app' },
    ],
    counters: { invoice: 1000, purchase: 400, bill: 5000 },
    production: [],
    purchases: [],
    loads: [],
    returns: [],
    payments: [],
    shopBills: [],
    settlements: [],
    expenses: [],
    attendance: {},
    advances: [],
    salaryRuns: [],
    partnerEntries: [],
    orders: {},
    dayCloses: [],
  };
}

// Sample activity for the last 7 days so every screen has something to show.
export function demoDB() {
  const db = emptyDB();
  const today = todayStr();
  const rnd = mulberry(42);
  const plan = { 'p-bread': 20, 'p-creambun': 5, 'p-creambun4': 3, 'p-bun5': 2, 'p-bun2': 2, 'p-samosa4': 3 };
  for (let d = 6; d >= 0; d--) {
    const date = addDays(today, -d);
    // purchases every other day
    if (d % 2 === 0) {
      createPurchase(db, { date, supplierId: 's-flour', billNo: 'F' + (200 + d), payStatus: d === 0 ? 'credit' : 'paid', mode: 'Bank',
        items: [{ matId: 'm-maida', qty: 1500, rate: 38 }] });
      createPurchase(db, { date, supplierId: 's-grocery', billNo: 'G' + (500 + d), payStatus: 'credit', mode: 'Cash',
        items: [{ matId: 'm-sugar', qty: 100, rate: 42 }, { matId: 'm-yeast', qty: 26, rate: 180 }, { matId: 'm-filling', qty: 45, rate: 90 }] });
      createPurchase(db, { date, supplierId: 's-dairy', billNo: 'D' + (90 + d), payStatus: 'paid', mode: 'UPI', items: [{ matId: 'm-cream', qty: 55, rate: 160 }] });
      createPurchase(db, { date, supplierId: 's-oil', billNo: 'O' + (30 + d), payStatus: 'paid', mode: 'Cash', items: [{ matId: 'm-oil', qty: 70, rate: 130 }] });
      createPurchase(db, { date, supplierId: 's-pack', billNo: 'K' + (10 + d), payStatus: 'paid', mode: 'UPI', items: [{ matId: 'm-bcover', qty: 5000, rate: 0.8 }, { matId: 'm-buncover', qty: 5000, rate: 0.6 }] });
    }
    // production
    for (const [pid, b] of Object.entries(plan)) {
      const batches = Math.max(1, b + Math.round((rnd() - 0.5) * 2));
      const p = db.products.find((x) => x.id === pid);
      createProduction(db, { date, shift: pid === 'p-bread' ? 'Night' : 'Morning', productId: pid, batches, waste: Math.round(rnd() * p.ppb * 0.03), staff: ['e-pr1', 'e-pr2', 'e-pr3', 'e-pr4'], note: '' });
    }
    // attendance
    db.attendance[date] = Object.fromEntries(db.employees.map((e) => [e.id, rnd() < 0.93 ? 'P' : 'L']));
    // returns before loading
    if (d < 6) {
      ['v-c1', 'v-dc', 'v-da'].forEach((vid, i) => {
        const qty = vid === 'v-dc' ? 10 + Math.round(rnd() * 14) : 2 + Math.round(rnd() * 8);
        createReturn(db, { date, vehicleId: vid, reason: i === 1 ? 'Expired' : 'Damaged', replace: true, receivedBy: 'Store',
          items: [{ productId: i === 1 ? 'p-creambun4' : 'p-bread', qty, batchDate: addDays(date, -2) }] });
      });
    }
    // loads
    db.vehicles.forEach((v, vi) => {
      const scale = v.type === 'company' ? 1.15 : 0.8 + vi * 0.03;
      const items = db.products.map((p) => ({ productId: p.id, qty: Math.round(({ 'p-bread': 360, 'p-creambun': 85, 'p-creambun4': 13, 'p-bun5': 7, 'p-bun2': 18, 'p-samosa4': 24 }[p.id]) * scale * (0.9 + rnd() * 0.2)) }));
      createLoad(db, { date, vehicleId: v.id, items });
    });
    if (d === 0) createReturn(db, { date, vehicleId: 'v-dd', reason: 'Damaged', replace: true, receivedBy: 'Store', items: [{ productId: 'p-bread', qty: 3, batchDate: addDays(date, -1) }, { productId: 'p-bun5', qty: 1, batchDate: addDays(date, -1) }] });
    // company van shop bills + settlement
    ['v-c1', 'v-c2'].forEach((vid) => {
      const shops = db.shops.filter((s) => s.vehicleId === vid);
      const load = db.loads.find((l) => l.date === date && l.vehicleId === vid);
      const remaining = Object.fromEntries(load.items.map((it) => [it.productId, it.qty]));
      shops.forEach((sh, si) => {
        const items = db.products.map((p) => {
          const q = Math.min(remaining[p.id], Math.floor((load.items.find((i) => i.productId === p.id).qty / shops.length) * (0.85 + rnd() * 0.15)));
          remaining[p.id] -= q;
          return { productId: p.id, qty: q, rate: p.shopPrice };
        }).filter((i) => i.qty > 0);
        const mode = si % 4 === 3 ? 'Credit' : si % 3 === 0 ? 'UPI' : 'Cash';
        if (d === 0 && vid === 'v-c1' && si > 5) return; // still on route today
        createShopBill(db, { date, vehicleId: vid, shopId: sh.id, items, mode });
      });
      if (d > 0 || vid === 'v-c2') {
        const exp = vanCashExpected(db, vid, date);
        createSettlement(db, { date, vehicleId: vid, cashCounted: exp, unsold: remaining });
      }
    });
    // distributor payments
    db.vehicles.filter((v) => v.type === 'distributor').forEach((v) => {
      const inv = db.loads.find((l) => l.date === date && l.vehicleId === v.id);
      if (v.payMode === 'cash') {
        if (!(d === 0 && v.id === 'v-dd')) createPayment(db, { date, partyType: 'vehicle', partyId: v.id, amount: inv.total, mode: 'Cash', note: 'Daily cash' });
      } else if (d % 3 === 0 && d > 0) {
        createPayment(db, { date, partyType: 'vehicle', partyId: v.id, amount: Math.round(inv.total * (v.id === 'v-dc' ? 1.2 : 2.4) / 1000) * 1000, mode: 'UPI', note: '' });
      }
    });
    // expenses
    createExpense(db, { date, head: 'Diesel', forId: 'v-c1', amount: 2200 + Math.round(rnd() * 400), mode: 'Cash', note: '' });
    createExpense(db, { date, head: 'Diesel', forId: 'v-c2', amount: 2000 + Math.round(rnd() * 400), mode: 'Cash', note: '' });
    createExpense(db, { date, head: 'Gas', forId: 'factory', amount: 1850, mode: 'UPI', note: 'Cylinder' });
    if (d === 3) createExpense(db, { date, head: 'Electricity', forId: 'factory', amount: 12400, mode: 'Bank', note: '' });
    if (d === 2) createExpense(db, { date, head: 'Van repair', forId: 'v-c2', amount: 3600, mode: 'Cash', note: 'Brake work' });
    if (d > 0) db.dayCloses.push(date);
  }
  db.advances.push({ id: uid(), date: addDays(today, -1), empId: 'e-pk2', amount: 1000, note: '' });
  createPayment(db, { date: addDays(today, -2), partyType: 'supplier', partyId: 's-grocery', amount: 10000, mode: 'Bank', note: '' });
  db.orders[addDays(today, 1)] = Object.fromEntries(db.vehicles.filter((v) => v.id !== 'v-dd').map((v) => [v.id, Object.fromEntries(db.products.map((p) => [p.id, ({ 'p-bread': 420, 'p-creambun': 90, 'p-creambun4': 14, 'p-bun5': 8, 'p-bun2': 20, 'p-samosa4': 25 }[p.id])]))]));
  db.demo = true;
  return db;
}

function mulberry(a) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- pure calculations
export function productCost(db, p) {
  const per = sum(Object.entries(p.recipe || {}), ([mid, q]) => {
    const m = db.materials.find((x) => x.id === mid);
    return m ? q * m.rate : 0;
  });
  return p.ppb ? per / p.ppb : 0;
}

export function batchCost(db, p, batches) {
  return productCost(db, p) * p.ppb * batches;
}

export function materialStock(db, mid) {
  const m = db.materials.find((x) => x.id === mid);
  const bought = sum(db.purchases.flatMap((pb) => pb.items.filter((i) => i.matId === mid)), (i) => i.qty);
  const used = sum(db.production, (pr) => (pr.usage?.[mid] || 0));
  const adj = sum(db.materials.find((x) => x.id === mid)?.adjustments || [], (a) => a.qty);
  return (m?.opening || 0) + bought - used + adj;
}

export function finishedStock(db, pid) {
  const made = sum(db.production.filter((p) => p.productId === pid), (p) => p.good);
  const out = sum(db.loads.flatMap((l) => l.items.filter((i) => i.productId === pid)), (i) => i.qty + (i.free || 0));
  return made - out;
}

export function vehicleBalance(db, vid) {
  const v = db.vehicles.find((x) => x.id === vid);
  if (!v) return 0;
  if (v.type === 'company') {
    // company van: money owed by its shops (credit bills minus shop payments)
    return sum(db.shops.filter((s) => s.vehicleId === vid), (s) => shopBalance(db, s.id));
  }
  const billed = sum(db.loads.filter((l) => l.vehicleId === vid), (l) => l.total);
  const paid = sum(db.payments.filter((p) => p.partyType === 'vehicle' && p.partyId === vid), (p) => p.amount);
  return (v.opening || 0) + billed - paid;
}

export function shopBalance(db, sid) {
  const sh = db.shops.find((s) => s.id === sid);
  const credit = sum(db.shopBills.filter((b) => b.shopId === sid && b.mode === 'Credit'), (b) => b.total);
  const paid = sum(db.payments.filter((p) => p.partyType === 'shop' && p.partyId === sid), (p) => p.amount);
  return (sh?.opening || 0) + credit - paid;
}

export function supplierBalance(db, sid) {
  const s = db.suppliers.find((x) => x.id === sid);
  const credit = sum(db.purchases.filter((p) => p.supplierId === sid && p.payStatus === 'credit'), (p) => p.total);
  const paid = sum(db.payments.filter((p) => p.partyType === 'supplier' && p.partyId === sid), (p) => p.amount);
  return (s?.opening || 0) + credit - paid;
}

export function vehicleLedger(db, vid) {
  const v = db.vehicles.find((x) => x.id === vid);
  const rows = [];
  if (v?.type === 'company') {
    db.shopBills.filter((b) => b.vehicleId === vid && b.mode === 'Credit').forEach((b) => rows.push({ date: b.date, text: `Shop bill ${b.no} · ${shopName(db, b.shopId)}`, debit: b.total, credit: 0, t: b.createdAt }));
    db.payments.filter((p) => p.partyType === 'shop' && db.shops.find((s) => s.id === p.partyId)?.vehicleId === vid).forEach((p) => rows.push({ date: p.date, text: `Payment · ${p.mode} · ${shopName(db, p.partyId)}`, debit: 0, credit: p.amount, t: p.createdAt }));
  } else {
    db.loads.filter((l) => l.vehicleId === vid).forEach((l) => rows.push({ date: l.date, text: `Invoice ${l.no}`, debit: l.total, credit: 0, t: l.createdAt }));
    db.payments.filter((p) => p.partyType === 'vehicle' && p.partyId === vid).forEach((p) => rows.push({ date: p.date, text: `Payment · ${p.mode}${p.note ? ' · ' + p.note : ''}`, debit: 0, credit: p.amount, t: p.createdAt }));
  }
  rows.sort((a, b) => (a.date === b.date ? (a.t || 0) - (b.t || 0) : a.date < b.date ? -1 : 1));
  let bal = v?.type === 'company' ? sum(db.shops.filter((s) => s.vehicleId === vid), (s) => s.opening || 0) : v?.opening || 0;
  const out = [{ date: '', text: 'Opening balance', debit: 0, credit: 0, balance: bal }];
  rows.forEach((r) => { bal += r.debit - r.credit; out.push({ ...r, balance: bal }); });
  return out;
}

export function supplierLedger(db, sid) {
  const s = db.suppliers.find((x) => x.id === sid);
  const rows = [];
  db.purchases.filter((p) => p.supplierId === sid).forEach((p) => rows.push({ date: p.date, text: `Purchase ${p.no}${p.payStatus === 'paid' ? ' · paid now' : ''}`, debit: p.payStatus === 'credit' ? p.total : 0, credit: 0, t: p.createdAt, info: p.total }));
  db.payments.filter((p) => p.partyType === 'supplier' && p.partyId === sid).forEach((p) => rows.push({ date: p.date, text: `Payment · ${p.mode}`, debit: 0, credit: p.amount, t: p.createdAt }));
  rows.sort((a, b) => (a.date === b.date ? (a.t || 0) - (b.t || 0) : a.date < b.date ? -1 : 1));
  let bal = s?.opening || 0;
  const out = [{ date: '', text: 'Opening balance', debit: 0, credit: 0, balance: bal }];
  rows.forEach((r) => { bal += r.debit - r.credit; out.push({ ...r, balance: bal }); });
  return out;
}

export const shopName = (db, id) => db.shops.find((s) => s.id === id)?.name || 'Shop';
export const vehicleName = (db, id) => db.vehicles.find((s) => s.id === id)?.name || (id === 'factory' ? 'Factory' : '–');
export const productName = (db, id) => db.products.find((s) => s.id === id)?.name || '–';

export function dayStats(db, date) {
  const prod = db.production.filter((p) => p.date === date);
  const loads = db.loads.filter((l) => l.date === date);
  const rets = db.returns.filter((r) => r.date === date);
  const invoiceSales = sum(loads.filter((l) => l.kind === 'invoice'), (l) => l.total);
  const shopSales = sum(db.shopBills.filter((b) => b.date === date), (b) => b.total);
  const collected = sum(db.payments.filter((p) => p.date === date && p.partyType !== 'supplier'), (p) => p.amount) +
    sum(db.shopBills.filter((b) => b.date === date && b.mode !== 'Credit'), (b) => b.total);
  return {
    produced: sum(prod, (p) => p.total),
    good: sum(prod, (p) => p.good),
    waste: sum(prod, (p) => p.waste),
    batches: sum(prod, (p) => p.batches),
    prodCost: sum(prod, (p) => p.cost),
    loaded: sum(loads.flatMap((l) => l.items), (i) => i.qty + (i.free || 0)),
    sales: invoiceSales + shopSales,
    invoiceSales,
    shopSales,
    collected,
    returned: sum(rets.flatMap((r) => r.items), (i) => i.qty),
    returnLoss: sum(rets, (r) => r.lossCost),
    returnSaleLoss: sum(rets, (r) => r.lossSale),
    expenses: sum(db.expenses.filter((e) => e.date === date), (e) => e.amount),
  };
}

export function periodFilter(period, date, today) {
  if (period === 'Today') return date === today;
  if (period === 'Week') return date > addDays(today, -7) && date <= today;
  if (period === 'Month') return monthKey(date) === monthKey(today);
  if (period === 'Year') return date.slice(0, 4) === today.slice(0, 4);
  return true;
}

export function profitLoss(db, period, today = todayStr()) {
  const f = (d) => periodFilter(period, d, today);
  const sales = sum(db.loads.filter((l) => f(l.date) && l.kind === 'invoice'), (l) => l.total) + sum(db.shopBills.filter((b) => f(b.date)), (b) => b.total);
  const material = sum(db.production.filter((p) => f(p.date)), (p) => p.cost);
  const returnLoss = sum(db.returns.filter((r) => f(r.date)), (r) => r.lossCost);
  const expenses = sum(db.expenses.filter((e) => f(e.date)), (e) => e.amount);
  const wages = sum(db.salaryRuns.filter((s) => f(s.date)), (s) => s.net);
  return { sales, material, returnLoss, expenses, wages, net: sales - material - expenses - wages };
}

export function vanCashExpected(db, vid, date) {
  return sum(db.shopBills.filter((b) => b.vehicleId === vid && b.date === date && b.mode === 'Cash'), (b) => b.total);
}

export function partnerBalance(db, pid) {
  return sum(db.partnerEntries.filter((e) => e.partnerId === pid), (e) => (e.kind === 'Drawing' ? -e.amount : e.kind === 'Loan to business' ? 0 : e.amount));
}

export function pendingReplacements(db, vid) {
  return db.returns.filter((r) => r.vehicleId === vid && r.replace && !r.replacedIn);
}

// ---------------------------------------------------------------- mutations (operate on a draft copy)
const now = () => Date.now();

export function createProduction(db, e) {
  const p = db.products.find((x) => x.id === e.productId);
  const batches = Number(e.batches) || 0;
  const total = p.ppb * batches;
  const waste = Math.min(total, Number(e.waste) || 0);
  const usage = Object.fromEntries(Object.entries(p.recipe).map(([mid, q]) => [mid, q * batches]));
  const rec = { id: uid(), createdAt: now(), date: e.date, shift: e.shift, productId: p.id, batches, total, waste, good: total - waste, staff: e.staff || [], note: e.note || '', usage, cost: batchCost(db, p, batches) };
  db.production.push(rec);
  return rec;
}

export function createPurchase(db, e) {
  const items = e.items.filter((i) => i.matId && Number(i.qty) > 0).map((i) => ({ matId: i.matId, qty: Number(i.qty), rate: Number(i.rate) || 0 }));
  db.counters.purchase += 1;
  const rec = { id: uid(), createdAt: now(), no: 'PB-' + String(db.counters.purchase).padStart(4, '0'), date: e.date, supplierId: e.supplierId, billNo: e.billNo || '', items, payStatus: e.payStatus, mode: e.mode, total: sum(items, (i) => i.qty * i.rate) };
  // update latest material rate
  items.forEach((i) => { const m = db.materials.find((x) => x.id === i.matId); if (m && i.rate) m.rate = i.rate; });
  db.purchases.push(rec);
  return rec;
}

export function createLoad(db, e) {
  const v = db.vehicles.find((x) => x.id === e.vehicleId);
  const kind = v.type === 'company' ? 'transfer' : 'invoice';
  const pending = pendingReplacements(db, v.id);
  const free = {};
  if (e.includeReplacements !== false) pending.forEach((r) => r.items.forEach((i) => { free[i.productId] = (free[i.productId] || 0) + i.qty; }));
  const items = db.products.map((p) => {
    const it = e.items.find((i) => i.productId === p.id) || { qty: 0 };
    return { productId: p.id, qty: Number(it.qty) || 0, free: free[p.id] || 0, rate: kind === 'invoice' ? p.distPrice : p.shopPrice };
  }).filter((i) => i.qty > 0 || i.free > 0);
  db.counters.invoice += 1;
  const no = (db.settings.invoicePrefix || 'BB-') + db.counters.invoice;
  const rec = { id: uid(), createdAt: now(), no, date: e.date, vehicleId: v.id, kind, items, total: kind === 'invoice' ? sum(items, (i) => i.qty * i.rate) : 0, value: sum(items, (i) => i.qty * i.rate) };
  if (e.includeReplacements !== false) pending.forEach((r) => { r.replacedIn = rec.id; });
  db.loads.push(rec);
  return rec;
}

export function createReturn(db, e) {
  const v = db.vehicles.find((x) => x.id === e.vehicleId);
  const items = e.items.filter((i) => i.productId && Number(i.qty) > 0).map((i) => ({ productId: i.productId, qty: Number(i.qty), batchDate: i.batchDate || '' }));
  const lossCost = sum(items, (i) => productCost(db, db.products.find((p) => p.id === i.productId)) * i.qty);
  const lossSale = sum(items, (i) => { const p = db.products.find((x) => x.id === i.productId); return (v.type === 'company' ? p.shopPrice : p.distPrice) * i.qty; });
  const rec = { id: uid(), createdAt: now(), date: e.date, vehicleId: v.id, items, reason: e.reason, replace: !!e.replace, replacedIn: null, receivedBy: e.receivedBy || '', note: e.note || '', photo: e.photo || null, lossCost: e.replace ? lossCost : 0, lossSale };
  db.returns.push(rec);
  return rec;
}

export function createPayment(db, e) {
  const rec = { id: uid(), createdAt: now(), date: e.date, partyType: e.partyType, partyId: e.partyId, amount: Number(e.amount) || 0, mode: e.mode, note: e.note || '' };
  db.payments.push(rec);
  return rec;
}

export function createShopBill(db, e) {
  db.counters.bill += 1;
  const items = e.items.filter((i) => Number(i.qty) > 0).map((i) => ({ productId: i.productId, qty: Number(i.qty), rate: Number(i.rate) }));
  const rec = { id: uid(), createdAt: now(), no: 'SB-' + db.counters.bill, date: e.date, vehicleId: e.vehicleId, shopId: e.shopId, items, mode: e.mode, total: sum(items, (i) => i.qty * i.rate) };
  db.shopBills.push(rec);
  return rec;
}

export function createSettlement(db, e) {
  const expected = vanCashExpected(db, e.vehicleId, e.date);
  const rec = { id: uid(), createdAt: now(), date: e.date, vehicleId: e.vehicleId, expected, cashCounted: Number(e.cashCounted) || 0, diff: (Number(e.cashCounted) || 0) - expected, unsold: e.unsold || {}, note: e.note || '' };
  db.settlements = db.settlements.filter((s) => !(s.date === e.date && s.vehicleId === e.vehicleId));
  db.settlements.push(rec);
  return rec;
}

export function createExpense(db, e) {
  const rec = { id: uid(), createdAt: now(), date: e.date, head: e.head, forId: e.forId, amount: Number(e.amount) || 0, mode: e.mode, note: e.note || '' };
  db.expenses.push(rec);
  return rec;
}

// ---------------------------------------------------------------- React store
const Ctx = createContext(null);

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignore */ }
  return demoDB();
}

export function StoreProvider({ children }) {
  const [db, setDb] = useState(load);
  const [toast, setToast] = useState(null);
  const dbRef = useRef(db);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* storage full */ }
  }, [db]);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // run a mutation on a deep copy, then save it
  const mutate = useCallback((fn, msg) => {
    const draft = structuredClone(dbRef.current);
    const result = fn(draft);
    dbRef.current = draft;
    setDb(draft);
    if (msg) setToast({ msg, kind: 'ok', id: uid() });
    return result;
  }, []);

  const notify = useCallback((msg, kind = 'ok') => setToast({ msg, kind, id: uid() }), []);

  const value = useMemo(() => ({ db, mutate, notify, toast, today: todayStr(), replaceDB: (next) => { dbRef.current = next; setDb(next); } }), [db, mutate, notify, toast]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);
