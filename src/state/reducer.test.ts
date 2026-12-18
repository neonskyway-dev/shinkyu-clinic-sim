import { describe, expect, it } from 'vitest';
import { DEFAULT_CLINIC_NAME } from '../game/rules';
import { PATIENTS, getPatient } from '../data/patients';
import { INITIAL_APPOINTMENTS } from '../data/schedule';
import { FEE_PER_PATIENT, FEE_RETURN } from '../game/rules';
import { directorCapacity } from '../game/market';

const PATIENTS_COUNT = PATIENTS.length;
import { createInitialState, gameReducer, withSchedule } from './reducer';
import { parseSave } from './storage';
import { bestConsideration } from '../game/circumstance';
import { bestQuestionOrder, interviewBudget } from '../game/interview';
import { bestPolicy, evaluateCheckup, trendFor, type PolicyId } from '../game/checkup';
import { SAVE_VERSION, type Trend } from '../types/game';

const WORST_POLICY: Record<Trend, PolicyId> = { better: 'refer', same: 'space', worse: 'space' };

const appt = 'd1-1';

function playThrough() {
  let s = gameReducer(createInitialState(), { type: 'openClinic', name: '  ひなた鍼灸院 ' });
  s = gameReducer(s, { type: 'startInterview', appointmentId: appt });
  for (const q of ['q_onset', 'q_pattern', 'q_daily']) {
    s = gameReducer(s, { type: 'askQuestion', appointmentId: appt, questionId: q });
  }
  return s;
}

describe('gameReducer', () => {
  it('院名を整えて開業する（空欄なら初期値）', () => {
    expect(playThrough().clinic.name).toBe('ひなた鍼灸院');
    const s = gameReducer(createInitialState(), { type: 'openClinic', name: '   ' });
    expect(s.clinic.name).toBe(DEFAULT_CLINIC_NAME);
    expect(s.initialized).toBe(true);
  });

  it('出現条件を満たさない質問・同じ質問は受け付けない', () => {
    let s = gameReducer(createInitialState(), { type: 'startInterview', appointmentId: appt });
    s = gameReducer(s, { type: 'askQuestion', appointmentId: appt, questionId: 'q_sleep' });
    expect(s.interviews[appt].askedQuestionIds).toEqual([]);
    s = gameReducer(s, { type: 'askQuestion', appointmentId: appt, questionId: 'q_onset' });
    s = gameReducer(s, { type: 'askQuestion', appointmentId: appt, questionId: 'q_onset' });
    expect(s.interviews[appt].askedQuestionIds).toEqual(['q_onset']);
  });

  it('問診完了で来院患者数が増え、二重に加算されない', () => {
    let s = gameReducer(playThrough(), { type: 'completeInterview', appointmentId: appt });
    s = gameReducer(s, { type: 'completeInterview', appointmentId: appt });
    expect(s.clinic.totalPatients).toBe(1);
    expect(s.appointments[0].status).toBe('interviewed');
    expect(s.clinic.money).toBe(createInitialState().clinic.money);
  });

  it('必須情報が足りないと完了できない', () => {
    let s = gameReducer(createInitialState(), { type: 'startInterview', appointmentId: appt });
    s = gameReducer(s, { type: 'completeInterview', appointmentId: appt });
    expect(s.clinic.totalPatients).toBe(0);
  });
});

