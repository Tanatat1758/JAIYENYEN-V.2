import type {
  GoalCategory,
  GoalStatus,
  Mode,
  ReflectDraft,
  RouteId,
  TimeSlot,
  UserPrefs,
} from '../types';

export const BUBBLE_COUNT = 36;
export const POP_WORDS = ['ป็อป', 'ปุ๊', 'เป๊าะ', 'แป๊ก'] as const;

export const ALL_ROUTES: readonly RouteId[] = [
  'choose',
  'hot-home',
  'hot-pop',
  'hot-vent',
  'hot-pause',
  'hot-reflect',
  'hot-draft',
  'hot-trash',
  'slow-overview',
  'slow-schedule',
  'slow-pause',
  'slow-journal',
  'slow-history',
  'slow-data',
  'settings',
  'help',
  'about',
];

export const NEUTRAL_ROUTES: readonly RouteId[] = ['choose', 'settings', 'help', 'about'];

export function getRouteMode(route: RouteId): Mode {
  if (route.startsWith('hot-')) return 'hot';
  if (route.startsWith('slow-')) return 'slow';
  return 'neutral';
}

export const ROUTE_TITLES: Record<RouteId, string> = {
  choose: 'เลือกพื้นที่ที่เหมาะกับใจตอนนี้',
  'hot-home': 'พื้นที่พักใจ',
  'hot-pop': 'ป็อปแป๊กคลายเครียด',
  'hot-vent': 'ห้องระบาย',
  'hot-pause': 'พักสักครู่',
  'hot-reflect': 'เข้าใจตัวเอง',
  'hot-draft': 'ร่างไว้ก่อน',
  'hot-trash': 'ถังพักข้อความ',
  'slow-overview': 'วันนี้ของคุณ',
  'slow-schedule': 'ค่อยๆ จัดวัน',
  'slow-pause': 'เวลาพักของฉัน',
  'slow-journal': 'บันทึกถึงตัวเอง',
  'slow-history': 'มองย้อนกลับไป',
  'slow-data': 'ดูแลข้อมูล',
  settings: 'ตั้งค่า',
  help: 'ขอความช่วยเหลือ',
  about: 'เกี่ยวกับใจเย็นเย็น',
};

export interface NavToolDef {
  id: RouteId;
  label: string;
  shortLabel: string;
  description: string;
  meta?: string;
  icon: 'home' | 'grid' | 'chat' | 'clock' | 'heart' | 'pen' | 'trash' | 'calendar' | 'book' | 'chart' | 'database';
}

/** Exact unified names shared between sidebar, mobile strip, and hub cards */
export const HOT_TOOLS: readonly NavToolDef[] = [
  {
    id: 'hot-home',
    label: 'พื้นที่พักใจ',
    shortLabel: 'พักใจ',
    description: 'หน้าหลักของโหมดใจร้อนร้อน',
    icon: 'home',
  },
  {
    id: 'hot-pop',
    label: 'ป็อปแป๊กคลายเครียด',
    shortLabel: 'ป็อปแป๊ก',
    description: 'กดฟองสบู่ทีละฟอง ให้มือและใจค่อยๆ ผ่อนจังหวะ',
    meta: '1–2 นาที · ไม่ต้องพิมพ์',
    icon: 'grid',
  },
  {
    id: 'hot-vent',
    label: 'ห้องระบาย',
    shortLabel: 'ระบาย',
    description: 'เขียนสิ่งที่ค้างในใจ ไม่ต้องเรียบเรียงให้สวย',
    meta: 'ตามจังหวะ · ต้องพิมพ์',
    icon: 'chat',
  },
  {
    id: 'hot-pause',
    label: 'พักสักครู่',
    shortLabel: 'พักครู่',
    description: 'พักหายใจ 30 วิ 1 นาที หรือเท่าที่พร้อม',
    meta: '30 วิ–2 นาที · ไม่ต้องพิมพ์',
    icon: 'clock',
  },
  {
    id: 'hot-reflect',
    label: 'เข้าใจตัวเอง',
    shortLabel: 'เข้าใจใจ',
    description: 'ตัวเลือกสำหรับตอนใจเริ่มนิ่ง ค่อยๆ ทบทวนทีละขั้น',
    meta: '3–7 ขั้น · ข้ามข้อได้',
    icon: 'heart',
  },
  {
    id: 'hot-draft',
    label: 'ร่างไว้ก่อน',
    shortLabel: 'ร่างไว้',
    description: 'เขียนฉบับแรกแล้วค่อยปรับคำก่อนคัดลอกไปส่งจริง',
    meta: 'ตามจังหวะ · ต้องพิมพ์',
    icon: 'pen',
  },
  {
    id: 'hot-trash',
    label: 'ถังพักข้อความ',
    shortLabel: 'ถังพัก',
    description: 'ที่พักข้อความชั่วคราวก่อนปล่อยทิ้ง (หายเมื่อรีเฟรช)',
    icon: 'trash',
  },
];

