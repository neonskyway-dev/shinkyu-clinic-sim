import { describe, expect, it } from 'vitest';
import { PATIENTS } from '../data/patients';
import { EXPRESSIONS, exprFor, moodForTier, moodOf } from './expression';

describe('表情', () => {
  it('ト書きから気分を決める', () => {
    expect(moodOf(undefined)).toBe('normal');
    expect(moodOf('少し緊張した様子で')).toBe('worried');
    expect(moodOf('ほっとした様子で')).toBe('smile');
    expect(moodOf('はっとして')).toBe('surprised');
    expect(moodOf('少し考えて')).toBe('normal');
  });

  it('口の開閉・まばたきを含め、必ず用意した表情画像のどれかになる', () => {
    for (const mood of ['normal', 'smile', 'worried', 'surprised'] as const) {
      for (const open of [true, false]) {
        for (const blink of [true, false]) expect(EXPRESSIONS).toContain(exprFor(mood, open, blink));
      }
    }
  });

  it('しゃべっている間は目を閉じない／笑顔は笑顔のまま', () => {
    expect(exprFor('normal', true, true)).toBe('talk');
    expect(exprFor('smile', false, true)).toBe('smile');
    expect(exprFor('normal', false, true)).toBe('blink');
  });

  it('満足度の段階に合わせた気分', () => {
    expect(moodForTier('high')).toBe('smile');
    expect(moodForTier('low')).toBe('worried');
  });

  it('全患者のト書きが表情に変換できる（空でない気分が出る）', () => {
    const moods = new Set<string>();
    for (const p of PATIENTS) {
      for (const q of p.questions) q.answer.forEach((l) => moods.add(moodOf(l.manner)));
    }
    expect(moods.has('worried')).toBe(true);
    expect(moods.size).toBeGreaterThanOrEqual(2);
  });
});