describe('症例の分析', () => {
  const done = () => gameReducer(playThrough(), { type: 'completeInterview', appointmentId: appt });
  const submit = (s: ReturnType<typeof done>, findingIds: string[], hypothesisId = 'h_posture') =>
    gameReducer(s, { type: 'completeAnalysis', appointmentId: appt, findingIds, hypothesisId });

  it('問診が終わっていないと分析できない', () => {
    const s = submit(playThrough(), ['f_onset']);
    expect(s.analyses[appt]).toBeUndefined();
  });

  it('分析を確定すると保存され、状態が analyzed になる', () => {
    const s = submit(done(), ['f_onset', 'f_pattern']);
    expect(s.analyses[appt]).toEqual({ patientId: 'sato-misaki', findingIds: ['f_onset', 'f_pattern'], hypothesisId: 'h_posture' });
    expect(s.appointments[0].status).toBe('analyzed');
  });

  it('確定後のやり直しや不正な入力は受け付けない', () => {
    const s = submit(done(), ['f_onset']);
    expect(submit(s, ['f_pattern'], 'h_stress').analyses[appt].hypothesisId).toBe('h_posture');
    expect(submit(done(), ['f_desk']).analyses[appt]).toBeUndefined(); // 未聴取
  });
});

describe('施術', () => {
  const analyzed = () =>
    gameReducer(gameReducer(playThrough(), { type: 'completeInterview', appointmentId: appt }), {
      type: 'completeAnalysis', appointmentId: appt, findingIds: ['f_onset', 'f_pattern'], hypothesisId: 'h_posture',
    });
  const treat = (s: ReturnType<typeof analyzed>, over: Partial<{ planId: string; communicationId: string; adviceIds: string[] }> = {}) =>
    gameReducer(s, { type: 'completeTreatment', appointmentId: appt, planId: 'p_balance', communicationId: 'c_polite', adviceIds: ['a_break', 'a_lunch'], ...over });

  it('分析が終わっていないと施術できない', () => {
    expect(treat(playThrough() as ReturnType<typeof analyzed>).treatments[appt]).toBeUndefined();
  });

  it('施術を確定すると保存され、状態が treated になる', () => {
    const s = treat(analyzed());
    expect(s.treatments[appt].planId).toBe('p_balance');
    expect(s.appointments[0].status).toBe('treated');
  });

  it('やり直しや不正な選択は受け付けない', () => {
    const s = treat(analyzed());
    expect(treat(s, { planId: 'p_strong' }).treatments[appt].planId).toBe('p_balance');
    expect(treat(analyzed(), { adviceIds: ['a_break', 'a_lunch', 'a_sleep'] }).treatments[appt]).toBeUndefined();
    expect(treat(analyzed(), { planId: 'nope' }).treatments[appt]).toBeUndefined();
  });
});

describe('複数の患者', () => {
  it('予約表は時刻順で、全員が待機中から始まる', () => {
    const s = createInitialState();
    expect(s.appointments.length).toBe(INITIAL_APPOINTMENTS.length);
    expect(s.appointments.every((a) => a.status === 'waiting')).toBe(true);
    const times = s.appointments.map((a) => a.time);
    expect(times).toEqual([...times].sort());
    expect(s.appointments.slice(0, 2).map((a) => a.patientId)).toEqual(['sato-misaki', 'tanaka-yoshio']);
  });

  it('患者ごとに問診・分析が独立して記録される', () => {
    let s = gameReducer(createInitialState(), { type: 'startInterview', appointmentId: 'd1-2' });
    for (const q of ['q_onset', 'q_pattern', 'q_daily']) {
      s = gameReducer(s, { type: 'askQuestion', appointmentId: 'd1-2', questionId: q });
    }
    s = gameReducer(s, { type: 'completeInterview', appointmentId: 'd1-2' });
    expect(s.interviews['d1-1']).toBeUndefined();
    expect(s.appointments.map((a) => a.status).slice(0, 3)).toEqual(['waiting', 'interviewed', 'waiting']);
    expect(s.clinic.totalPatients).toBe(1);
  });

  it('既存の保存データに、後から増えた予約だけを足す', () => {
    const old = { ...playThrough(), appointments: playThrough().appointments.filter((a) => a.id === 'd1-1') };
    const merged = withSchedule(old);
    expect(merged.appointments.map((a) => a.id)).toEqual(INITIAL_APPOINTMENTS.map((a) => a.id));
    expect(merged.appointments[0].status).toBe('inInterview'); // 既存の進行は変えない
    expect(withSchedule(merged)).toBe(merged); // 追加済みなら何もしない
  });
});

