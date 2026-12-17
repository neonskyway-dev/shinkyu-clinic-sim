/** 施術中の出来事（気配り）のルール。画面に依存しない純粋関数。 */
import { CARE_EVENTS, type CareEvent, type CareOption } from '../data/careEvents';
import type { Patient } from '../types/patient';
import { stableShuffle } from './shuffle';

/** 1回の施術で起こる出来事の数（初診）。再診は毎日のように来るので、短く1つ */
export const CARE_EVENT_COUNT = 2;
export const RETURN_CARE_EVENT_COUNT = 1;

export type Visit = 'new' | 'return';

const byId = new Map(CARE_EVENTS.map((e) => [e.id, e]));

export function getCareEvent(id: string): CareEvent | undefined {
  return byId.get(id);
}

/** 受診を勧めて施術をしない方針（施術中の場面がない）。 */
export function isReferralPlan(planId: string): boolean {
  return planId === 'p_refer';
}

/**
 * この予約の施術中に起こる出来事。
 * 初診は患者データの指定（なければ予約ごとに決まった組み合わせ）。
 * 再診は来るたびに違う出来事が1つ起こる（予約ごとに決まるので、読み直しても変わらない）。
 */
export function careEventsFor(patient: Patient, appointmentId: string, visit: Visit = 'new'): CareEvent[] {
  const shuffled = stableShuffle(CARE_EVENTS, `${appointmentId}:care`).map((e) => e.id);
  const ids = visit === 'return' ? shuffled.slice(0, RETURN_CARE_EVENT_COUNT) : (patient.careEvents ?? shuffled).slice(0, CARE_EVENT_COUNT);
  return ids
    .map((id) => byId.get(id))
    .filter((e): e is CareEvent => !!e)
    // 選択肢の並びも予約ごとに混ぜる（データ上は最良の対応が先頭なので、そのままだと答えが分かってしまう）
    .map((e) => ({ ...e, options: stableShuffle(e.options, `${appointmentId}:care:${e.id}`) }));
}

/** 保存する形：「出来事id:選択肢id」 */
export function careKey(eventId: string, optionId: string): string {
  return `${eventId}:${optionId}`;
}

export interface CareChoice {
  event: CareEvent;
  option: CareOption;
}

/** 保存した選択を読み戻す。不正な値は null。 */
export function parseCare(patient: Patient, appointmentId: string, careIds: readonly string[], visit: Visit = 'new'): CareChoice[] | null {
  const events = careEventsFor(patient, appointmentId, visit);
  if (careIds.length !== events.length) return null;
  const out: CareChoice[] = [];
  for (let i = 0; i < events.length; i++) {
    const [eventId, optionId] = careIds[i].split(':');
    const option = events[i].options.find((o) => o.id === optionId);
    if (eventId !== events[i].id || !option) return null;
    out.push({ event: events[i], option });
  }
  return out;
}

/** 気配りによる満足度の増減。 */
export function careModifier(choices: readonly CareChoice[]): number {
  return choices.reduce((s, c) => s + c.option.points, 0);
}

/** 振り返りに並べるための形（施術の選択肢と同じ形）にする。 */
export function careAsOption(c: CareChoice): { id: string; label: string; description: string; points: number; feedback: string } {
  return {
    id: careKey(c.event.id, c.option.id),
    label: `${c.event.title}　→　${c.option.label}`,
    description: c.event.title,
    points: c.option.points,
    feedback: c.option.feedback,
  };
}
