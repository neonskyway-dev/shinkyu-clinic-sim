/**
 * ゲームの難しさを確かめるための「自動で遊ぶプレイヤー」。テストと調整用で、画面からは使わない。
 *
 * skill（0〜1）は、1つ1つの判断で最良を選ぶ確率。外れたときは、最良以外からランダムに選ぶ。
 * 乱数は予約idと seed から決まるので、同じ条件なら何度やっても同じ結果になる。
 */
import { getPatient } from '../data/patients';
import { createInitialState, gameReducer } from '../state/reducer';
import type { GameState } from '../types/game';
import { getAvailableQuestions, bestQuestionOrder, interviewBudget, shortestQuestionOrder } from './interview';
import { careEventsFor, careKey, isReferralPlan } from './care';
import { GOAL_DAYS, canBuyUpgrade, type UpgradeId } from './business';
import { bestPolicy, type PolicyId } from './checkup';
import { CIRC_QUESTION_ID, CONSIDERATIONS } from '../data/circumstances';
import { bestConsideration, interviewCtx } from './circumstance';
import type { Difficulty } from '../types/game';
import { FATIGUE, demand } from './market';
import { getNextStage } from '../data/stages';
import { canOpenBranch } from './branch';
import { canHire, hireable } from './staffing';
import { getEvent } from '../data/events';
import { learnable } from './growth';

export interface Player {
  skill: number;
  seed: number;
  /** 設備投資の順番（お金に余裕ができたら買う）。空なら買わない */
  invest?: UpgradeId[];
  difficulty?: Difficulty;
  /** この日になったら止める（途中の状態を見るため） */
  until?: number;
  /** false＝移転やスタッフの雇用をしない */
  grow?: boolean;
}


function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

function chooser(player: Player, key: string) {
  let n = 0;
  const roll = () => hash(`${player.seed}:${key}:${n++}`);
  /** 最良を skill の確率で、外れたら残りからランダムに */
  function pick<T>(items: readonly T[], score: (t: T) => number): T {
    const best = items.reduce((a, b) => (score(b) > score(a) ? b : a));
    if (items.length === 1 || roll() < player.skill) return best;
    const rest = items.filter((t) => t !== best);
    return rest[Math.floor(roll() * rest.length)];
  }
  return { roll, pick };
}

function playAppointment(s: GameState, appointmentId: string, player: Player): GameState {
  const a = s.appointments.find((x) => x.id === appointmentId)!;
  const p = getPatient(a.patientId)!;
  const { roll, pick } = chooser(player, appointmentId);
  const care = (visit: 'new' | 'return') =>
    careEventsFor(p, appointmentId, visit).map((e) => careKey(e.id, pick(e.options, (o) => o.points).id));

  if (a.visit === 'return') {
    const policies: PolicyId[] = ['continue', 'revise', 'space', 'refer'];
    const best = bestPolicy(a.trend!, a.cause);
    const policyId = pick(policies, (x) => (x === best ? 1 : 0));
    return gameReducer(s, { type: 'completeCheckup', appointmentId, policyId, careIds: policyId === 'refer' ? [] : care('return') });
  }

  // 問診：上手な人は大事な情報を集める順に聞く。そうでなければ、必要最低限のあとは思いつきで聞く
  s = gameReducer(s, { type: 'startInterview', appointmentId });
  const order = roll() < player.skill ? bestQuestionOrder(p) : shortestQuestionOrder(p, new Set(p.requiredFacts));
  for (const q of order) s = gameReducer(s, { type: 'askQuestion', appointmentId, questionId: q });
  // 上手な人は、その日の事情もたずねる
  const knowsCirc = !!a.circ && roll() < player.skill;
  if (knowsCirc) s = gameReducer(s, { type: 'askQuestion', appointmentId, questionId: CIRC_QUESTION_ID });
  const budget = interviewBudget(p, interviewCtx(s, appointmentId));
  while (s.interviews[appointmentId].askedQuestionIds.length < budget && roll() < 0.5) {
    const open = getAvailableQuestions(p, s.interviews[appointmentId].askedQuestionIds);
    if (!open.length) break;
    s = gameReducer(s, { type: 'askQuestion', appointmentId, questionId: open[Math.floor(roll() * open.length)].id });
  }
  s = gameReducer(s, { type: 'completeInterview', appointmentId });

  // 分析：見立ては skill で当たる。所見は、聞けた中から大事なものを選べるかどうか
  const asked = new Set(s.interviews[appointmentId].askedQuestionIds);
  const known = p.facts.filter((f) => p.initialFacts.includes(f.id) || p.questions.some((q) => asked.has(q.id) && q.reveals.includes(f.id)));
  const findingIds: string[] = [];
  for (let i = 0; i < p.analysis.maxFindings; i++) {
    const left = known.filter((f) => !findingIds.includes(f.id));
    if (!left.length) break;
    findingIds.push(pick(left, (f) => (p.analysis.keyFindings.includes(f.id) ? 1 : 0)).id);
  }
  const hyp = pick(p.analysis.hypotheses, (h) => (h.verdict === 'best' ? 2 : h.verdict === 'plausible' ? 1 : 0));
  s = gameReducer(s, { type: 'completeAnalysis', appointmentId, findingIds, hypothesisId: hyp.id });

  // 施術
  const t = p.treatment;
  const plan = pick(t.plans, (o) => o.points);
  const comm = pick(t.communications, (o) => o.points);
  const adviceIds: string[] = [];
  for (let i = 0; i < t.maxAdvice; i++) {
    const left = t.advices.filter((o) => !adviceIds.includes(o.id));
    adviceIds.push(pick(left, (o) => o.points).id);
  }
  return gameReducer(s, {
    type: 'completeTreatment',
    appointmentId,
    planId: plan.id,
    communicationId: comm.id,
    adviceIds,
    careIds: isReferralPlan(plan.id) ? [] : care('new'),
    // 事情を聞けていれば合う配慮を選べる。聞けていなければ「いつもどおり」
    ...(a.circ ? { considerId: knowsCirc ? pick(CONSIDERATIONS, (c) => (c.id === bestConsideration(a.circ) ? 1 : 0)).id : 'usual' } : {}),
  });
}

