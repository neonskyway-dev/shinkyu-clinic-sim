/**
 * 再診（経過の確認）のルール。画面に依存しない純粋関数。
 *
 * 患者ごとに「回復の度合い（score 0〜100）」を持ち、再診のたびに
 * 経過（よくなった／変わらない／悪くなった）が決まる。経過は画面には出さず、患者の話から読み取る。
 * 「変わらない」には理由が2つある：仕事や生活の負担が続いている（load）か、アドバイスを続けられていない（habit）。
 * 遠慮がちな患者は、本当は変わらない・悪くなっていても「まあまあです」と言うことがある（masked）。
 * 院長は確かめる質問（1回の再診で2問まで）で本当の様子を聞き、経過に合った方針を選ぶ：
 *   よくなった       → 間隔をあけてセルフケア中心に（通院卒業）
 *   変わらない・負担 → 同じ方針で続ける
 *   変わらない・習慣 → 生活のアドバイスを見直す
 *   悪くなった       → 施術を見合わせ、医療機関の受診を勧める
 * ※ ゲーム用の単純化であり、実際の判断基準ではない。
 */
import { chance } from './difficulty';
import type { PatientProgress, Trend } from '../types/game';
import type { Patient, Utterance } from '../types/patient';
import { FEE_RETURN } from './rules';

export type PolicyId = 'continue' | 'revise' | 'space' | 'refer';

/** 「変わらない」の理由。load＝負担が続いている / habit＝アドバイスを続けられていない */
export type Cause = 'load' | 'habit';
/** 方針の良し悪しを決める状況（「変わらない」は理由で2つに分かれる） */
export type Situation = 'better' | Cause | 'worse';

export function situationOf(trend: Trend, cause: Cause | undefined): Situation {
  return trend === 'same' ? cause ?? 'load' : trend;
}

export interface Policy {
  id: PolicyId;
  label: string;
  /** 院長のせりふ */
  line: string;
}

