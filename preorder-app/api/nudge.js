// Called every minute during ordering hours (see "crons" in vercel.json).
// While a paid order sits unaccepted, staff devices get the alert again.
// It reads nothing private and sends at most once every 50 seconds, so it
// needs no password.
import { todayIST } from '../shared/slots.js';
import { paidOrdersFor, getSetting, setSetting } from './_store.js';
import { pushOn, sendToAll, overdue, reminderMessage } from './_push.js';
import { fail } from './_lib.js';

export default async function handler(req, res) {
  try {
    res.setHeader('cache-control', 'no-store');
    if (!pushOn()) return res.status(200).json({ ok: true, sent: 0 });
    const last = Number(await getSetting('lastNudge', 0));
    if (Date.now() - last < 50000) return res.status(200).json({ ok: true, sent: 0 });
    const waiting = overdue(await paidOrdersFor(todayIST()));
    if (!waiting.length) return res.status(200).json({ ok: true, sent: 0 });
    await setSetting('lastNudge', Date.now());
    const sent = await sendToAll(reminderMessage(waiting.length));
    return res.status(200).json({ ok: true, sent });
  } catch (err) {
    return fail(res, err);
  }
}
