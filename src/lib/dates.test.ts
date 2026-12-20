import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, formatDurationMMSS, formatThaiDate, getLast7Days, isValidDateKey } from './dates';

test('validates ISO date keys accurately', () => {
  assert.equal(isValidDateKey('2026-12-20'), true);
  assert.equal(isValidDateKey('2026-02-29'), false);
  assert.equal(isValidDateKey('2024-02-29'), true);
  assert.equal(isValidDateKey('20/12/2026'), false);
});

test('formats Thai Buddhist Era dates consistently', () => {
  assert.equal(formatThaiDate('2026-12-20', 'short'), '20 ธ.ค. 2569');
  assert.equal(formatThaiDate('2026-01-05', 'full'), '5 มกราคม 2569');
  assert.equal(formatThaiDate('2026-05-12', 'dayMonth'), '12 พ.ค.');
});

test('adds days and generates 7-day window accurately', () => {
  assert.equal(addDays('2026-12-20', -1), '2026-12-19');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  const days = getLast7Days('2026-12-20');
  assert.equal(days.length, 7);
  assert.equal(days[0], '2026-12-14');
  assert.equal(days[6], '2026-12-20');
});

test('formats countdown timer MM:SS', () => {
  assert.equal(formatDurationMMSS(65), '01:05');
  assert.equal(formatDurationMMSS(0), '00:00');
  assert.equal(formatDurationMMSS(-5), '00:00');
});
