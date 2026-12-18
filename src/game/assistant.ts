/**
 * 助手のひとこと（今日やること・結果のふり返り・経営の相談）。画面に依存しない純粋関数。
 * 難易度で、教えてくれる細かさが変わる（やさしい＝具体的に／ふつう＝方向だけ／本格＝教えない）。
 */
import { getPatient } from '../data/patients';
import type { Appointment, GameState } from '../types/game';
import { CHART_FIELD_LABELS } from '../types/patient';
import { evaluateAnalysis } from './analysis';
import { UPGRADES, canBuyUpgrade, todaysExpenses } from './business';
import { bestPolicy, evaluateCheckup, POLICIES, type PolicyId } from './checkup';
import { evaluateConsideration, getCircumstance } from './circumstance';
import { canEndDay, todaysAppointments } from './day';
import { difficultyRule } from './difficulty';
import { formatMoney } from './format';
import { getNextRank } from './rules';
import { getNextStage, getStage } from '../data/stages';
import { FATIGUE, demand } from './market';
import { tierOf } from './treatment';

const hints = (state: GameState) => difficultyRule(state.settings.difficulty).hints;

/** 今日やること。 */
export function todayAdvice(state: GameState): string[] {
  const today = todaysAppointments(state);
  if (today.length === 0) {
    if (state.biz.closedOn === state.day) return ['今日は休診日です。ゆっくり休んでくださいね。', '「本日の診療を終える」で明日へ進みましょう。'];
    return ['今日はご予約がありません。', '通院をやめた方も、しばらくするともう一度来てくださいます。帳簿の「方針」でチラシをまくと、早く戻ってきてくれますよ。', '「本日の診療を終える」で明日へ進みましょう。'];
  }
  if (canEndDay(state)) return ['今日の患者さんは、みなさんお帰りになりました。おつかれさまです！', '「本日の診療を終える」で決算をしましょう。'];
  const lines: string[] = [];
  const count = (f: (a: Appointment) => boolean) => today.filter(f).length;
  const talk = count((a) => a.visit === 'new' && (a.status === 'waiting' || a.status === 'inInterview'));
  const analyze = count((a) => a.status === 'interviewed');
  const treat = count((a) => a.status === 'analyzed');
  const ret = count((a) => a.visit === 'return' && a.status !== 'treated');
  lines.push(`今日お待ちの方は、あと${count((a) => a.status !== 'treated')}名です。`);
  if (analyze) lines.push(`「分析」の吹き出しの方が${analyze}名。問診票を見ながら、大事な情報と見立てを選びます。`);
  if (treat) lines.push(`「施術」の吹き出しの方が${treat}名。方針・声かけ・助言と、今日の配慮を決めます。`);
  if (talk) lines.push(`はじめての方が${talk}名。聞ける質問には限りがあるので、問診票に必要なことから聞きましょう。`);
  if (ret) lines.push(`再診の方が${ret}名。経過を聞いて方針を決めます。お急ぎなら、わたしにまかせていただくこともできます。`);
  return lines;
}

/** いちばん最近の診療の、ふり返り。 */
export function reviewAdvice(state: GameState): string[] {
  const level = hints(state);
  if (level === 'none') return ['本格モードでは、ふり返りのお手伝いはできないんです。', '結果の画面の講評を、手がかりにしてくださいね。'];
  const done = state.appointments.filter((a) => state.treatments[a.id]);
  const last = done[done.length - 1];
  if (!last) return ['まだ、診療を終えた患者さんがいません。', '1人終わったら、また声をかけてくださいね。'];
  const patient = getPatient(last.patientId);
  const t = state.treatments[last.id];
  if (!patient) return ['すみません、記録が見つかりませんでした。'];
  const lines = [`${patient.name}さんの診療ですね。満足度は ${t.satisfaction} でした。`];
  const detail = level === 'many';

  if (t.planId.startsWith('checkup:')) {
    const policyId = t.planId.slice('checkup:'.length) as PolicyId;
    const trend = last.trend ?? 'same';
    const result = evaluateCheckup(trend, policyId, last.cause);
    const best = bestPolicy(trend, last.cause);
    if (last.delegated) lines.push('この方は、わたしがお引き受けしました。');
    if (result.fit === 'best') lines.push('経過に合った方針でした。この調子です！');
    else if (detail) lines.push(`この日は「${POLICIES.find((p) => p.id === best)!.label}」が合っていたようです。`, last.masked ? '遠慮して本当のことを言わない方でした。確かめる質問をすると、打ち明けてくれます。' : '「変わらない」ときは、仕事の負担か、アドバイスが続いていないかで、合う方針が変わります。');
    else lines.push('方針が、経過と少しずれていたようです。確かめる質問を使うと、見きわめやすくなります。');
    return lines;
  }

  const rec = state.interviews[last.id];
  const an = state.analyses[last.id];
  const analysis = rec && an ? evaluateAnalysis(patient, rec.askedQuestionIds, an.findingIds, an.hypothesisId) : null;
  let found = false;
  if (analysis && analysis.unheardCount > 0) {
    found = true;
    if (detail) {
      const asked = new Set(rec.askedQuestionIds);
      const revealed = new Set([...patient.initialFacts, ...patient.questions.filter((q) => asked.has(q.id)).flatMap((q) => q.reveals)]);
      const fields = [...new Set(patient.analysis.keyFindings.filter((f) => !revealed.has(f)).map((f) => CHART_FIELD_LABELS[patient.facts.find((x) => x.id === f)!.field]))];
      lines.push(`問診で、大事な情報を${analysis.unheardCount}つ聞きもらしていました。「${fields.join('」「')}」のあたりです。`);
    } else lines.push('問診で、見立ての決め手になる情報を聞きもらしていたようです。');
  }
  if (analysis && analysis.rating !== 'good' && analysis.missedFindings.length > 0) {
    found = true;
    lines.push(detail ? `分析では、聞けていた「${analysis.missedFindings[0].text}」を所見に選ぶと、見立てがはっきりしました。` : '分析で、聞けていた大事な情報を所見に選べていませんでした。');
  }
  const circ = getCircumstance(last.circ);
  const consider = evaluateConsideration(last.circ, t.considerId);
  if (circ && consider && consider.fit !== 'best') {
    found = true;
    const askedCirc = rec?.askedQuestionIds.includes('__circ');
    lines.push(askedCirc ? (detail ? `今日の事情は「${circ.chart}」でした。配慮がそれに合っていなかったようです。` : '今日の事情と、配慮が合っていなかったようです。') : '「最近の生活」をたずねていなかったので、その日の事情に合わせた配慮ができませんでした。');
  }
  const weak = [...patient.treatment.plans, ...patient.treatment.communications, ...patient.treatment.advices].filter((o) => [t.planId, t.communicationId, ...t.adviceIds].includes(o.id) && o.points <= 5);
  if (weak.length) {
    found = true;
    lines.push(detail ? `施術の選択では「${weak[0].label}」が、この方には合っていませんでした。` : '施術の方針・声かけ・助言の中に、この方に合わないものがありました。');
  }
  if (!found) lines.push(tierOf(t.satisfaction) === 'high' ? 'とてもよい診療でした。わたしも勉強になります！' : '大きな見落としはありませんでした。施術中の気配りで、もう少し伸ばせそうです。');
  return lines;
}

