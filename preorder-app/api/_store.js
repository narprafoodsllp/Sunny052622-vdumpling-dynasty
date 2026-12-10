// Order storage. Uses Neon Postgres when DATABASE_URL is set; otherwise an
// in-memory store so the app can be run locally without a database.
import { neon } from '@neondatabase/serverless';

const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;
const mem = (globalThis.__vddOrders ||= new Map());

export const usingDatabase = Boolean(sql);

export async function insertOrder(o) {
  if (!sql) { mem.set(o.id, { coupon_code: null, discount: 0, ...o, status: 'pending', kitchen_status: 'new', created_at: new Date().toISOString(), paid_at: null }); return; }
  await sql`insert into orders (id, service_date, drop_id, name, phone, hostel, items, subtotal, amount, coupon_code, discount)
            values (${o.id}, ${o.service_date}, ${o.drop_id}, ${o.name}, ${o.phone}, ${o.hostel}, ${JSON.stringify(o.items)}::jsonb, ${o.subtotal}, ${o.amount}, ${o.coupon_code || null}, ${o.discount || 0})`;
}

export async function getOrder(id) {
  if (!sql) return mem.get(id) || null;
  const rows = await sql`select id, to_char(service_date, 'YYYY-MM-DD') as service_date, drop_id, name, phone, hostel,
                                items, subtotal, amount, coupon_code, discount, status, kitchen_status, created_at, paid_at from orders where id = ${id}`;
  return rows[0] || null;
}

// Returns true only when this call changed the status, so that alerts for a
// newly paid order are sent exactly once.
export async function setStatus(id, status) {
  if (!sql) {
    const o = mem.get(id);
    if (!o || o.status === status || (status !== 'paid' && o.status !== 'pending')) return false;
    o.status = status; if (status === 'paid') o.paid_at = new Date().toISOString();
    return true;
  }
  const rows = status === 'paid'
    ? await sql`update orders set status = 'paid', paid_at = now() where id = ${id} and status <> 'paid' returning id`
    : await sql`update orders set status = ${status} where id = ${id} and status = 'pending' returning id`;
  return rows.length > 0;
}

// Whether this phone number already has a paid order that used the code.
export async function couponUsedBy(code, phone) {
  if (!sql) return [...mem.values()].some((o) => o.status === 'paid' && o.coupon_code === code && o.phone === phone);
  const rows = await sql`select 1 from orders where status = 'paid' and coupon_code = ${code} and phone = ${phone} limit 1`;
  return rows.length > 0;
}

export async function paidOrdersFor(serviceDate) {
  if (!sql) return [...mem.values()].filter((o) => o.service_date === serviceDate && o.status === 'paid');
  return sql`select id, to_char(service_date, 'YYYY-MM-DD') as service_date, drop_id, name, phone, hostel, items, subtotal, amount, coupon_code, discount, kitchen_status, paid_at
             from orders where service_date = ${serviceDate} and status = 'paid' order by paid_at`;
}

export async function paidOrdersBetween(from, to) {
  if (!sql) return [...mem.values()].filter((o) => o.status === 'paid' && o.service_date >= from && o.service_date <= to);
  return sql`select id, to_char(service_date, 'YYYY-MM-DD') as service_date, drop_id, phone, items, amount
             from orders where service_date between ${from} and ${to} and status = 'paid'`;
}

// Progress of a paid order: accepted (bell stops), ready (packed), then
// delivered or left_with_guard (set by the rider at the gate).
export const KITCHEN_STEPS = ['accepted', 'ready', 'delivered', 'left_with_guard'];

export async function setKitchenStatus(id, step) {
  if (!KITCHEN_STEPS.includes(step)) return false;
  if (!sql) { const o = mem.get(id); if (!o || o.status !== 'paid') return false; const before = o.kitchen_status; o.kitchen_status = step; return { order: o, before }; }
  const done = step === 'delivered' || step === 'left_with_guard';
  // "prev" reads the row as it was before this update (same snapshot).
  const rows = await sql`
    with prev as (select kitchen_status from orders where id = ${id})
    update orders set kitchen_status = ${step},
      accepted_at  = coalesce(accepted_at, now()),
      ready_at     = case when ${step} = 'accepted' then ready_at else coalesce(ready_at, now()) end,
      delivered_at = case when ${done} then now() else delivered_at end
    where id = ${id} and status = 'paid'
    returning *, (select kitchen_status from prev) as before`;
  return rows.length ? { order: rows[0], before: rows[0].before } : false;
}

