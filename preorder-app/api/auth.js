import { timingSafeEqual } from 'node:crypto';
import { cleanPhone, validPhone, pinProblem } from '../shared/roles.js';
import { listStaff, staffByPhone, addStaff, setPin, createSession, endSession, sessionStaff, audit } from './_staffStore.js';
import { hashSecret, verifySecret, newSetupCode, newSessionCookie, clearCookie, cookieToken, tokenHash, sameOrigin } from './_auth.js';
import { fail, limit, callerIp, TooMany } from './_lib.js';
import { hit, hitsSoFar, clearHits } from './_store.js';

const WRONG = 'Wrong mobile number or PIN.';
const WRONG_CODE = 'Wrong or expired setup code. Ask an owner for a new one.';
// Wrong tries are counted per mobile number and device address, so a stranger
// guessing from elsewhere cannot lock a real person out, and every number,
// staff or not, gets the same answers. A second, higher count per number
// stops guessing spread over many addresses.
const WINDOW = 900;
const LOCKED = 'Too many wrong tries. Please try again in 15 minutes.';

function adminKeyOk(given) {
  const want = process.env.ADMIN_KEY || '';
  const a = Buffer.from(String(given || '')), b = Buffer.from(want);
  return want.length >= 10 && a.length === b.length && timingSafeEqual(a, b);
}

// GET: who is signed in. POST { action }: login | setpin | logout | firstowner.
export default async function handler(req, res) {
  try {
    res.setHeader('cache-control', 'no-store');
    if (req.method !== 'POST') {
      const token = cookieToken(req);
      const staff = token ? await sessionStaff(tokenHash(token)) : null;
      const needsOwner = !staff && (await listStaff()).length === 0;
      return res.status(200).json({ staff: staff && { name: staff.name, role: staff.role }, needsOwner });
    }
    if (!sameOrigin(req)) return res.status(403).json({ error: 'Not allowed.' });
    const { action } = req.body || {};
    const phone = cleanPhone(req.body?.phone);

    if (action === 'logout') {
      const token = cookieToken(req);
      if (token) await endSession(tokenHash(token));
      res.setHeader('set-cookie', clearCookie);
      return res.status(200).json({ ok: true });
    }

    // Only while nobody exists yet: the admin key creates the first owner.
    if (action === 'firstowner') {
      if ((await listStaff()).length > 0) return res.status(403).json({ error: 'Setup is already done. Ask an owner to add you.' });
      await limit(`firstowner:ip:${callerIp(req)}`, 10, WINDOW);
      if (!adminKeyOk(req.body?.adminKey)) return res.status(401).json({ error: 'Wrong admin key.' });
      const name = String(req.body?.name || '').trim().slice(0, 60);
      if (!name || !validPhone(phone)) return res.status(400).json({ error: 'Enter your name and a 10-digit mobile number.' });
      const code = newSetupCode();
      const s = await addStaff({ name, phone, role: 'owner', setupHash: await hashSecret(code), setupExpires: new Date(Date.now() + 24 * 3600000) });
      await audit(s, 'first owner created');
      return res.status(200).json({ ok: true, setupCode: code });
    }

    if (action !== 'setpin' && action !== 'login') return res.status(400).json({ error: 'Bad request.' });
    const ip = callerIp(req);
    await limit(`signin:ip:${ip}`, 40, WINDOW);
    const pairKey = `signin:pair:${phone.slice(0, 12)}:${ip}`;
    const numberKey = `signin:number:${phone.slice(0, 12)}`;
    if ((await hitsSoFar(pairKey)) >= 5 || (await hitsSoFar(numberKey)) >= 30) throw new TooMany(LOCKED);
    const wrong = async (message) => { await hit(pairKey, WINDOW); await hit(numberKey, WINDOW); return res.status(401).json({ error: message }); };

    const s = validPhone(phone) ? await staffByPhone(phone) : null;
    if (!s || !s.active) { await hashSecret('000000'); return wrong(action === 'setpin' ? WRONG_CODE : WRONG); } // same effort and same answers either way

    if (action === 'setpin') {
      const okCode = s.setup_hash && s.setup_expires && new Date(s.setup_expires) > new Date() && await verifySecret(req.body?.code, s.setup_hash);
      if (!okCode) return wrong(WRONG_CODE);
      const problem = pinProblem(req.body?.pin);
      if (problem) return res.status(400).json({ error: problem });
      await setPin(s.id, await hashSecret(req.body.pin));
      await audit(s, 'PIN set');
    } else if (action === 'login') {
      if (!(await verifySecret(req.body?.pin, s.pin_hash))) { await audit(s, 'wrong PIN', { from: ip }); return wrong(WRONG); }
    }
    await clearHits(pairKey);

    const session = newSessionCookie(s.role);
    await createSession(tokenHash(session.token), s.id, session.expiresAt);
    await audit(s, 'signed in');
    res.setHeader('set-cookie', session.cookie);
    return res.status(200).json({ staff: { name: s.name, role: s.role } });
  } catch (err) {
    return fail(res, err);
  }
}
