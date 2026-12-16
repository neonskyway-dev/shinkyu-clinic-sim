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
}
