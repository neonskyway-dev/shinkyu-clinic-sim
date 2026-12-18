/** 施術シミュレーションのルール（画面に依存しない純粋関数）。 */
import type { Patient, SatisfactionTier, TreatmentOption, Utterance } from '../types/patient';
import type { Rating } from './analysis';
import { careAsOption, type CareChoice } from './care';

/** 分析（見立て）の出来が施術の満足度に与える補正。見立てがずれると施術もずれる。 */
export const ANALYSIS_MODIFIER: Record<Rating, number> = { good: 0, fair: -5, retry: -10 };

export const TIER_LABEL: Record<SatisfactionTier, string> = {
  high: 'とても満足',
  mid: 'まずまず',
  low: 'あまり満足できなかった',
};

const HIGH_AT = 80;
const MID_AT = 55;

export function tierOf(satisfaction: number): SatisfactionTier {
  return satisfaction >= HIGH_AT ? 'high' : satisfaction >= MID_AT ? 'mid' : 'low';
}

/** プレイヤーが選んだ内容。 */
export interface TreatmentInput {
  planId: string;
  communicationId: string;
  adviceIds: string[];
}

export function canSubmitTreatment(patient: Patient, input: TreatmentInput): boolean {
  const t = patient.treatment;
  return (
    t.plans.some((o) => o.id === input.planId) &&
    t.communications.some((o) => o.id === input.communicationId) &&
    input.adviceIds.length >= 1 &&
    input.adviceIds.length <= t.maxAdvice &&
    new Set(input.adviceIds).size === input.adviceIds.length &&
    input.adviceIds.every((id) => t.advices.some((o) => o.id === id))
  );
}

export interface TreatmentBreakdownItem {
  category: '施術の方針' | '患者への声かけ' | '生活アドバイス' | '施術中の気配り' | '今日の配慮';
  option: TreatmentOption;
}

export interface TreatmentResult {
  /** 0〜100 */
  satisfaction: number;
  tier: SatisfactionTier;
  items: TreatmentBreakdownItem[];
  analysisModifier: number;
  reaction: Utterance[];
  followUp: string;
}

export function evaluateTreatment(
  patient: Patient,
  analysisRating: Rating,
  input: TreatmentInput,
  /** 施術中の出来事への対応（受診を勧めて施術をしなかったときは空） */
  care: readonly CareChoice[] = [],
  /** その日の事情への配慮（事情のある来院だけ） */
  consider: { points: number; label: string; feedback: string } | null = null,
): TreatmentResult | null {
  if (!canSubmitTreatment(patient, input)) return null;
  const t = patient.treatment;
  const items: TreatmentBreakdownItem[] = [
    { category: '施術の方針', option: t.plans.find((o) => o.id === input.planId)! },
    { category: '患者への声かけ', option: t.communications.find((o) => o.id === input.communicationId)! },
    ...input.adviceIds.map((id) => ({
      category: '生活アドバイス' as const,
      option: t.advices.find((o) => o.id === id)!,
    })),
    ...care.map((c) => ({ category: '施術中の気配り' as const, option: careAsOption(c) })),
    ...(consider ? [{ category: '今日の配慮' as const, option: { id: 'consider', label: consider.label, description: '', points: consider.points, feedback: consider.feedback } }] : []),
  ];
  const analysisModifier = ANALYSIS_MODIFIER[analysisRating];
  const raw = items.reduce((sum, i) => sum + i.option.points, 0) + analysisModifier;
  const satisfaction = Math.max(0, Math.min(100, raw));
  const tier = tierOf(satisfaction);
  return { satisfaction, tier, items, analysisModifier, reaction: t.reactions[tier], followUp: t.followUp[tier] };
}

/** 施術データの整合性チェック。問題の一覧を返す。 */
export function validateTreatment(patient: Patient): string[] {
  const errors: string[] = [];
  const t = patient.treatment;
  const groups: [string, TreatmentOption[]][] = [
    ['plans', t.plans],
    ['communications', t.communications],
    ['advices', t.advices],
  ];
  for (const [name, list] of groups) {
    if (list.length < 2) errors.push(`${patient.id}: treatment.${name} は 2 件以上必要`);
    if (new Set(list.map((o) => o.id)).size !== list.length) errors.push(`${patient.id}: treatment.${name} の id が重複`);
  }
  if (!t.reviews.high || !t.reviews.mid || !t.reviews.low) errors.push(`${patient.id}: reviews が不足`);
  if (t.maxAdvice < 1 || t.maxAdvice > t.advices.length) errors.push(`${patient.id}: maxAdvice が不正`);
  const top = (list: TreatmentOption[], n: number) =>
    [...list].map((o) => o.points).sort((a, b) => b - a).slice(0, n).reduce((a, b) => a + b, 0);
  const best = top(t.plans, 1) + top(t.communications, 1) + top(t.advices, t.maxAdvice);
  if (best < HIGH_AT) errors.push(`${patient.id}: 最良の選択でも満足度が ${best} で「とても満足」に届かない`);
  return errors;
}
