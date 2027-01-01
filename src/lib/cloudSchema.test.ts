import test from 'node:test';
import assert from 'node:assert/strict';
import { CLOUD_APP_ID, fromCloudPayload, toCloudPayload } from './cloudSchema';
import { createEmptyWorkspace } from './workspace';

test('roundtrips SlowWorkspace through exact jaiyenyen-studio v1 cloud schema', () => {
  const ws = createEmptyWorkspace();
  ws.goals.push({
    id: 'g1',
    title: 'พักสายตา 5 นาที',
    plannedDate: '2026-12-20',
    category: 'health',
    timeSlot: 'afternoon',
    status: 'partial',
    note: 'ทำเท่าที่ไหว',
    updatedAt: 1000,
  });
  ws.remembered.push({
    id: 'm1',
    dateKey: '2026-12-20',
    promptLabel: 'อยากขอบคุณตัวเองเรื่องไหน',
    text: 'ยังดูแลตัวเองอยู่',
    createdAt: 2000,
  });
  ws.restLogs.push({
    id: 'r1',
    dateKey: '2026-12-20',
    activity: 'breathe',
    durationSec: 180,
    feelingAfter: 'better',
    note: 'โล่งขึ้นนิดหน่อย',
    createdAt: 3000,
  });

  const payload = toCloudPayload(ws);
  assert.equal(payload.app, CLOUD_APP_ID);
  assert.equal(payload.schemaVersion, 1);
  assert.equal(payload.data.remembered[0].sourceLabel, 'อยากขอบคุณตัวเองเรื่องไหน');
  assert.equal(payload.data.restLogs[0].durationMinutes, 3);
  assert.equal(payload.data.restLogs[0].actualSeconds, 180);

  const restored = fromCloudPayload(payload);
  assert.equal(restored.goals[0].title, 'พักสายตา 5 นาที');
  assert.equal(restored.remembered[0].promptLabel, 'อยากขอบคุณตัวเองเรื่องไหน');
  assert.equal(restored.restLogs[0].activity, 'breathe');
  assert.equal(restored.restLogs[0].durationSec, 180);
  assert.equal(restored.restLogs[0].feelingAfter, 'better');
});

test('rejects cloud payload from another app', () => {
  assert.throws(() => fromCloudPayload({ app: 'other-app', schemaVersion: 1, data: {} }));
});

test('roundtrips custom category, timeSlot, and rest activity through cloud payload', () => {
  const ws = createEmptyWorkspace();
  ws.goals.push({
    id: 'g-custom',
    title: 'จัดโต๊ะทำงาน',
    plannedDate: '2026-12-21',
    category: 'งานบ้าน',
    timeSlot: '20:00 น.',
    status: 'planned',
    note: '',
    updatedAt: 1000,
  });
  ws.restLogs.push({
    id: 'r-custom',
    dateKey: '2026-12-21',
    activity: 'ฟังเพลงเบาๆ',
    durationSec: 180,
    feelingAfter: 'better',
    note: '',
    createdAt: 2000,
  });

  const payload = toCloudPayload(ws);
  assert.equal(payload.data.goals[0].category, 'งานบ้าน');
  assert.equal(payload.data.goals[0].timeSlot, '20:00 น.');
  assert.equal(payload.data.restLogs[0].activityTitle, 'ฟังเพลงเบาๆ');

  const restored = fromCloudPayload(payload);
  assert.equal(restored.goals[0].category, 'งานบ้าน');
  assert.equal(restored.goals[0].timeSlot, '20:00 น.');
  assert.equal(restored.restLogs[0].activity, 'ฟังเพลงเบาๆ');
});

