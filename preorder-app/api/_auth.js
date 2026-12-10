// Staff sign-in: hashed PINs, a random session token kept only in an
// HttpOnly cookie, and a role check for every staff request.
import { scrypt, randomBytes, timingSafeEqual, createHash, randomInt } from 'node:crypto';
import { promisify } from 'node:util';
import { can } from '../shared/roles.js';
import { sessionStaff } from './_staffStore.js';

const scryptAsync = promisify(scrypt);
const COOKIE = 'vdd_staff';

export async function hashSecret(secret) {
  const salt = randomBytes(16);
  const key = await scryptAsync(String(secret), salt, 32);
  return `${salt.toString('hex')}:${key.toString('hex')}`;
}
export async function verifySecret(secret, stored) {
  const [saltHex, keyHex] = String(stored || '').split(':');
  if (!saltHex || !keyHex || keyHex.length !== 64) return false;
  const key = await scryptAsync(String(secret), Buffer.from(saltHex, 'hex'), 32);
  return timingSafeEqual(key, Buffer.from(keyHex, 'hex'));
}
export const newSetupCode = () => String(randomInt(0, 1000000)).padStart(6, '0');
export const tokenHash = (token) => createHash('sha256').update(String(token)).digest('hex');

// The kitchen tablet and riders' phones sign in once per shift; owners and
// the manager stay signed in for a week on their own devices.
export const sessionHours = (role) => (role === 'owner' || role === 'manager' ? 24 * 7 : 16);

export function newSessionCookie(role) {
  const token = randomBytes(32).toString('base64url');
  const hours = sessionHours(role);
  return { token, expiresAt: new Date(Date.now() + hours * 3600000), cookie: `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${hours * 3600}` };
}
export const clearCookie = `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

export function cookieToken(req) {
  const m = String(req.headers?.cookie || '').match(/(?:^|;\s*)vdd_staff=([A-Za-z0-9_-]{20,})/);
  return m ? m[1] : '';
}

// A change must come from our own pages, not from another website.
export function sameOrigin(req) {
  const origin = req.headers?.origin;
  if (!origin) return true; // same-origin GETs and some same-origin POSTs omit it
  try { return new URL(origin).host === (req.headers['x-forwarded-host'] || req.headers.host); } catch { return false; }
}

// Returns the signed-in person if they may do `what`; otherwise answers the
// request with 401 (not signed in) or 403 (not allowed) and returns null.
export async function requireStaff(req, res, what) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'GET' && !sameOrigin(req)) { res.status(403).json({ error: 'Not allowed.' }); return null; }
  const token = cookieToken(req);
  const staff = token ? await sessionStaff(tokenHash(token)) : null;
  if (!staff) { res.status(401).json({ error: 'Please sign in.' }); return null; }
  if (what && !can(staff.role, what)) { res.status(403).json({ error: 'Your role cannot do this.' }); return null; }
  return staff;
}
