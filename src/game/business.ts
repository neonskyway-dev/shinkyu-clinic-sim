/**
 * 院の経営（経費・設備投資・目標）のルール。画面に依存しない純粋関数。
 * 数値はゲーム用の目安で、実際の開業費用・相場を示すものではない。
 */
import type { ClinicState, DailyLedger, GameState } from '../types/game';
import { todaysAppointments } from './day';
import { difficultyRule } from './difficulty';
import { STAGES } from '../data/stages';
import { branchDaily } from './branch';
import { directorCapacity, rentFor } from './market';
import { isClosedToday, staffDay, wageOf, type StaffDay } from './staffing';

/** 何日目の終わりで、経営の成績が出るか */
export const GOAL_DAYS = 30;
/** 1日の固定費（家賃・光熱費など） */
export const RENT_PER_DAY = 13_000;
/** 患者1人あたりの消耗品費（使い捨ての備品・タオルのクリーニングなど） */
export const SUPPLY_PER_PATIENT = 500;

export type UpgradeId = 'waiting' | 'staff' | 'bed2' | 'shop' | 'web';

export interface Upgrade {
  id: UpgradeId;
  label: string;
  description: string;
  /** 導入時に払う額 */
  cost: number;
  /** 毎日かかる額（スタッフの日給など） */
  daily?: number;
  /** 導入できる施設ランク */
  minRank?: number;
  /** 導入できる院の段階（自宅の一室では置けないもの） */
  minStage?: number;
}

export const UPGRADES: readonly Upgrade[] = [
  { id: 'waiting', label: '待合室の改装', description: '居心地のよい待合室に。患者の満足度 +4', cost: 40_000 },
  { id: 'shop', label: 'セルフケア用品コーナー', description: '温熱グッズなどを販売。1人あたりの売上 +¥800', cost: 60_000 },
  { id: 'web', label: 'ホームページ開設', description: '予約が取りやすくなり、通院を卒業した患者がまた来るまでの日数が 4日→2日 に', cost: 50_000 },
  { id: 'staff', label: '受付スタッフを雇う', description: '1日の受け入れ +1、待ち時間が減り満足度 +3。日給 ¥3,000', cost: 20_000, daily: 3_000, minRank: 2, minStage: 2 },
  { id: 'bed2', label: '施術ベッドの増設', description: '1日の受け入れ +1', cost: 100_000, minRank: 3, minStage: 2 },
];

export function getUpgrade(id: string): Upgrade | undefined {
  return UPGRADES.find((u) => u.id === id);
}

export function hasUpgrade(clinic: ClinicState, id: UpgradeId): boolean {
  return clinic.upgrades.includes(id);
}

export function canBuyUpgrade(clinic: ClinicState, id: UpgradeId, stage: number = 4): boolean {
  const u = getUpgrade(id);
  return !!u && !hasUpgrade(clinic, id) && clinic.money >= u.cost && clinic.rankLevel >= (u.minRank ?? 1) && stage >= (u.minStage ?? 1);
}

/** 設備による満足度の上乗せ */
export function satisfactionBonus(clinic: ClinicState): number {
  return (hasUpgrade(clinic, 'waiting') ? 4 : 0) + (hasUpgrade(clinic, 'staff') ? 3 : 0);
}

/** 施術した日の、1人あたりの売上の上乗せ */
export function extraRevenue(clinic: ClinicState): number {
  return hasUpgrade(clinic, 'shop') ? 800 : 0;
}

/** 通院を卒業した患者が、また来院するまでの日数 */
export function relapseDays(clinic: ClinicState): number {
  return hasUpgrade(clinic, 'web') ? 2 : 4;
}

/** 1日の固定費（家賃・光熱費。建物と難易度で変わる） */
export function dailyRent(state: Pick<GameState, 'settings' | 'stage'>): number {
  return rentFor(state);
}

export interface Expenses {
  rent: number;
  supplies: number;
  wages: number;
  loan: number;
  total: number;
  /** 固定費（患者が0人でもかかる）と、変動費（患者の数だけかかる） */
  fixed: number;
  variable: number;
}

