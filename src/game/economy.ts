/** 経営のルール（画面に依存しない純粋関数）：診療報酬・口コミ・施設ランク。 */
import type { ClinicState } from '../types/game';
import type { Patient } from '../types/patient';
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

/** 口コミの文面。患者データに、満足度の段階ごとの文面を持たせている。 */
export function reviewComment(patient: Pick<Patient, 'treatment'>, satisfaction: number): string {
  return patient.treatment.reviews[tierOf(satisfaction)];
}

/** 口コミの投稿者名（例：70代男性）。個人名は出さない。 */
export function reviewerLabel(patient: Pick<Patient, 'age' | 'gender'>): string {
  const decade = Math.floor(patient.age / 10) * 10;
  return `${decade}代${patient.gender === 'その他' ? '' : patient.gender}`;
}
