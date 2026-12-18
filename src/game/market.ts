/**
 * 経営の方針のルール：料金・集客・営業時間・院長の疲れ・来院の見込み。画面に依存しない純粋関数。
 * 数値はゲーム用の目安で、実際の相場や経営の正解を示すものではない。
 */
import { getStage } from '../data/stages';
import type { GameState, PriceId } from '../types/game';
import { hasUpgrade } from './business';
import { difficultyRule } from './difficulty';
import { hasSkill } from './growth';
import { DROPOUT_BELOW, SLOT_TIMES, dailyCapacity } from './rules';

export interface Price {
  id: PriceId;
  label: string;
  description: string;
  /** 料金の倍率 */
  rate: number;
  /** 満足度の増減（値段への納得感） */
  satisfaction: number;
  /** 通院をやめる満足度の境目の増減（高いほど、期待も高くなる） */
  dropout: number;
  /** 卒業した患者がまた来るまでの日数の増減 */
  relapse: number;
  /** 来たい人の数の倍率 */
  demand: number;
}

export const PRICES: readonly Price[] = [
  { id: 'low', label: '控えめ', description: '料金 2割引き。通いやすく、満足されやすい。そのぶん1人あたりの売上は小さい。', rate: 0.8, satisfaction: 3, dropout: -5, relapse: -1, demand: 1.25 },
  { id: 'std', label: '標準', description: '初診 ¥7,000・再診 ¥4,000。', rate: 1, satisfaction: 0, dropout: 0, relapse: 0, demand: 1 },
  { id: 'high', label: '高め', description: '料金 3割増し。1人あたりの売上は大きいが、期待も高くなり、不満だとすぐ離れる。', rate: 1.3, satisfaction: -4, dropout: 5, relapse: 1, demand: 0.75 },
];

export function getPrice(id: PriceId): Price {
  return PRICES.find((p) => p.id === id) ?? PRICES[1];
}

type S = Pick<GameState, 'biz'>;

/** 料金（100円単位に丸める） */
export function priced(state: S, fee: number): number {
  return Math.round((fee * getPrice(state.biz.price).rate) / 100) * 100;
}

/** 通院をやめる満足度の境目 */
export function dropoutBelow(state: S): number {
  return DROPOUT_BELOW + getPrice(state.biz.price).dropout;
}

export function staysWith(state: S, satisfaction: number): boolean {
  return satisfaction >= dropoutBelow(state);
}

/** チラシ：数日間、来たい人が増え、通院をやめた方が戻ってくることがある */
export const FLYER = { cost: 15_000, days: 5, demand: 1.3, comeback: 2 } as const;
/** 紹介カード：よく満足した患者が、知り合いを紹介してくれることがある */
export const CARDS = { cost: 20_000, above: 80, rate: 0.35 } as const;

export function flyerActive(state: Pick<GameState, 'biz' | 'day'>): boolean {
  return state.biz.flyerUntil >= state.day;
}

/** 院長の疲れ */
export const FATIGUE = { perPatient: 3, long: 6, rest: 15, reception: 3, dayOff: 45, tired: 60, worn: 85 } as const;

/** 疲れによる満足度の減り */
export function fatiguePenalty(state: Pick<GameState, 'director'>): number {
  const f = state.director.fatigue;
  return f >= FATIGUE.worn ? 7 : f >= FATIGUE.tired ? 3 : 0;
}

/** 1日の終わりの、疲れの変化（診た人数から）。休診日は大きく回復する。 */
export function nextFatigue(state: Pick<GameState, 'director' | 'biz' | 'settings' | 'clinic'>, seen: number, dayOff: boolean): number {
  const f = state.director.fatigue;
  if (dayOff) return Math.max(0, f - FATIGUE.dayOff);
  // 受付スタッフがいると、院長は診療に集中できる
  const rest = FATIGUE.rest + (hasSkill(state, 'pace') ? 4 : 0) + (hasUpgrade(state.clinic, 'staff') ? FATIGUE.reception : 0);
  let gain = FATIGUE.perPatient * seen + (state.biz.hours === 'long' ? FATIGUE.long : 0) - rest;
  if (gain > 0 && state.settings.difficulty === 'easy') gain = Math.ceil(gain / 2);
  return Math.max(0, Math.min(100, f + gain));
}

/** 院長が1日に診られる人数（施設ランク・設備・建物・営業時間で決まる） */
export function directorCapacity(state: Pick<GameState, 'clinic' | 'stage' | 'biz'>): number {
  const base = dailyCapacity(state.clinic.rankLevel, state.clinic.upgrades) + (state.biz.hours === 'long' ? 1 : 0);
  return Math.min(SLOT_TIMES.length, getStage(state.stage).maxDirector, base);
}

/** 季節（28日でひとめぐり）。来院の多い時期・少ない時期がある。 */
export const SEASON_DAYS = 28;
export const SEASONS = [
  { id: 'spring', label: '春', demand: 1, note: '新しい生活が始まり、はじめての来院が出やすい時期。' },
  { id: 'summer', label: '夏', demand: 0.9, note: '暑さで外出がおっくうになり、来院が少し減る時期。' },
  { id: 'autumn', label: '秋', demand: 1.05, note: 'すごしやすく、通院を再開する人が増える時期。' },
  { id: 'winter', label: '冬', demand: 1.15, note: '冷えでつらさを感じる人が増え、来院が多い時期。' },
] as const;

export function seasonOf(day: number) {
  return SEASONS[Math.floor((day - 1) / SEASON_DAYS) % SEASONS.length];
}

export function yearOf(day: number): number {
  return Math.floor((day - 1) / (SEASON_DAYS * 4)) + 1;
}

/** 続いている効果のうち、今日も有効なもの */
export function activeEffects(state: Pick<GameState, 'effects' | 'day'>, day: number = state.day) {
  return state.effects.filter((e) => e.until >= day);
}

/** 効果による満足度の増減 */
export function effectSatisfaction(state: Pick<GameState, 'effects' | 'day'>): number {
  return activeEffects(state).reduce((s, e) => s + (e.satisfaction ?? 0), 0);
}

/**
 * 来たい人の数（1日あたり。名前のある患者さんとは別に、スタッフが診る人たち）。
 * 口コミ・料金・広告・季節で決まる。
 */
export function demand(state: GameState, day: number = state.day): number {
  const { average, count } = state.clinic.review;
  const base = count === 0 ? 2 : average >= 4.5 ? 9 : average >= 4.2 ? 7 : average >= 3.8 ? 5 : average >= 3.3 ? 3 : 1;
  let d = base + state.clinic.rankLevel;
  d *= getPrice(state.biz.price).demand;
  if (state.biz.flyerUntil >= day) d *= FLYER.demand;
  if (hasUpgrade(state.clinic, 'web')) d *= 1.15;
  if (hasSkill(state, 'brand')) d *= 1.15;
  d *= seasonOf(day).demand;
  for (const e of activeEffects(state, day)) d *= e.demand ?? 1;
  return Math.max(0, Math.round(d + state.biz.referrals));
}

/** 難易度による固定費の倍率をかけて、100円単位に丸める */
export function rentFor(state: Pick<GameState, 'stage' | 'settings'>): number {
  return Math.round((getStage(state.stage).rent * difficultyRule(state.settings.difficulty).rentRate) / 100) * 100;
}
