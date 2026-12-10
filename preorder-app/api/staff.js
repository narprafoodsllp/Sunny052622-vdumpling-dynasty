import { ROLES, cleanPhone, validPhone } from '../shared/roles.js';
import { listStaff, staffByPhone, addStaff, resetStaff, setActive, audit, recentAudit } from './_staffStore.js';
import { requireStaff, hashSecret, newSetupCode } from './_auth.js';
import { fail } from './_lib.js';

const publicStaff = (s) => ({ id: s.id, name: s.name, phone: s.phone, role: s.role, active: s.active,
  state: !s.active ? 'removed' : s.pin_hash ? 'ready' : (s.setup_expires && new Date(s.setup_expires) > new Date() ? 'waiting' : 'expired') });

// Owners only. GET: the team and the recent action log.
// POST { add: { name, phone, role } }: add a person, or give an existing one a new setup code.
// POST { remove: id }: switch a person off and sign them out everywhere.
export default async function handler(req, res) {
  try {
    const me = await requireStaff(req, res, 'staff');
    if (!me) return undefined;
    let setupCode = '';
    if (req.method === 'POST') {
      if (req.body?.add) {
        const name = String(req.body.add.name || '').trim().slice(0, 60);
        const phone = cleanPhone(req.body.add.phone);
        const role = req.body.add.role;
        if (!name || !validPhone(phone) || !ROLES.includes(role)) return res.status(400).json({ error: 'Enter a name, a 10-digit mobile number and a role.' });
        const existing = await staffByPhone(phone);
        if (existing && existing.id === me.id) return res.status(400).json({ error: 'You cannot reset yourself. Ask the other owner.' });
        setupCode = newSetupCode();
        const fields = { name, phone, role, setupHash: await hashSecret(setupCode), setupExpires: new Date(Date.now() + 24 * 3600000) };
        if (existing) await resetStaff(existing.id, fields); else await addStaff(fields);
        await audit(me, existing ? 'staff reset' : 'staff added', { name, role, phone: `••••••${phone.slice(-4)}` });
      } else if (Number.isInteger(req.body?.remove)) {
        const all = await listStaff();
        const target = all.find((s) => s.id === req.body.remove);
        if (!target) return res.status(404).json({ error: 'Unknown person.' });
        if (target.id === me.id) return res.status(400).json({ error: 'You cannot remove yourself.' });
        if (target.role === 'owner' && all.filter((s) => s.role === 'owner' && s.active).length <= 1) return res.status(400).json({ error: 'There must always be one owner.' });
        await setActive(target.id, false);
        await audit(me, 'staff removed', { name: target.name, role: target.role });
      } else {
        return res.status(400).json({ error: 'Bad request.' });
      }
    }
    return res.status(200).json({ staff: (await listStaff()).map(publicStaff), log: await recentAudit(60), setupCode });
  } catch (err) {
    return fail(res, err);
  }
}
