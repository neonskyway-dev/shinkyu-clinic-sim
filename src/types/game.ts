/**
 * ゲーム全体の状態（保存対象）の型定義。
 * 保存形式を変えるときは SAVE_VERSION を上げ、src/state/storage.ts に移行処理を追加する。
 */

export const SAVE_VERSION = 9;

/** easy＝やさしい / normal＝ふつう / hard＝本格 */
export type Difficulty = 'easy' | 'normal' | 'hard';

export interface ClinicState {
  name: string;
  money: number;
  /** 累計来院患者数 */
  totalPatients: number;
  /** 施設ランク（src/game/rules.ts の FACILITY_RANKS の level） */
  rankLevel: number;
  /** 口コミ（件数 0 のときは未評価） */
  review: { average: number; count: number };
  /** 導入した設備・雇ったスタッフ（src/game/business.ts の UPGRADES の id） */
  upgrades: string[];
}

/** 1日の収支（1日の終わりに記録） */
export interface DailyLedger {
  day: number;
  patients: number;
  revenue: number;
  expenses: number;
  profit: number;
  /** 以下は v9 から記録（古い日の分にはない） */
  /** 初診の人数／再診の人数 */
  newPatients?: number;
  returnPatients?: number;
  /** その日に診られた最大の人数（院長＋スタッフ） */
  capacity?: number;
  /** 固定費（家賃・人件費・返済）／変動費（消耗品） */
  fixed?: number;
  variable?: number;
  /** スタッフが診た人数と、その売上 */
  staffPatients?: number;
  staffRevenue?: number;
  /** 借入の返済（fixed に含む） */
  loan?: number;
  /** 来たい人の数（スタッフのいる日） */
  demand?: number;
  /** 休診日 */
  closed?: boolean;
  /** 分院からの利益 */
  branchProfit?: number;
  /** 満足度の平均（院長が診た分） */
  satisfaction?: number;
}

export type PriceId = 'low' | 'std' | 'high';

/** 経営の方針（料金・集客・営業時間・借入）。 */
export interface BizState {
  price: PriceId;
  /** チラシの効果が続く最後の日（0＝なし） */
  flyerUntil: number;
  /** 紹介カードを置いている */
  cards: boolean;
  hours: 'normal' | 'long';
  /** 明日を休診日にする */
  closedTomorrow: boolean;
  /** 休診日にした日（その日は予約がなく、院長は休む） */
  closedOn?: number;
  loan: { principal: number; daily: number; daysLeft: number } | null;
  /** 紹介で、明日来てくれる人数 */
  referrals: number;
}

export interface StaffMember {
  /** src/data/staff.ts の THERAPISTS の id */
  id: string;
  level: number;
  exp: number;
  /** 研修で休んでいる最後の日 */
  trainingUntil?: number;
}

export interface DirectorState {
  exp: number;
  /** 身につけた力（src/data/skills.ts の id） */
  skills: string[];
  /** 疲れ（0〜100） */
  fatigue: number;
}

export interface WeekState {
  /** 今週の目標（src/data/weeklyGoals.ts の id） */
  goal: string | null;
  /** 決算の報告を待っている週（何週目か）。null＝なし */
  pending: number | null;
  log: { week: number; goal: string | null; achieved: boolean }[];
}

/** 続いている効果（出来事や広告で、数日間つづくもの） */
export interface Effect {
  id: string;
  label: string;
  /** この日まで続く */
  until: number;
  /** 来院の増減（倍率） */
  demand?: number;
  /** 満足度の増減 */
  satisfaction?: number;
}

export interface BranchState {
  managerId: string;
  /** 分院の調子（0〜100） */
  health: number;
  openedDay: number;
  /** 最後に見に行った日（1日1回） */
  visitedDay?: number;
}

/** 患者ごとの記録（図鑑） */
export interface AlbumEntry {
  visits: number;
  best: number;
  graduated: number;
  /** 手紙をもらった日 */
  letterDay?: number;
}

