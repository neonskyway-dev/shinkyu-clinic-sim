/** 難易度ごとのルール。数値の調整はここに集約する。 */
import type { Difficulty } from '../types/game';

export interface DifficultyRule {
  id: Difficulty;
  label: string;
  description: string;
  /** 問診で聞ける数の増減 */
  interviewDelta: number;
  /** 再診で確かめられる数 */
  checkBudget: number;
  /** 開業時の所持金 */
  money: number;
  /** 家賃などの固定費の倍率 */
  rentRate: number;
  /** 再診で、遠慮して本当のことを言わない割合（言わないことがある患者のうち） */
  maskRate: number;
  /** 成績の倍率 */
  scoreRate: number;
  /** 助手のひとこと：many＝よく出る / some＝要所だけ / none＝出ない */
  hints: 'many' | 'some' | 'none';
  /** 助手に再診をまかせたとき、合った方針を選べる割合 */
  delegateSkill: number;
}

export const DIFFICULTIES: Record<Difficulty, DifficultyRule> = {
  easy: {
    id: 'easy',
    label: 'やさしい',
    description: 'はじめての方に。たくさん質問でき、助手がこまめに教えてくれます。資金にも余裕があります。',
    interviewDelta: 2,
    checkBudget: 3,
    money: 400_000,
    rentRate: 0.8,
    maskRate: 0,
    scoreRate: 0.8,
    hints: 'many',
    delegateSkill: 0.85,
  },
  normal: {
    id: 'normal',
    label: 'ふつう',
    description: '標準のバランス。何を聞くか、どこにお金を使うかを考えながら進めます。',
    interviewDelta: 0,
    checkBudget: 2,
    money: 300_000,
    rentRate: 1,
    maskRate: 0.5,
    scoreRate: 1,
    hints: 'some',
    delegateSkill: 0.7,
  },
  hard: {
    id: 'hard',
    label: '本格',
    description: '慣れた方に。質問できる数が少なく、助手のひとことも出ません。経営もきびしめです。',
    interviewDelta: -1,
    checkBudget: 2,
    money: 220_000,
    rentRate: 1.15,
    maskRate: 0.75,
    scoreRate: 1.3,
    hints: 'none',
    delegateSkill: 0.6,
  },
};

export const DIFFICULTY_ORDER: readonly Difficulty[] = ['easy', 'normal', 'hard'];

export function difficultyRule(d: Difficulty | undefined): DifficultyRule {
  return DIFFICULTIES[d ?? 'normal'] ?? DIFFICULTIES.normal;
}

/** 0〜1 の、決まった値（同じ入力なら同じ） */
export function chance(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
