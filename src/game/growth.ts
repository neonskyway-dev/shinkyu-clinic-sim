/** 院長の成長（経験・レベル・身につけた力）。画面に依存しない純粋関数。 */
import { SKILLS, getSkill } from '../data/skills';
import type { GameState } from '../types/game';

/** レベルごとに必要な経験（累計）。レベル n になるには LEVELS[n-2] が必要。 */
const LEVEL_EXP = [60, 160, 300, 480, 700, 960, 1260, 1600, 2000];

export function directorLevel(exp: number): number {
  let level = 1;
  for (const need of LEVEL_EXP) if (exp >= need) level++;
  return level;
}

export function nextLevelExp(exp: number): number | null {
  return LEVEL_EXP.find((n) => exp < n) ?? null;
}

/** 診療1回で得る経験（満足度が高いほど多い） */
export function expFor(satisfaction: number): number {
  return 4 + Math.round(Math.max(0, satisfaction - 40) / 10);
}

export function hasSkill(state: Pick<GameState, 'director'>, id: string): boolean {
  return state.director.skills.includes(id);
}

/** まだ選んでいない力の数（レベルが上がるたびに1つ） */
export function skillPoints(state: Pick<GameState, 'director'>): number {
  return Math.max(0, directorLevel(state.director.exp) - 1 - state.director.skills.length);
}

export function canLearn(state: Pick<GameState, 'director'>, id: string): boolean {
  const s = getSkill(id);
  return !!s && !hasSkill(state, id) && skillPoints(state) > 0 && (!s.needs || hasSkill(state, s.needs));
}

export function learnable(state: Pick<GameState, 'director'>) {
  return SKILLS.filter((s) => canLearn(state, s.id));
}