/** 実績の判定に使う、これまでの積み重ね */
export interface CareerStats {
  referrals: number;
  graduated: number;
  dropped: number;
  perfect: number;
  delegated: number;
  staffPatients: number;
  /** 黒字が続いている日数と、その最長 */
  blackStreak: number;
  bestBlackStreak: number;
  fullDays: number;
  eventsHandled: number;
  daysOff: number;
  loansPaid?: number;
  /** 出来事ごとの、最後に起こった日 */
  eventSeen?: Record<string, number>;
}

/** playing＝営業中 / finished＝期限まで営業した / bankrupt＝資金が尽きて閉院 */
export type GameStatus = 'playing' | 'finished' | 'bankrupt';

export type AppointmentStatus = 'waiting' | 'inInterview' | 'interviewed' | 'analyzed' | 'treated';

/** new＝初診（新患） / return＝再診（経過を聞いて方針を決める） */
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
  /** 再診のみ：その日の経過（画面には出さず、患者の話から読み取る） */
  trend?: Trend;
  /** 再診のみ：医療機関で診てもらったあと、はじめて戻ってきた日 */
  afterReferral?: boolean;
  /** 再診で経過が「変わらない」ときの理由（load＝負担が続いている / habit＝アドバイスを続けられていない） */
  cause?: 'load' | 'habit';
  /** 再診のみ：遠慮して、本当の経過を言わない日 */
  masked?: boolean;
  /** 初診のみ：その日の事情（src/data/circumstances.ts の id）。問診でたずねると分かる */
  circ?: string;
  /** 再診を助手にまかせた */
  delegated?: boolean;
}

export type Trend = 'better' | 'same' | 'worse';

/** 患者ごとの回復の度合いと、通院の状態。 */
export interface PatientProgress {
  /** 0〜100。高いほど回復している */
  score: number;
  /** active＝通院中 / recovered＝よくなって卒業 / referred＝医療機関へ / dropped＝満足できず通院をやめた */
  status: 'active' | 'recovered' | 'referred' | 'dropped';
  /** 状態が変わった日 */
  since: number;
  /** 受診を勧めて医療機関で診てもらい、通院を再開した（危険な兆候は医療機関で対応済み） */
  cleared?: boolean;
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
  /** その日の事情への配慮（src/data/circumstances.ts の CONSIDERATIONS の id） */
  considerId?: string;
  /** 施術中の出来事への対応（「出来事id:選択肢id」。古い保存データにはない） */
  careIds?: string[];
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
  /** key は patient.id */
  progress: Record<string, PatientProgress>;
  /** 日ごとの収支 */
  ledger: DailyLedger[];
  status: GameStatus;
  /** 開業時の所持金（成績の計算に使う） */
  initialMoney: number;
  /** この周回の乱数のたね（来院ごとの事情などを決める。周回ごとに変わる） */
  seed: number;
  settings: { difficulty: Difficulty };
  biz: BizState;
  /** 院の段階（src/data/stages.ts）。1＝自宅の一室 … */
  stage: number;
  staff: StaffMember[];
  director: DirectorState;
  /** 読めるようになった経営メモ（src/data/memos.ts の id） */
  memos: string[];
  week: WeekState;
  /** 達成した実績（src/data/achievements.ts の id） */
  achievements: string[];
  /** 今日の出来事（選ぶまで choice はない） */
  event: { id: string; day: number; choice?: string } | null;
  /** 画面でまだ知らせていない、新しい実績 */
  unseen?: string[];
  effects: Effect[];
  branch: BranchState | null;
  /** 第1章（開業1か月）の成績。30日目の終わりに決まる */
  chapter?: { grade: string; title: string; score: number; profit: number };
  /** 第1章（開業1か月）の成績発表を見た */
  chapterDone: boolean;
  /** 何周目か（1＝はじめて） */
  cycle: number;
  album: Record<string, AlbumEntry>;
  /** これまでに見た結末（周回をまたいで残る） */
  endings?: string[];
  /** 引退したときの結末 */
  ending?: string;
  stats: CareerStats;
}
