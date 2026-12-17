/** 経営のルール（画面に依存しない純粋関数）：診療報酬・口コミ・施設ランク。 */
import type { ClinicState } from '../types/game';
import type { Patient, SatisfactionTier } from '../types/patient';
import { FACILITY_RANKS, FEE_PER_PATIENT } from './rules';
import { tierOf } from './treatment';

/** 満足度（0〜100）を口コミの星（1.0〜5.0）に変換する。 */
export function starsFromSatisfaction(satisfaction: number): number {
  const clamped = Math.max(0, Math.min(100, satisfaction));
  return Math.max(1, Math.round((clamped / 20) * 10) / 10);
}

/** 来院患者数と口コミ評価から、到達できる施設ランクを求める（下がることはない）。 */
export function computeRankLevel(clinic: Pick<ClinicState, 'totalPatients' | 'review' | 'rankLevel'>): number {
  let level = 1;
  for (const rank of FACILITY_RANKS) {
    const req = rank.requirement;
    if (!req) continue;
    if (clinic.totalPatients >= req.patients && clinic.review.count > 0 && clinic.review.average >= req.review) {
      level = rank.level;
    } else {
      break; // ランクは順番にしか上がらない
    }
  }
  return Math.max(level, clinic.rankLevel);
}

export interface Settlement {
  clinic: ClinicState;
  revenue: number;
  reviewStars: number;
  rankBefore: number;
  rankAfter: number;
}

/** 施術の確定時に、診療報酬・口コミ・ランクを院の状態に反映する。 */
export function settleTreatment(
  clinic: ClinicState,
  satisfaction: number,
  revenue: number = FEE_PER_PATIENT,
): Settlement {
  const reviewStars = starsFromSatisfaction(satisfaction);
  const { average, count } = clinic.review;
  const next: ClinicState = {
    ...clinic,
    money: clinic.money + revenue,
    review: { average: (average * count + reviewStars) / (count + 1), count: count + 1 },
  };
  next.rankLevel = computeRankLevel(next);
  return { clinic: next, revenue, reviewStars, rankBefore: clinic.rankLevel, rankAfter: next.rankLevel };
}

/** 再診の口コミ（方針ごと）。初診の口コミは症状の話なので、再診では使わない。 */
const RETURN_REVIEWS: Record<string, Record<SatisfactionTier, string>> = {
  continue: {
    high: '前回からの続きで、話をよく聞いて進めてくれます。通うのが楽しみです。',
    mid: 'いつも通りの施術でした。もう少し様子を聞いてほしかったかな。',
    low: '同じことの繰り返しで、こちらの話が伝わっていない気がしました。',
  },
  revise: {
    high: '続かなかったことも責めずに、できるやり方を一緒に考えてくれました。',
    mid: 'アドバイスを変えてもらいました。続けられるか、まだ様子見です。',
    low: 'やり方を変えようと言われましたが、理由がよくわかりませんでした。',
  },
  space: {
    high: 'だいぶ良くなったので、通う間隔をあけることに。自分でも続けられそうです。',
    mid: '間隔をあけることになりました。少し不安も残っています。',
    low: 'まだ気になるのに、もう来なくていいような言い方で残念でした。',
  },
  refer: {
    high: '変化に気づいて、病院を勧めてくれました。きちんと見てくれて安心しました。',
    mid: '病院を勧められました。理由をもう少し詳しく聞きたかったです。',
    low: '急に病院へと言われて戸惑いました。説明が足りないと感じました。',
  },
};

/** 口コミの文面。初診は患者データの文面、再診（planId が checkup:方針）は方針ごとの文面。 */
export function reviewComment(patient: Pick<Patient, 'treatment'>, satisfaction: number, planId?: string): string {
  const tier = tierOf(satisfaction);
  const policy = planId?.startsWith('checkup:') ? planId.slice('checkup:'.length) : undefined;
  return (policy && RETURN_REVIEWS[policy]?.[tier]) || patient.treatment.reviews[tier];
}

/** 口コミの投稿者名（例：70代男性）。個人名は出さない。 */
export function reviewerLabel(patient: Pick<Patient, 'age' | 'gender'>): string {
  const decade = Math.floor(patient.age / 10) * 10;
  return `${decade}代${patient.gender === 'その他' ? '' : patient.gender}`;
}
