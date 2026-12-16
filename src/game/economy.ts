/** 経営のルール（画面に依存しない純粋関数）：診療報酬・口コミ・施設ランク。 */
import type { ClinicState } from '../types/game';
import type { Patient } from '../types/patient';
import { FACILITY_RANKS, FEE_PER_PATIENT } from './rules';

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
export function settleTreatment(clinic: ClinicState, satisfaction: number): Settlement {
  const reviewStars = starsFromSatisfaction(satisfaction);
  const { average, count } = clinic.review;
  const next: ClinicState = {
    ...clinic,
    money: clinic.money + FEE_PER_PATIENT,
    review: { average: (average * count + reviewStars) / (count + 1), count: count + 1 },
  };
  next.rankLevel = computeRankLevel(next);
  return { clinic: next, revenue: FEE_PER_PATIENT, reviewStars, rankBefore: clinic.rankLevel, rankAfter: next.rankLevel };
}

/** 口コミの文面（星の段階ごと）。 */
export function reviewComment(stars: number): string {
  if (stars >= 4.5) return '丁寧に話を聞いてもらえて、安心して通えそうです。体も軽くなりました。';
  if (stars >= 3.5) return '感じのよい院でした。もう少し様子を見て、また伺うかもしれません。';
  if (stars >= 2.5) return '悪くはありませんでしたが、説明がもう少しほしかったです。';
  return '期待していた内容とは少し違いました。';
}

/** 口コミの投稿者名（例：70代男性）。個人名は出さない。 */
export function reviewerLabel(patient: Pick<Patient, 'age' | 'gender'>): string {
  const decade = Math.floor(patient.age / 10) * 10;
  return `${decade}代${patient.gender === 'その他' ? '' : patient.gender}`;
}