type Mode = 'best' | 'worst';

/** 今日の予約を、患者データだけから選んだ「最良／最悪の選択」で最後まで進める。 */
function playToday(s0: ReturnType<typeof createInitialState>, mode: Mode) {
  let s = s0;
  const pick = (list: { id: string; points: number }[], n = 1) =>
    [...list].sort((x, y) => (mode === 'best' ? y.points - x.points : x.points - y.points)).slice(0, n).map((o) => o.id);
  for (const a of s.appointments.filter((x) => x.day === s0.day && x.status !== 'treated')) {
    const p = getPatient(a.patientId)!;
    if (a.visit === 'return') {
      s = gameReducer(s, { type: 'completeCheckup', appointmentId: a.id, policyId: mode === 'best' ? bestPolicy(a.trend!, a.cause) : WORST_POLICY[a.trend!] });
      continue;
    }
    if (a.visit === 'new') {
      s = gameReducer(s, { type: 'startInterview', appointmentId: a.id });
      if (mode === 'best') {
        for (const q of bestQuestionOrder(p)) s = gameReducer(s, { type: 'askQuestion', appointmentId: a.id, questionId: q });
      } else {
        // 出現条件があるため、全質問を何周か試して、聞けるものを（時間の許す限り）聞く
        for (let i = 0; i < p.questions.length; i++) {
          for (const q of p.questions) s = gameReducer(s, { type: 'askQuestion', appointmentId: a.id, questionId: q.id });
        }
      }
      s = gameReducer(s, { type: 'completeInterview', appointmentId: a.id });
      const best = p.analysis.hypotheses.find((h) => h.verdict === 'best')!;
      const bad = p.analysis.hypotheses.find((h) => h.verdict === 'unsupported')!;
      s = gameReducer(s, {
        type: 'completeAnalysis',
        appointmentId: a.id,
        findingIds: mode === 'best' ? p.analysis.keyFindings.slice(0, p.analysis.maxFindings) : [p.facts[0].id],
        hypothesisId: mode === 'best' ? best.id : bad.id,
      });
    }
    s = gameReducer(s, {
      type: 'completeTreatment',
      appointmentId: a.id,
      planId: pick(p.treatment.plans)[0],
      communicationId: pick(p.treatment.communications)[0],
      adviceIds: pick(p.treatment.advices, mode === 'best' ? p.treatment.maxAdvice : 1),
      ...(mode === 'best' && a.circ ? { considerId: bestConsideration(a.circ) } : {}),
    });
  }
  return s;
}

/** 開業して、指定した日数ぶん（1日の診療→日を終える）を進める。 */
function playDays(days: number, mode: Mode) {
  let s = gameReducer(createInitialState(), { type: 'openClinic', name: 'テスト院' });
  for (let d = 1; d <= days; d++) {
    s = playToday(s, mode);
    if (d < days) s = gameReducer(s, { type: 'endDay' });
  }
  return s;
}

/** 新患を全員診終え、翌日（再診だけの日）の朝まで進める。 */
function playUntilReturns() {
  let s = playDays(1, 'best');
  while (new Set(s.appointments.map((a) => a.patientId)).size < PATIENTS_COUNT) {
    s = gameReducer(s, { type: 'endDay' });
    s = playToday(s, 'best');
  }
  return gameReducer(s, { type: 'endDay' });
}

