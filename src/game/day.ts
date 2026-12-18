/**
 * 日の進行のルール（画面に依存しない純粋関数）。
 * 翌日の予約を、来院状況から決める：
 *   1. まだ来ていない新患（登録順）と、よくなって通院を卒業してから数日たった患者（ふたたび初診として来院。日数は business.ts）。
 *      1日に来る人数は、口コミの評判で決まる（rules.ts の newcomerLimit）
 *   2. 受診を勧めて医療機関で診てもらった患者が、数日後に戻ってくる（再診として通院を再開）
 *   3. 枠が余れば、通院中の患者の再診（回復の遅い順）。経過はこの時点で決まる
 * 満足できずに通院をやめた患者（dropped）は、しばらく来ない（1〜2週間ほどで、もう一度来てくれる。評判がよいほど早い）。
 */
import { PATIENTS } from '../data/patients';
import type { Appointment, GameState } from '../types/game';
import { checkupHidden, trendFor } from './checkup';
import { pickCircumstance } from './circumstance';
import { difficultyRule } from './difficulty';
import { relapseDays } from './business';
import { directorCapacity, flyerActive, getPrice } from './market';
import { REFERRAL_RETURN_DAYS, SLOT_TIMES, newcomerLimit } from './rules';

/** 通院をやめた方が、もう一度来てくれるまでの日数（口コミの平均がよいと早い） */
export const COMEBACK_DAYS = 9;
export const COMEBACK_DAYS_SLOW = 14;
export const COMEBACK_REVIEW = 3.5;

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
  // 休診日にした日は、予約を入れない（通院中の方は、その次の日に来る）
  if (state.biz.closedTomorrow) return { appointments: [] };
  const capacity = directorCapacity(state);
  const price = getPrice(state.biz.price);
  // 紹介で来る人：卒業した方が、早めにまた来てくれる
  let referred = state.biz.referrals;

  const seen = new Set(state.appointments.map((a) => a.patientId));
  const relapsed = PATIENTS.filter((p) => {
    const pr = state.progress[p.id];
    // 通院をやめた方も、評判がよければ、しばらくして「もう一度」と来てくれる
    if (pr?.status === 'dropped') return day - pr.since >= (state.clinic.review.average >= COMEBACK_REVIEW ? COMEBACK_DAYS : COMEBACK_DAYS_SLOW);
    if (!pr || pr.status !== 'recovered') return false;
    const wait = Math.max(1, relapseDays(state.clinic) + price.relapse - (flyerActive(state) ? 1 : 0));
    if (day - pr.since >= wait) return true;
    if (referred > 0 && day - pr.since >= 1) {
      referred--;
      return true;
    }
    return false;
  });
  const limit = Math.min(capacity, newcomerLimit(state.clinic.review, capacity) + (price.id === 'low' ? 1 : 0) + (flyerActive(state) ? 1 : 0) + state.biz.referrals);
  const newcomers = [...PATIENTS.filter((p) => !seen.has(p.id)), ...relapsed].slice(0, limit);

  // 医療機関から戻ってくる患者は、待たせずに先に入れる
  const back = PATIENTS.filter((p) => {
    const pr = state.progress[p.id];
    return pr && pr.status === 'referred' && day - pr.since >= REFERRAL_RETURN_DAYS;
  }).slice(0, Math.max(0, capacity - newcomers.length));
  const returns = PATIENTS.map((p, order) => ({ p, order, pr: state.progress[p.id] }))
    .filter(({ p, pr }) => pr && pr.status === 'active' && !newcomers.includes(p))
    .sort((x, y) => x.pr!.score - y.pr!.score || x.order - y.order)
    .slice(0, Math.max(0, capacity - newcomers.length - back.length));

  const appointments: Appointment[] = [];
  newcomers.forEach((p, i) => {
    appointments.push({ id: `d${day}-${i + 1}`, patientId: p.id, day, time: SLOT_TIMES[i], status: 'waiting', visit: 'new', circ: pickCircumstance(state.seed, p.id, day) });
  });
  back.forEach((p, j) => {
    const i = newcomers.length + j;
    // 医療機関で診てもらって落ち着き、通院を再開する。この日の経過は「変わらない」から始まる
    appointments.push({ id: `d${day}-${i + 1}`, patientId: p.id, day, time: SLOT_TIMES[i], status: 'waiting', visit: 'return', trend: 'same', cause: 'load', afterReferral: true });
  });
  returns.forEach(({ p, pr }, j) => {
    const i = newcomers.length + back.length + j;
    const trend = trendFor(p, pr!, day);
    appointments.push({
      id: `d${day}-${i + 1}`,
      patientId: p.id,
      day,
      time: SLOT_TIMES[i],
      status: 'waiting',
      visit: 'return',
      trend,
      // 「変わらない」の理由と、本音を隠すかどうかも、この時点で決まる
      ...checkupHidden(p, trend, day, difficultyRule(state.settings.difficulty).maskRate),
    });
  });
  return { appointments };
}
