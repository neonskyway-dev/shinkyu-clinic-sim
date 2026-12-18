/** 出来事のルール（いつ起こるか・選んだ結果）。画面に依存しない純粋関数。 */
import { EVENTS, getEvent, type Outcome } from '../data/events';
import type { GameState } from '../types/game';
import { chance } from './difficulty';

/** 出来事が起こりはじめる日と、1日あたりの起こりやすさ */
export const EVENT_FROM_DAY = 5;
export const EVENT_RATE = 0.3;
/** 同じ出来事は、しばらく起こらない */
const COOLDOWN = 12;

/** その日の朝に起こる出来事（なければ null）。同じ条件なら、同じ結果になる。 */
export function pickEvent(state: GameState, day: number, lastSeen: Record<string, number> = {}): string | null {
  if (day < EVENT_FROM_DAY) return null;
  // 分院長の相談は、分院を開いてから7日ごと
  if (state.branch && day > state.branch.openedDay && (day - state.branch.openedDay) % 7 === 0) {
    const list = EVENTS.filter((e) => e.branch);
    return list[Math.floor(chance(`${state.seed}:bev:${day}`) * list.length)].id;
  }
  if (chance(`${state.seed}:ev:${day}`) >= EVENT_RATE) return null;
  const at = { ...state, day };
  const list = EVENTS.filter((e) => !e.branch && (!e.when || e.when(at)) && day - (lastSeen[e.id] ?? -99) >= COOLDOWN);
  if (!list.length) return null;
  return list[Math.floor(chance(`${state.seed}:evk:${day}`) * list.length)].id;
}

/** 選んだ結果を、院の状態に反映する。 */
export function applyOutcome(state: GameState, o: Outcome): GameState {
  let s = state;
  if (o.money) s = { ...s, clinic: { ...s.clinic, money: s.clinic.money + o.money } };
  if (o.fatigue || o.exp) {
    s = { ...s, director: { ...s.director, fatigue: Math.max(0, Math.min(100, s.director.fatigue + (o.fatigue ?? 0))), exp: s.director.exp + (o.exp ?? 0) } };
  }
  if (o.staffExp) s = { ...s, staff: s.staff.map((m) => ({ ...m, exp: m.exp + o.staffExp! })) };
  if (o.review) {
    const { average, count } = s.clinic.review;
    s = { ...s, clinic: { ...s.clinic, review: { average: (average * count + o.review) / (count + 1), count: count + 1 } } };
  }
  if (o.effect) {
    const { days, ...rest } = o.effect;
    s = { ...s, effects: [...s.effects, { id: `ev-${s.day}`, ...rest, until: s.day + days - 1 }] };
  }
  if (o.branch && s.branch) s = { ...s, branch: { ...s.branch, health: Math.max(0, Math.min(100, s.branch.health + o.branch)) } };
  return s;
}

/** 出来事で払うお金が足りるか。 */
export function canChoose(state: GameState, eventId: string, choiceId: string): boolean {
  const c = getEvent(eventId)?.choices.find((x) => x.id === choiceId);
  return !!c && state.clinic.money + (c.outcome.money ?? 0) >= 0;
}
