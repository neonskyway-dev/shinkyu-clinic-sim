/**
 * 日の進行のルール（画面に依存しない純粋関数）。
 * 翌日の予約を、来院状況から決める：
 *   1. まだ来ていない新患（登録順）
 *   2. よくなって通院を卒業してから数日たった患者（ふたたび初診として来院。日数は business.ts）
 *   3. 枠が余れば、通院中の患者の再診（回復の遅い順）。経過はこの時点で決まる
 */
import { PATIENTS } from '../data/patients';
import type { Appointment, GameState } from '../types/game';
import { trendFor } from './checkup';
import { relapseDays } from './business';
import { SLOT_TIMES, dailyCapacity } from './rules';

export interface DayPlan {
  appointments: Appointment[];
}

export function todaysAppointments(state: GameState): Appointment[] {
  return state.appointments.filter((a) => a.day === state.day);
}

/** 今日の予約がすべて終わり（予約のない日も含む）、1日を終えられるか。 */
export function canEndDay(state: GameState): boolean {
  return todaysAppointments(state).every((a) => a.status === 'treated');
}

export function planNextDay(state: GameState): DayPlan {
  const day = state.day + 1;
  const capacity = dailyCapacity(state.clinic.rankLevel, state.clinic.upgrades);

  const seen = new Set(state.appointments.map((a) => a.patientId));
  const relapsed = PATIENTS.filter((p) => {
    const pr = state.progress[p.id];
    return pr && pr.status === 'recovered' && day - pr.since >= relapseDays(state.clinic);
  });
  const newcomers = [...PATIENTS.filter((p) => !seen.has(p.id)), ...relapsed].slice(0, capacity);

  const returns = PATIENTS.map((p, order) => ({ p, order, pr: state.progress[p.id] }))
    .filter(({ p, pr }) => pr && pr.status === 'active' && !newcomers.includes(p))
    .sort((x, y) => x.pr!.score - y.pr!.score || x.order - y.order)
    .slice(0, Math.max(0, capacity - newcomers.length));

  const appointments: Appointment[] = [];
  newcomers.forEach((p, i) => {
    appointments.push({ id: `d${day}-${i + 1}`, patientId: p.id, day, time: SLOT_TIMES[i], status: 'waiting', visit: 'new' });
  });
  returns.forEach(({ p, pr }, j) => {
    const i = newcomers.length + j;
    appointments.push({
      id: `d${day}-${i + 1}`,
      patientId: p.id,
      day,
      time: SLOT_TIMES[i],
      status: 'waiting',
      visit: 'return',
      trend: trendFor(p, pr!, day),
    });
  });
  return { appointments };
}
