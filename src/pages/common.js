import { vehicleBalance } from '../store.jsx';
import { sum } from '../utils.js';

export function vanToday(db, v, today) {
  const load = db.loads.filter((l) => l.date === today && l.vehicleId === v.id);
  const loaded = sum(load.flatMap((l) => l.items), (i) => i.qty + (i.free || 0));
  const value = sum(load, (l) => (l.kind === 'invoice' ? l.total : l.value));
  if (!load.length) return { status: 'Not loaded', kind: 'soft', loaded, value };
  if (v.type === 'company') {
    const settled = db.settlements.some((s) => s.date === today && s.vehicleId === v.id);
    const sold = sum(db.shopBills.filter((b) => b.date === today && b.vehicleId === v.id), (b) => b.total);
    return settled ? { status: 'Settled', kind: 'ok', loaded, value: sold } : { status: 'On route', kind: 'lime', loaded, value: sold };
  }
  const bal = vehicleBalance(db, v.id);
  if (v.payMode === 'cash') return bal > 0 ? { status: 'Payment due', kind: 'warn', loaded, value } : { status: 'Paid', kind: 'ok', loaded, value };
  if (v.creditLimit && bal > v.creditLimit) return { status: 'Over limit', kind: 'bad', loaded, value };
  return { status: 'On credit', kind: 'warn', loaded, value };
}

export function returnRate(db, vid, filter) {
  const loaded = sum(db.loads.filter((l) => l.vehicleId === vid && filter(l.date)).flatMap((l) => l.items), (i) => i.qty + (i.free || 0));
  const returned = sum(db.returns.filter((r) => r.vehicleId === vid && filter(r.date)).flatMap((r) => r.items), (i) => i.qty);
  const loss = sum(db.returns.filter((r) => r.vehicleId === vid && filter(r.date)), (r) => r.lossCost);
  return { loaded, returned, loss, rate: loaded ? Number(((returned / loaded) * 100).toFixed(1)) : 0 };
}

export const SHIFTS = ['Night', 'Morning', 'Evening'];
export const PAY_MODES = ['Cash', 'UPI', 'Bank'];
export const RETURN_REASONS = ['Damaged', 'Expired', 'Customer return'];
export const EXPENSE_HEADS = ['Diesel', 'Van repair', 'Electricity', 'Gas', 'Rent', 'Salary advance', 'Maintenance', 'Other'];
