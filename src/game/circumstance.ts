/** 来院ごとの「その日の事情」のルール（画面に依存しない純粋関数）。 */
import { CIRCUMSTANCES, CONSIDERATIONS, type Circumstance, type ConsiderId } from '../data/circumstances';
import type { Utterance } from '../types/patient';
import { chance } from './difficulty';
import type { GameState } from '../types/game';
import type { InterviewCtx } from './interview';

export function getCircumstance(id: string | undefined): Circumstance | undefined {
  return id ? CIRCUMSTANCES.find((c) => c.id === id) : undefined;
}

/** その来院の事情を決める（同じ周回・同じ患者・同じ日なら同じ）。 */
export function pickCircumstance(seed: number, patientId: string, day: number): string {
  const total = CIRCUMSTANCES.reduce((s, c) => s + c.weight, 0);
  let r = chance(`${seed}:${patientId}:${day}:circ`) * total;
  for (const c of CIRCUMSTANCES) {
    r -= c.weight;
    if (r < 0) return c.id;
  }
  return CIRCUMSTANCES[0].id;
}

/** 事情をたずねたときの答え。 */
export function circumstanceAnswer(circId: string, seed: number, patientId: string, day: number): Utterance[] {
  const c = getCircumstance(circId) ?? CIRCUMSTANCES[0];
  return c.answers[Math.floor(chance(`${seed}:${patientId}:${day}:circ-line`) * c.answers.length) % c.answers.length];
}

export interface ConsiderResult {
  points: number;
  fit: 'best' | 'ok' | 'bad';
  label: string;
  feedback: string;
}

/** 配慮の評価。事情に合えば加点、合わなければ減点。 */
export function evaluateConsideration(circId: string | undefined, considerId: string | undefined): ConsiderResult | null {
  const circ = getCircumstance(circId);
  const pick = CONSIDERATIONS.find((c) => c.id === considerId);
  if (!circ || !pick) return null;
  if (pick.id === circ.consider) {
    return { points: circ.id === 'none' ? 4 : 8, fit: 'best', label: pick.label, feedback: circ.feedback };
  }
  if (pick.id === 'usual') {
    return { points: -2, fit: 'ok', label: pick.label, feedback: `この日は「${circ.chart}」という事情がありました。それに合わせた配慮があると、もっと喜ばれました。` };
  }
  return {
    points: circ.id === 'none' ? -3 : -5,
    fit: 'bad',
    label: pick.label,
    feedback:
      circ.id === 'none'
        ? '特別な事情のない日でした。気をつかいすぎて、かえって落ち着かなかったようです。'
        : `この日の事情（${circ.chart}）とは、配慮がずれていました。`,
  };
}

export function bestConsideration(circId: string | undefined): ConsiderId | undefined {
  return getCircumstance(circId)?.consider;
}

/** その予約の問診の条件（難易度と、その日の事情）。 */
export function interviewCtx(state: GameState, appointmentId: string): InterviewCtx {
  const appt = state.appointments.find((a) => a.id === appointmentId);
  const c = getCircumstance(appt?.circ);
  return {
    difficulty: state.settings.difficulty,
    bonus: (state.director.skills.includes('listen1') ? 1 : 0) + (state.director.skills.includes('listen2') ? 1 : 0),
    ...(appt && c ? { circ: { id: c.id, chart: c.chart, answer: circumstanceAnswer(c.id, state.seed, appt.patientId, appt.day) } } : {}),
  };
}
