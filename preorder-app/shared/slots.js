import { DROPS, CUTOFF_MINUTES } from './config.js';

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

// The next run a customer can still order for, per campus. Before today's
// cut-off that is today's run; after it, tomorrow's.
export function nextRuns(now = new Date()) {
  const ist = istClock(now);
  const nowMin = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  const today = ymd(ist);
  const tomorrow = ymd(new Date(ist.getTime() + 24 * 3600000));
  return DROPS.map((d) => {
    const cutoff = minusMinutes(d.time, CUTOFF_MINUTES);
    const isToday = nowMin < toMin(cutoff);
    return { ...d, cutoff, serviceDate: isToday ? today : tomorrow, isToday };
  });
}

export function todayIST(now = new Date()) {
  return ymd(istClock(now));
}
