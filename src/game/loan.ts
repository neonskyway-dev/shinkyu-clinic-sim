/** 借入のルール。数値はゲーム用の目安で、実際の金利や審査を示すものではない。 */
import type { GameState } from '../types/game';

export interface LoanPlan {
  id: string;
  label: string;
  principal: number;
  /** 毎日の返済額と、返済の日数 */
  daily: number;
  days: number;
  minRank: number;
}

export const LOANS: readonly LoanPlan[] = [
  { id: 'small', label: '小口の借入', principal: 300_000, daily: 11_000, days: 30, minRank: 1 },
  { id: 'mid', label: '設備資金の借入', principal: 800_000, daily: 15_000, days: 60, minRank: 2 },
  { id: 'big', label: '事業拡大の借入', principal: 2_000_000, daily: 20_000, days: 120, minRank: 3 },
];

export function getLoan(id: string): LoanPlan | undefined {
  return LOANS.find((l) => l.id === id);
}

/** 返す総額と、利息 */
export function loanTotal(l: LoanPlan): number {
  return l.daily * l.days;
}

export function canBorrow(state: GameState, id: string): boolean {
  const l = getLoan(id);
  return !!l && !state.biz.loan && state.clinic.rankLevel >= l.minRank;
}

/** 残りをまとめて返すときの額（残りの利息が少し軽くなる） */
export function payoffAmount(state: Pick<GameState, 'biz'>): number {
  const loan = state.biz.loan;
  return loan ? Math.round((loan.daily * loan.daysLeft * 0.95) / 100) * 100 : 0;
}
