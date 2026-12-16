/** 症例の分析のルール（画面に依存しない純粋関数）。 */
import type { InterviewFact, Patient } from '../types/patient';
import { getRevealedFactIds } from './interview';

export type Rating = 'good' | 'fair' | 'retry';

export const RATING_LABEL: Record<Rating, string> = {
  good: '適切な見立て',
  fair: 'おおむね適切',
  retry: '再検討が必要',
};

export interface AnalysisResult {
  rating: Rating;
  hypothesisFeedback: string;
  hypothesisLabel: string;
  /** 選んだ所見のうち、見立ての根拠として重要だったもの */
  hitFindings: InterviewFact[];
  /** 問診で聞けていたが、選ばれなかった重要な所見 */
  missedFindings: InterviewFact[];
  /** 問診でまだ聞けていなかった重要な所見の数 */
  unheardCount: number;
}

/** 所見として選べる情報＝問診で判明した情報。 */
export function getSelectableFindings(patient: Patient, askedQuestionIds: readonly string[]): InterviewFact[] {
  const revealed = getRevealedFactIds(patient, askedQuestionIds);
  return patient.facts.filter((f) => revealed.has(f.id));
}

export function canSubmitAnalysis(
  patient: Patient,
  askedQuestionIds: readonly string[],
  findingIds: readonly string[],
  hypothesisId: string | null,
): boolean {
  const selectable = new Set(getSelectableFindings(patient, askedQuestionIds).map((f) => f.id));
  return (
    hypothesisId !== null &&
    patient.analysis.hypotheses.some((h) => h.id === hypothesisId) &&
    findingIds.length >= 1 &&
    findingIds.length <= patient.analysis.maxFindings &&
    new Set(findingIds).size === findingIds.length &&
    findingIds.every((id) => selectable.has(id))
  );
}

export function evaluateAnalysis(
  patient: Patient,
  askedQuestionIds: readonly string[],
  findingIds: readonly string[],
  hypothesisId: string,
): AnalysisResult | null {
  const hypothesis = patient.analysis.hypotheses.find((h) => h.id === hypothesisId);
  if (!hypothesis) return null;
  const { keyFindings } = patient.analysis;
  const revealed = getRevealedFactIds(patient, askedQuestionIds);
  const byId = (id: string) => patient.facts.find((f) => f.id === id)!;

  const hitIds = keyFindings.filter((id) => findingIds.includes(id));
  const missedIds = keyFindings.filter((id) => revealed.has(id) && !findingIds.includes(id));
  const unheardCount = keyFindings.filter((id) => !revealed.has(id)).length;

  let rating: Rating = 'retry';
  if (hypothesis.verdict === 'best' && hitIds.length >= 2) rating = 'good';
  else if (hypothesis.verdict !== 'unsupported' && hitIds.length >= 1) rating = 'fair';
  else if (hypothesis.verdict === 'best') rating = 'fair';

  return {
    rating,
    hypothesisFeedback: hypothesis.feedback,
    hypothesisLabel: hypothesis.label,
    hitFindings: hitIds.map(byId),
    missedFindings: missedIds.map(byId),
    unheardCount,
  };
}

/** 分析データの整合性チェック。問題の一覧を返す。 */
export function validateAnalysis(patient: Patient): string[] {
  const errors: string[] = [];
  const a = patient.analysis;
  const factIds = new Set(patient.facts.map((f) => f.id));
  a.keyFindings.forEach((id) => {
    if (!factIds.has(id)) errors.push(`${patient.id}: keyFindings が未定義の情報 ${id} を参照`);
  });
  if (a.keyFindings.length === 0) errors.push(`${patient.id}: keyFindings が空`);
  if (a.maxFindings < 1) errors.push(`${patient.id}: maxFindings が 1 未満`);
  if (!a.hypotheses.some((h) => h.verdict === 'best')) errors.push(`${patient.id}: best の見立てがない`);
  if (new Set(a.hypotheses.map((h) => h.id)).size !== a.hypotheses.length) errors.push(`${patient.id}: 見立て id が重複`);
  return errors;
}