/** Calmer primary sidebar/mobile nav lists without secondary utility pages */
export const HOT_NAV_TOOLS: readonly NavToolDef[] = HOT_TOOLS.filter((t) => t.id !== 'hot-trash');

export const SLOW_TOOLS: readonly NavToolDef[] = [
  {
    id: 'slow-overview',
    label: 'วันนี้ของคุณ',
    shortLabel: 'วันนี้',
    description: 'เช็กพลังของวันนี้และดูภาพรวมเบาๆ',
    icon: 'home',
  },
  {
    id: 'slow-schedule',
    label: 'ค่อยๆ จัดวัน',
    shortLabel: 'จัดวัน',
    description: 'วางก้าวเล็กๆ ที่ปรับเปลี่ยนได้ตามแรงที่มี',
    icon: 'calendar',
  },
  {
    id: 'slow-pause',
    label: 'เวลาพักของฉัน',
    shortLabel: 'เวลาพัก',
    description: 'ตั้งเวลาพักสายตา ขยับตัว หรือนั่งเงียบๆ',
    icon: 'clock',
  },
  {
    id: 'slow-journal',
    label: 'บันทึกถึงตัวเอง',
    shortLabel: 'บันทึก',
    description: 'เขียนทบทวนและเก็บประโยคที่มีความหมายไว้จำ',
    icon: 'book',
  },
  {
    id: 'slow-history',
    label: 'มองย้อนกลับไป',
    shortLabel: 'ย้อนดู',
    description: 'สังเกตแนวโน้มพลังและบันทึกย้อนหลัง',
    icon: 'chart',
  },
  {
    id: 'slow-data',
    label: 'ดูแลข้อมูล',
    shortLabel: 'ข้อมูล',
    description: 'เลือกวิธีเก็บข้อมูลแบบส่วนตัวหรือเข้ารหัสในเครื่อง',
    icon: 'database',
  },
];

export const SLOW_NAV_TOOLS: readonly NavToolDef[] = SLOW_TOOLS.filter((t) => t.id !== 'slow-data');

export const STATUS_LABELS: Record<GoalStatus, string> = {
  planned: 'ตั้งใจไว้',
  done: 'ทำแล้ว',
  partial: 'ได้ลองบางส่วน',
  skipped: 'วันนี้ขอข้าม',
  postponed: 'เลื่อนไปวันอื่น',
};

export const STATUS_OPTIONS: readonly [GoalStatus, string][] = [
  ['planned', STATUS_LABELS.planned],
  ['done', STATUS_LABELS.done],
  ['partial', STATUS_LABELS.partial],
  ['skipped', STATUS_LABELS.skipped],
  ['postponed', STATUS_LABELS.postponed],
];

export const CATEGORY_OPTIONS: readonly [GoalCategory, string][] = [
  ['personal', 'เรื่องส่วนตัว'],
  ['study', 'การเรียน'],
  ['work', 'งาน'],
  ['health', 'ดูแลตัวเอง'],
  ['relationship', 'ความสัมพันธ์'],
  ['other', 'อื่นๆ'],
];

export const TIME_SLOT_OPTIONS: readonly [TimeSlot, string][] = [
  ['flexible', 'เวลาไหนก็ได้'],
  ['morning', 'ช่วงเช้า'],
  ['afternoon', 'ช่วงบ่าย'],
  ['evening', 'ช่วงเย็น'],
];

export const ENERGY_LABELS: readonly string[] = [
  'น้อยมาก',
  'ค่อนข้างน้อย',
  'พอไหว',
  'ค่อนข้างดี',
  'เต็มที่',
];

export const EMOTION_OPTIONS: readonly string[] = [
  'โกรธ',
  'เสียใจ',
  'กังวล',
  'เหนื่อย',
  'ผิดหวัง',
  'สับสน',
  'เหงา',
  'เฉยๆ',
];

export const NEEDED_HINTS: readonly string[] = [
  'การพัก',
  'พื้นที่ส่วนตัว',
  'คนรับฟัง',
  'ความชัดเจน',
  'ความช่วยเหลือ',
];

