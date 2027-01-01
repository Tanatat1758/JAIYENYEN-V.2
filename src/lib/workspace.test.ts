import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHistoryEvents,
  createEmptyWorkspace,
  getBubbleGridLayout,
  getDaySummary,
  hasWorkspaceData,
  sanitizeWorkspace,
} from './workspace';

test('bubble grid divides evenly on both mobile and desktop with zero orphans', () => {
  const mobile = getBubbleGridLayout(390);
  assert.equal(mobile.cols, 4);
  assert.equal(mobile.count % mobile.cols, 0);
  assert.equal(mobile.count, 36);

  const desktop = getBubbleGridLayout(1440);
  assert.equal(desktop.cols, 6);
  assert.equal(desktop.count % desktop.cols, 0);
});

test('sanitizeWorkspace drops invalid entries and clamps energy levels', () => {
  const clean = sanitizeWorkspace({
    goals: [
      { id: 'g1', title: 'ดื่มน้ำ', plannedDate: '2026-12-20', status: 'done', category: 'health', timeSlot: 'morning', note: '' },
      { id: 'bad', title: '', plannedDate: '2026-12-20', status: 'done' },
      { id: 'bad2', title: 'ผิดวันที่', plannedDate: 'not-a-date', status: 'planned' },
    ],
    checkIns: {
      '2026-12-20': { dateKey: '2026-12-20', level: 4, note: 'โอเค', updatedAt: 10 },
      '2026-12-19': { dateKey: '2026-12-19', level: 9, note: 'เกินขอบเขต', updatedAt: 10 },
    },
    journals: {},
    remembered: [],
    restLogs: [],
  });
  assert.equal(clean.goals.length, 1);
  assert.equal(Object.keys(clean.checkIns).length, 1);
  assert.equal(clean.checkIns['2026-12-20'].level, 4);
});

test('day summary and history events reflect workspace mutations', () => {
  const ws = createEmptyWorkspace();
  assert.equal(hasWorkspaceData(ws), false);

  ws.checkIns['2026-12-20'] = { dateKey: '2026-12-20', level: 3, note: 'พอไหว', updatedAt: 100 };
  ws.goals.push({
    id: 'g1',
    title: 'เดินเล่น 10 นาที',
    plannedDate: '2026-12-20',
    category: 'health',
    timeSlot: 'evening',
    status: 'partial',
    note: '',
    updatedAt: 200,
  });

  assert.equal(hasWorkspaceData(ws), true);
  const summary = getDaySummary(ws, '2026-12-20');
  assert.equal(summary.goalsTotal, 1);
  assert.equal(summary.triedCount, 1);
  assert.equal(summary.hasCheckIn, true);

  const history = buildHistoryEvents(ws, '2026-12-19', '2026-12-20');
  assert.equal(history.length, 2);
  assert.equal(history[0].kind, 'goal');
  assert.equal(history[0].statusLabel, 'ได้ลองบางส่วน');
});

test('sanitizeWorkspace and buildHistoryEvents preserve custom option strings', () => {
  const clean = sanitizeWorkspace({
    goals: [
      {
        id: 'g-custom',
        title: 'กวาดห้อง',
        plannedDate: '2026-12-21',
        status: 'planned',
        category: '  งานบ้าน  ',
        timeSlot: 'ก่อนนอน',
        note: '',
      },
    ],
    checkIns: {},
    journals: {},
    remembered: [],
    restLogs: [
      {
        id: 'r-custom',
        dateKey: '2026-12-21',
        activity: '  จิบน้ำอุ่น  ',
        durationSec: 120,
        feelingAfter: 'better',
        note: '',
        createdAt: 500,
      },
    ],
  });

  assert.equal(clean.goals[0].category, 'งานบ้าน');
  assert.equal(clean.goals[0].timeSlot, 'ก่อนนอน');
  assert.equal(clean.restLogs[0].activity, 'จิบน้ำอุ่น');

  const history = buildHistoryEvents(clean, '2026-12-21', '2026-12-21');
  const restEvent = history.find((e) => e.kind === 'rest');
  assert.equal(restEvent?.title, 'จิบน้ำอุ่น (2 นาที)');
});

