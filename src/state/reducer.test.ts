import { describe, expect, it } from 'vitest';
import { DEFAULT_CLINIC_NAME } from '../game/rules';
import { createInitialState, gameReducer } from './reducer';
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

describe('保存データ', () => {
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
