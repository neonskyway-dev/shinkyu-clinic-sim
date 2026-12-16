import { describe, expect, it } from 'vitest';
import { DEFAULT_CLINIC_NAME } from '../game/rules';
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

describe('保存データ', () => {
  it('v1 の保存データは分析欄を足して引き継ぐ', () => {
    const { analyses: _a, treatments: _t, ...rest } = playThrough();
    void _a; void _t;
    const migrated = parseSave(JSON.stringify({ ...rest, version: 1 }));
    expect(migrated?.version).toBe(3);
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
