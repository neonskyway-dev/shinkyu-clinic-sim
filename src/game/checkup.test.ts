import { describe, expect, it } from 'vitest';
import { PATIENTS } from '../data/patients';
import { bestPolicy, canMask, checkAnswer, checkupHidden, checkupLines, evaluateCheckup } from './checkup';

describe('再診の経過報告', () => {
  it('患者ごとに、起こりうる経過のせりふを2通り以上持っている', () => {
    for (const p of PATIENTS) {
      // 危険な兆候のある患者は、受診しないままだと必ず悪くなる
      const trends = p.redFlag ? (['worse'] as const) : (['better', 'same', 'worse'] as const);
      for (const t of trends) {
        const v = p.checkupLines?.[t];
        expect(v?.length, `${p.id} ${t}`).toBeGreaterThanOrEqual(2);
        for (const lines of v!) expect(lines.length).toBeGreaterThan(0);
      }
    }
  });

  it('同じ患者でも、来る日によって言い方が変わる', () => {
    for (const p of PATIENTS) {
      const seen = new Set<string>();
      for (let d = 1; d <= 30; d++) seen.add(checkupLines(p, 'worse', d)[0].text);
      expect(seen.size, p.id).toBeGreaterThan(1);
    }
  });

  it('ほかの患者と同じせりふを言わない', () => {
    const owner = new Map<string, string>();
    for (const p of PATIENTS) {
      for (const vs of Object.values(p.checkupLines ?? {})) {
        for (const lines of vs) {
          const key = lines[0].text;
          expect(owner.get(key) ?? p.id, key).toBe(p.id);
          owner.set(key, p.id);
        }
      }
    }
  });
  it('「変わらない」は理由で合う方針が変わる：負担なら続ける、習慣ならアドバイスを見直す', () => {
    expect(bestPolicy('same', 'load')).toBe('continue');
    expect(bestPolicy('same', 'habit')).toBe('revise');
    expect(bestPolicy('better')).toBe('space');
    expect(bestPolicy('worse')).toBe('refer');
    // 理由を取り違えると、通院をやめるほどではないが満足度は下がる
    expect(evaluateCheckup('same', 'continue', 'habit').satisfaction).toBeLessThan(evaluateCheckup('same', 'revise', 'habit').satisfaction);
  });

  it('全員が、確かめる質問への答えを持っている', () => {
    for (const p of PATIENTS) {
      expect(p.checkupAnswers, p.id).toBeDefined();
      expect(p.checkupLines?.same?.length, p.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('確かめる質問で、本当の経過と理由が分かる', () => {
    const p = PATIENTS.find((x) => x.id === 'kato-ren')!;
    expect(checkAnswer(p, 'adherence', 'same', 'habit', 3)).toEqual(p.checkupAnswers!.notKept);
    expect(checkAnswer(p, 'adherence', 'same', 'load', 3)).toEqual(p.checkupAnswers!.kept);
    expect(checkAnswer(p, 'life', 'same', 'load', 3)).toEqual(p.checkupAnswers!.load);
    // 悪くなっている日は、夜やじっとしているときの様子を聞くと打ち明ける
    const signs = checkAnswer(p, 'signs', 'worse', undefined, 3).map((u) => u.text).join('');
    expect(p.checkupLines!.worse!.some((v) => signs.includes(v[0].text))).toBe(true);
    expect(checkAnswer(p, 'signs', 'same', 'load', 3)[0].text).toContain('ない');
  });

  it('遠慮がちな患者だけが、ときどき本音を隠す（よくなった日は隠さない）', () => {
    const shy = PATIENTS.filter(canMask);
    expect(shy.length).toBeGreaterThanOrEqual(5);
    for (const p of PATIENTS) {
      const days = Array.from({ length: 30 }, (_, d) => checkupHidden(p, 'worse', d + 1).masked);
      if (canMask(p)) expect(days.some(Boolean)).toBe(true);
      else expect(days.some(Boolean)).toBe(false);
      expect(checkupHidden(p, 'better', 5).masked).toBeUndefined();
    }
    const p = shy[0];
    expect(checkupLines(p, 'worse', 3, true)).not.toEqual(checkupLines(p, 'worse', 3, false));
  });
});