/** 経営の相談。 */
export function businessAdvice(state: GameState): string[] {
  const level = hints(state);
  if (level === 'none') return ['本格モードでは、経営の助言はできないんです。', '帳簿の数字が、いちばんの手がかりです。'];
  const lines: string[] = [];
  const fixed = todaysExpenses(state).fixed;
  const recent = state.ledger.slice(-3);
  const avg = recent.length ? Math.round(recent.reduce((s, l) => s + l.profit, 0) / recent.length) : 0;
  lines.push(`毎日かならず出ていくお金（固定費）は ${formatMoney(fixed)} です。`);
  if (recent.length) {
    if (avg < 0) {
      const days = Math.floor(state.clinic.money / -avg);
      lines.push(`ここ${recent.length}日は、1日あたり ${formatMoney(-avg)} の赤字です。このままだと、あと${days}日ほどで資金が尽きます。`);
      lines.push('患者さんの満足度を上げて、通院を続けてもらうのが近道です。');
    } else lines.push(`ここ${recent.length}日は、1日あたり ${formatMoney(avg)} の黒字です。いい流れですね！`);
  } else lines.push('まずは今日1日、診療をして決算をしてみましょう。数字が出たら、また相談してください。');
  const { review } = state.clinic;
  if (review.count >= 3 && review.average < 4) lines.push(`口コミの平均が ${review.average.toFixed(1)} です。4.0 を下回ると、新しい患者さんが来にくくなります。`);
  const affordable = UPGRADES.filter((u) => canBuyUpgrade({ ...state.clinic, money: state.clinic.money - fixed * 7 }, u.id, state.stage));
  if (affordable.length) lines.push(`1週間ぶんの固定費を残しても、「${affordable[0].label}」に投資できます。帳簿の「院づくり」から導入できます。`);
  if (state.director.fatigue >= FATIGUE.tired) lines.push('院長、お疲れがたまっています。帳簿の「方針」で、明日を休診日にしませんか？');
  const stage = getNextStage(state.stage);
  if (stage && state.clinic.rankLevel >= stage.minRank) {
    if (state.clinic.money >= stage.moveCost + fixed * 7) lines.push(`「${stage.label}」に移れるだけのお金がたまりました。固定費は上がりますが、できることが増えます。帳簿の「院づくり」をどうぞ。`);
    else lines.push(`「${stage.label}」に移るには ${formatMoney(stage.moveCost)} が必要です。運転資金も残しておきましょうね。`);
  }
  const room = getStage(state.stage).maxTherapists - state.staff.length;
  if (room > 0 && demand(state) >= 5) lines.push(`院に来たい方が、1日に${demand(state)}名ほどいらっしゃいます。施術スタッフを雇うと、その方たちを診られます。`);
  const next = getNextRank(state.clinic.rankLevel);
  if (next?.requirement) lines.push(`次の施設ランクは、来院のべ${next.requirement.patients}名・口コミ${next.requirement.review.toFixed(1)}以上が目安です。`);
  return lines;
}

/** 助手が「相談」の吹き出しを出すか（やさしい＝いつも／ふつう＝ふり返れる結果があるとき）。 */
export function assistantHasTip(state: GameState): boolean {
  const level = hints(state);
  if (level === 'none') return false;
  if (level === 'many') return true;
  const today = todaysAppointments(state);
  return today.some((a) => state.treatments[a.id] && tierOf(state.treatments[a.id].satisfaction) !== 'high');
}
