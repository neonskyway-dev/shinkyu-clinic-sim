import { describe, expect, it } from 'vitest';
import { DEFAULT_CLINIC_NAME } from '../game/rules';
import { FEE_PER_PATIENT } from '../game/rules';
import { createInitialState, gameReducer, withSchedule } from './reducer';
import { parseSave } from './storage';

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
  it('予約表は時刻順で、2人とも待機中から始まる', () => {
    const s = createInitialState();
    expect(s.appointments.map((a) => [a.id, a.patientId, a.status])).toEqual([
      ['d1-1', 'sato-misaki', 'waiting'],
      ['d1-2', 'tanaka-yoshio', 'waiting'],
    ]);
  });

  it('患者ごとに問診・分析が独立して記録される', () => {
    let s = gameReducer(createInitialState(), { type: 'startInterview', appointmentId: 'd1-2' });
    for (const q of ['q_onset', 'q_pattern', 'q_daily']) {
      s = gameReducer(s, { type: 'askQuestion', appointmentId: 'd1-2', questionId: q });
    }
    s = gameReducer(s, { type: 'completeInterview', appointmentId: 'd1-2' });
    expect(s.interviews['d1-1']).toBeUndefined();
    expect(s.appointments.map((a) => a.status)).toEqual(['waiting', 'interviewed']);
    expect(s.clinic.totalPatients).toBe(1);
  });

  it('既存の保存データに、後から増えた予約だけを足す', () => {
    const old = { ...playThrough(), appointments: playThrough().appointments.filter((a) => a.id === 'd1-1') };
    const merged = withSchedule(old);
    expect(merged.appointments.map((a) => a.id)).toEqual(['d1-1', 'd1-2']);
    expect(merged.appointments[0].status).toBe('inInterview'); // 既存の進行は変えない
    expect(withSchedule(merged)).toBe(merged); // 追加済みなら何もしない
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
      ? { type: 'completeTreatment', appointmentId: id, planId: x.p, communicationId: x.c, adviceIds: x.a }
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
    expect(migrated.version).toBe(4);
    expect(migrated.clinic.money).toBe(done.clinic.money);
    expect(migrated.clinic.rankLevel).toBe(2);
    expect(migrated.treatments['d1-2'].revenue).toBe(FEE_PER_PATIENT);
  });

  it('v1 の保存データは分析欄を足して引き継ぐ', () => {
    const { analyses: _a, treatments: _t, ...rest } = playThrough();
    void _a; void _t;
    const migrated = parseSave(JSON.stringify({ ...rest, version: 1 }));
    expect(migrated?.version).toBe(4);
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
});
