import { describe, expect, it } from 'vitest';
import { getPatient } from '../data/patients';
import { computeRankLevel, reviewComment, reviewerLabel, settleTreatment, starsFromSatisfaction } from './economy';
import { FEE_PER_PATIENT } from './rules';
import { createInitialState } from '../state/reducer';

const clinic = () => createInitialState().clinic;

describe('経営ルール', () => {
  it('満足度を星（1.0〜5.0）に変換する', () => {
    expect([starsFromSatisfaction(100), starsFromSatisfaction(73), starsFromSatisfaction(0), starsFromSatisfaction(-5)]).toEqual([5, 3.7, 1, 1]);
  });

  it('口コミの平均は投稿のたびに更新される', () => {
    const a = settleTreatment(clinic(), 100).clinic; // 5.0
    const b = settleTreatment(a, 60).clinic; // 3.0
    expect(b.review.count).toBe(2);
    expect(b.review.average).toBeCloseTo(4.0);
    expect(b.money).toBe(clinic().money + FEE_PER_PATIENT * 2);
  });

  it('ランクは患者数と口コミの両方を満たすと上がる', () => {
    const base = { ...clinic(), review: { average: 4.2, count: 2 } };
    expect(computeRankLevel({ ...base, totalPatients: 1 })).toBe(1);
    expect(computeRankLevel({ ...base, totalPatients: 2 })).toBe(2);
    expect(computeRankLevel({ ...base, totalPatients: 2, review: { average: 3.0, count: 2 } })).toBe(1);
    expect(computeRankLevel({ ...base, totalPatients: 6 })).toBe(3);
  });

  it('ランクは下がらない', () => {
    expect(computeRankLevel({ totalPatients: 0, review: { average: 1, count: 1 }, rankLevel: 2 })).toBe(2);
  });

  it('口コミの文面と投稿者名', () => {
    const sato = getPatient('sato-misaki')!;
    expect(reviewComment(sato, 100)).toBe(sato.treatment.reviews.high);
    expect(reviewComment(sato, 60)).toBe(sato.treatment.reviews.mid);
    expect(reviewComment(sato, 10)).toBe(sato.treatment.reviews.low);
    expect(reviewerLabel({ age: 72, gender: '男性' })).toBe('70代男性');
    expect(reviewerLabel({ age: 34, gender: '女性' })).toBe('30代女性');
  });
});

describe('再診の口コミ', () => {
  it('再診では方針に合った文面になり、初診の症状の文面は使わない', () => {
    const p = getPatient('sato-misaki')!;
    const first = reviewComment(p, 90);
    const refer = reviewComment(p, 90, 'checkup:refer');
    expect(refer).not.toBe(first);
    expect(refer).toContain('病院');
    for (const id of ['continue', 'revise', 'space', 'refer'])
      for (const s of [10, 60, 95]) expect(reviewComment(p, s, `checkup:${id}`)).not.toBe(reviewComment(p, s));
  });
});
