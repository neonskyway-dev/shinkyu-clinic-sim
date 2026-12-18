/**
 * 問診のルール（画面に依存しない純粋関数）。
 * 判明した情報は「初期情報 ＋ 質問済みの回答で判明した情報」から毎回算出する。
 */
import {
  CHART_FIELDS,
  type ChartField,
  type InterviewFact,
  type InterviewQuestion,
  type Patient,
  type Utterance,
} from '../types/patient';
import type { Difficulty } from '../types/game';
import { CIRC_QUESTION_ID, CIRC_QUESTION_PROMPT } from '../data/circumstances';
import { difficultyRule } from './difficulty';

/**
 * その問診の条件：難易度と、その日の事情（あれば、全員共通の質問が1つ増える）。
 * 省略したときは「ふつう・事情なし」。
 */
export interface InterviewCtx {
  difficulty?: Difficulty;
  circ?: { id: string; chart: string; answer: Utterance[] };
  /** 院長の力による、聞ける数の上乗せ */
  bonus?: number;
}

export const CIRC_FACT_ID = '__circ';

export function getRevealedFactIds(patient: Patient, askedQuestionIds: readonly string[]): Set<string> {
  const ids = new Set(patient.initialFacts);
  for (const qid of askedQuestionIds) {
    const q = patient.questions.find((x) => x.id === qid);
    q?.reveals.forEach((f) => ids.add(f));
  }
  return ids;
}

/** まだ聞いておらず、出現条件を満たしている質問。 */
export function getAvailableQuestions(
  patient: Patient,
  askedQuestionIds: readonly string[],
): InterviewQuestion[] {
  const revealed = getRevealedFactIds(patient, askedQuestionIds);
  const asked = new Set(askedQuestionIds);
  return patient.questions.filter(
    (q) => !asked.has(q.id) && (q.requiresFacts ?? []).every((f) => revealed.has(f)),
  );
}

/** 問診の余裕：必要な情報をそろえる最短の質問数に、これだけ足した数まで聞ける。 */
export const INTERVIEW_SLACK = 2;

const budgetCache = new WeakMap<Patient, number>();
const minCache = new WeakMap<Patient, number>();

/**
 * 聞ける質問の数（問診の時間）。全部は聞けないので、何を聞くかを選ぶ必要がある。
 * 必要な情報（requiredFacts）と分析の決め手（analysis.keyFindings）をすべて知るための
 * 最短の質問数 ＋ INTERVIEW_SLACK。患者データの interviewBudget があればそちらを使う。
 */
export function interviewBudget(patient: Patient, ctx: InterviewCtx = {}): number {
  const base = baseBudget(patient);
  const min = minCache.get(patient) ?? base;
  // 難易度で増減する（最短の質問数は下回らない）。その日の事情をたずねる分は、1問多く聞ける
  const adjusted = Math.max(Math.min(min, patient.questions.length), Math.min(patient.questions.length, base + difficultyRule(ctx.difficulty).interviewDelta + (ctx.bonus ?? 0)));
  return adjusted + (ctx.circ ? 1 : 0);
}

function baseBudget(patient: Patient): number {
  const cached = budgetCache.get(patient);
  if (cached !== undefined) return cached;
  const need = new Set([...patient.requiredFacts, ...(patient.analysis?.keyFindings ?? [])]);
  const min = minimalQuestions(patient, need);
  const budget = patient.interviewBudget ?? Math.min(patient.questions.length, min + INTERVIEW_SLACK);
  minCache.set(patient, min);
  budgetCache.set(patient, budget);
  return budget;
}

/** need の情報をすべて知るのに必要な、最少の質問数。 */
export function minimalQuestions(patient: Patient, need: ReadonlySet<string>): number {
  return shortestQuestionOrder(patient, need).length;
}

/**
 * need の情報をすべて知る、いちばん短い質問の順番（聞ける順に並べたもの）。
 * 質問は10問前後なので全探索する。見つからなければ、聞ける質問すべて。
 */
