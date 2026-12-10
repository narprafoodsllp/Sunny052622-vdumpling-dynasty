// Staff, sign-in sessions and the action log. Neon Postgres when DATABASE_URL
// is set; otherwise in memory for local runs.
import { neon } from '@neondatabase/serverless';

const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;
const mem = (globalThis.__vddStaff ||= { staff: [], sessions: new Map(), audit: [], seq: 0 });
const now = () => new Date();

export async function listStaff() {
  if (!sql) return mem.staff.map((s) => ({ ...s }));
  return sql`select * from staff order by active desc, role, name`;
}
export async function staffByPhone(phone) {
  if (!sql) return mem.staff.find((s) => s.phone === phone) || null;
  return (await sql`select * from staff where phone = ${phone}`)[0] || null;
}
export async function addStaff({ name, phone, role, setupHash, setupExpires }) {
  if (!sql) { const s = { id: ++mem.seq, name, phone, role, pin_hash: null, setup_hash: setupHash, setup_expires: setupExpires, active: true, failed: 0, locked_until: null, created_at: now() }; mem.staff.push(s); return s; }
  return (await sql`insert into staff (name, phone, role, setup_hash, setup_expires) values (${name}, ${phone}, ${role}, ${setupHash}, ${setupExpires}) returning *`)[0];
}
// A fresh setup code wipes the old PIN and signs the person out everywhere.
export async function resetStaff(id, { name, role, setupHash, setupExpires }) {
  if (!sql) { const s = mem.staff.find((x) => x.id === id); Object.assign(s, { name, role, pin_hash: null, setup_hash: setupHash, setup_expires: setupExpires, active: true, failed: 0, locked_until: null }); }
  else await sql`update staff set name = ${name}, role = ${role}, pin_hash = null, setup_hash = ${setupHash}, setup_expires = ${setupExpires}, active = true, failed = 0, locked_until = null where id = ${id}`;
  await endSessionsFor(id);
}
export async function setPin(id, pinHash) {
  if (!sql) { Object.assign(mem.staff.find((x) => x.id === id), { pin_hash: pinHash, setup_hash: null, setup_expires: null, failed: 0, locked_until: null }); return; }
  await sql`update staff set pin_hash = ${pinHash}, setup_hash = null, setup_expires = null, failed = 0, locked_until = null where id = ${id}`;
}
export async function setActive(id, active) {
  if (!sql) mem.staff.find((x) => x.id === id).active = active;
  else await sql`update staff set active = ${active} where id = ${id}`;
  if (!active) await endSessionsFor(id);
}
// Five wrong tries in a row lock the account for 15 minutes.
export async function recordFail(id) {
  if (!sql) { const s = mem.staff.find((x) => x.id === id); s.failed += 1; if (s.failed >= 5) { s.locked_until = new Date(Date.now() + 15 * 60000); s.failed = 0; } return; }
  await sql`update staff set locked_until = case when failed + 1 >= 5 then now() + interval '15 minutes' else locked_until end,
                              failed = case when failed + 1 >= 5 then 0 else failed + 1 end where id = ${id}`;
}
export async function clearFails(id) {
  if (!sql) { Object.assign(mem.staff.find((x) => x.id === id), { failed: 0, locked_until: null }); return; }
  await sql`update staff set failed = 0, locked_until = null where id = ${id}`;
}

export async function createSession(tokenHash, staffId, expiresAt) {
  if (!sql) { mem.sessions.set(tokenHash, { staff_id: staffId, expires_at: expiresAt }); return; }
  await sql`delete from staff_sessions where expires_at < now()`;
  await sql`insert into staff_sessions (token_hash, staff_id, expires_at) values (${tokenHash}, ${staffId}, ${expiresAt})`;
}
export async function sessionStaff(tokenHash) {
  if (!sql) { const x = mem.sessions.get(tokenHash); const s = x && new Date(x.expires_at) > now() && mem.staff.find((p) => p.id === x.staff_id && p.active); return s ? { id: s.id, name: s.name, role: s.role, phone: s.phone } : null; }
  return (await sql`select s.id, s.name, s.role, s.phone from staff_sessions x join staff s on s.id = x.staff_id
                    where x.token_hash = ${tokenHash} and x.expires_at > now() and s.active`)[0] || null;
}
export async function endSession(tokenHash) {
  if (!sql) { mem.sessions.delete(tokenHash); return; }
  await sql`delete from staff_sessions where token_hash = ${tokenHash}`;
}
export async function endSessionsFor(staffId) {
  if (!sql) { for (const [k, v] of mem.sessions) if (v.staff_id === staffId) mem.sessions.delete(k); return; }
  await sql`delete from staff_sessions where staff_id = ${staffId}`;
}

export async function audit(staff, action, detail = {}) {
  try {
    if (!sql) { mem.audit.push({ at: now(), staff_id: staff?.id ?? null, staff_name: staff?.name || 'system', action, detail }); return; }
    await sql`insert into audit_log (staff_id, staff_name, action, detail) values (${staff?.id ?? null}, ${staff?.name || 'system'}, ${action}, ${JSON.stringify(detail)}::jsonb)`;
  } catch (err) { console.error('audit failed', err?.message); }
}
export async function recentAudit(limit = 100) {
  if (!sql) return mem.audit.slice(-limit).reverse();
  return sql`select at, staff_name, action, detail from audit_log order by at desc limit ${limit}`;
}