describe('日の進行', () => {
  it('今日の予約が終わっていないと、日を終えられない', () => {
    const s = createInitialState();
    expect(gameReducer(s, { type: 'endDay' })).toBe(s);
    const half = playToday({ ...s, appointments: s.appointments.slice(0, 1) }, 'best');
    expect(half.appointments.every((a) => a.status === 'treated')).toBe(true);
  });

  it('日を終えると翌日になり、まだ来ていない新患が呼ばれる', () => {
    const s = playDays(2, 'best');
    const day2 = s.appointments.filter((a) => a.day === 2);
    expect(s.day).toBe(2);
    expect(day2.length).toBeGreaterThan(0);
    expect(day2.every((a) => a.visit === 'new' && a.status !== 'analyzed')).toBe(true);
    // 同じ患者が1日に2回来ない
    expect(new Set(day2.map((a) => a.patientId)).size).toBe(day2.length);
  });

  it('1日の人数は施設ランクで増え、時刻は重ならない', () => {
    const afterDay1 = playDays(1, 'best');
    expect(afterDay1.clinic.rankLevel).toBe(2);
    const s = gameReducer(afterDay1, { type: 'endDay' });
    const day2 = s.appointments.filter((a) => a.day === 2);
    const unseen = PATIENTS_COUNT - afterDay1.appointments.length;
    expect(day2).toHaveLength(Math.min(unseen, directorCapacity(afterDay1)));
    expect(new Set(day2.map((a) => a.time)).size).toBe(day2.length);
  });

  it('新患がいなくなると、通院中の患者が再診に来る（経過は来院時に決まっている）', () => {
    const s = playUntilReturns();
    const day3 = s.appointments.filter((a) => a.day === s.day);
    expect(day3.length).toBeGreaterThan(0);
    expect(day3.every((a) => a.visit === 'return' && a.status === 'waiting' && !!a.trend)).toBe(true);
    // 受診を勧めて通院を終えた患者（小林さん）は再診に来ない
    expect(day3.some((a) => a.patientId === 'kobayashi-osamu')).toBe(false);
    expect(s.progress['kobayashi-osamu'].status).toBe('referred');
  });

  it('再診は経過に合った方針で満足度が上がり、受診を勧めた日は施術料がない', () => {
    let s = playUntilReturns();
    for (const ret of s.appointments.filter((a) => a.day === s.day)) {
      const before = s.clinic;
      const best = evaluateCheckup(ret.trend!, bestPolicy(ret.trend!, ret.cause), ret.cause);
      s = gameReducer(s, { type: 'completeCheckup', appointmentId: ret.id, policyId: bestPolicy(ret.trend!, ret.cause) });
      expect(s.treatments[ret.id].revenue).toBe(ret.trend === 'worse' ? 0 : FEE_RETURN);
      expect(s.treatments[ret.id].satisfaction).toBe(best.satisfaction);
      expect(s.clinic.money).toBe(before.money + s.treatments[ret.id].revenue);
      expect(s.clinic.totalPatients).toBe(before.totalPatients + 1);
      // 同じ予約に2度は答えられない
      expect(gameReducer(s, { type: 'completeCheckup', appointmentId: ret.id, policyId: 'continue' })).toBe(s);
    }
  });

  it('経過に合わない方針は満足度が低い（悪化しているのに続けるのは最悪）', () => {
    expect(evaluateCheckup('worse', 'continue').satisfaction).toBeLessThan(40);
    expect(evaluateCheckup('worse', 'space').satisfaction).toBeLessThan(40);
    expect(evaluateCheckup('better', 'space').next).toBe('recovered');
    expect(evaluateCheckup('worse', 'refer').next).toBe('referred');
  });

  it('施術済みの予約に、問診の開始などの操作は受け付けない', () => {
    const s = playDays(1, 'best');
    const again = gameReducer(s, { type: 'startInterview', appointmentId: 'd1-1' });
    expect(again).toBe(s);
    expect(again.appointments[0].status).toBe('treated');
  });

  it('再診のとき、問診や分析の操作は受け付けない', () => {
    let s = playDays(2, 'best');
    s = playToday(s, 'best');
    s = gameReducer(s, { type: 'endDay' });
    const ret = s.appointments.find((a) => a.day === 3)!;
    expect(gameReducer(s, { type: 'completeAnalysis', appointmentId: ret.id, findingIds: ['f_chief'], hypothesisId: 'h' })).toBe(s);
    expect(gameReducer(s, { type: 'completeTreatment', appointmentId: ret.id, planId: 'p', communicationId: 'c', adviceIds: [] })).toBe(s);
  });

  it('予約のない日も、1日を終えて翌日へ進める', () => {
    let s = gameReducer(createInitialState(), { type: 'openClinic', name: 'x' });
    s = { ...s, appointments: [] };
    const next = gameReducer(s, { type: 'endDay' });
    expect(next.day).toBe(2);
  });
});

