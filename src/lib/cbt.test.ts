import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_REFLECT_DRAFT } from './constants';
import {
  buildReflectSummaryText,
  formatBeliefDelta,
  formatIntensityDelta,
  getIntensityCheckFeedback,
  shouldShowVentNudge,
} from './cbt';

test('shouldShowVentNudge triggers on length or sustained writing and respects dismiss', () => {
  assert.equal(shouldShowVentNudge('สั้นๆ', 0, false), false);
  assert.equal(shouldShowVentNudge('ก'.repeat(180), 0, false), true);
  assert.equal(shouldShowVentNudge('ก'.repeat(200), 120_000, true), false);
  assert.equal(shouldShowVentNudge('ก'.repeat(50), 89_000, false), false);
  assert.equal(shouldShowVentNudge('ก'.repeat(50), 90_000, false), true);
  assert.equal(shouldShowVentNudge('ก'.repeat(10), 120_000, false), false);
});

test('formatBeliefDelta and formatIntensityDelta report honest deltas', () => {
  assert.equal(formatBeliefDelta(null, 40), null);
  assert.equal(formatBeliefDelta(80, 50), 'ลดลง 30%');
  assert.equal(formatBeliefDelta(40, 55), 'เพิ่มขึ้น 15%');
  assert.equal(formatBeliefDelta(60, 60), 'เท่าเดิม');

  assert.equal(formatIntensityDelta(7, null), null);
  assert.equal(formatIntensityDelta(7, 4), 'ลดลง 3 ระดับ');
  assert.equal(formatIntensityDelta(4, 6), 'เพิ่มขึ้น 2 ระดับ');
  assert.equal(formatIntensityDelta(5, 5), 'เท่าเดิม');
});

test('buildReflectSummaryText includes belief shifts, distortions, and post-reframe intensity', () => {
  const summary = buildReflectSummaryText({
    ...INITIAL_REFLECT_DRAFT,
    situation: 'ส่งงานช้ากว่ากำหนด',
    thought: 'ฉันทำอะไรไม่เคยดีเลย',
    thoughtBeliefBefore: 85,
    thoughtBeliefAfter: 40,
    emotions: ['กังวล'],
    intensity: 8,
    intensityAfter: 5,
    distortions: ['all-or-nothing', 'overgeneralization'],
    balancedThought: 'ครั้งนี้พลาดแค่ส่วนหนึ่ง แต่ก่อนหน้านี้ก็ทำได้ดีหลายงาน',
    balancedBelief: 75,
  });

  assert.match(summary, /เชื่อเดิม 85% → หลังทบทวน 40%/);
  assert.match(summary, /ความเข้มข้น 8\/10 → หลังทบทวน 5\/10/);
  assert.match(summary, /คิดแบบขาว–ดำ, คิดเหมารวม/);
  assert.match(summary, /\(เชื่อ 75%\)/);
});

test('getIntensityCheckFeedback supports decreased, unchanged, and increased outcomes without blaming', () => {
  const down = getIntensityCheckFeedback(8, 5);
  assert.equal(down.direction, 'down');
  assert.equal(down.showAlternatives, false);
  assert.equal(down.showSupport, false);

  const same = getIntensityCheckFeedback(6, 6);
  assert.equal(same.direction, 'same');
  assert.equal(same.showAlternatives, true);
  assert.equal(same.showSupport, false);
  assert.match(same.message, /ไม่จำเป็นต้องฝืนทำต่อ/);

  const up = getIntensityCheckFeedback(5, 8);
  assert.equal(up.direction, 'up');
  assert.equal(up.showAlternatives, true);
  assert.equal(up.showSupport, true);
  assert.match(up.message, /ไม่ใช่ความผิดของคุณ/);
  assert.match(up.message, /1323/);
});

