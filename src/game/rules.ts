/** ゲームの数値ルール。調整はこのファイルに集約する。 */

export const DEFAULT_CLINIC_NAME = 'さくら鍼灸院';
export const CLINIC_NAME_MAX_LENGTH = 20;
export const INITIAL_MONEY = 300_000;

/** 診療報酬（固定額）。初診の患者は初診料と施術料の合計を受け取る。 */
export const FEES = { firstVisit: 3_000, treatment: 4_000 } as const;
/** 初診（新患）の診療報酬 */
export const FEE_PER_PATIENT = FEES.firstVisit + FEES.treatment;
/** 再診は初診料がかからず、施術料のみ */
export const FEE_RETURN = FEES.treatment;

/** 1 日に診られる人数（施設ランクと、ベッド・スタッフで増える） */
export const SLOT_TIMES = ['10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'] as const;
/** 受け入れ人数を増やす設備（src/game/business.ts の UPGRADES の id） */
const CAPACITY_UPGRADES = ['bed2', 'staff'];
export function dailyCapacity(rankLevel: number, upgrades: readonly string[] = []): number {
  // ランクで増えるのは Lv.3 まで。それ以上はベッド・スタッフの投資で増やす
  const extra = upgrades.filter((u) => CAPACITY_UPGRADES.includes(u)).length;
  return Math.min(SLOT_TIMES.length, 2 + Math.min(rankLevel, 3) + extra);
}

export interface RankRequirement {
  /** 累計の来院患者数 */
  patients: number;
  /** 口コミ評価の平均（5点満点） */
  review: number;
}

export interface FacilityRank {
  level: number;
  label: string;
  description: string;
  /** このランクに上がる条件（最初のランクは無条件） */
  requirement?: RankRequirement;
}

/** 施設ランク。条件を変えたいときはここだけ直す。 */
export const FACILITY_RANKS: readonly FacilityRank[] = [
  { level: 1, label: '開業したての個人院', description: '施術ベッド1台の小さな院' },
  {
    level: 2,
    label: '地域の鍼灸院',
    description: '常連の患者が増えてきた',
    requirement: { patients: 2, review: 3.5 },
  },
  {
    level: 3,
    label: '評判の鍼灸院',
    description: '口コミで遠方からも来院がある',
    requirement: { patients: 6, review: 4.0 },
  },
  {
    level: 4,
    label: '人気の鍼灸院',
    description: '予約が埋まる日が増えてきた',
    requirement: { patients: 40, review: 4.3 },
  },
  {
    level: 5,
    label: '地域でいちばん信頼される鍼灸院',
    description: '「あそこなら安心」と紹介が絶えない',
    requirement: { patients: 90, review: 4.5 },
  },
];

export function getRank(level: number): FacilityRank {
  return FACILITY_RANKS.find((r) => r.level === level) ?? FACILITY_RANKS[0];
}

export function getNextRank(level: number): FacilityRank | undefined {
  return FACILITY_RANKS.find((r) => r.level === level + 1);
}

/**
 * 通院を続けてくれるか。満足度が「あまり満足できなかった」（55 未満）だと、次の予約を入れずに通院をやめる。
 * ※ 施術の質が、収入にそのまま返ってくるようにするためのルール。
 */
export const DROPOUT_BELOW = 55;
export function keepsComing(satisfaction: number): boolean {
  return satisfaction >= DROPOUT_BELOW;
}

/** 受診を勧めた患者が、医療機関で診てもらってから戻ってくるまでの日数 */
export const REFERRAL_RETURN_DAYS = 5;
/** 医療機関から戻ってきたときの回復の度合い（0〜100） */
export const REFERRAL_RESTART_SCORE = 35;

/**
 * 1日に来る新しい患者の数の上限。口コミの評判がよいほど、新しい患者が来る。
 * まだ口コミがないうちは、枠いっぱいまで来る。
 */
export function newcomerLimit(review: { average: number; count: number }, capacity: number): number {
  if (review.count === 0 || review.average >= 4.0) return capacity;
  if (review.average >= 3.0) return Math.min(capacity, 2);
  return Math.min(capacity, 1);
}
