/**
 * 院の段階（建物）。数値はゲーム用の目安で、実際の家賃・開業費用を示すものではない。
 * room は、院内の見た目（src/data/layouts の id）。
 */
export interface Stage {
  level: number;
  room: string;
  label: string;
  description: string;
  /** 1日の固定費（家賃・光熱費。自分の建物では、維持費と税） */
  rent: number;
  /** ここへ移るのにかかる額 */
  moveCost: number;
  /** 移るのに必要な施設ランク */
  minRank: number;
  /** 院長が1日に診られる人数の上限 */
  maxDirector: number;
  /** 雇える施術スタッフの人数 */
  maxTherapists: number;
}

export const STAGES: readonly Stage[] = [
  { level: 1, room: 'home', label: '自宅の一室', description: '家賃のいらない、小さなはじまり。ベッドは1台、1日3名まで。', rent: 7_000, moveCost: 0, minRank: 1, maxDirector: 3, maxTherapists: 0 },
  { level: 2, room: 'tenant', label: '駅前のテナント', description: '人通りのある場所へ。1日7名まで診られ、施術スタッフを1名雇える。', rent: 13_000, moveCost: 120_000, minRank: 2, maxDirector: 7, maxTherapists: 1 },
  { level: 3, room: 'wide', label: '広めのテナント', description: 'ベッドが増え、施術スタッフを2名まで雇える。家賃も大きい。', rent: 24_000, moveCost: 400_000, minRank: 3, maxDirector: 7, maxTherapists: 2 },
  { level: 4, room: 'own', label: '自分の建物', description: '土地と建物を買う。家賃がなくなり、維持費だけに。施術スタッフは3名まで。', rent: 8_000, moveCost: 1_800_000, minRank: 4, maxDirector: 7, maxTherapists: 3 },
];

export function getStage(level: number): Stage {
  return STAGES.find((s) => s.level === level) ?? STAGES[1];
}

export function getNextStage(level: number): Stage | undefined {
  return STAGES.find((s) => s.level === level + 1);
}
