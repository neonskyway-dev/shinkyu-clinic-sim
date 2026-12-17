import { describe, expect, it } from 'vitest';
import { PATIENTS } from '../data/patients';
import { checkupLines } from './checkup';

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
});
