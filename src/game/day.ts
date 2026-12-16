/**
 * 日の進行のルール（画面に依存しない純粋関数）。
 * 翌日の予約を、来院状況から決める：
 *   1. まだ来ていない新患（登録順）を先に呼ぶ
 *   2. 枠が余れば、満足度の低かった患者の再診（前回のカルテを引き継ぐ）
 */
import { PATIENTS } from '../data/patients';
import type { Appointment, AnalysisRecord, GameState, InterviewRecord } from '../types/game';
import { SLOT_TIMES, dailyCapacity } from './rules';

export interface DayPlan {
  appointments: Appointment[];
  interviews: Record<string, InterviewRecord>;
  analyses: Record<string, AnalysisRecord>;
}

export function todaysAppointments(state: GameState): Appointment[] {
  return state.appointments.filter((a) => a.day === state.day);
}

/** 今日の予約がすべて施術済みで、1日を終えられるか。 */
export function canEndDay(state: GameState): boolean {
  const today = todaysAppointments(state);
  return today.length > 0 && today.every((a) => a.status === 'treated');
}

export function planNextDay(state: GameState): DayPlan {
  const day = state.day + 1;
  const capacity = dailyCapacity(state.clinic.rankLevel);

  const seen = new Set(state.appointments.map((a) => a.patientId));
  const newcomers = PATIENTS.filter((p) => !seen.has(p.id)).slice(0, capacity);

  // 再診の候補：最後の来院が施術済みで、カルテ（問診・分析）が残っている患者
  const latest = new Map<string, Appointment>();
  for (const a of state.appointments) {
    const cur = latest.get(a.patientId);
    if (!cur || a.day >= cur.day) latest.set(a.patientId, a);
  }
  const returns = PATIENTS.filter((p) => {
    const a = latest.get(p.id);
    return a && state.treatments[a.id] && state.interviews[a.id]?.completed && state.analyses[a.id];
  })
    .map((p, order) => ({ p, a: latest.get(p.id)!, order }))
    .sort((x, y) => state.treatments[x.a.id].satisfaction - state.treatments[y.a.id].satisfaction || x.order - y.order)
    .slice(0, Math.max(0, capacity - newcomers.length));

  const plan: DayPlan = { appointments: [], interviews: {}, analyses: {} };
  newcomers.forEach((p, i) => {
    plan.appointments.push({
      id: `d${day}-${i + 1}`,
      patientId: p.id,
      day,
      time: SLOT_TIMES[i],
      status: 'waiting',
      visit: 'new',
    });
  });
  returns.forEach(({ p, a }, j) => {
    const i = newcomers.length + j;
    const id = `d${day}-${i + 1}`;
    plan.appointments.push({ id, patientId: p.id, day, time: SLOT_TIMES[i], status: 'analyzed', visit: 'return' });
    const iv = state.interviews[a.id];
    plan.interviews[id] = { patientId: p.id, askedQuestionIds: [...iv.askedQuestionIds], completed: true };
    const an = state.analyses[a.id];
    plan.analyses[id] = { patientId: p.id, findingIds: [...an.findingIds], hypothesisId: an.hypothesisId };
  });
  return plan;
}