describe('問診の時間（聞ける質問の数）', () => {
  it('全員、すべての質問は聞けないが、必要な情報と決め手は時間内にそろえられる', () => {
    for (const p of PATIENTS) {
      const budget = interviewBudget(p);
      expect(budget, p.id).toBeLessThan(p.questions.length);
      expect(bestQuestionOrder(p).length, p.id).toBeLessThanOrEqual(budget);
    }
  });

  it('時間を使い切ると、それ以上は聞けず、必要な情報が欠けていても問診を終えられる', () => {
    const p = getPatient('sato-misaki')!;
    let s = gameReducer(createInitialState(), { type: 'openClinic', name: 'x' });
    s = gameReducer(s, { type: 'startInterview', appointmentId: 'd1-1' });
    const need = new Set(bestQuestionOrder(p));
    // 必要でない質問から聞いていく
    for (let round = 0; round < 3; round++) {
      for (const q of p.questions.filter((x) => !need.has(x.id))) s = gameReducer(s, { type: 'askQuestion', appointmentId: 'd1-1', questionId: q.id });
    }
    const asked = s.interviews['d1-1'].askedQuestionIds;
    expect(asked.length).toBeLessThanOrEqual(interviewBudget(p));
    if (asked.length === interviewBudget(p)) {
      const more = gameReducer(s, { type: 'askQuestion', appointmentId: 'd1-1', questionId: [...need][0] });
      expect(more).toBe(s);
      s = gameReducer(s, { type: 'completeInterview', appointmentId: 'd1-1' });
      expect(s.interviews['d1-1'].completed).toBe(true);
    }
  });
});

describe('全患者の通しプレイ', () => {
  it('最良の選択なら、全員が満点の口コミ・最高ランクになる', () => {
    const s = playDays(4, 'best');
    const n = s.appointments.length;
    expect(n).toBeGreaterThanOrEqual(PATIENTS_COUNT);
    expect(new Set(s.appointments.map((a) => a.patientId)).size).toBe(PATIENTS_COUNT);
    const ids = Object.keys(s.treatments);
    const isNew = (id: string) => s.appointments.find((a) => a.id === id)!.visit === 'new';
    expect(ids.filter(isNew).every((id) => s.treatments[id].satisfaction === 100 && s.treatments[id].reviewStars === 5)).toBe(true);
    expect(ids.filter((id) => !isNew(id)).every((id) => s.treatments[id].satisfaction >= 78)).toBe(true);
    expect(s.appointments.every((a) => a.day === s.day || a.status === 'treated')).toBe(true);
    const revenue = Object.values(s.treatments).reduce((sum, t) => sum + t.revenue, 0);
    const expenses = s.ledger.reduce((sum, l) => sum + l.expenses, 0);
    expect(s.clinic.money).toBe(createInitialState().clinic.money + revenue - expenses);
    expect(s.clinic.rankLevel).toBe(3);
  });

  it('最悪の選択なら、全員が低評価で、ランクは上がらず、新しい患者も1日1人しか来ない', () => {
    const s = playDays(3, 'worst');
    expect(Object.values(s.treatments).every((t) => t.satisfaction < 55)).toBe(true);
    expect(s.clinic.rankLevel).toBe(1);
    expect(s.clinic.review.average).toBeLessThan(2.5);
    expect(s.appointments.filter((a) => a.day === 2)).toHaveLength(1);
    // 満足できなかった患者は通院をやめ、再診に来ない
    expect(Object.values(s.progress).every((p) => p.status === 'dropped')).toBe(true);
    expect(s.appointments.some((a) => a.visit === 'return')).toBe(false);
  });
});

