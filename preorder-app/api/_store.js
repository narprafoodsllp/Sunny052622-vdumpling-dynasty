// Order storage. Uses Neon Postgres when DATABASE_URL is set; otherwise an
// in-memory store so the app can be run locally without a database.
import { neon } from '@neondatabase/serverless';

const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;
const mem = (globalThis.__vddOrders ||= new Map());

export const usingDatabase = Boolean(sql);

export async function insertOrder(o) {
  if (!sql) { mem.set(o.id, { ...o, status: 'pending', kitchen_status: 'new', created_at: new Date().toISOString(), paid_at: null }); return; }
  await sql`insert into orders (id, service_date, drop_id, name, phone, hostel, items, subtotal, amount)
            values (${o.id}, ${o.service_date}, ${o.drop_id}, ${o.name}, ${o.phone}, ${o.hostel}, ${JSON.stringify(o.items)}::jsonb, ${o.subtotal}, ${o.amount})`;
}

export async function getOrder(id) {
  if (!sql) return mem.get(id) || null;
  const rows = await sql`select id, to_char(service_date, 'YYYY-MM-DD') as service_date, drop_id, name, phone, hostel,
                                items, subtotal, amount, status, kitchen_status, created_at, paid_at from orders where id = ${id}`;
  return rows[0] || null;
}

export async function setStatus(id, status) {
  if (!sql) { const o = mem.get(id); if (o) { o.status = status; if (status === 'paid') o.paid_at = new Date().toISOString(); } return; }
  if (status === 'paid') await sql`update orders set status = 'paid', paid_at = now() where id = ${id} and status <> 'paid'`;
  else await sql`update orders set status = ${status} where id = ${id} and status = 'pending'`;
}

export async function paidOrdersFor(serviceDate) {
  if (!sql) return [...mem.values()].filter((o) => o.service_date === serviceDate && o.status === 'paid');
  return sql`select id, to_char(service_date, 'YYYY-MM-DD') as service_date, drop_id, name, phone, hostel, items, subtotal, amount, kitchen_status, paid_at
             from orders where service_date = ${serviceDate} and status = 'paid' order by paid_at`;
}

// Kitchen progress for a paid order: accepted (bell stops) then ready (packed).
export async function setKitchenStatus(id, kitchenStatus) {
  if (!sql) { const o = mem.get(id); if (!o || o.status !== 'paid') return false; o.kitchen_status = kitchenStatus; return true; }
  const rows = kitchenStatus === 'accepted'
    ? await sql`update orders set kitchen_status = 'accepted', accepted_at = coalesce(accepted_at, now()) where id = ${id} and status = 'paid' returning id`
    : await sql`update orders set kitchen_status = 'ready', accepted_at = coalesce(accepted_at, now()), ready_at = now() where id = ${id} and status = 'paid' returning id`;
  return rows.length > 0;
}