export const JOURNAL_PROMPTS: readonly {
  key: 'tried' | 'needed' | 'thankSelf' | 'freeNote';
  label: string;
  hint: string;
}[] = [
  { key: 'tried', label: 'วันนี้ฉันได้ลองอะไร', hint: 'เรื่องเล็กแค่ไหนก็นับ' },
  { key: 'needed', label: 'ตอนนี้ฉันต้องการอะไร', hint: 'ไม่ต้องมีคำตอบที่สมบูรณ์' },
  {
    key: 'thankSelf',
    label: 'อยากขอบคุณตัวเองเรื่องไหน',
    hint: 'แค่ผ่านวันนี้มาก็เป็นเรื่องหนึ่งแล้ว',
  },
  { key: 'freeNote', label: 'มีอะไรอยากเล่าอีกไหม', hint: 'พื้นที่นี้ไม่มีคำตอบผิด' },
];

export const REST_ACTIVITIES: readonly {
  id: string;
  label: string;
  hint: string;
}[] = [
  {
    id: 'breathe',
    label: 'อยู่กับลมหายใจ',
    hint: 'หายใจตามจังหวะที่สบาย ไม่ต้องกลั้นหรือฝืน',
  },
  {
    id: 'eyes',
    label: 'พักสายตา',
    hint: 'ละสายตาจากหน้าจอ แล้วมองสิ่งรอบตัวที่สบายตา',
  },
  {
    id: 'stretch',
    label: 'ขยับเบาๆ',
    hint: 'ขยับไหล่หรือเปลี่ยนท่าเท่าที่รู้สึกสบาย',
  },
  {
    id: 'still',
    label: 'อยู่เงียบๆ',
    hint: 'ไม่ต้องทำอะไรเพิ่ม ให้เวลาตัวเองสักครู่',
  },
];

export const REST_FEELINGS: readonly [string, string][] = [
  ['better', 'ผ่อนคลายขึ้นเล็กน้อย'],
  ['same', 'ใกล้เคียงเดิม'],
  ['more', 'ยังต้องการพักอีก'],
  ['worse', 'รู้สึกหนักขึ้น'],
  ['other', 'อธิบายเป็นคำอื่น'],
];

export const QUICK_GOAL_PRESETS: readonly string[] = [
  'ดื่มน้ำ 1 แก้ว',
  'พักสายตาจากจอ 5 นาที',
  'ยืดไหล่เบาๆ',
  'ออกไปรับลมสักครู่',
];

export interface ReflectionStepDef {
  title: string;
  prompt: string;
  hint: string;
  fields: readonly {
    key: 'situation' | 'thought' | 'evidenceFor' | 'evidenceAgainst' | 'balancedThought' | 'canControl' | 'cannotControl' | 'nextStep';
    label: string;
    placeholder: string;
  }[];
}

export const REFLECTION_STEPS: readonly ReflectionStepDef[] = [
  {
    title: 'เกิดอะไรขึ้น',
    prompt: 'ถ้ามองเหตุการณ์เหมือนกล้องตัวหนึ่ง คุณเห็นอะไร?',
    hint: 'เขียนสิ่งที่เกิดขึ้นก่อน ยังไม่ต้องตัดสินตัวเองหรือใคร',
    fields: [
      {
        key: 'situation',
        label: 'เหตุการณ์ที่เกิดขึ้น',
        placeholder: 'เล่าสั้นๆ เท่าที่อยากเขียน...',
      },
    ],
  },
  {
    title: 'ความคิดแรก',
    prompt: 'มีประโยคอะไรแวบขึ้นมาในใจ?',
    hint: 'ความคิดเป็นสิ่งที่สังเกตได้ ไม่จำเป็นต้องเป็นข้อเท็จจริงทั้งหมด',
    fields: [
      {
        key: 'thought',
        label: 'ความคิดที่เกิดขึ้น',
        placeholder: 'ตอนนั้นในหัวบอกตัวเองว่าอะไร...',
      },
    ],
  },
  {
    title: 'สำรวจความรู้สึก',
    prompt: 'ตอนนี้คุณรู้สึกอย่างไร?',
    hint: 'เลือกได้มากกว่าหนึ่งอย่าง หรือใช้คำของคุณเอง',
    fields: [],
  },
  {
    title: 'มองข้อมูลรอบด้าน',
    prompt: 'มีข้อมูลอะไรสนับสนุน และมีอะไรที่ต่างออกไป?',
    hint: 'ไม่ต้องบังคับให้คิดบวก แค่เผื่อพื้นที่ให้ข้อมูลอีกด้าน',
    fields: [
      {
        key: 'evidenceFor',
        label: 'ข้อมูลที่สนับสนุนความคิดนั้น',
        placeholder: 'สิ่งที่ทำให้รู้สึกแบบนั้น...',
      },
      {
        key: 'evidenceAgainst',
        label: 'ข้อมูลที่อาจต่างออกไป',
        placeholder: 'อีกมุมหนึ่งที่ยังเป็นไปได้...',
      },
    ],
  },
  {
    title: 'มุมมองที่สมดุล',
    prompt: 'ถ้าพูดกับตัวเองอย่างเป็นธรรม จะพูดว่าอะไร?',
    hint: 'เลือกประโยคที่ทั้งจริงและไม่ซ้ำเติมตัวเอง',
    fields: [
      {
        key: 'balancedThought',
        label: 'ความคิดที่สมดุลขึ้น',
        placeholder: 'ประโยคที่ใจดีและตรงไปตรงมากับตัวเอง...',
      },
    ],
  },
  {
    title: 'สิ่งที่อยู่ในมือเรา',
    prompt: 'เรื่องไหนที่พอเลือกหรือจัดการได้ตอนนี้?',
    hint: 'แยกสิ่งที่ทำได้ออกจากสิ่งที่ยังอยู่นอกการควบคุม',
    fields: [
      {
        key: 'canControl',
        label: 'สิ่งที่พอจัดการได้',
        placeholder: 'เช่น พักก่อนตอบ, ถามให้ชัดขึ้น...',
      },
      {
        key: 'cannotControl',
        label: 'สิ่งที่อยู่นอกการควบคุม',
        placeholder: 'เช่น อารมณ์หรือคำพูดของคนอื่น...',
      },
    ],
  },
  {
    title: 'ก้าวเล็กๆ ถัดไป',
    prompt: 'สิ่งเล็กที่สุดที่ช่วยดูแลคุณตอนนี้คืออะไร?',
    hint: 'อาจเป็นการพัก ดื่มน้ำ หรือขอให้ใครสักคนรับฟัง',
    fields: [
      {
        key: 'nextStep',
        label: 'ก้าวถัดไปที่พอไหว',
        placeholder: 'หนึ่งอย่างเล็กๆ ที่ทำได้ตอนนี้...',
      },
    ],
  },
];

