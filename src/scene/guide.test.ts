import { describe, expect, it } from 'vitest';
import { createInitialState, gameReducer } from '../state/reducer';
import { currentHint } from './guide';

const open = () => gameReducer(createInitialState(), { type: 'openClinic', name: 'x' });

describe('チュートリアルのヒント', () => {
  it('はじめは、患者に話しかけるよう案内し、最初の患者を矢印で示す', () => {
    const h = currentHint(open(), new Set());
    expect(h?.id).toBe('walk');
    expect(h?.target).toBe('d1-1');
  });

  it('見たヒントは出さない', () => {
    expect(currentHint(open(), new Set(['walk']))).toBeNull();
  });

  it('問診が終わった患者がいれば、分析を案内する', () => {
    let s = open();
    s = { ...s, appointments: s.appointments.map((a) => (a.id === 'd1-2' ? { ...a, status: 'interviewed' as const } : a)) };
    expect(currentHint(s, new Set())).toMatchObject({ id: 'analyze', target: 'd1-2' });
  });

  it('全員終われば、決算を案内する', () => {
    let s = open();
    s = { ...s, appointments: s.appointments.map((a) => ({ ...a, status: 'treated' as const })) };
    s = { ...s, interviews: { x: { patientId: 'sato-misaki', askedQuestionIds: [], completed: true } } };
    expect(currentHint(s, new Set())?.id).toBe('dayEnd');
  });
});
