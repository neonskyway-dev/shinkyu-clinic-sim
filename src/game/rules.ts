/** ゲームの数値ルール。調整はこのファイルに集約する。 */

export const DEFAULT_CLINIC_NAME = 'さくら鍼灸院';
export const CLINIC_NAME_MAX_LENGTH = 20;
export const INITIAL_MONEY = 500_000;

export interface FacilityRank {
  level: number;
  label: string;
  description: string;
}

/** 施設ランク。昇格条件は Phase 2（経営）で追加する。 */
export const FACILITY_RANKS: readonly FacilityRank[] = [
  { level: 1, label: '開業したての個人院', description: '施術ベッド1台の小さな院' },
  { level: 2, label: '地域の鍼灸院', description: '常連の患者が増えてきた' },
  { level: 3, label: '評判の鍼灸院', description: '口コミで遠方からも来院がある' },
];

export function getRank(level: number): FacilityRank {
  return FACILITY_RANKS.find((r) => r.level === level) ?? FACILITY_RANKS[0];
}