// How many paid orders each run already has on a given day.
export async function paidCounts(serviceDate) {
  const counts = {};
  if (!sql) { for (const o of mem.values()) if (o.service_date === serviceDate && o.status === 'paid') counts[o.drop_id] = (counts[o.drop_id] || 0) + 1; return counts; }
  const rows = await sql`select drop_id, count(*)::int as n from orders where service_date = ${serviceDate} and status = 'paid' group by drop_id`;
  for (const r of rows) counts[r.drop_id] = r.n;
  return counts;
}

// Small on/off settings, such as pausing new orders.
const memSettings = (globalThis.__vddSettings ||= new Map());
export async function getSetting(key, fallback) {
  if (!sql) return memSettings.has(key) ? memSettings.get(key) : fallback;
  const rows = await sql`select value from settings where key = ${key}`;
  return rows.length ? rows[0].value : fallback;
}
export async function setSetting(key, value) {
  if (!sql) { memSettings.set(key, value); return; }
  await sql`insert into settings (key, value, version) values (${key}, ${JSON.stringify(value)}::jsonb, 1)
            on conflict (key) do update set value = excluded.value, version = settings.version + 1`;
}

// Read, change and save a setting without losing someone else's change made
// at the same moment: the save only succeeds if nobody saved in between,
// otherwise it is worked out again from the fresh value.
export async function updateSetting(key, fallback, change) {
  if (!sql) { const next = await change(memSettings.has(key) ? memSettings.get(key) : fallback); memSettings.set(key, next); return next; }
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const rows = await sql`select value, version from settings where key = ${key}`;
    const next = await change(rows.length ? rows[0].value : fallback);
    const json = JSON.stringify(next);
    const saved = rows.length
      ? await sql`update settings set value = ${json}::jsonb, version = version + 1 where key = ${key} and version = ${rows[0].version} returning version`
      : await sql`insert into settings (key, value, version) values (${key}, ${json}::jsonb, 1) on conflict (key) do nothing returning version`;
    if (saved.length) return next;
  }
  throw new Error(`could not save setting ${key}`);
}

// Request limits. Counts hits for a key inside a time window and says
// whether the caller is over the limit. Shared by all server instances.
const memLimits = (globalThis.__vddLimits ||= new Map());
export async function hit(key, windowSeconds) {
  if (!sql) {
    const now = Date.now(); const cur = memLimits.get(key);
    const next = cur && cur.resetAt > now ? { count: cur.count + 1, resetAt: cur.resetAt } : { count: 1, resetAt: now + windowSeconds * 1000 };
    memLimits.set(key, next); return next.count;
  }
  if (Math.random() < 0.02) await sql`delete from rate_limits where reset_at < now() - interval '1 hour'`;
  const rows = await sql`insert into rate_limits (key, count, reset_at) values (${key}, 1, now() + make_interval(secs => ${windowSeconds}))
    on conflict (key) do update set count = case when rate_limits.reset_at < now() then 1 else rate_limits.count + 1 end,
                                    reset_at = case when rate_limits.reset_at < now() then excluded.reset_at else rate_limits.reset_at end
    returning count`;
  return rows[0].count;
}
export async function hitsSoFar(key) {
  if (!sql) { const cur = memLimits.get(key); return cur && cur.resetAt > Date.now() ? cur.count : 0; }
  const rows = await sql`select count from rate_limits where key = ${key} and reset_at > now()`;
  return rows.length ? rows[0].count : 0;
}
export async function clearHits(key) {
  if (!sql) { memLimits.delete(key); return; }
  await sql`delete from rate_limits where key = ${key}`;
}
