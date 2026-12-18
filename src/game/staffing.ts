/**
 * 施術スタッフのルール。スタッフは、名前のある患者さん（院長が診る）とは別に、
 * 「来たい人」（market.ts の demand）を診て、売上をつくる。画面に依存しない純粋関数。
 */
import { getStage } from '../data/stages';
import { THERAPISTS, getTherapist } from '../data/staff';
import type { GameState, StaffMember } from '../types/game';
import { extraRevenue, satisfactionBonus } from './business';
import { chance } from './difficulty';
import { hasSkill } from './growth';
import { demand, effectSatisfaction, getPrice, priced } from './market';
import { FEE_RETURN } from './rules';

export const HIRE_COST = 30_000;
export const TRAINING = { cost: 30_000, days: 2, exp: 40 } as const;
export const MAX_STAFF_LEVEL = 5;
/** レベルが上がるのに必要な経験（診た人数。累計） */
const LEVEL_EXP = [25, 70, 140, 240];

export function staffLevel(exp: number): number {
  let level = 1;
  for (const need of LEVEL_EXP) if (exp >= need) level++;
  return level;
}

export function staffNextExp(exp: number): number | null {
  return LEVEL_EXP.find((n) => exp < n) ?? null;
}

/** 日給（レベルが上がると、昇給する） */
export function wageOf(m: Pick<StaffMember, 'level'>): number {
  return 8_000 + 1_500 * (m.level - 1);
}

/** 1日に診られる人数 */
export function staffCapacity(m: StaffMember): number {
  return 3 + m.level + (getTherapist(m.id)?.trait === 'quick' ? 1 : 0);
}

/** スタッフが診たときの満足度（経験を積むほど上がる） */
export function staffSatisfaction(state: GameState, m: StaffMember): number {
  const base = 58 + 5 * m.level + (getTherapist(m.id)?.trait === 'careful' ? 5 : 0);
  return Math.max(0, Math.min(100, base + satisfactionBonus(state.clinic) + getPrice(state.biz.price).satisfaction + effectSatisfaction(state)));
}

export function isTraining(state: Pick<GameState, 'day'>, m: StaffMember): boolean {
  return (m.trainingUntil ?? 0) >= state.day;
}

export function isClosedToday(state: Pick<GameState, 'biz' | 'day'>): boolean {
  return state.biz.closedOn === state.day;
}

export function canHire(state: GameState, id: string): boolean {
  return (
    !!getTherapist(id) &&
    !state.staff.some((m) => m.id === id) &&
    state.branch?.managerId !== id &&
    state.staff.length < getStage(state.stage).maxTherapists &&
    state.clinic.money >= HIRE_COST
  );
}

export function hireable(state: GameState) {
  return THERAPISTS.filter((t) => !state.staff.some((m) => m.id === t.id) && state.branch?.managerId !== t.id);
}

export function canTrain(state: GameState, id: string): boolean {
  const m = state.staff.find((x) => x.id === id);
  return !!m && !isTraining(state, m) && m.level < MAX_STAFF_LEVEL && state.clinic.money >= TRAINING.cost;
}

export interface StaffDay {
  perStaff: { id: string; patients: number; satisfaction: number; referral: boolean }[];
  patients: number;
  revenue: number;
  /** 来たい人の数と、診られる数 */
  demand: number;
  capacity: number;
}

/** 今日、スタッフが診る人数と売上。来たい人を、順に受け持つ。 */
export function staffDay(state: GameState): StaffDay {
  const working = isClosedToday(state) ? [] : state.staff.filter((m) => !isTraining(state, m));
  const want = working.length ? demand(state) : 0;
  let left = want;
  const fee = priced(state, FEE_RETURN) + extraRevenue(state.clinic);
  const perStaff = working.map((m) => {
    const patients = Math.min(staffCapacity(m), left);
    left -= patients;
    const warm = getTherapist(m.id)?.trait === 'warm';
    const referral = patients >= 3 && chance(`${state.seed}:ref:${m.id}:${state.day}`) < (warm ? 0.4 : 0.1);
    return { id: m.id, patients, satisfaction: staffSatisfaction(state, m), referral };
  });
  const patients = perStaff.reduce((s, x) => s + x.patients, 0);
  return { perStaff, patients, revenue: patients * fee, demand: want, capacity: working.reduce((s, m) => s + staffCapacity(m), 0) };
}

/** 1日の終わりの、スタッフの成長 */
export function growStaff(state: GameState, day: StaffDay): StaffMember[] {
  const rate = hasSkill(state, 'teach') ? 1.5 : 1;
  return state.staff.map((m) => {
    const seen = day.perStaff.find((x) => x.id === m.id)?.patients ?? 0;
    // 研修の最後の日に、まとめて経験が入る
    const trained = m.trainingUntil === state.day ? TRAINING.exp : 0;
    const exp = m.exp + Math.round(seen * rate) + trained;
    return { ...m, exp, level: Math.min(MAX_STAFF_LEVEL, staffLevel(exp)) };
  });
}
