/** 難易度・その日の事情・助手（おまかせ／ひとこと）の検査。 */
import { describe, expect, it } from 'vitest';
import { CIRCUMSTANCES, CIRC_QUESTION_ID, CONSIDERATIONS } from '../data/circumstances';
import { GLOSSARY } from '../data/glossary';
import { PATIENTS, getPatient } from '../data/patients';
import { createInitialState, gameReducer } from '../state/reducer';
import { parseSave } from '../state/storage';
import { SAVE_VERSION } from '../types/game';
import { CHART_FIELDS } from '../types/patient';
import { assistantHasTip, businessAdvice, reviewAdvice, todayAdvice } from './assistant';
import { autoplay } from './autoplay';
import { dailyRent } from './business';
import { delegatePolicy } from './checkup';
import { bestConsideration, evaluateConsideration, interviewCtx, pickCircumstance } from './circumstance';
import { DIFFICULTIES, DIFFICULTY_ORDER } from './difficulty';
import { bestQuestionOrder, buildChart, canAsk, interviewBudget, minimalQuestions } from './interview';

describe('難易度', () => {
  it('やさしいほど、たくさん質問できて資金も多く、家賃が安い', () => {
    for (const p of PATIENTS) {
      const [e, n, h] = DIFFICULTY_ORDER.map((d) => interviewBudget(p, { difficulty: d }));
      expect(e).toBeGreaterThanOrEqual(n);
      expect(n).toBeGreaterThanOrEqual(h);
      // 本格でも、大事な情報を最短で聞く分は残る
      const need = new Set([...p.requiredFacts, ...p.analysis.keyFindings]);
      expect(h).toBeGreaterThanOrEqual(Math.min(p.questions.length, minimalQuestions(p, need)));
    }
    expect(DIFFICULTIES.easy.money).toBeGreaterThan(DIFFICULTIES.normal.money);
    expect(DIFFICULTIES.normal.money).toBeGreaterThan(DIFFICULTIES.hard.money);
    const rent = DIFFICULTY_ORDER.map((d) => dailyRent(createInitialState(d)));
    expect(rent[0]).toBeLessThan(rent[1]);
    expect(rent[1]).toBeLessThan(rent[2]);
  });

  it('開業のときに選んだ難易度で始まり、あとから変えられる', () => {
    let s = gameReducer(createInitialState('normal', 5), { type: 'openClinic', name: 'テスト', difficulty: 'easy' });
    expect(s.settings.difficulty).toBe('easy');
    expect(s.clinic.money).toBe(DIFFICULTIES.easy.money);
    expect(s.initialMoney).toBe(DIFFICULTIES.easy.money);
    s = gameReducer(s, { type: 'setDifficulty', difficulty: 'hard' });
    expect(s.settings.difficulty).toBe('hard');
    expect(s.clinic.money).toBe(DIFFICULTIES.easy.money);
  });

  it('やさしいでは、遠慮して本当のことを言わない患者が出ない', () => {
    const s = autoplay({ skill: 1, seed: 3, difficulty: 'easy' });
    expect(s.appointments.some((a) => a.masked)).toBe(false);
  });

  it('前の版（v7）の保存データを引き継げる', () => {
    const { seed: _s, settings: _t, ...old } = createInitialState();
    const loaded = parseSave(JSON.stringify({ ...old, version: 7 }));
    expect(loaded?.version).toBe(SAVE_VERSION);
    expect(loaded?.settings.difficulty).toBe('normal');
    expect(typeof loaded?.seed).toBe('number');
  });
});

