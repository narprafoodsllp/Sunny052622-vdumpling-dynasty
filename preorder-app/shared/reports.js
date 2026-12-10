// Day-end report and trends, worked out from paid orders only.
import { DROPS } from './config.js';
import { billFor } from './bill.js';

const round2 = (n) => Math.round(n * 100) / 100;

export function dayReport(orders) {
  const items = new Map();
  const campuses = DROPS.map((d) => ({ id: d.id, name: d.name, orders: 0, amount: 0 }));
  const t = { orders: orders.length, itemTotal: 0, discount: 0, taxable: 0, cgst: 0, sgst: 0, roundOff: 0, collected: 0, delivered: 0, leftAtGate: 0, notHandedOver: 0, units: 0 };
  for (const o of orders) {
    const bill = billFor(Number(o.subtotal), Number(o.discount || 0));
    t.itemTotal += bill.subtotal; t.discount += bill.discount; t.taxable += bill.taxable;
    t.cgst += bill.cgst; t.sgst += bill.sgst; t.roundOff += bill.roundOff; t.collected += Number(o.amount);
    if (o.kitchen_status === 'delivered') t.delivered += 1; else if (o.kitchen_status === 'left_with_guard') t.leftAtGate += 1; else t.notHandedOver += 1;
    const c = campuses.find((x) => x.id === o.drop_id);
    if (c) { c.orders += 1; c.amount += Number(o.amount); }
    for (const i of o.items) {
      const row = items.get(i.name) || { name: i.name, qty: 0, amount: 0 };
      row.qty += i.qty; row.amount += i.qty * i.price; items.set(i.name, row); t.units += i.qty;
    }
  }
  for (const k of ['cgst', 'sgst', 'roundOff']) t[k] = round2(t[k]);
  return { totals: t, campuses, items: [...items.values()].sort((a, b) => b.qty - a.qty || a.name.localeCompare(b.name)) };
}

const addDays = (ymd, n) => { const d = new Date(`${ymd}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
// Monday of the week a date falls in.
const weekStart = (ymd) => { const d = new Date(`${ymd}T00:00:00Z`); return addDays(ymd, -((d.getUTCDay() + 6) % 7)); };

// Every day from `from` to `to` gets a row, including days with no orders.
export function trends(orders, from, to) {
  const days = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push({ date: d, orders: 0, amount: 0 });
  const byDate = new Map(days.map((d) => [d.date, d]));
  const items = new Map();
  const campuses = DROPS.map((d) => ({ id: d.id, name: d.name, orders: 0, amount: 0 }));
  const phones = new Map();
  for (const o of orders) {
    const day = byDate.get(o.service_date);
    if (!day) continue;
    day.orders += 1; day.amount += Number(o.amount);
    const c = campuses.find((x) => x.id === o.drop_id);
    if (c) { c.orders += 1; c.amount += Number(o.amount); }
    phones.set(o.phone, (phones.get(o.phone) || 0) + 1);
    for (const i of o.items) { const row = items.get(i.name) || { name: i.name, qty: 0, amount: 0 }; row.qty += i.qty; row.amount += i.qty * i.price; items.set(i.name, row); }
  }
  const weeks = [];
  for (const d of days) {
    const start = weekStart(d.date);
    let w = weeks[weeks.length - 1];
    if (!w || w.start !== start) { w = { start, orders: 0, amount: 0 }; weeks.push(w); }
    w.orders += d.orders; w.amount += d.amount;
  }
  const totalOrders = days.reduce((s, d) => s + d.orders, 0);
  const totalAmount = days.reduce((s, d) => s + d.amount, 0);
  return {
    from, to, days, weeks, campuses,
    topItems: [...items.values()].sort((a, b) => b.qty - a.qty || a.name.localeCompare(b.name)).slice(0, 15),
    totals: { orders: totalOrders, amount: totalAmount, average: totalOrders ? Math.round(totalAmount / totalOrders) : 0,
      customers: phones.size, repeatCustomers: [...phones.values()].filter((n) => n > 1).length, daysWithOrders: days.filter((d) => d.orders > 0).length },
  };
}

export { addDays };
