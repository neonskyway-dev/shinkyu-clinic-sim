/** 週の目標。週の決算のときに1つ選び、次の決算で達成していれば、ごほうびが出る。 */
import { kpiOf, weekRows } from '../game/kpi';
import type { GameState } from '../types/game';

export interface WeeklyGoal {
  id: string;
  label: string;
  /** この週の目安（前の週の数字から決まる） */
  target: (state: GameState, week: number) => number;
  /** この週の結果 */
  value: (state: GameState, week: number) => number;
  format: (n: number) => string;
  reward: number;
  hint: string;
}

const yen = (n: number) => `¥${Math.round(n).toLocaleString('ja-JP')}`;
const prev = (state: GameState, week: number) => kpiOf(weekRows(state, week - 1));
const cur = (state: GameState, week: number) => kpiOf(weekRows(state, week));

export const WEEKLY_GOALS: readonly WeeklyGoal[] = [
  {
    id: 'profit',
    label: '利益をのばす',
    target: (s, w) => Math.max(30_000, Math.round((prev(s, w).profit * 1.1) / 1000) * 1000),
    value: (s, w) => cur(s, w).profit,
    format: (n) => `週の利益 ${yen(n)}`,
    reward: 20_000,
    hint: '利益＝売上−経費。患者さんを増やすか、1人あたりの売上を上げるか、経費を見直すか。',
  },
  {
    id: 'care',
    label: 'ていねいに診る',
    target: () => 80,
    value: (s, w) => cur(s, w).satisfaction ?? 0,
    format: (n) => `満足度の平均 ${Math.round(n)}`,
    reward: 15_000,
    hint: '問診で事情まで聞き、合った配慮を選ぶと満足度が上がります。疲れているときは、休むのも手です。',
  },
  {
    id: 'patients',
    label: 'たくさんの人を診る',
    target: (s, w) => Math.max(15, prev(s, w).patients + 3),
    value: (s, w) => cur(s, w).patients,
    format: (n) => `週の来院 ${Math.round(n)}名`,
    reward: 15_000,
    hint: '受け入れを増やす設備や、チラシ、スタッフの力で、診られる人数が増えます。',
  },
  {
    id: 'full',
    label: '予約のあきを減らす',
    target: () => 85,
    value: (s, w) => Math.round(cur(s, w).utilization * 100),
    format: (n) => `稼働率 ${Math.round(n)}%`,
    reward: 15_000,
    hint: '通院をやめる人を減らすと、予約がうまります。あきが多いなら、料金やチラシも考えどころ。',
  },
];

export function getWeeklyGoal(id: string | null): WeeklyGoal | undefined {
  return WEEKLY_GOALS.find((g) => g.id === id);
}

export function goalAchieved(state: GameState, goalId: string | null, week: number): boolean {
  const g = getWeeklyGoal(goalId);
  return !!g && g.value(state, week) >= g.target(state, week);
}
