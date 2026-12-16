import { describe, expect, it } from 'vitest';
import { PATIENTS, getPatient } from '../data/patients';
import { INITIAL_APPOINTMENTS } from '../data/schedule';
import { validateAnalysis } from './analysis';
import { validateTreatment } from './treatment';
import {
  buildChart,
  buildTranscript,
  canCompleteInterview,
  getAvailableQuestions,
  getRevealedFactIds,
  validatePatient,
} from './interview';

const sato = getPatient('sato-misaki')!;

describe('患者データ', () => {
  it.each(PATIENTS.map((p) => [p.id, p] as const))('%s の整合性に問題がない', (_id, p) => {
    expect([...validatePatient(p), ...validateAnalysis(p), ...validateTreatment(p)]).toEqual([]);
  });

  it('予約表の患者がすべて登録されている', () => {
    for (const a of INITIAL_APPOINTMENTS) expect(getPatient(a.patientId)).toBeDefined();
  });
});

describe('患者データの品質', () => {
  it.each(PATIENTS.map((p) => [p.id, p] as const))('%s：全質問で重要な所見がすべて聞き出せる', (_id, p) => {
    const all = p.questions.map((q) => q.id);
    const revealed = getRevealedFactIds(p, all);
    for (const id of p.analysis.keyFindings) expect(revealed.has(id)).toBe(true);
  });

  it.each(PATIENTS.map((p) => [p.id, p] as const))('%s：根拠の乏しい見立てが含まれ、最良の見立ては1つだけ', (_id, p) => {
    const v = p.analysis.hypotheses.map((h) => h.verdict);
    expect(v.filter((x) => x === 'best')).toHaveLength(1);
    expect(v).toContain('unsupported');
  });

  it.each(PATIENTS.map((p) => [p.id, p] as const))('%s：安全面（受診の相談）の助言か方針が含まれる', (_id, p) => {
    const text = [...p.treatment.advices, ...p.treatment.plans].map((o) => o.label).join('／');
    expect(text).toMatch(/医療機関|整形外科|婦人科|受診/);
  });

  it('患者の id・名前が重複していない', () => {
    expect(new Set(PATIENTS.map((p) => p.id)).size).toBe(PATIENTS.length);
    expect(new Set(PATIENTS.map((p) => p.name)).size).toBe(PATIENTS.length);
  });
});

describe('選択肢の並び', () => {
  it('同じシードなら同じ順、データ上の先頭（正解）が画面の先頭に固定されない', async () => {
    const { stableShuffle } = await import('./shuffle');
    const opts = sato.treatment.plans;
    expect(stableShuffle(opts, 'a').map((o) => o.id)).toEqual(stableShuffle(opts, 'a').map((o) => o.id));
    const firsts = new Set(['a', 'b', 'c', 'd', 'e', 'f'].map((seed) => stableShuffle(opts, seed)[0].id));
    expect(firsts.size).toBeGreaterThan(1);
  });
});

describe('問診', () => {
  it('最初は指示書の基本質問が選べる', () => {
    const prompts = getAvailableQuestions(sato, []).map((q) => q.prompt);
    expect(prompts).toContain('いつから症状がありますか？');
    expect(prompts).toContain('どのようなときに違和感がありますか？');
    expect(prompts).toContain('日常生活で困っていることはありますか？');
  });

  it('回答によって新しい質問が出てくる', () => {
    expect(getAvailableQuestions(sato, []).some((q) => q.id === 'q_sleep')).toBe(false);
    expect(getAvailableQuestions(sato, ['q_daily']).some((q) => q.id === 'q_sleep')).toBe(true);
  });

  it('回答で問診票に情報が追加される', () => {
    const before = buildChart(sato, []).find((e) => e.field === 'onset')!;
    const after = buildChart(sato, ['q_onset']).find((e) => e.field === 'onset')!;
    expect(before.facts).toHaveLength(0);
    expect(after.facts.map((f) => f.id)).toEqual(['f_onset']);
  });

  it('必須情報がそろうまで問診を終えられない', () => {
    expect(canCompleteInterview(sato, ['q_onset', 'q_pattern'])).toBe(false);
    expect(canCompleteInterview(sato, ['q_onset', 'q_pattern', 'q_daily'])).toBe(true);
  });

  it('会話ログを質問履歴から復元できる', () => {
    const t = buildTranscript(sato, ['q_onset']);
    expect(t.map((e) => e.kind)).toEqual(['patient', 'doctor', 'patient']);
  });
});
