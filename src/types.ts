export type Mode = 'neutral' | 'hot' | 'slow';

export type RouteId =
  | 'choose'
  | 'hot-home'
  | 'hot-pop'
  | 'hot-vent'
  | 'hot-pause'
  | 'hot-reflect'
  | 'hot-draft'
  | 'hot-trash'
  | 'slow-overview'
  | 'slow-schedule'
  | 'slow-pause'
  | 'slow-journal'
  | 'slow-history'
  | 'slow-data'
  | 'settings'
  | 'help'
  | 'about';

export type GoalStatus = 'planned' | 'done' | 'partial' | 'skipped' | 'postponed';

export type GoalCategory =
  | 'personal'
  | 'study'
  | 'work'
  | 'health'
  | 'relationship'
  | 'other'
  | (string & {});

export type TimeSlot = 'flexible' | 'morning' | 'afternoon' | 'evening' | (string & {});

export type StorageMode = 'memory' | 'encrypted' | 'local';

export interface GoalItem {
  id: string;
  title: string;
  plannedDate: string;
  category: GoalCategory;
  timeSlot: TimeSlot;
  status: GoalStatus;
  note: string;
  updatedAt: number;
}

export interface EnergyCheckIn {
  dateKey: string;
  level: 1 | 2 | 3 | 4 | 5;
  note: string;
  updatedAt: number;
}

export interface JournalEntry {
  dateKey: string;
  tried: string;
  needed: string;
  neededHints: string[];
  thankSelf: string;
  freeNote: string;
  updatedAt: number;
}

export interface RememberedLine {
  id: string;
  dateKey: string;
  promptLabel: string;
  text: string;
  createdAt: number;
}

export interface RestLogItem {
  id: string;
  dateKey: string;
  activity: string;
  durationSec: number;
  feelingAfter: string;
  note: string;
  createdAt: number;
}

export interface SlowWorkspace {
  goals: GoalItem[];
  checkIns: Record<string, EnergyCheckIn>;
  journals: Record<string, JournalEntry>;
  remembered: RememberedLine[];
  restLogs: RestLogItem[];
}

export interface TrashItem {
  id: string;
  source: 'vent' | 'draft' | 'reflect';
  label: string;
  text: string;
  createdAt: number;
}

export interface ReflectDraft {
  step: number;
  situation: string;
  thought: string;
  thoughtBeliefBefore: number | null;
  emotions: string[];
  customEmotion: string;
  intensity: number;
  distortions: string[];
  evidenceFor: string;
  evidenceAgainst: string;
  balancedThought: string;
  balancedBelief: number | null;
  thoughtBeliefAfter: number | null;
  intensityAfter: number | null;
  canControl: string;
  cannotControl: string;
  nextStep: string;
}

export interface HotSession {
  ventText: string;
  draftRaw: string;
  draftReviewed: string;
  draftCooldownDone?: boolean;
  intensityBefore: number | null;
  intensityAfter: number | null;
  reflect: ReflectDraft;
  trash: TrashItem[];
  popped: number[];
  popRounds: number;
}

export interface TimerState {
  durationSec: number;
  remainingSec: number;
  status: 'idle' | 'running' | 'paused' | 'done';
  completedCount: number;
}

export interface UserPrefs {
  reduceMotion: boolean;
  ambientEffects: boolean;
  soundEnabled: boolean;
  darkMode: boolean;
  largeText: boolean;
}

export interface EncryptedEnvelope {
  version: 1;
  alg: 'AES-GCM';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
  updatedAt: string;
}

export interface HistoryEvent {
  id: string;
  dateKey: string;
  kind: 'checkin' | 'goal' | 'journal' | 'rest' | 'remembered';
  title: string;
  detail: string;
  statusLabel?: string;
  timestamp: number;
}

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'default' | 'error';
  undoLabel?: string;
  onUndo?: () => void;
}