export function shortestQuestionOrder(patient: Patient, need: ReadonlySet<string>): string[] {
  const qs = patient.questions;
  const n = qs.length;
  let best: string[] | null = null;
  for (let mask = 0; mask < 1 << n; mask++) {
    let count = 0;
    for (let m = mask; m; m &= m - 1) count++;
    if (best && count >= best.length) continue;
    // 選んだ質問を、出現条件を満たす順に聞けるか試す
    const revealed = new Set(patient.initialFacts);
    const left = qs.filter((_, i) => mask & (1 << i));
    const order: string[] = [];
    let progressed = true;
    while (left.length && progressed) {
      progressed = false;
      for (let k = 0; k < left.length; k++) {
        if ((left[k].requiresFacts ?? []).every((f) => revealed.has(f))) {
          left[k].reveals.forEach((f) => revealed.add(f));
          order.push(left[k].id);
          left.splice(k, 1);
          progressed = true;
          break;
        }
      }
    }
    if (left.length === 0 && [...need].every((f) => revealed.has(f))) best = order;
  }
  return best ?? qs.map((q) => q.id);
}

/** 必要な情報と分析の決め手を、最短で聞く順番（テスト・データ検証用）。 */
export function bestQuestionOrder(patient: Patient): string[] {
  return shortestQuestionOrder(patient, new Set([...patient.requiredFacts, ...(patient.analysis?.keyFindings ?? [])]));
}

export function questionsLeft(patient: Patient, askedQuestionIds: readonly string[], ctx: InterviewCtx = {}): number {
  return Math.max(0, interviewBudget(patient, ctx) - askedQuestionIds.length);
}

/** その日の事情をたずねる質問が、まだ聞けるか。 */
export function canAskCircumstance(askedQuestionIds: readonly string[], ctx: InterviewCtx = {}): boolean {
  return !!ctx.circ && !askedQuestionIds.includes(CIRC_QUESTION_ID);
}

export function canAsk(patient: Patient, askedQuestionIds: readonly string[], questionId: string, ctx: InterviewCtx = {}): boolean {
  if (questionsLeft(patient, askedQuestionIds, ctx) <= 0) return false;
  if (questionId === CIRC_QUESTION_ID) return canAskCircumstance(askedQuestionIds, ctx);
  return getAvailableQuestions(patient, askedQuestionIds).some((q) => q.id === questionId);
}

/** 必要な情報がそろったか。 */
export function hasRequiredFacts(patient: Patient, askedQuestionIds: readonly string[]): boolean {
  const revealed = getRevealedFactIds(patient, askedQuestionIds);
  return patient.requiredFacts.every((f) => revealed.has(f));
}

/** 問診を終えられるか：必要な情報がそろった、または聞ける質問が尽きた。 */
export function canCompleteInterview(patient: Patient, askedQuestionIds: readonly string[], ctx: InterviewCtx = {}): boolean {
  return (
    hasRequiredFacts(patient, askedQuestionIds) ||
    questionsLeft(patient, askedQuestionIds, ctx) === 0 ||
    (getAvailableQuestions(patient, askedQuestionIds).length === 0 && !canAskCircumstance(askedQuestionIds, ctx))
  );
}

export interface InterviewProgress {
  revealed: number;
  total: number;
  requiredRemaining: number;
}

export function getProgress(patient: Patient, askedQuestionIds: readonly string[]): InterviewProgress {
  const revealed = getRevealedFactIds(patient, askedQuestionIds);
  return {
    revealed: patient.facts.filter((f) => revealed.has(f.id)).length,
    total: patient.facts.length,
    requiredRemaining: patient.requiredFacts.filter((f) => !revealed.has(f)).length,
  };
}

export type ChartEntries = { field: ChartField; facts: InterviewFact[] }[];

