/**
 * 再診（経過の確認）のルール。画面に依存しない純粋関数。
 *
 * 患者ごとに「回復の度合い（score 0〜100）」を持ち、再診のたびに
 * 経過（よくなった／変わらない／悪くなった）が決まる。経過は画面には出さず、患者の話から読み取る。
 * 院長は経過に合った方針を選ぶ：
 *   よくなった → 間隔をあけてセルフケア中心に（通院卒業）
 *   変わらない → 同じ方針で続ける
 *   悪くなった → 施術を見合わせ、医療機関の受診を勧める
 * ※ ゲーム用の単純化であり、実際の判断基準ではない。
 */
import type { PatientProgress, Trend } from '../types/game';
import type { Patient, Utterance } from '../types/patient';
import { FEE_RETURN } from './rules';

export type PolicyId = 'continue' | 'space' | 'refer';

export interface Policy {
  id: PolicyId;
  label: string;
  /** 院長のせりふ */
  line: string;
}

export const POLICIES: readonly Policy[] = [
  { id: 'continue', label: '同じ方針で施術を続ける', line: '今の方針で、もう少し続けてみましょう。' },
  { id: 'space', label: '間隔をあけ、セルフケア中心に切り替える', line: 'だいぶ良いので、通う間隔をあけて、ご自宅でのケアを中心にしましょう。' },
  { id: 'refer', label: '施術を見合わせ、医療機関の受診を勧める', line: '念のため今日の施術は見合わせて、医療機関で一度診てもらいましょう。' },
];

export const TREND_LABEL: Record<Trend, string> = { better: 'よくなっている', same: '変わらない', worse: '悪くなっている' };

/** 新患の施術の満足度から、最初の回復度を決める。 */
export function initialScore(satisfaction: number): number {
  return satisfaction >= 80 ? 45 : satisfaction >= 55 ? 30 : 15;
}

/** 同じ入力なら同じ値になる、小さなゆらぎ（-15〜+15）。 */
export function wobble(patientId: string, day: number): number {
  let h = day * 2654435761;
  for (const c of patientId) h = (h ^ c.charCodeAt(0)) * 16777619;
  return (Math.abs(h) % 31) - 15;
}

/** 再診の日の経過。危険な兆候のある患者は、医療機関で診てもらうまでは悪くなる。 */
export function trendFor(patient: Patient, progress: PatientProgress, day: number): Trend {
  // 医療機関で診てもらう前は、受診しないままなので悪くなる
  if (patient.redFlag && !progress.cleared) return 'worse';
  const v = progress.score + wobble(patient.id, day);
  return v >= 60 ? 'better' : v >= 25 ? 'same' : 'worse';
}

interface Outcome {
  satisfaction: number;
  /** この方針が経過に合っていたか */
  fit: 'best' | 'ok' | 'bad';
  scoreDelta: number;
  /** 通院を終える（卒業／受診へ） */
  next: PatientProgress['status'];
}

const TABLE: Record<Trend, Record<PolicyId, Outcome>> = {
  better: {
    space: { satisfaction: 92, fit: 'best', scoreDelta: 0, next: 'recovered' },
    continue: { satisfaction: 68, fit: 'ok', scoreDelta: 10, next: 'active' },
    refer: { satisfaction: 40, fit: 'bad', scoreDelta: 0, next: 'active' },
  },
  same: {
    continue: { satisfaction: 78, fit: 'best', scoreDelta: 15, next: 'active' },
    space: { satisfaction: 48, fit: 'bad', scoreDelta: -10, next: 'active' },
    refer: { satisfaction: 55, fit: 'ok', scoreDelta: 0, next: 'active' },
  },
  worse: {
    refer: { satisfaction: 84, fit: 'best', scoreDelta: 0, next: 'referred' },
    continue: { satisfaction: 30, fit: 'bad', scoreDelta: -10, next: 'active' },
    space: { satisfaction: 18, fit: 'bad', scoreDelta: -15, next: 'active' },
  },
};

export interface CheckupResult extends Outcome {
  revenue: number;
  reaction: Utterance[];
}

const REACTIONS: Record<Outcome['fit'], Record<PolicyId, Utterance[]>> = {
  best: {
    space: [{ text: 'ありがとうございます。教わったケア、家でも続けてみます！', manner: 'うれしそうに' }],
    continue: [{ text: 'はい、よろしくお願いします。焦らずいきます。', manner: 'ほっとした様子で' }],
    refer: [{ text: '……わかりました。気になっていたので、ちゃんと診てもらいます。', manner: '少し安心した表情で' }],
  },
  ok: {
    space: [{ text: 'はい……。' }],
    continue: [{ text: 'そうですね、念のため続けておきます。' }],
    refer: [{ text: '病院、ですか……？ 一応、考えてみます。', manner: '戸惑った様子で' }],
  },
  bad: {
    space: [{ text: 'えっ、まだこんなにつらいのに……？', manner: '不安そうに' }],
    continue: [{ text: '……このまま続けて、大丈夫なんでしょうか。', manner: '不安そうに' }],
    refer: [{ text: 'もうだいぶ良いんですけど……病院に行かないとだめですか？', manner: '戸惑った様子で' }],
  },
};

export function evaluateCheckup(trend: Trend, policyId: PolicyId): CheckupResult {
  const o = TABLE[trend][policyId];
  // 受診を勧めて施術を見合わせた日は、施術料を受け取らない（正しい判断が、目先の売上と食い違う）
  const revenue = policyId === 'refer' ? 0 : FEE_RETURN;
  return { ...o, revenue, reaction: REACTIONS[o.fit][policyId] };
}

const GENERIC_LINES: Record<Trend, Utterance[][]> = {
  better: [
    [{ text: '前回のあと、ずいぶん楽になりました。', manner: '明るい表情で' }, { text: '最近は、気にならない日のほうが多いくらいです。' }],
    [{ text: '教えてもらったことを続けていたら、調子がいいんです。', manner: 'うれしそうに' }, { text: 'つらかったのがうそみたいで。' }],
  ],
  same: [
    [{ text: 'うーん……よくなったような、変わらないような。', manner: '少し考えて' }, { text: '楽なのはその日だけで、また元に戻る感じです。' }],
    [{ text: '相変わらず、という感じですね。', manner: '首をかしげて' }, { text: '悪くはなっていないんですけど。' }],
  ],
  worse: [
    [{ text: '実は、前よりつらくなってきていて……。', manner: '不安そうに' }, { text: '夜も痛みで目が覚めることがあって、ちょっと心配なんです。' }],
    [{ text: 'このところ、なんだか調子が悪くて。', manner: '力なく' }, { text: '前はなかったしびれも出てきたんです。' }],
  ],
};

/** 再診のはじめに患者が話す、経過の報告。患者データに専用のせりふがあればそちらを使う。 */
export function checkupLines(patient: Patient, trend: Trend, day: number): Utterance[] {
  const own = patient.checkupLines?.[trend];
  const variants = own && own.length ? own : GENERIC_LINES[trend];
  return variants[Math.abs(wobble(patient.id, day + 7)) % variants.length];
}