/** 2人目（d1-2）まで、問診から施術までを最良の選択で進める。 */
function treatBoth(good = true) {
  let s = createInitialState();
  s = gameReducer(s, { type: 'openClinic', name: 'テスト院' });
  const plan: Record<string, { q: string[]; f: string[]; h: string; p: string; c: string; a: string[] }> = {
    'd1-1': { q: ['q_onset', 'q_pattern', 'q_daily', 'q_desk'], f: ['f_onset', 'f_pattern'], h: 'h_posture', p: 'p_balance', c: 'c_polite', a: ['a_break', 'a_lunch'] },
    'd1-2': { q: ['q_onset', 'q_pattern', 'q_daily', 'q_work'], f: ['f_pattern', 'f_work'], h: 'h_overuse', p: 'p_gentle', c: 'c_listen', a: ['a_medcheck', 'a_work'] },
  };
  for (const [id, x] of Object.entries(plan)) {
    s = gameReducer(s, { type: 'startInterview', appointmentId: id });
    for (const q of x.q) s = gameReducer(s, { type: 'askQuestion', appointmentId: id, questionId: q });
    s = gameReducer(s, { type: 'completeInterview', appointmentId: id });
    s = gameReducer(s, { type: 'completeAnalysis', appointmentId: id, findingIds: x.f, hypothesisId: good ? x.h : id === 'd1-1' ? 'h_age' : 'h_injury' });
    s = gameReducer(s, good
      ? { type: 'completeTreatment', appointmentId: id, planId: x.p, communicationId: x.c, adviceIds: x.a, considerId: bestConsideration(s.appointments.find((a) => a.id === id)?.circ) }
      : { type: 'completeTreatment', appointmentId: id, planId: id === 'd1-1' ? 'p_strong' : 'p_strong', communicationId: 'c_jargon', adviceIds: id === 'd1-1' ? ['a_endure'] : ['a_endure'] });
  }
  return s;
}

describe('経営', () => {
  it('施術を終えるたびに診療報酬が所持金に入る', () => {
    const s = treatBoth();
    expect(s.clinic.money).toBe(createInitialState().clinic.money + FEE_PER_PATIENT * 2);
    expect(s.treatments['d1-1'].revenue).toBe(FEE_PER_PATIENT);
  });

  it('満足度が口コミの星になり、平均が口コミ評価になる', () => {
    const s = treatBoth();
    expect(s.treatments['d1-1'].reviewStars).toBe(5);
    expect(s.clinic.review.count).toBe(2);
    expect(s.clinic.review.average).toBe(5);
  });

  it('条件を満たすと施設ランクが上がり、その結果が記録される', () => {
    const s = treatBoth();
    expect(s.treatments['d1-1'].rankAfter).toBe(1); // 来院1名ではまだ上がらない
    expect(s.treatments['d1-2'].rankBefore).toBe(1);
    expect(s.treatments['d1-2'].rankAfter).toBe(2);
    expect(s.clinic.rankLevel).toBe(2);
  });

  it('評価が低いとランクは上がらず、報酬は満足度に関わらず入る', () => {
    const s = treatBoth(false);
    expect(s.clinic.rankLevel).toBe(1);
    expect(s.clinic.review.average).toBeLessThan(3.5);
    expect(s.clinic.money).toBe(createInitialState().clinic.money + FEE_PER_PATIENT * 2);
  });

  it('二重に報酬を受け取れない', () => {
    const s = treatBoth();
    const again = gameReducer(s, { type: 'completeTreatment', appointmentId: 'd1-1', planId: 'p_balance', communicationId: 'c_polite', adviceIds: ['a_break'] });
    expect(again.clinic.money).toBe(s.clinic.money);
  });
});