/** 今日の経費（1日の終わりに支払う）。 */
export function todaysExpenses(state: GameState, staff: StaffDay = staffDay(state)): Expenses {
  const seen = todaysAppointments(state).filter((a) => a.status === 'treated').length;
  const rent = dailyRent(state);
  const supplies = SUPPLY_PER_PATIENT * (seen + staff.patients);
  const wages = state.clinic.upgrades.reduce((sum, id) => sum + (getUpgrade(id)?.daily ?? 0), 0) + state.staff.reduce((sum, m) => sum + wageOf(m), 0);
  const loan = state.biz.loan?.daily ?? 0;
  const fixed = rent + wages + loan;
  return { rent, supplies, wages, loan, fixed, variable: supplies, total: fixed + supplies };
}

/** 今日の収支のまとめ。 */
export function todaysLedger(state: GameState): DailyLedger {
  const today = todaysAppointments(state);
  const staff = staffDay(state);
  const mine = today.reduce((sum, a) => sum + (state.treatments[a.id]?.revenue ?? 0), 0);
  const revenue = mine + staff.revenue;
  const e = todaysExpenses(state, staff);
  const treated = today.filter((a) => a.status === 'treated');
  const sats = treated.map((a) => state.treatments[a.id]?.satisfaction ?? 0);
  const branchProfit = state.branch ? branchDaily(state) : 0;
  return {
    day: state.day,
    patients: treated.length + staff.patients,
    revenue,
    expenses: e.total,
    profit: revenue - e.total + branchProfit,
    newPatients: treated.filter((a) => a.visit === 'new').length,
    returnPatients: treated.filter((a) => a.visit === 'return').length + staff.patients,
    capacity: isClosedToday(state) ? 0 : directorCapacity(state) + staff.capacity,
    fixed: e.fixed,
    variable: e.variable,
    loan: e.loan,
    staffPatients: staff.patients,
    staffRevenue: staff.revenue,
    demand: staff.demand,
    ...(isClosedToday(state) ? { closed: true } : {}),
    ...(branchProfit ? { branchProfit } : {}),
    ...(sats.length ? { satisfaction: Math.round(sats.reduce((a, b) => a + b, 0) / sats.length) } : {}),
  };
}

/**
 * 院の値うち：所持金に、建物や設備に使ったお金の一部を足し、借入の残りを引いたもの。
 * 移転や設備にお金を使っても、成績が不利にならないようにする。
 */
export function netWorth(state: GameState): number {
  const stages = STAGES.filter((s) => s.level <= state.stage && s.level > START_LEVEL).reduce((sum, s) => sum + s.moveCost, 0);
  const upgrades = state.clinic.upgrades.reduce((sum, id) => sum + (getUpgrade(id)?.cost ?? 0), 0);
  const loan = state.biz.loan ? state.biz.loan.daily * state.biz.loan.daysLeft : 0;
  return Math.round(state.clinic.money + stages * 0.8 + upgrades * 0.6 + state.staff.length * 20_000 + (state.branch ? 1_000_000 : 0) - loan);
}
const START_LEVEL = 1;

export type Grade = 'S' | 'A' | 'B' | 'C';

export interface FinalResult {
  grade: Grade;
  title: string;
  score: number;
  profit: number;
}

/** 30日間の成績。所持金の増減・口コミ・施設ランク・診た患者数で点をつける。 */
export function finalResult(state: GameState, initialMoney: number): FinalResult {
  const profit = netWorth(state) - initialMoney;
  const score =
    Math.max(0, Math.min(40, profit / 10_000)) +
    state.clinic.review.average * 6 +
    state.clinic.rankLevel * 5 +
    Math.min(15, state.clinic.totalPatients / 4);
  const rated = score * difficultyRule(state.settings.difficulty).scoreRate;
  const grade: Grade = rated >= 90 ? 'S' : rated >= 65 ? 'A' : rated >= 45 ? 'B' : 'C';
  const title = {
    S: '地域でいちばん信頼される鍼灸院',
    A: '患者に愛される人気の鍼灸院',
    B: '堅実に続く、まちの鍼灸院',
    C: 'まだまだこれからの鍼灸院',
  }[grade];
  return { grade, title, score: Math.round(rated), profit };
}
