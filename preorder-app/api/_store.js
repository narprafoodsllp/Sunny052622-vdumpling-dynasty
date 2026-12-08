// Order storage. Uses Neon Postgres when DATABASE_URL is set; otherwise an
// in-memory store so the app can be run locally without a database.
import { neon } from '@neondatabase/serverless';

const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;
const mem = (globalThis.__vddOrders ||= new Map());

export const usingDatabase = Boolean(sql);

export async function insertOrder(o) {
  if (!sql) { mem.set(o.id, { ...o, status: 'pending', created_at: new Date().toISOString(), paid_at: null }); return; }
  await sql`insert into orders (id, service_date, drop_id, name, phone, hostel, items, amount)
            values (${o.id}, ${o.service_date}, ${o.drop_id}, ${o.name}, ${o.phone}, ${o.hostel}, ${JSON.stringify(o.items)}::jsonb, ${o.amount})`;
}

export async function getOrder(id) {
  if (!sql) return mem.get(id) || null;
  const rows = await sql`select id, to_char(service_date, 'YYYY-MM-DD') as service_date, drop_id, name, phone, hostel,
                                items, amount, status, created_at, paid_at from orders where id = ${id}`;
  return rows[0] || null;
}

export async function setStatus(id, status) {
  if (!sql) { const o = mem.get(id); if (o) { o.status = status; if (status === 'paid') o.paid_at = new Date().toISOString(); } return; }
  if (status === 'paid') await sql`update orders set status = 'paid', paid_at = now() where id = ${id} and status <> 'paid'`;
  else await sql`update orders set status = ${status} where id = ${id} and status = 'pending'`;
}

export async function paidOrdersFor(serviceDate) {
  if (!sql) return [...mem.values()].filter((o) => o.service_date === serviceDate && o.status === 'paid');
  return sql`select id, to_char(service_date, 'YYYY-MM-DD') as service_date, drop_id, name, phone, hostel, items, amount, paid_at
             from orders where service_date = ${serviceDate} and status = 'paid' order by paid_at`;
}
