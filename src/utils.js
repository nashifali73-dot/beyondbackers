// Small helpers shared across the app.

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

export function todayStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(dateStr, n) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return todayStr(new Date(y, m - 1, d + n));
}

export function fmtDate(dateStr, opts = { day: '2-digit', month: 'short' }) {
  if (!dateStr) return '–';
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', opts);
}

export function longDate(dateStr) {
  return fmtDate(dateStr, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export const monthKey = (dateStr) => dateStr.slice(0, 7);

export function inr(n, dec = 0) {
  const v = Number(n) || 0;
  const s = Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return (v < 0 ? '− ₹' : '₹') + s;
}

export function num(n, dec = 0) {
  return (Number(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: dec });
}

export const pct = (a, b, dec = 1) => (b ? Number(((a / b) * 100).toFixed(dec)) : 0);

export const sum = (arr, f = (x) => x) => arr.reduce((s, x) => s + (Number(f(x)) || 0), 0);

export function downloadCSV(filename, rows) {
  const esc = (c) => {
    const s = String(c ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = rows.map((r) => r.map(esc).join(',')).join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename.endsWith('.csv') ? filename : filename + '.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function downloadJSON(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function whatsapp(text, phone = '') {
  const p = String(phone).replace(/\D/g, '');
  const target = p ? `https://wa.me/${p.length === 10 ? '91' + p : p}` : 'https://wa.me/';
  window.open(`${target}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
}

export function initials(name = '') {
  const w = name.split(/\s+/).filter(Boolean);
  if (!w.length) return '?';
  return (w.length === 1 ? w[0].slice(0, 2) : w[0][0] + w[1][0]).toUpperCase();
}