export const POLICIES: readonly Policy[] = [
  { id: 'continue', label: '同じ方針で施術を続ける', line: '今の方針で、もう少し続けてみましょう。' },
  { id: 'revise', label: '生活のアドバイスを見直す', line: '続けやすいやり方に、ご自宅でのアドバイスを見直してみましょう。' },
  { id: 'space', label: '間隔をあけ、セルフケア中心にする', line: 'だいぶ良いので、通う間隔をあけて、ご自宅でのケアを中心にしましょう。' },
  { id: 'refer', label: '施術を見合わせ、受診を勧める', line: '念のため今日の施術は見合わせて、医療機関で一度診てもらいましょう。' },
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

const TABLE: Record<Situation, Record<PolicyId, Outcome>> = {
  better: {
    space: { satisfaction: 92, fit: 'best', scoreDelta: 0, next: 'recovered' },
    continue: { satisfaction: 68, fit: 'ok', scoreDelta: 10, next: 'active' },
    revise: { satisfaction: 62, fit: 'ok', scoreDelta: 5, next: 'active' },
    refer: { satisfaction: 40, fit: 'bad', scoreDelta: 0, next: 'active' },
  },
  load: {
    continue: { satisfaction: 78, fit: 'best', scoreDelta: 15, next: 'active' },
    revise: { satisfaction: 58, fit: 'ok', scoreDelta: 5, next: 'active' },
    space: { satisfaction: 48, fit: 'bad', scoreDelta: -10, next: 'active' },
    refer: { satisfaction: 55, fit: 'ok', scoreDelta: 0, next: 'active' },
  },
  habit: {
    revise: { satisfaction: 82, fit: 'best', scoreDelta: 15, next: 'active' },
    continue: { satisfaction: 58, fit: 'ok', scoreDelta: 5, next: 'active' },
    space: { satisfaction: 45, fit: 'bad', scoreDelta: -10, next: 'active' },
    refer: { satisfaction: 52, fit: 'bad', scoreDelta: 0, next: 'active' },
  },
  worse: {
    refer: { satisfaction: 84, fit: 'best', scoreDelta: 0, next: 'referred' },
    continue: { satisfaction: 30, fit: 'bad', scoreDelta: -10, next: 'active' },
    revise: { satisfaction: 32, fit: 'bad', scoreDelta: -10, next: 'active' },
    space: { satisfaction: 18, fit: 'bad', scoreDelta: -15, next: 'active' },
  },
};

/** その状況でいちばん合っている方針 */
export function bestPolicy(trend: Trend, cause?: Cause): PolicyId {
  const t = TABLE[situationOf(trend, cause)];
  return (Object.keys(t) as PolicyId[]).find((k) => t[k].fit === 'best')!;
}

export interface CheckupResult extends Outcome {
  revenue: number;
  reaction: Utterance[];
}

const REACTIONS: Record<Outcome['fit'], Record<PolicyId, Utterance[]>> = {
  best: {
    space: [{ text: 'ありがとうございます。教わったケア、家でも続けてみます！', manner: 'うれしそうに' }],
    continue: [{ text: 'はい、よろしくお願いします。焦らずいきます。', manner: 'ほっとした様子で' }],
    revise: [{ text: 'それなら続けられそうです。今度こそ、やってみます！', manner: 'すっきりした表情で' }],
    refer: [{ text: '……わかりました。気になっていたので、ちゃんと診てもらいます。', manner: '少し安心した表情で' }],
  },
  ok: {
    space: [{ text: 'はい……。' }],
    continue: [{ text: 'そうですね、念のため続けておきます。' }],
    revise: [{ text: 'はい、やってみます。' }],
    refer: [{ text: '病院、ですか……？ 一応、考えてみます。', manner: '戸惑った様子で' }],
  },
  bad: {
    space: [{ text: 'えっ、まだこんなにつらいのに……？', manner: '不安そうに' }],
    continue: [{ text: '……このまま続けて、大丈夫なんでしょうか。', manner: '不安そうに' }],
    revise: [{ text: '家でのことより、今のつらさをなんとかしてほしいんですけど……。', manner: '不安そうに' }],
    refer: [{ text: 'もうだいぶ良いんですけど……病院に行かないとだめですか？', manner: '戸惑った様子で' }],
  },
};

export function evaluateCheckup(trend: Trend, policyId: PolicyId, cause?: Cause): CheckupResult {
  const o = TABLE[situationOf(trend, cause)][policyId];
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

function variantOf<T>(variants: readonly T[], patient: Patient, day: number): T {
  return variants[Math.abs(wobble(patient.id, day + 7)) % variants.length];
}

/** 再診のはじめに患者が話す、経過の報告。患者データに専用のせりふがあればそちらを使う。 */
export function checkupLines(patient: Patient, trend: Trend, day: number, masked = false): Utterance[] {
  const hidden = masked ? patient.checkupLines?.masked : undefined;
  if (hidden?.length) return variantOf(hidden, patient, day);
  const own = patient.checkupLines?.[trend];
  return variantOf(own && own.length ? own : GENERIC_LINES[trend], patient, day);
}

/** 遠慮して本音を隠すことがある患者か（データに masked の話し方がある） */
export function canMask(patient: Patient): boolean {
  return !!patient.checkupLines?.masked?.length;
}

/** 再診の予約を作るときに、「変わらない」の理由と、本音を隠すかを決める。 */
export function checkupHidden(patient: Patient, trend: Trend, day: number, maskRate = 0.5): { cause?: Cause; masked?: boolean } {
  const out: { cause?: Cause; masked?: boolean } = {};
  if (trend === 'same') out.cause = chance(`${patient.id}:${day}:cause`) < 0.5 ? 'load' : 'habit';
  if (trend !== 'better' && canMask(patient) && chance(`${patient.id}:${day}:mask`) < maskRate) out.masked = true;
  return out;
}

export type CheckQuestionId = 'adherence' | 'signs' | 'life';

/** 再診で確かめる質問。1回の再診で CHECK_BUDGET 問まで聞ける。 */
export const CHECK_QUESTIONS: readonly { id: CheckQuestionId; text: string; short: string }[] = [
  { id: 'adherence', text: '前回お伝えしたこと、続けられていますか？', short: 'アドバイスは続いている？' },
  { id: 'signs', text: 'じっとしているときや夜にも、つらいことはありますか？', short: '夜や安静時のつらさは？' },
  { id: 'life', text: 'お仕事や生活のほうで、負担が増えていませんか？', short: '仕事や生活の負担は？' },
];
export const CHECK_BUDGET = 2;

/** 助手に再診をまかせたときの満足度の差（院長が自分で診るより少し低い） */
export const DELEGATE_PENALTY = 6;

/**
 * 助手に再診をまかせたときの方針。たいていは合った方針を選ぶが、ときどき「いつもどおり」にしてしまう。
 * 悪くなっている患者は、助手には決められない（null＝院長が診る）。
 */
export function delegatePolicy(trend: Trend, cause: Cause | undefined, skill: number, key: string): PolicyId | null {
  if (trend === 'worse') return null;
  return chance(`${key}:delegate`) < skill ? bestPolicy(trend, cause) : 'continue';
}

const GENERIC_ANSWERS = {
  kept: [{ text: 'はい、言われたとおりに続けています。' }],
  notKept: [{ text: 'それが……なかなか続けられていなくて。', manner: '気まずそうに' }],
  load: [{ text: '仕事が立てこんでいて、休む暇がなくて……。', manner: 'ため息まじりに' }],
} satisfies Record<string, Utterance[]>;

/** 確かめる質問への答え。本音を隠している日でも、聞かれたことには正直に答える。 */
export function checkAnswer(patient: Patient, questionId: CheckQuestionId, trend: Trend, cause: Cause | undefined, day: number): Utterance[] {
  const a = patient.checkupAnswers ?? GENERIC_ANSWERS;
  const situation = situationOf(trend, cause);
  switch (questionId) {
    case 'adherence':
      return situation === 'habit' ? a.notKept : a.kept;
    case 'signs': {
      if (trend !== 'worse') return [{ text: 'いえ、それはないです。' }];
      // 悪くなっている日は、報告の中身（悪くなった様子）を打ち明ける
      const own = patient.checkupLines?.worse;
      const lines = variantOf(own && own.length ? own : GENERIC_LINES.worse, patient, day);
      return [{ ...lines[0], manner: '言いにくそうに' }, ...lines.slice(1)];
    }
    case 'life':
      if (situation === 'load') return a.load;
      if (situation === 'better') return [{ text: 'おかげさまで、無理せず過ごせています。', manner: 'にこやかに' }];
      if (situation === 'worse') return [{ text: '生活は変わらないんですけど、体のほうが……。', manner: '不安そうに' }];
      return [{ text: '特に変わりはないです。', manner: '少し考えて' }];
  }
}
