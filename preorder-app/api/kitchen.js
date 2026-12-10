import { DROPS } from '../shared/config.js';
import { todayIST } from '../shared/slots.js';
import { paidOrdersFor, setKitchenStatus, KITCHEN_STEPS, getSetting, setSetting, updateSetting } from './_store.js';
import { fail, baseUrl } from './_lib.js';
import { requireStaff } from './_auth.js';
import { audit } from './_staffStore.js';
import { can } from '../shared/roles.js';
import { notifyAccepted } from './_notify.js';
import { pushPublicKey, addDevice, removeDevice } from './_push.js';

// GET: paid orders for one day, grouped by campus run, for the kitchen screen.
// POST { id, status }: staff or the rider move an order along.
// POST { paused: true | false }: stop or resume taking new orders.
export default async function handler(req, res) {
  try {
    const me = await requireStaff(req, res, 'viewOrders');
    if (!me) return undefined;
    const allow = (what) => can(me.role, what) || (res.status(403).json({ error: 'Your role cannot do this.' }), false);

    if (req.method === 'POST') {
      if (typeof req.body?.paused === 'boolean') {
        if (!allow('shopSwitches')) return undefined;
        await setSetting('paused', req.body.paused);
        await audit(me, req.body.paused ? 'orders stopped' : 'orders started');
        return res.status(200).json({ ok: true, paused: req.body.paused });
      }
      if (req.body?.soldOut && Number.isInteger(req.body.soldOut.id)) {
        if (!allow('shopSwitches')) return undefined;
        await audit(me, req.body.soldOut.out === true ? 'item sold out' : 'item back in stock', { item: req.body.soldOut.id });
        const now = await updateSetting('soldOut', [], (list) => {
          const rest = list.filter((x) => x !== req.body.soldOut.id);
          return req.body.soldOut.out === true ? [...rest, req.body.soldOut.id] : rest;
        });
        return res.status(200).json({ ok: true, soldOut: now });
      }
      if (req.body?.push) {
        return (await addDevice(req.body.push)) ? res.status(200).json({ ok: true }) : res.status(400).json({ error: 'Bad request.' });
      }
      if (typeof req.body?.pushOff === 'string') { await removeDevice(req.body.pushOff); return res.status(200).json({ ok: true }); }
      const { id, status } = req.body || {};
      if (typeof id !== 'string' || !KITCHEN_STEPS.includes(status)) return res.status(400).json({ error: 'Bad request.' });
      if (!allow(status === 'accepted' || status === 'ready' ? 'kitchenSteps' : 'deliverySteps')) return undefined;
      const done = await setKitchenStatus(id, status);
      if (!done) return res.status(404).json({ error: 'Unknown order.' });
      await audit(me, `order ${status}`, { order: id });
      // Tell the customer once, the first time the kitchen accepts.
      if (status === 'accepted' && done.before === 'new') await notifyAccepted(done.order, baseUrl(req));
      return res.status(200).json({ ok: true });
    }

    const date = /^\d{4}-\d{2}-\d{2}$/.test(req.query?.date || '') ? req.query.date : todayIST();
    const orders = await paidOrdersFor(date);
    const runs = DROPS.map((d) => {
      const mine = orders.filter((o) => o.drop_id === d.id);
      const totals = new Map();
      for (const o of mine) for (const i of o.items) totals.set(i.name, (totals.get(i.name) || 0) + i.qty);
      return { ...d, orders: mine, totals: [...totals].map(([name, qty]) => ({ name, qty })).sort((a, b) => b.qty - a.qty),
               amount: mine.reduce((s, o) => s + Number(o.amount), 0) };
    });
    return res.status(200).json({ date, today: todayIST(), paused: (await getSetting('paused', false)) === true, soldOut: await getSetting('soldOut', []), pushKey: pushPublicKey(), me: { name: me.name, role: me.role }, runs });
  } catch (err) {
    return fail(res, err);
  }
}
