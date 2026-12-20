import type {
  GoalCategory,
  GoalItem,
  GoalStatus,
  RestLogItem,
  SlowWorkspace,
  TimeSlot,
} from '../types';
import { REST_ACTIVITIES } from './constants';
import { isValidDateKey } from './dates';
import { createEmptyWorkspace, createId, sanitizeWorkspace } from './workspace';

export const CLOUD_APP_ID = 'jaiyenyen-studio';
export const CLOUD_SCHEMA_VERSION = 1;

const VALID_STATUSES: ReadonlySet<string> = new Set([
  'planned',
  'done',
  'partial',
  'skipped',
  'postponed',
]);
const VALID_CATEGORIES: ReadonlySet<string> = new Set([
  'personal',
  'study',
  'work',
  'health',
  'relationship',
  'other',
]);
const VALID_TIME_SLOTS: ReadonlySet<string> = new Set([
  'flexible',
  'morning',
  'afternoon',
  'evening',
]);

/** Convert internal SlowWorkspace into the exact jaiyenyen-studio v1 payload expected by the existing Supabase DB */
export function toCloudPayload(ws: SlowWorkspace) {
  const clean = sanitizeWorkspace(ws);
  return {
    app: CLOUD_APP_ID,
    schemaVersion: CLOUD_SCHEMA_VERSION,
    data: {
      schemaVersion: CLOUD_SCHEMA_VERSION,
      goals: clean.goals.map((g) => ({
        id: g.id,
        title: g.title,
        plannedDate: g.plannedDate,
        status: g.status,
        category: g.category,
        purpose: '',
        smallestStep: '',
        timeSlot: g.timeSlot,
        specificTime: '',
        note: g.note,
        kind: 'planned',
        postponedFromGoalId: '',
        postponedFromDate: '',
        createdAt: g.updatedAt,
        updatedAt: g.updatedAt,
      })),
      checkIns: Object.fromEntries(
        Object.entries(clean.checkIns).map(([k, v]) => [
          k,
          {
            dateKey: v.dateKey,
            level: v.level,
            note: v.note,
            updatedAt: v.updatedAt,
          },
        ])
      ),
      journals: Object.fromEntries(
        Object.entries(clean.journals).map(([k, v]) => [
          k,
          {
            dateKey: v.dateKey,
            tried: v.tried,
            needed: v.needed,
            neededHints: v.neededHints,
            thankSelf: v.thankSelf,
            freeNote: v.freeNote,
            updatedAt: v.updatedAt,
          },
        ])
      ),
      remembered: clean.remembered.map((m) => ({
        id: m.id,
        dateKey: m.dateKey,
        sourcePart: '',
        sourceLabel: m.promptLabel,
        text: m.text,
        createdAt: m.createdAt,
      })),
      restLogs: clean.restLogs.map((r) => {
        const actLabel =
          REST_ACTIVITIES.find((a) => a.id === r.activity)?.label ?? r.activity;
        return {
          id: r.id,
          dateKey: r.dateKey,
          activityId: r.activity,
          activityTitle: actLabel,
          durationMinutes: Math.max(0, Math.round(r.durationSec / 60)),
          actualSeconds: r.durationSec,
          completed: true,
          outcome: r.feelingAfter,
          note: r.note,
          createdAt: r.createdAt,
        };
      }),
    },
  };
}

