/**
 * 分院のルール。分院は、スタッフの1人を院長（分院長）にまかせて開く。
 * 毎日の利益は、分院長のレベルと「調子」で決まる。週に一度、分院長から相談が来る。
 */
import type { GameState } from '../types/game';

export const BRANCH = { cost: 1_200_000, minStage: 3, minRank: 4, minManagerLevel: 3 } as const;

/** 分院の1日の利益（調子が悪いと赤字にもなる） */
export function branchDaily(state: Pick<GameState, 'branch' | 'staff' | 'day'>): number {
  const b = state.branch;
  if (!b) return 0;
  // 開いて数日は、まだ患者さんが少ない
  const warm = Math.min(1, (state.day - b.openedDay + 1) / 7);
  return Math.round(((b.health - 40) * 600 * warm) / 100) * 100;
}

export function canOpenBranch(state: GameState, managerId: string): boolean {
  const m = state.staff.find((x) => x.id === managerId);
  return !state.branch && !!m && m.level >= BRANCH.minManagerLevel && state.stage >= BRANCH.minStage && state.clinic.rankLevel >= BRANCH.minRank && state.clinic.money >= BRANCH.cost;
}
