import { describe, expect, it } from 'vitest';
import { CARE_EVENTS } from '../data/careEvents';
import { PATIENTS } from '../data/patients';
import { CARE_EVENT_COUNT, RETURN_CARE_EVENT_COUNT, careEventsFor, careKey, careModifier, isReferralPlan, parseCare } from './care';

describe('施術中の出来事', () => {
  it('出来事ごとに、良い対応（加点）と悪い対応（減点）が1つ以上ある', () => {
    for (const e of CARE_EVENTS) {
      expect(new Set(e.options.map((o) => o.id)).size, e.id).toBe(e.options.length);
      expect(e.options.some((o) => o.points > 0), e.id).toBe(true);
      expect(e.options.some((o) => o.points < 0), e.id).toBe(true);
    }
    expect(new Set(CARE_EVENTS.map((e) => e.id)).size).toBe(CARE_EVENTS.length);
  });

  it.each(PATIENTS.map((p) => [p.id, p] as const))('%s：施術中に起こる出来事が決まっている', (_id, p) => {
    const events = careEventsFor(p, 'd1-1');
    expect(events).toHaveLength(CARE_EVENT_COUNT);
    expect(new Set(events.map((e) => e.id)).size).toBe(CARE_EVENT_COUNT);
    for (const id of p.careEvents ?? []) expect(CARE_EVENTS.some((e) => e.id === id), id).toBe(true);
  });

  it('患者データに指定がなければ、予約ごとに決まった組み合わせになる', () => {
    const p = { ...PATIENTS[0], careEvents: undefined };
    expect(careEventsFor(p, 'd3-2').map((e) => e.id)).toEqual(careEventsFor(p, 'd3-2').map((e) => e.id));
    expect(careEventsFor(p, 'd3-2')).toHaveLength(CARE_EVENT_COUNT);
  });

  it('保存した選択を読み戻し、不正な値は受け付けない', () => {
    const p = PATIENTS[0];
    const [a, b] = careEventsFor(p, 'd1-1');
    const ok = [careKey(a.id, a.options[0].id), careKey(b.id, b.options[1].id)];
    const parsed = parseCare(p, 'd1-1', ok)!;
    expect(parsed.map((c) => c.option.id)).toEqual([a.options[0].id, b.options[1].id]);
    expect(careModifier(parsed)).toBe(a.options[0].points + b.options[1].points);
    expect(parseCare(p, 'd1-1', [ok[1], ok[0]])).toBeNull(); // 順番違い
    expect(parseCare(p, 'd1-1', [ok[0]])).toBeNull(); // 足りない
    expect(parseCare(p, 'd1-1', [ok[0], careKey(b.id, 'nope')])).toBeNull();
  });

  it('受診を勧める方針では、施術中の場面はない', () => {
    expect(isReferralPlan('p_refer')).toBe(true);
    expect(isReferralPlan('p_balance')).toBe(false);
  });

  it('再診は出来事が1つで、予約ごとに違う出来事が起こりうる', () => {
    const p = PATIENTS[0];
    const ids = new Set<string>();
    for (let d = 2; d <= 20; d++) {
      const ev = careEventsFor(p, `d${d}-1`, 'return');
      expect(ev).toHaveLength(RETURN_CARE_EVENT_COUNT);
      ids.add(ev[0].id);
    }
    expect(ids.size).toBeGreaterThan(3);
    const [e] = careEventsFor(p, 'd5-2', 'return');
    expect(parseCare(p, 'd5-2', [careKey(e.id, e.options[0].id)], 'return')).not.toBeNull();
    expect(parseCare(p, 'd5-2', [careKey(e.id, e.options[0].id)], 'new')).toBeNull();
  });
  it('選択肢の並びは予約ごとに混ざり、最良の対応がいつも先頭にはならない', () => {
    let bestFirst = 0;
    let total = 0;
    for (const p of PATIENTS) {
      for (let d = 1; d <= 10; d++) {
        for (const e of careEventsFor(p, `d${d}-${p.id}`)) {
          const best = Math.max(...e.options.map((o) => o.points));
          if (e.options[0].points === best) bestFirst++;
          total++;
        }
      }
    }
    expect(bestFirst / total).toBeLessThan(0.6);
    // 同じ予約なら、読み直しても同じ並び
    const p = PATIENTS[0];
    expect(careEventsFor(p, 'd1-1')[0].options.map((o) => o.id)).toEqual(careEventsFor(p, 'd1-1')[0].options.map((o) => o.id));
  });
});
