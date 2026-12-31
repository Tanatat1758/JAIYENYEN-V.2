import { COGNITIVE_DISTORTIONS } from './constants';
import type { ReflectDraft } from '../types';

export const VENT_NUDGE_CHAR_THRESHOLD = 180;
export const VENT_NUDGE_MIN_CHARS_FOR_TIMER = 40;
export const VENT_NUDGE_ELAPSED_MS = 90_000;

export function shouldShowVentNudge(
  ventText: string,
  elapsedMs: number,
  dismissed: boolean
): boolean {
  if (dismissed) return false;
  const len = ventText.trim().length;
  if (len >= VENT_NUDGE_CHAR_THRESHOLD) return true;
  if (len >= VENT_NUDGE_MIN_CHARS_FOR_TIMER && elapsedMs >= VENT_NUDGE_ELAPSED_MS) {
    return true;
  }
  return false;
}

export function formatBeliefDelta(
  before: number | null,
  after: number | null
): string | null {
  if (before === null || after === null) return null;
  const diff = after - before;
  if (diff === 0) return 'เท่าเดิม';
  return diff < 0 ? `ลดลง ${Math.abs(diff)}%` : `เพิ่มขึ้น ${diff}%`;
}

export function formatIntensityDelta(
  before: number,
  after: number | null
): string | null {
  if (after === null) return null;
  const diff = after - before;
  if (diff === 0) return 'เท่าเดิม';
  return diff < 0 ? `ลดลง ${Math.abs(diff)} ระดับ` : `เพิ่มขึ้น ${diff} ระดับ`;
}

export interface IntensityFeedback {
  direction: 'down' | 'same' | 'up';
  message: string;
  showAlternatives: boolean;
  showSupport: boolean;
}

export function getIntensityCheckFeedback(
  before: number,
  after: number
): IntensityFeedback {
  const diff = after - before;
  if (diff < 0) {
    return {
      direction: 'down',
      message: `เปลี่ยนจาก ${before} → ${after} (เบาลง ${Math.abs(diff)} ระดับ) ค่อยๆ ไปต่อในจังหวะที่สบายได้เลย`,
      showAlternatives: false,
      showSupport: false,
    };
  }
  if (diff === 0) {
    return {
      direction: 'same',
      message: `เปลี่ยนจาก ${before} → ${after} (เท่าเดิม) ตอนนี้อาจยังไม่เบาลงก็ได้ คุณไม่จำเป็นต้องฝืนทำต่อ ลองเปลี่ยนกิจกรรมหรือพักจากหน้าจอสักครู่`,
      showAlternatives: true,
      showSupport: false,
    };
  }
  return {
    direction: 'up',
    message: `เปลี่ยนจาก ${before} → ${after} (เข้มข้นขึ้น ${diff} ระดับ) ไม่ใช่ความผิดของคุณเลย ลองหยุดพัก เปลี่ยนกิจกรรม หรือคุยกับคนที่ไว้ใจและสายด่วน 1323 ได้ทุกเมื่อ`,
    showAlternatives: true,
    showSupport: true,
  };
}

export function getDistortionLabels(ids: readonly string[]): string[] {
  const labelMap = new Map<string, string>(
    COGNITIVE_DISTORTIONS.map((d) => [d.id, d.label])
  );
  return ids.map((id) => labelMap.get(id)).filter((l): l is string => Boolean(l));
}

export function buildReflectSummaryText(r: ReflectDraft): string {
  const distortionLabels = getDistortionLabels(r.distortions);
  const thoughtParts: string[] = [];
  if (r.thought) {
    const beliefInfo =
      r.thoughtBeliefBefore !== null
        ? r.thoughtBeliefAfter !== null
          ? ` (เชื่อเดิม ${r.thoughtBeliefBefore}% → หลังทบทวน ${r.thoughtBeliefAfter}%)`
          : ` (เชื่อ ${r.thoughtBeliefBefore}%)`
        : r.thoughtBeliefAfter !== null
          ? ` (เชื่อหลังทบทวน ${r.thoughtBeliefAfter}%)`
          : '';
    thoughtParts.push(`ความคิดแรก: ${r.thought}${beliefInfo}`);
  } else if (r.thoughtBeliefBefore !== null || r.thoughtBeliefAfter !== null) {
    const beforeTxt = r.thoughtBeliefBefore !== null ? `${r.thoughtBeliefBefore}%` : '—';
    const afterTxt = r.thoughtBeliefAfter !== null ? `${r.thoughtBeliefAfter}%` : '—';
    thoughtParts.push(`ความเชื่อในความคิดแรก: ${beforeTxt} → ${afterTxt}`);
  }

  const emotionNames = [...r.emotions, r.customEmotion].filter(Boolean).join(', ');
  const emotionLine =
    emotionNames || r.intensityAfter !== null
      ? `ความรู้สึก${emotionNames ? `: ${emotionNames}` : ''} (ความเข้มข้น ${r.intensity}/10${
          r.intensityAfter !== null ? ` → หลังทบทวน ${r.intensityAfter}/10` : ''
        })`
      : '';

  const balancedLine = r.balancedThought
    ? `มุมมองที่สมดุล: ${r.balancedThought}${
        r.balancedBelief !== null ? ` (เชื่อ ${r.balancedBelief}%)` : ''
      }`
    : r.balancedBelief !== null
      ? `ความเชื่อในมุมมองที่สมดุล: ${r.balancedBelief}%`
      : '';

  return [
    r.situation && `เหตุการณ์: ${r.situation}`,
    ...thoughtParts,
    emotionLine,
    distortionLabels.length > 0 && `กับดักความคิดที่สังเกตได้: ${distortionLabels.join(', ')}`,
    r.evidenceFor && `ข้อมูลที่สนับสนุน: ${r.evidenceFor}`,
    r.evidenceAgainst && `ข้อมูลอีกมุม: ${r.evidenceAgainst}`,
    balancedLine,
    r.canControl && `พอจัดการได้: ${r.canControl}`,
    r.cannotControl && `นอกการควบคุม: ${r.cannotControl}`,
    r.nextStep && `ก้าวเล็กๆ ถัดไป: ${r.nextStep}`,
  ]
    .filter(Boolean)
    .join('\n');
}
