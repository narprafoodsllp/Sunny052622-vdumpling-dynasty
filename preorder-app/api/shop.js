import { shopState, fail } from './_lib.js';

// Public: whether ordering is paused and which runs are full.
export default async function handler(req, res) {
  try {
    res.setHeader('cache-control', 'no-store');
    return res.status(200).json(await shopState());
  } catch (err) {
    return fail(res, err);
  }
}