describe('保存データ', () => {
  it('v3 の施術済みデータは、診療報酬と口コミを反映して引き継ぐ', () => {
    const done = treatBoth();
    const v3 = {
      ...done,
      version: 3,
      clinic: { ...createInitialState().clinic, name: 'テスト院', totalPatients: 2 },
      treatments: Object.fromEntries(
        Object.entries(done.treatments).map(([k, t]) => [k, { patientId: t.patientId, planId: t.planId, communicationId: t.communicationId, adviceIds: t.adviceIds }]),
      ),
    };
    const migrated = parseSave(JSON.stringify(v3))!;
    expect(migrated.version).toBe(SAVE_VERSION);
    expect(migrated.appointments.every((a) => a.day === 1 && a.visit === 'new')).toBe(true);
    expect(migrated.clinic.money).toBe(done.clinic.money);
    expect(migrated.clinic.rankLevel).toBe(2);
    expect(migrated.treatments['d1-2'].revenue).toBe(FEE_PER_PATIENT);
  });

  it('v1 の保存データは分析欄を足して引き継ぐ', () => {
    const { analyses: _a, treatments: _t, ...rest } = playThrough();
    void _a; void _t;
    const migrated = parseSave(JSON.stringify({ ...rest, version: 1 }));
    expect(migrated?.version).toBe(SAVE_VERSION);
    expect(migrated?.analyses).toEqual({});
    expect(migrated?.treatments).toEqual({});
    expect(migrated?.clinic.name).toBe('ひなた鍼灸院');
  });

  it('保存して読み込むと同じ状態に戻る', () => {
    const s = playThrough();
    expect(parseSave(JSON.stringify(s))).toEqual(s);
  });

  it('壊れたデータや別バージョンは読み込まない', () => {
    expect(parseSave('{broken')).toBeNull();
    expect(parseSave(JSON.stringify({ ...playThrough(), version: 999 }))).toBeNull();
    expect(parseSave(null)).toBeNull();
  });

  it('v5 の保存データは、回復の度合いを作り、施術待ちの再診を「経過を聞く再診」にする', () => {
    const s = playDays(1, 'best');
    const { progress: _omit, ...rest } = s;
    void _omit;
    const ret = { id: 'd2-1', patientId: 'sato-misaki', day: 2, time: '10:00', status: 'analyzed', visit: 'return' };
    const v5 = { ...rest, version: 5, day: 2, appointments: [...s.appointments, ret] };
    const migrated = parseSave(JSON.stringify(v5))!;
    expect(migrated.version).toBe(SAVE_VERSION);
    expect(migrated.progress['sato-misaki'].status).toBe('active');
    const m = migrated.appointments.find((a) => a.id === 'd2-1')!;
    expect(m.status).toBe('waiting');
    expect(m.trend).toBeDefined();
  });
});

describe('施術中の気配り', () => {
  const ready = () => {
    let s = gameReducer(playThrough(), { type: 'completeInterview', appointmentId: appt });
    s = gameReducer(s, { type: 'completeAnalysis', appointmentId: appt, findingIds: ['f_onset', 'f_pattern'], hypothesisId: 'h_posture' });
    return s;
  };
  const base = { type: 'completeTreatment' as const, appointmentId: appt, planId: 'p_balance', communicationId: 'c_polite', adviceIds: ['a_break', 'a_lunch'] };

  it('良い対応は満足度を上げ、悪い対応は下げる。選択は保存される', async () => {
    const { careEventsFor, careKey } = await import('../game/care');
    const p = getPatient('sato-misaki')!;
    const events = careEventsFor(p, appt);
    const pick = (best: boolean) => events.map((e) => {
      const o = [...e.options].sort((x, y) => (best ? y.points - x.points : x.points - y.points))[0];
      return careKey(e.id, o.id);
    });
    const plain = gameReducer(ready(), base).treatments[appt].satisfaction;
    const good = gameReducer(ready(), { ...base, careIds: pick(true) }).treatments[appt];
    const bad = gameReducer(ready(), { ...base, careIds: pick(false) }).treatments[appt];
    expect(good.careIds).toEqual(pick(true));
    expect(good.satisfaction).toBeGreaterThanOrEqual(plain);
    expect(bad.satisfaction).toBeLessThan(plain);
  });

  it('不正な対応の値は受け付けない', () => {
    const s = gameReducer(ready(), { ...base, careIds: ['cold:towel'] });
    expect(s.treatments[appt]).toBeUndefined();
  });
});