describe('その日の事情', () => {
  it('どの事情にも、合う配慮が1つある', () => {
    for (const c of CIRCUMSTANCES) {
      expect(CONSIDERATIONS.some((x) => x.id === c.consider)).toBe(true);
      expect(c.answers.length).toBeGreaterThan(0);
    }
    expect(CHART_FIELDS).toContain('lifestyle');
  });

  it('周回（たね）や日によって、同じ患者でも事情が変わる', () => {
    const p = PATIENTS[0].id;
    const seen = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) seen.add(pickCircumstance(seed, p, 1));
    expect(seen.size).toBeGreaterThanOrEqual(4);
    expect(pickCircumstance(7, p, 3)).toBe(pickCircumstance(7, p, 3));
  });

  it('事情をたずねると問診票に書かれ、質問を1つ使う', () => {
    let s = gameReducer(createInitialState('normal', 11), { type: 'openClinic', name: 'テスト' });
    const a = s.appointments[0];
    const p = getPatient(a.patientId)!;
    s = gameReducer(s, { type: 'startInterview', appointmentId: a.id });
    const ctx = interviewCtx(s, a.id);
    expect(ctx.circ?.id).toBe(a.circ);
    expect(interviewBudget(p, ctx)).toBe(interviewBudget(p, { difficulty: 'normal' }) + 1);
    expect(canAsk(p, [], CIRC_QUESTION_ID, ctx)).toBe(true);
    s = gameReducer(s, { type: 'askQuestion', appointmentId: a.id, questionId: CIRC_QUESTION_ID });
    s = gameReducer(s, { type: 'askQuestion', appointmentId: a.id, questionId: CIRC_QUESTION_ID });
    expect(s.interviews[a.id].askedQuestionIds).toEqual([CIRC_QUESTION_ID]);
    const life = buildChart(p, s.interviews[a.id].askedQuestionIds, ctx).find((e) => e.field === 'lifestyle')!;
    expect(life.facts.some((f) => f.text.includes('今日の事情'))).toBe(true);
  });

  it('合う配慮は加点、合わない配慮は減点', () => {
    for (const c of CIRCUMSTANCES) {
      expect(evaluateConsideration(c.id, c.consider)!.points).toBeGreaterThan(0);
      const wrong = CONSIDERATIONS.find((x) => x.id !== c.consider && x.id !== 'usual')!;
      expect(evaluateConsideration(c.id, wrong.id)!.points).toBeLessThan(0);
    }
    expect(evaluateConsideration(undefined, 'usual')).toBeNull();
  });

  it('配慮の結果が、施術の満足度に入る', () => {
    const play = (considerOf: (circ: string) => string) => {
      let s = gameReducer(createInitialState('normal', 21), { type: 'openClinic', name: 'テスト' });
      const a = s.appointments[0];
      const p = getPatient(a.patientId)!;
      s = gameReducer(s, { type: 'startInterview', appointmentId: a.id });
      for (const q of bestQuestionOrder(p)) s = gameReducer(s, { type: 'askQuestion', appointmentId: a.id, questionId: q });
      s = gameReducer(s, { type: 'completeInterview', appointmentId: a.id });
      s = gameReducer(s, { type: 'completeAnalysis', appointmentId: a.id, findingIds: p.analysis.keyFindings.slice(0, p.analysis.maxFindings), hypothesisId: p.analysis.hypotheses.find((h) => h.verdict === 'best')!.id });
      // わざと満点にならない選び方にして、配慮の差が見えるようにする
      const low = (list: typeof p.treatment.plans) => [...list].sort((x, y) => x.points - y.points)[1];
      s = gameReducer(s, { type: 'completeTreatment', appointmentId: a.id, planId: low(p.treatment.plans).id, communicationId: low(p.treatment.communications).id, adviceIds: [low(p.treatment.advices).id], considerId: considerOf(a.circ!) });
      return s.treatments[a.id];
    };
    const good = play((c) => bestConsideration(c)!);
    const bad = play((c) => CONSIDERATIONS.find((x) => x.id !== bestConsideration(c) && x.id !== 'usual')!.id);
    expect(good.satisfaction).toBeGreaterThan(bad.satisfaction);
    expect(good.considerId).toBe(bestConsideration(createInitialState('normal', 21).appointments[0].circ));
  });
});

describe('助手', () => {
  it('まかせると、たいていは合った方針。悪くなっている患者は引き受けない', () => {
    expect(delegatePolicy('worse', undefined, 1, 'k')).toBeNull();
    expect(delegatePolicy('better', undefined, 1, 'k')).toBe('space');
    expect(delegatePolicy('same', 'habit', 1, 'k')).toBe('revise');
    expect(delegatePolicy('same', 'habit', 0, 'k')).toBe('continue');
  });

  it('再診を助手にまかせると、その場で診療が終わる（悪くなっている患者は戻される）', () => {
    // 2日目以降の再診が出るまで進める
    let s = gameReducer(createInitialState('normal', 2), { type: 'openClinic', name: 'テスト' });
    const full = autoplay({ skill: 1, seed: 2 });
    expect(full.appointments.some((a) => a.visit === 'return')).toBe(true);
    // 状態を直接つくる：通院中の患者の再診
    const p = PATIENTS.find((x) => !x.redFlag)!;
    const base = { ...s, progress: { [p.id]: { score: 80, status: 'active' as const, since: 1 } }, appointments: [{ id: 'r1', patientId: p.id, day: 1, time: '10:00', status: 'waiting' as const, visit: 'return' as const, trend: 'better' as const }] };
    s = gameReducer(base, { type: 'delegateCheckup', appointmentId: 'r1' });
    expect(s.appointments[0].status).toBe('treated');
    expect(s.appointments[0].delegated).toBe(true);
    expect(s.treatments.r1.planId.startsWith('checkup:')).toBe(true);
    const worse = { ...base, appointments: [{ ...base.appointments[0], trend: 'worse' as const }] };
    const back = gameReducer(worse, { type: 'delegateCheckup', appointmentId: 'r1' });
    expect(back.appointments[0].status).toBe('waiting');
    expect(back.appointments[0].delegated).toBe(false);
    expect(gameReducer(back, { type: 'delegateCheckup', appointmentId: 'r1' })).toBe(back);
  });

  it('ひとことは、どの場面でも空にならない。本格では助言しない', () => {
    const states = [createInitialState('easy', 1), autoplay({ skill: 0.6, seed: 4 }), autoplay({ skill: 1, seed: 2, difficulty: 'easy' })];
    for (const s of states) {
      for (const lines of [todayAdvice(s), reviewAdvice(s), businessAdvice(s)]) {
        expect(lines.length).toBeGreaterThan(0);
        lines.forEach((l) => expect(l.length).toBeGreaterThan(0));
      }
    }
    const hard = autoplay({ skill: 0.6, seed: 4, difficulty: 'hard' });
    expect(reviewAdvice(hard)[0]).toContain('本格');
    expect(assistantHasTip(hard)).toBe(false);
    expect(assistantHasTip(createInitialState('easy', 1))).toBe(true);
  });

  it('用語集の id と言葉が重ならない', () => {
    expect(new Set(GLOSSARY.map((t) => t.id)).size).toBe(GLOSSARY.length);
    expect(new Set(GLOSSARY.map((t) => t.word)).size).toBe(GLOSSARY.length);
  });
});