/** Parse either a jaiyenyen-studio v1 cloud wrapper ({ app, schemaVersion, data }) or a direct SlowWorkspace object */
export function fromCloudPayload(raw: unknown): SlowWorkspace {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('ไม่สามารถอ่านข้อมูลบัญชีได้ รูปแบบข้อมูลไม่ถูกต้อง');
  }
  const outer = raw as Record<string, unknown>;
  if (outer.app !== undefined && outer.app !== CLOUD_APP_ID) {
    throw new Error('ข้อมูลนี้ไม่ได้มาจากแอปใจเย็นเย็น');
  }
  const inner =
    outer.data && typeof outer.data === 'object' && !Array.isArray(outer.data)
      ? (outer.data as Record<string, unknown>)
      : outer;

  const ws = createEmptyWorkspace();

  if (Array.isArray(inner.goals)) {
    ws.goals = inner.goals
      .filter((g): g is Record<string, unknown> => !!g && typeof g === 'object')
      .map((g): GoalItem | null => {
        const title = typeof g.title === 'string' ? g.title.trim().slice(0, 160) : '';
        const plannedDate =
          typeof g.plannedDate === 'string' && isValidDateKey(g.plannedDate)
            ? g.plannedDate
            : '';
        if (!title || !plannedDate) return null;
        return {
          id: typeof g.id === 'string' && g.id ? g.id : createId('goal'),
          title,
          plannedDate,
          category: VALID_CATEGORIES.has(String(g.category))
            ? (g.category as GoalCategory)
            : 'personal',
          timeSlot: VALID_TIME_SLOTS.has(String(g.timeSlot))
            ? (g.timeSlot as TimeSlot)
            : 'flexible',
          status: VALID_STATUSES.has(String(g.status))
            ? (g.status as GoalStatus)
            : 'planned',
          note: typeof g.note === 'string' ? g.note.slice(0, 400) : '',
          updatedAt:
            typeof g.updatedAt === 'number'
              ? g.updatedAt
              : typeof g.createdAt === 'number'
                ? g.createdAt
                : Date.now(),
        };
      })
      .filter((g): g is GoalItem => g !== null);
  }

  if (inner.checkIns && typeof inner.checkIns === 'object') {
    for (const [k, v] of Object.entries(inner.checkIns as Record<string, unknown>)) {
      if (!isValidDateKey(k) || !v || typeof v !== 'object') continue;
      const item = v as Record<string, unknown>;
      const lvl = Number(item.level);
      if (!Number.isInteger(lvl) || lvl < 1 || lvl > 5) continue;
      ws.checkIns[k] = {
        dateKey: k,
        level: lvl as 1 | 2 | 3 | 4 | 5,
        note: typeof item.note === 'string' ? item.note.slice(0, 400) : '',
        updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
      };
    }
  }

  if (inner.journals && typeof inner.journals === 'object') {
    for (const [k, v] of Object.entries(inner.journals as Record<string, unknown>)) {
      if (!isValidDateKey(k) || !v || typeof v !== 'object') continue;
      const item = v as Record<string, unknown>;
      ws.journals[k] = {
        dateKey: k,
        tried: typeof item.tried === 'string' ? item.tried.slice(0, 1200) : '',
        needed: typeof item.needed === 'string' ? item.needed.slice(0, 1200) : '',
        neededHints: Array.isArray(item.neededHints)
          ? item.neededHints.filter((h): h is string => typeof h === 'string').slice(0, 30)
          : [],
        thankSelf: typeof item.thankSelf === 'string' ? item.thankSelf.slice(0, 1200) : '',
        freeNote: typeof item.freeNote === 'string' ? item.freeNote.slice(0, 1800) : '',
        updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
      };
    }
  }

  if (Array.isArray(inner.remembered)) {
    ws.remembered = inner.remembered
      .filter((m): m is Record<string, unknown> => !!m && typeof m === 'object')
      .map((m) => ({
        id: typeof m.id === 'string' && m.id ? m.id : createId('mem'),
        dateKey:
          typeof m.dateKey === 'string' && isValidDateKey(m.dateKey) ? m.dateKey : '',
        promptLabel:
          typeof m.promptLabel === 'string'
            ? m.promptLabel
            : typeof m.sourceLabel === 'string'
              ? m.sourceLabel
              : '',
        text: typeof m.text === 'string' ? m.text.trim().slice(0, 800) : '',
        createdAt: typeof m.createdAt === 'number' ? m.createdAt : Date.now(),
      }))
      .filter((m) => m.dateKey.length > 0 && m.text.length > 0);
  }

  if (Array.isArray(inner.restLogs)) {
    ws.restLogs = inner.restLogs
      .filter((r): r is Record<string, unknown> => !!r && typeof r === 'object')
      .map((r): RestLogItem | null => {
        const dateKey =
          typeof r.dateKey === 'string' && isValidDateKey(r.dateKey) ? r.dateKey : '';
        if (!dateKey) return null;
        const durationSec =
          typeof r.durationSec === 'number'
            ? r.durationSec
            : typeof r.actualSeconds === 'number'
              ? r.actualSeconds
              : typeof r.durationMinutes === 'number'
                ? r.durationMinutes * 60
                : 0;
        return {
          id: typeof r.id === 'string' && r.id ? r.id : createId('rest'),
          dateKey,
          activity:
            typeof r.activity === 'string'
              ? r.activity
              : typeof r.activityId === 'string'
                ? r.activityId
                : 'breathe',
          durationSec: Math.max(0, Math.min(86400, durationSec)),
          feelingAfter:
            typeof r.feelingAfter === 'string'
              ? r.feelingAfter
              : typeof r.outcome === 'string'
                ? r.outcome
                : 'same',
          note: typeof r.note === 'string' ? r.note.slice(0, 400) : '',
          createdAt: typeof r.createdAt === 'number' ? r.createdAt : Date.now(),
        };
      })
      .filter((r): r is RestLogItem => r !== null);
  }

  return sanitizeWorkspace(ws);
}
