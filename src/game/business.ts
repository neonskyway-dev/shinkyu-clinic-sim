/**
 * 院の経営（経費・設備投資・目標）のルール。画面に依存しない純粋関数。
 * 数値はゲーム用の目安で、実際の開業費用・相場を示すものではない。
 */
import type { ClinicState, DailyLedger, GameState } from '../types/game';
import { todaysAppointments } from './day';
import { difficultyRule } from './difficulty';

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
}

export const UPGRADES: readonly Upgrade[] = [
  { id: 'waiting', label: '待合室の改装', description: '居心地のよい待合室に。患者の満足度 +4', cost: 40_000 },
  { id: 'shop', label: 'セルフケア用品コーナー', description: '温熱グッズなどを販売。1人あたりの売上 +¥800', cost: 60_000 },
  { id: 'web', label: 'ホームページ開設', description: '予約が取りやすくなり、通院を卒業した患者がまた来るまでの日数が 4日→2日 に', cost: 50_000 },
  { id: 'staff', label: '受付スタッフを雇う', description: '1日の受け入れ +1、待ち時間が減り満足度 +3。日給 ¥3,000', cost: 20_000, daily: 3_000, minRank: 2 },
  { id: 'bed2', label: '施術ベッドの増設', description: '1日の受け入れ +1', cost: 100_000, minRank: 3 },
];

export function getUpgrade(id: string): Upgrade | undefined {
  return UPGRADES.find((u) => u.id === id);
}

export function hasUpgrade(clinic: ClinicState, id: UpgradeId): boolean {
  return clinic.upgrades.includes(id);
}

export function canBuyUpgrade(clinic: ClinicState, id: UpgradeId): boolean {
  const u = getUpgrade(id);
  return !!u && !hasUpgrade(clinic, id) && clinic.money >= u.cost && clinic.rankLevel >= (u.minRank ?? 1);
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

/** 1日の固定費（難易度で変わる） */
export function dailyRent(state: Pick<GameState, 'settings'>): number {
  return Math.round((RENT_PER_DAY * difficultyRule(state.settings.difficulty).rentRate) / 100) * 100;
}

export interface Expenses {
  rent: number;
  supplies: number;
  wages: number;
  total: number;
}

/** 今日の経費（1日の終わりに支払う）。 */
export function todaysExpenses(state: GameState): Expenses {
  const seen = todaysAppointments(state).filter((a) => a.status === 'treated').length;
  const rent = dailyRent(state);
  const supplies = SUPPLY_PER_PATIENT * seen;
  const wages = state.clinic.upgrades.reduce((sum, id) => sum + (getUpgrade(id)?.daily ?? 0), 0);
  return { rent, supplies, wages, total: rent + supplies + wages };
}

/** 今日の収支のまとめ。 */
export function todaysLedger(state: GameState): DailyLedger {
  const today = todaysAppointments(state);
  const revenue = today.reduce((sum, a) => sum + (state.treatments[a.id]?.revenue ?? 0), 0);
  const e = todaysExpenses(state);
  return {
    day: state.day,
    patients: today.filter((a) => a.status === 'treated').length,
    revenue,
    expenses: e.total,
    profit: revenue - e.total,
  };
}

export type Grade = 'S' | 'A' | 'B' | 'C';

export interface FinalResult {
  grade: Grade;
  title: string;
  score: number;
  profit: number;
}

/** 30日間の成績。所持金の増減・口コミ・施設ランク・診た患者数で点をつける。 */
export function finalResult(state: GameState, initialMoney: number): FinalResult {
  const profit = state.clinic.money - initialMoney;
  const score =
    Math.max(0, Math.min(40, profit / 10_000)) +
    state.clinic.review.average * 6 +
    state.clinic.rankLevel * 5 +
    Math.min(15, state.clinic.totalPatients / 4);
  const rated = score * difficultyRule(state.settings.difficulty).scoreRate;
  const grade: Grade = rated >= 80 ? 'S' : rated >= 55 ? 'A' : rated >= 40 ? 'B' : 'C';
  const title = {
    S: '地域でいちばん信頼される鍼灸院',
    A: '患者に愛される人気の鍼灸院',
    B: '堅実に続く、まちの鍼灸院',
    C: 'まだまだこれからの鍼灸院',
  }[grade];
  return { grade, title, score: Math.round(rated), profit };
}
