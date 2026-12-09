import test from 'node:test';
import assert from 'node:assert/strict';
import { todayRuns, closedMessage, formatTime, todayIST } from './slots.js';

const at = (istHHMM, day = '2026-12-09') => new Date(`${day}T${istHHMM}:00+05:30`);
const states = (t, day) => todayRuns(at(t, day)).map((r) => r.state);

test('cut-offs are 60 minutes before each run', () => {
  assert.deepEqual(todayRuns(at('13:00')).map((r) => r.cutoff), ['17:30', '18:00', '18:30']);
});

test('before noon nothing can be ordered yet', () => {
  assert.deepEqual(states('11:59'), ['early', 'early', 'early']);
  assert.deepEqual(states('00:10'), ['early', 'early', 'early']);
});

test('from noon until each cut-off the run is open', () => {
  assert.deepEqual(states('12:00'), ['open', 'open', 'open']);
  assert.deepEqual(states('17:29'), ['open', 'open', 'open']);
});

test('at the cut-off minute a run closes, others stay open', () => {
  assert.deepEqual(states('17:30'), ['closed', 'open', 'open']);
  assert.deepEqual(states('18:00'), ['closed', 'closed', 'open']);
  assert.deepEqual(states('18:30'), ['closed', 'closed', 'closed']);
});

test('late evening everything is closed and nothing rolls to tomorrow', () => {
  const runs = todayRuns(at('23:30', '2026-12-31'));
  assert.ok(runs.every((r) => r.state === 'closed' && !r.open && r.serviceDate === '2026-12-31'));
});

test('the service date is always today in India', () => {
  assert.equal(todayRuns(at('00:10', '2027-01-01'))[0].serviceDate, '2027-01-01');
  assert.equal(todayIST(at('00:10', '2027-01-01')), '2027-01-01');
});

test('closed messages say when ordering is possible', () => {
  const [niser] = todayRuns(at('18:00'));
  assert.equal(closedMessage(niser), 'Orders for NISER are closed for today. The cut-off was 5:30 PM. You can order tomorrow from 12:00 PM to 5:30 PM.');
  const [early] = todayRuns(at('09:00'));
  assert.equal(closedMessage(early), 'Orders for NISER open today at 12:00 PM and close at 5:30 PM.');
});

test('formatTime', () => {
  assert.equal(formatTime('18:30'), '6:30 PM');
  assert.equal(formatTime('00:05'), '12:05 AM');
  assert.equal(formatTime('12:00'), '12:00 PM');
});