export const DEFAULT_PREFS: UserPrefs = {
  reduceMotion: false,
  ambientEffects: false,
  soundEnabled: false,
  darkMode: false,
  largeText: false,
};

export interface CognitiveDistortionDef {
  id: string;
  label: string;
  hint: string;
}

export const COGNITIVE_DISTORTIONS: readonly CognitiveDistortionDef[] = [
  {
    id: 'all-or-nothing',
    label: 'คิดแบบขาว–ดำ',
    hint: 'มองเป็นดีสุดหรือแย่สุด ไม่มีพื้นที่ตรงกลาง',
  },
  {
    id: 'overgeneralization',
    label: 'คิดเหมารวม',
    hint: 'เกิดเรื่องเดียวแล้วสรุปว่าจะเป็นแบบนี้เสมอ',
  },
  {
    id: 'catastrophizing',
    label: 'คิดไปในทางร้ายที่สุด',
    hint: 'คาดว่าผลลัพธ์จะเลวร้ายที่สุดก่อนมีข้อมูลครบ',
  },
  {
    id: 'mind-reading',
    label: 'เดาใจคนอื่น',
    hint: 'มั่นใจว่าเขาคิดลบกับเราทั้งที่ยังไม่ได้ถาม',
  },
  {
    id: 'self-blame',
    label: 'โทษตัวเองเกินจริง',
    hint: 'แบกเรื่องที่เกิดจากหลายปัจจัยมาเป็นความผิดตัวเองทั้งหมด',
  },
  {
    id: 'discounting-positive',
    label: 'มองข้ามเรื่องดี',
    hint: 'จดจ่อแต่จุดพลาดจนมองไม่เห็นส่วนที่ยังไปได้ดี',
  },
  {
    id: 'emotional-reasoning',
    label: 'ตัดสินจากอารมณ์',
    hint: 'ใช้ความรู้สึกแย่เป็นหลักฐานว่าเรื่องนั้นต้องแย่จริง',
  },
  {
    id: 'should-statements',
    label: 'คำว่า “ต้อง/ควร”',
    hint: 'ตั้งกฎตายตัวที่กดดันตัวเองหรือคนอื่นเกินไป',
  },
] as const;

export const INITIAL_REFLECT_DRAFT: ReflectDraft = {
  step: 0,
  situation: '',
  thought: '',
  thoughtBeliefBefore: null,
  emotions: [],
  customEmotion: '',
  intensity: 5,
  distortions: [],
  evidenceFor: '',
  evidenceAgainst: '',
  balancedThought: '',
  balancedBelief: null,
  thoughtBeliefAfter: null,
  intensityAfter: null,
  canControl: '',
  cannotControl: '',
  nextStep: '',
};
