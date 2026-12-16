/**
 * ゲーム全体の状態（保存対象）の型定義。
 * 保存形式を変えるときは SAVE_VERSION を上げ、src/state/storage.ts に移行処理を追加する。
 */

export const SAVE_VERSION = 5;

export interface ClinicState {
  name: string;
  money: number;
  /** 累計来院患者数 */
  totalPatients: number;
  /** 施設ランク（src/game/rules.ts の FACILITY_RANKS の level） */
  rankLevel: number;
  /** 口コミ（件数 0 のときは未評価） */
  review: { average: number; count: number };
}

export type AppointmentStatus = 'waiting' | 'inInterview' | 'interviewed' | 'analyzed' | 'treated';

/** new＝初診（新患） / return＝再診（前回のカルテを引き継ぎ、施術から始める） */
export type VisitType = 'new' | 'return';

export interface Appointment {
  id: string;
  patientId: string;
  /** 何日目の予約か */
  day: number;
  /** "10:00" 形式 */
  time: string;
  status: AppointmentStatus;
  visit: VisitType;
}

/** 患者ごとの問診の進み具合。会話ログは質問 id の並びから復元する。 */
export interface InterviewRecord {
  patientId: string;
  askedQuestionIds: string[];
  completed: boolean;
}

/** 症例の分析の結果（患者ごと）。評価は患者データから算出する。 */
export interface AnalysisRecord {
  patientId: string;
  findingIds: string[];
  hypothesisId: string;
}

/** 施術シミュレーションの結果（患者ごと）。満足度は患者データと分析結果から算出する。 */
export interface TreatmentRecord {
  patientId: string;
  planId: string;
  communicationId: string;
  adviceIds: string[];
  /** 施術の結果（確定時に記録。ルールを後から変えても過去の結果は変わらない） */
  satisfaction: number;
  /** 受け取った診療報酬 */
  revenue: number;
  /** 患者が残した口コミの星（1.0〜5.0） */
  reviewStars: number;
  rankBefore: number;
  rankAfter: number;
}

export interface GameState {
  version: typeof SAVE_VERSION;
  /** 初回の院名入力が済んでいるか */
  initialized: boolean;
  day: number;
  clinic: ClinicState;
  appointments: Appointment[];
  /** key は appointment.id */
  interviews: Record<string, InterviewRecord>;
  /** key は appointment.id */
  analyses: Record<string, AnalysisRecord>;
  /** key は appointment.id */
  treatments: Record<string, TreatmentRecord>;
}
