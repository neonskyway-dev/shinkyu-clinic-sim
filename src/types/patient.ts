/**
 * 患者データの型定義。
 * 患者は src/data/patients/ にデータとして追加する（画面側のコード変更は不要）。
 */

/** 問診票の記載欄。ここに並べた順で問診票に表示される。 */
export const CHART_FIELDS = [
  'chiefComplaint',
  'onset',
  'location',
  'pattern',
  'accompanying',
  'dailyImpact',
  'lifestyle',
  'history',
  'expectation',
] as const;

export type ChartField = (typeof CHART_FIELDS)[number];

export const CHART_FIELD_LABELS: Record<ChartField, string> = {
  chiefComplaint: '主訴',
  onset: '発症時期・経過',
  location: '部位',
  pattern: '症状が出やすい場面',
  accompanying: '随伴する不調',
  dailyImpact: '日常生活への影響',
  lifestyle: '生活習慣・環境',
  history: '受診歴・これまでの対処',
  expectation: '本人の希望',
};

/** 問診で判明する情報の一片。問診票の欄に書き込まれる。 */
export interface InterviewFact {
  id: string;
  field: ChartField;
  /** 問診票に記載される文（カルテ調の短文） */
  text: string;
}

/** 患者の発言 1 行。 */
export interface Utterance {
  text: string;
  /** 発言時の様子（ト書き）。例：「少し考えて」 */
  manner?: string;
}

/** 問診で選べる質問と、それに対する患者の回答。 */
export interface InterviewQuestion {
  id: string;
  /** 院長（プレイヤー）の質問文 */
  prompt: string;
  /** 患者の回答（複数行で会話になる） */
  answer: Utterance[];
  /** この回答で判明する情報の id（patient.facts の id） */
  reveals: string[];
  /** この質問が選択肢に出てくる条件：指定した情報がすべて判明済み */
  requiresFacts?: string[];
}

/** 立ち絵の見た目。画像素材なしで SVG の立ち絵を描画する。 */
export interface PatientAppearance {
  skin: string;
  hair: string;
  hairStyle: 'bob' | 'long' | 'short' | 'bun' | 'parted';
  clothes: string;
  glasses?: boolean;
}

/** 見立て（仮説）の選択肢。内容はゲーム用の架空の整理で、実際の診断ではない。 */
export interface Hypothesis {
  id: string;
  label: string;
  description: string;
  /** best＝最も妥当 / plausible＝一因として妥当 / unsupported＝根拠が乏しい */
  verdict: 'best' | 'plausible' | 'unsupported';
  /** 選んだときに表示する講評 */
  feedback: string;
}

/** 症例の分析（所見の選択と見立て）に使うデータ。 */
export interface CaseAnalysisData {
  /** 選べる所見の最大数 */
  maxFindings: number;
  /** 見立ての根拠として重要な所見（patient.facts の id） */
  keyFindings: string[];
  hypotheses: Hypothesis[];
}

/** 施術シミュレーションの選択肢。具体的な手技ではなく、方針・声かけ・助言を抽象的に選ぶ。 */
export interface TreatmentOption {
  id: string;
  label: string;
  description: string;
  /** 満足度への加点（マイナスもあり） */
  points: number;
  /** 選んだときに表示する講評 */
  feedback: string;
}

export type SatisfactionTier = 'high' | 'mid' | 'low';

/** 施術シミュレーションのデータ。満足度は満点 100 を想定して points を設計する。 */
export interface TreatmentData {
  plans: TreatmentOption[];
  communications: TreatmentOption[];
  advices: TreatmentOption[];
  /** 選べる生活アドバイスの最大数 */
  maxAdvice: number;
  /** 満足度の段階ごとの患者の反応 */
  reactions: Record<SatisfactionTier, Utterance[]>;
  /** 満足度の段階ごとの、今後の方針メモ */
  followUp: Record<SatisfactionTier, string>;
  /** 満足度の段階ごとの、患者が残す口コミの文面 */
  reviews: Record<SatisfactionTier, string>;
}

export interface Patient {
  id: string;
  name: string;
  /** ふりがな */
  kana: string;
  age: number;
  gender: '女性' | '男性' | 'その他';
  appearance: PatientAppearance;
  occupation: string;
  /** 性格（院長メモとして表示される） */
  personality: string;
  /** 来院時点で分かっている症状（受付票の記載） */
  symptom: string;
  /** 来院理由 */
  visitReason: string;
  /** 入室時の第一声 */
  greeting: Utterance[];
  /** 問診を終えるときの一言 */
  farewell: Utterance[];
  /** 来院時点で判明している情報の id（受付票から分かる内容） */
  initialFacts: string[];
  facts: InterviewFact[];
  questions: InterviewQuestion[];
  /**
   * 問診完了に必要な最低限の情報 id。
   * これがすべて判明すると「問診を終える」が押せる。
   */
  requiredFacts: string[];
  analysis: CaseAnalysisData;
  treatment: TreatmentData;
  /** 聞ける質問の数（省略時は自動計算：最短の質問数＋2） */
  interviewBudget?: number;
  /** 危険な兆候がある（受診を勧めないまま再診すると悪化する） */
  redFlag?: boolean;
  /** 施術中に起こる出来事の id（src/data/careEvents.ts。なければ予約ごとに自動で選ぶ） */
  careEvents?: string[];
  /**
   * 再診で話す経過の報告。経過ごとに言い方の候補をいくつか持ち、来るたびに選ぶ（なければ共通のせりふ）。
   * same は理由（負担／習慣）を言わない話し方にする（理由は確かめる質問で分かる）。
   * masked は、遠慮して本当のこと（変わらない・悪くなった）を言わないときの話し方。ある患者だけが、ときどき本音を隠す。
   */
  checkupLines?: Partial<Record<'better' | 'same' | 'worse' | 'masked', Utterance[][]>>;
  /** 再診の確かめる質問への答え。kept＝アドバイスを続けている / notKept＝続けられていない / load＝仕事や生活の負担が増えている */
  checkupAnswers?: { kept: Utterance[]; notKept: Utterance[]; load: Utterance[] };
}
