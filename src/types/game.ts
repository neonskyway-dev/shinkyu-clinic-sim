/**
 * ゲーム全体の状態（保存対象）の型定義。
 * 保存形式を変えるときは SAVE_VERSION を上げ、src/state/storage.ts に移行処理を追加する。
 */

export const SAVE_VERSION = 1;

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

export type AppointmentStatus = 'waiting' | 'inInterview' | 'interviewed';

export interface Appointment {
  id: string;
  patientId: string;
  /** "10:00" 形式 */
  time: string;
  status: AppointmentStatus;
}

/** 患者ごとの問診の進み具合。会話ログは質問 id の並びから復元する。 */
export interface InterviewRecord {
  patientId: string;
  askedQuestionIds: string[];
  completed: boolean;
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
}
