import { syncOrder, publicOrder, fail, limit, callerIp } from './_lib.js';

export default async function handler(req, res) {
  try {
    const id = String(req.query?.id || '');
    if (!/^VDD-[\w-]{6,40}$/.test(id)) return res.status(400).json({ error: 'Unknown order.' });
    // A status page checks every 20 seconds, and a campus can share one address, so this is generous.
    await limit(`lookup:ip:${callerIp(req)}`, 900, 300);
    const order = await syncOrder(id);
    if (!order) return res.status(404).json({ error: 'Unknown order.' });
    res.setHeader('cache-control', 'no-store');
    return res.status(200).json(publicOrder(order));
  } catch (err) {
    return fail(res, err);
  }
}