/** 問診票：欄ごとに判明した情報をまとめる（未判明の欄も空で含める）。 */
export function buildChart(patient: Patient, askedQuestionIds: readonly string[], ctx: InterviewCtx = {}): ChartEntries {
  const revealed = getRevealedFactIds(patient, askedQuestionIds);
  const circ = circFact(askedQuestionIds, ctx);
  return CHART_FIELDS.map((field) => ({
    field,
    facts: [...patient.facts.filter((f) => f.field === field && revealed.has(f.id)), ...(circ && circ.field === field ? [circ] : [])],
  }));
}

/** その日の事情をたずねていれば、問診票に書かれる一文。 */
export function circFact(askedQuestionIds: readonly string[], ctx: InterviewCtx = {}): InterviewFact | null {
  if (!ctx.circ || !askedQuestionIds.includes(CIRC_QUESTION_ID)) return null;
  return { id: CIRC_FACT_ID, field: 'lifestyle', text: `今日の事情：${ctx.circ.chart}` };
}

export type TranscriptEntry =
  | { kind: 'doctor'; key: string; text: string }
  | { kind: 'patient'; key: string; lines: Utterance[]; newFacts: InterviewFact[] };

/** 会話ログを質問履歴から復元する（保存データには文章を持たない）。 */
export function buildTranscript(patient: Patient, askedQuestionIds: readonly string[], ctx: InterviewCtx = {}): TranscriptEntry[] {
  const entries: TranscriptEntry[] = [
    { kind: 'patient', key: 'greeting', lines: patient.greeting, newFacts: [] },
  ];
  const seen = new Set(patient.initialFacts);
  for (const qid of askedQuestionIds) {
    if (qid === CIRC_QUESTION_ID && ctx.circ) {
      entries.push({ kind: 'doctor', key: `${qid}-q`, text: CIRC_QUESTION_PROMPT });
      entries.push({ kind: 'patient', key: `${qid}-a`, lines: ctx.circ.answer, newFacts: [circFact(askedQuestionIds, ctx)!] });
      continue;
    }
    const q = patient.questions.find((x) => x.id === qid);
    if (!q) continue;
    const newFacts = patient.facts.filter((f) => q.reveals.includes(f.id) && !seen.has(f.id));
    newFacts.forEach((f) => seen.add(f.id));
    entries.push({ kind: 'doctor', key: `${qid}-q`, text: q.prompt });
    entries.push({ kind: 'patient', key: `${qid}-a`, lines: q.answer, newFacts });
  }
  return entries;
}

/** データの整合性チェック（テストと開発時に使用）。問題の一覧を返す。 */
export function validatePatient(patient: Patient): string[] {
  const errors: string[] = [];
  const factIds = new Set(patient.facts.map((f) => f.id));
  const qIds = new Set<string>();
  const check = (ids: readonly string[] | undefined, where: string) =>
    ids?.forEach((id) => {
      if (!factIds.has(id)) errors.push(`${patient.id}: ${where} が未定義の情報 ${id} を参照`);
    });
  if (factIds.size !== patient.facts.length) errors.push(`${patient.id}: 情報 id が重複`);
  check(patient.initialFacts, 'initialFacts');
  check(patient.requiredFacts, 'requiredFacts');
  for (const q of patient.questions) {
    if (qIds.has(q.id)) errors.push(`${patient.id}: 質問 id ${q.id} が重複`);
    qIds.add(q.id);
    check(q.reveals, `質問 ${q.id} の reveals`);
    check(q.requiresFacts, `質問 ${q.id} の requiresFacts`);
  }
  // すべての質問に到達でき、必須情報がすべて集められるか
  let asked: string[] = [];
  for (;;) {
    const next = getAvailableQuestions(patient, asked);
    if (next.length === 0) break;
    asked = [...asked, ...next.map((q) => q.id)];
  }
  const unreachable = patient.questions.filter((q) => !asked.includes(q.id)).map((q) => q.id);
  if (unreachable.length) errors.push(`${patient.id}: 到達できない質問 ${unreachable.join(', ')}`);
  if (!canCompleteInterview(patient, asked)) errors.push(`${patient.id}: 必須情報を集めきれない`);
  return errors;
}
