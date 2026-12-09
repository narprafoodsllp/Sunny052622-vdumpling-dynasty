import test from 'node:test';
import assert from 'node:assert/strict';
import { nextRuns, formatTime, todayIST } from './slots.js';

// 17:59 IST on 9 Dec 2026 = 12:29 UTC
const at = (istHHMM, day = '2026-12-09') => new Date(`${day}T${istHHMM}:00+05:30`);

test('before every cut-off, all runs are today', () => {
  const runs = nextRuns(at('17:59'));
  assert.deepEqual(runs.map((r) => r.serviceDate), ['2026-12-09', '2026-12-09', '2026-12-09']);
  assert.deepEqual(runs.map((r) => r.cutoff), ['18:00', '18:30', '19:00']);
});

test('at the cut-off minute the run rolls to tomorrow', () => {
  const runs = nextRuns(at('18:00'));
  assert.equal(runs[0].serviceDate, '2026-12-10');
  assert.equal(runs[1].serviceDate, '2026-12-09');
});

test('late evening, every run is tomorrow', () => {
  const runs = nextRuns(at('23:30'));
  assert.ok(runs.every((r) => r.serviceDate === '2026-12-10' && !r.isToday));
});

test('just after midnight IST, runs are for the new day', () => {
  const runs = nextRuns(at('00:10', '2026-12-10'));
  assert.ok(runs.every((r) => r.serviceDate === '2026-12-10' && r.isToday));
  assert.equal(todayIST(at('00:10', '2026-12-10')), '2026-12-10');
});

test('month end rolls over correctly', () => {
  const runs = nextRuns(at('21:00', '2026-12-31'));
  assert.equal(runs[0].serviceDate, '2027-01-01');
});

test('formatTime', () => {
  assert.equal(formatTime('18:30'), '6:30 PM');
  assert.equal(formatTime('00:05'), '12:05 AM');
  assert.equal(formatTime('12:00'), '12:00 PM');
});
