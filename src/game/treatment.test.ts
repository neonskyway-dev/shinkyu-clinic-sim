import { describe, expect, it } from 'vitest';
import { getPatient } from '../data/patients';
import { canSubmitTreatment, evaluateTreatment, tierOf } from './treatment';

const sato = getPatient('sato-misaki')!;
const best = { planId: 'p_balance', communicationId: 'c_polite', adviceIds: ['a_break', 'a_lunch'] };
const worst = { planId: 'p_strong', communicationId: 'c_brief', adviceIds: ['a_endure'] };

describe('施術シミュレーション', () => {
  it('入力の検証（件数・重複・未定義）', () => {
    expect(canSubmitTreatment(sato, best)).toBe(true);
    expect(canSubmitTreatment(sato, { ...best, adviceIds: [] })).toBe(false);
    expect(canSubmitTreatment(sato, { ...best, adviceIds: ['a_break', 'a_lunch', 'a_sleep'] })).toBe(false);
    expect(canSubmitTreatment(sato, { ...best, adviceIds: ['a_break', 'a_break'] })).toBe(false);
    expect(canSubmitTreatment(sato, { ...best, planId: 'x' })).toBe(false);
  });

  it('最良の選択と適切な分析で満点・「とても満足」', () => {
    const r = evaluateTreatment(sato, 'good', best)!;
    expect(r.satisfaction).toBe(100);
    expect(r.tier).toBe('high');
  });

  it('分析の出来が施術の満足度に影響する', () => {
    expect(evaluateTreatment(sato, 'fair', best)!.satisfaction).toBe(95);
    expect(evaluateTreatment(sato, 'retry', best)!.satisfaction).toBe(90);
  });

  it('不適切な選択は低評価で、0 未満にならない', () => {
    const r = evaluateTreatment(sato, 'retry', worst)!;
    expect(r.satisfaction).toBe(0);
    expect(r.tier).toBe('low');
  });

  it('段階の境目', () => {
    expect([tierOf(80), tierOf(79), tierOf(55), tierOf(54)]).toEqual(['high', 'mid', 'mid', 'low']);
  });
});
