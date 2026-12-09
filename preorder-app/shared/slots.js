import { DROPS, CUTOFF_MINUTES, ORDER_OPENS } from './config.js';

const IST_OFFSET_MIN = 330;
const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const pad = (n) => String(n).padStart(2, '0');

// The same instant shifted so its UTC fields read as India time.
const istClock = (now) => new Date(now.getTime() + IST_OFFSET_MIN * 60000);
const ymd = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

export function formatTime(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
}

function minusMinutes(hhmm, minutes) {
  const t = toMin(hhmm) - minutes;
  return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
}

// Today's runs and whether each can still be ordered. Orders are for the
// same evening only: 'early' before ordering opens, 'open' until the run's
// cut-off, then 'closed' until tomorrow.
export function todayRuns(now = new Date()) {
  const ist = istClock(now);
  const nowMin = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  const serviceDate = ymd(ist);
  return DROPS.map((d) => {
    const cutoff = minusMinutes(d.time, CUTOFF_MINUTES);
    const state = nowMin < toMin(ORDER_OPENS) ? 'early' : nowMin < toMin(cutoff) ? 'open' : 'closed';
    return { ...d, cutoff, serviceDate, state, open: state === 'open' };
  });
}

// What to tell a customer who cannot order for a run right now.
export function closedMessage(run) {
  const window = `${formatTime(ORDER_OPENS)} to ${formatTime(run.cutoff)}`;
  return run.state === 'early'
    ? `Orders for ${run.name} open today at ${formatTime(ORDER_OPENS)} and close at ${formatTime(run.cutoff)}.`
    : `Orders for ${run.name} are closed for today. The cut-off was ${formatTime(run.cutoff)}. You can order tomorrow from ${window}.`;
}

export function todayIST(now = new Date()) {
  return ymd(istClock(now));
}
