/**
 * 難しさの検査。自動で遊ぶプレイヤー（autoplay.ts）に、腕前（skill）を変えて30日間遊ばせ、
 * 「上手に遊ぶほど成績がよく、下手に遊ぶと閉院する」ことを確かめる。
 * 数値を調整したら `npx vitest run src/game/balance.test.ts --silent=false` で一覧を見られる。
 */
import { describe, expect, it } from 'vitest';
import { autoplay } from './autoplay';
import { finalResult, type UpgradeId } from './business';
import { INITIAL_MONEY } from './rules';

const SEEDS = [1, 2, 3, 4, 5, 6];
const INVEST: UpgradeId[] = ['web', 'waiting', 'staff', 'shop', 'bed2'];

function run(skill: number, invest: UpgradeId[] = []) {
  return SEEDS.map((seed) => {
    const s = autoplay({ skill, seed, invest });
    const r = finalResult(s, INITIAL_MONEY);
    return { bankrupt: s.status === 'bankrupt', day: s.day, money: s.clinic.money, grade: s.status === 'bankrupt' ? '閉院' : r.grade, score: r.score };
  });
}
const avgMoney = (rs: ReturnType<typeof run>) => rs.reduce((a, r) => a + r.money, 0) / rs.length;
const share = (rs: ReturnType<typeof run>, grades: string[]) => rs.filter((r) => grades.includes(r.grade)).length / rs.length;

describe('難しさ（自動プレイで30日間）', () => {
  const bySkill = new Map([1, 0.8, 0.6, 0.4, 0.2, 0].map((k) => [k, run(k)]));

  it('腕前ごとの成績：すべて最良なら S、8割なら A、6割なら B、4割なら C、まったく見当違いなら閉院（またはお金がほぼ残らない）', () => {
    for (const [skill, rs] of bySkill) {
      console.log(`skill ${skill.toFixed(1)}  ¥${Math.round(avgMoney(rs) / 1000)}k  ${rs.map((r) => r.grade).join(' ')}  score ${rs.map((r) => r.score).join(',')}`);
    }
    expect(share(bySkill.get(1)!, ['S'])).toBe(1);
    expect(share(bySkill.get(0.8)!, ['S', 'A'])).toBeGreaterThanOrEqual(0.5);
    expect(share(bySkill.get(0.6)!, ['A', 'B'])).toBeGreaterThanOrEqual(0.5);
    expect(share(bySkill.get(0.4)!, ['C', '閉院'])).toBeGreaterThanOrEqual(0.5);
    expect(share(bySkill.get(0)!, ['閉院'])).toBeGreaterThanOrEqual(0.5);
    expect(Math.max(...bySkill.get(0)!.map((r) => r.money))).toBeLessThan(30_000);
  });

  it('上手に遊ぶほど、お金が残る（下手に遊んでも儲かる、ということがない）', () => {
    const skills = [...bySkill.keys()];
    for (let i = 1; i < skills.length; i++) {
      expect(avgMoney(bySkill.get(skills[i - 1])!)).toBeGreaterThan(avgMoney(bySkill.get(skills[i])!));
    }
  });

  it('上手な院長にとって、設備投資は損にならない', () => {
    expect(avgMoney(run(1, INVEST))).toBeGreaterThanOrEqual(avgMoney(bySkill.get(1)!));
  });
});