describe('再診の施術中の気配り', () => {
  it('施術をする方針では気配りが満足度に入り、受診を勧めた日は入らない', async () => {
    const { careEventsFor, careKey } = await import('../game/care');
    const s = playUntilReturns();
    const ret = s.appointments.filter((a) => a.day === s.day)[0];
    const p = getPatient(ret.patientId)!;
    const [e] = careEventsFor(p, ret.id, 'return');
    const best = [...e.options].sort((x, y) => y.points - x.points)[0];
    const worst = [...e.options].sort((x, y) => x.points - y.points)[0];
    const plain = gameReducer(s, { type: 'completeCheckup', appointmentId: ret.id, policyId: 'continue' }).treatments[ret.id];
    const good = gameReducer(s, { type: 'completeCheckup', appointmentId: ret.id, policyId: 'continue', careIds: [careKey(e.id, best.id)] }).treatments[ret.id];
    const bad = gameReducer(s, { type: 'completeCheckup', appointmentId: ret.id, policyId: 'continue', careIds: [careKey(e.id, worst.id)] }).treatments[ret.id];
    expect(good.careIds).toEqual([careKey(e.id, best.id)]);
    expect(good.satisfaction).toBeGreaterThanOrEqual(plain.satisfaction);
    expect(bad.satisfaction).toBeLessThan(plain.satisfaction);
    const refer = gameReducer(s, { type: 'completeCheckup', appointmentId: ret.id, policyId: 'refer', careIds: [careKey(e.id, worst.id)] }).treatments[ret.id];
    expect(refer.careIds).toBeUndefined();
    // 不正な値は受け付けない
    expect(gameReducer(s, { type: 'completeCheckup', appointmentId: ret.id, policyId: 'continue', careIds: ['nope:x'] })).toBe(s);
  });
});

describe('通院をやめる・医療機関から戻る', () => {
  it('受診を勧めた患者は、数日後に戻ってきて通院を再開し、危険な兆候は医療機関で対応済みになる', () => {
    // 新患を全員最良で診る（危険な兆候のある患者には受診を勧める）
    let s = playDays(1, 'best');
    const referred = () => Object.entries(s.progress).filter(([, p]) => p.status === 'referred').map(([id]) => id);
    for (let i = 0; i < 12 && !referred().length; i++) {
      s = gameReducer(s, { type: 'endDay' });
      s = playToday(s, 'best');
    }
    const id = referred()[0];
    expect(id).toBeDefined();
    expect(getPatient(id)!.redFlag).toBe(true);
    let back;
    for (let i = 0; i < 10 && !back; i++) {
      s = gameReducer(s, { type: 'endDay' });
      back = s.appointments.find((a) => a.day === s.day && a.patientId === id);
      if (!back) s = playToday(s, 'best');
    }
    expect(back).toMatchObject({ visit: 'return', afterReferral: true, trend: 'same' });
    s = playToday(s, 'best');
    expect(s.progress[id]).toMatchObject({ status: 'active', cleared: true });
    // 対応済みなので、もう「必ず悪くなる」ことはない
    expect(trendFor(getPatient(id)!, { ...s.progress[id], score: 90 }, s.day + 1)).not.toBe('worse');
  });
});