/** 開業から、第1章の終わり（30日目の決算。until があればその日）か閉院まで遊ぶ。 */
export function autoplay(player: Player): GameState {
  let s = gameReducer(createInitialState(player.difficulty ?? 'normal', player.seed + 1), { type: 'openClinic', name: 'テスト院' });
  for (let guard = 0; guard < 400 && s.status === 'playing' && s.day < (player.until ?? GOAL_DAYS + 1); guard++) {
    for (const a of s.appointments.filter((x) => x.day === s.day && x.status !== 'treated')) {
      s = playAppointment(s, a.id, player);
    }
    for (const id of player.invest ?? []) {
      // 運転資金（10日分ほど）を残して買う
      if (canBuyUpgrade({ ...s.clinic, money: s.clinic.money - 150_000 }, id, s.stage)) s = gameReducer(s, { type: 'buyUpgrade', id });
    }
    // 朝の出来事：上手な院長は、お金に余裕があれば手を打つ
    if (s.event && !s.event.choice) {
      const ev = getEvent(s.event.id)!;
      const pick = player.skill >= 0.5 && s.clinic.money > 150_000 ? ev.choices[0] : ev.choices[ev.choices.length - 1];
      s = gameReducer(s, { type: 'chooseEvent', choiceId: pick.id });
      s = gameReducer(s, { type: 'dismissEvent' });
    }
    // レベルが上がったら、力を身につける
    for (const k of learnable(s)) s = gameReducer(s, { type: 'learnSkill', id: k.id });
    // 余裕ができたら、広い場所へ移り、スタッフを雇う（上手な院長ほど、先を見て動く）
    if (player.grow !== false && player.skill >= 0.5) {
      const next = getNextStage(s.stage);
      if (next && s.clinic.rankLevel >= next.minRank && s.clinic.money >= next.moveCost + 120_000) s = gameReducer(s, { type: 'moveStage' });
      const who = hireable(s)[0];
      if (who && canHire(s, who.id) && s.clinic.money >= 200_000 && demand(s) >= 5) s = gameReducer(s, { type: 'hire', id: who.id });
      // 分院：育ったスタッフにまかせる。週に一度は見に行く
      const manager = s.staff.find((m) => canOpenBranch({ ...s, clinic: { ...s.clinic, money: s.clinic.money - 300_000 } }, m.id));
      if (manager) s = gameReducer(s, { type: 'openBranch', managerId: manager.id });
      if (s.branch && s.branch.health < 55 && s.director.fatigue < 30) s = gameReducer(s, { type: 'visitBranch' });
    }
    // 週の決算を見て、次の目標を決める。疲れがたまったら、明日は休む
    if (s.week.pending !== null) s = gameReducer(s, { type: 'closeWeek', goal: 'care' });
    if (player.skill >= 0.5 && s.director.fatigue >= FATIGUE.tired - 8 && !s.biz.closedTomorrow) s = gameReducer(s, { type: 'setClosedTomorrow', closed: true });
    const next = gameReducer(s, { type: 'endDay' });
    if (next === s) throw new Error(`day ${s.day} could not end`);
    s = next;
  }
  return s;
}
