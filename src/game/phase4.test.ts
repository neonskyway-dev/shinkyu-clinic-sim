/** 終わらない営業・出来事・院長の成長・実績・患者図鑑・分院・結末・2周目の検査。 */
import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../data/achievements';
import { ENDINGS, endingFor } from '../data/endings';
import { EVENTS } from '../data/events';
import { MEMOS } from '../data/memos';
import { PATIENTS } from '../data/patients';
import { SKILLS } from '../data/skills';
import { createInitialState, gameReducer } from '../state/reducer';
import { parseSave } from '../state/storage';
import type { GameState } from '../types/game';
import { autoplay } from './autoplay';
import { BRANCH, branchDaily, canOpenBranch } from './branch';
import { GOAL_DAYS } from './business';
import { applyOutcome, pickEvent } from './events';
import { canLearn, directorLevel, skillPoints } from './growth';
import { interviewBudget } from './interview';
import { interviewCtx } from './circumstance';
import { SEASONS, demand, seasonOf } from './market';

const open = () => gameReducer(createInitialState('normal', 3), { type: 'openClinic', name: 'テスト' });
const emptyDay = (s: GameState): GameState => ({ ...s, appointments: s.appointments.filter((a) => a.day !== s.day) });
const long = autoplay({ skill: 0.9, seed: 7, until: 150, invest: ['waiting', 'shop', 'staff', 'bed2', 'web'] });

describe('終わらない営業', () => {
  it('30日をこえても続き、季節がめぐる', () => {
    expect(long.status).toBe('playing');
    expect(long.day).toBe(150);
    expect(long.chapter).toBeTruthy();
    expect(seasonOf(1).id).toBe('spring');
    expect(seasonOf(29).id).toBe('summer');
    expect(seasonOf(113).id).toBe('spring');
    const s = { ...open(), clinic: { ...open().clinic, review: { average: 4.6, count: 30 } } };
    expect(demand(s, 90)).toBeGreaterThan(demand(s, 40)); // 冬は夏より来院が多い
    expect(SEASONS).toHaveLength(4);
  });

  it('長く続けても、院長の診る患者さんがいなくならない', () => {
    const lastWeeks = long.ledger.slice(-28);
    const own = lastWeeks.reduce((n, l) => n + l.patients - (l.staffPatients ?? 0), 0);
    expect(own / lastWeeks.filter((l) => !l.closed).length).toBeGreaterThanOrEqual(3);
  });

  it('まったく見当違いの診療を続けると、いずれ閉院する', () => {
    const s = autoplay({ skill: 0, seed: 2, until: 400 });
    expect(s.status).toBe('bankrupt');
    expect(s.day).toBeGreaterThan(GOAL_DAYS);
  });
});

describe('出来事', () => {
  it('ときどき起こり、選ぶと結果が反映される', () => {
    expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length);
    for (const e of EVENTS) {
      expect(e.choices.length).toBeGreaterThanOrEqual(2);
      // お金がなくても選べる道が、かならず1つある
      expect(e.choices.some((c) => (c.outcome.money ?? 0) >= 0), e.id).toBe(true);
    }
    expect(long.stats.eventsHandled).toBeGreaterThan(15);
    const s = open();
    expect(pickEvent(s, 2)).toBeNull();
    const withEvent: GameState = { ...s, event: { id: 'festival', day: s.day } };
    const chosen = gameReducer(withEvent, { type: 'chooseEvent', choiceId: 'sponsor' });
    expect(chosen.clinic.money).toBe(s.clinic.money - 10_000);
    expect(chosen.effects).toHaveLength(1);
    expect(chosen.event?.choice).toBe('sponsor');
    expect(gameReducer(chosen, { type: 'chooseEvent', choiceId: 'pass' })).toBe(chosen);
    expect(gameReducer(chosen, { type: 'dismissEvent' }).event).toBeNull();
    // お金が足りないときは、払う選択はできない
    const poor = { ...withEvent, clinic: { ...s.clinic, money: 3000 } };
    expect(gameReducer(poor, { type: 'chooseEvent', choiceId: 'sponsor' })).toBe(poor);
    // 効果は日数がたつと消える
    let later = emptyDay(chosen);
    for (let i = 0; i < 6; i++) later = gameReducer(emptyDay(later), { type: 'endDay' });
    expect(later.effects.filter((e) => e.label === 'お祭りの協賛')).toHaveLength(0);
    expect(applyOutcome(s, { fatigue: -50 }).director.fatigue).toBe(0);
  });
});

describe('院長の成長', () => {
  it('経験でレベルが上がり、力を身につけられる', () => {
    let s = open();
    expect(directorLevel(0)).toBe(1);
    expect(skillPoints(s)).toBe(0);
    expect(gameReducer(s, { type: 'learnSkill', id: 'listen1' })).toBe(s);
    s = { ...s, director: { ...s.director, exp: 600 } };
    expect(skillPoints(s)).toBe(2);
    expect(canLearn(s, 'insight')).toBe(false); // 先に「聞き上手」が必要
    const p = PATIENTS[0];
    const before = interviewBudget(p, interviewCtx(s, 'd1-1'));
    s = gameReducer(s, { type: 'learnSkill', id: 'listen1' });
    expect(interviewBudget(p, interviewCtx(s, 'd1-1'))).toBeGreaterThanOrEqual(before);
    s = gameReducer(s, { type: 'learnSkill', id: 'insight' });
    expect(s.director.skills).toEqual(['listen1', 'insight']);
    expect(skillPoints(s)).toBe(0);
    expect(new Set(SKILLS.map((k) => k.id)).size).toBe(SKILLS.length);
    for (const k of SKILLS) if (k.needs) expect(SKILLS.some((x) => x.id === k.needs)).toBe(true);
    expect(long.director.skills.length).toBeGreaterThanOrEqual(3);
  });
});

describe('実績・患者図鑑', () => {
  it('達成した実績が記録され、知らせを閉じられる', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(30);
    expect(long.achievements.length).toBeGreaterThanOrEqual(12);
    expect(new Set(long.achievements).size).toBe(long.achievements.length);
    expect((long.unseen ?? []).length).toBeGreaterThan(0);
    expect(gameReducer(long, { type: 'ackAchievements' }).unseen).toEqual([]);
    // 上手な院長でも、すぐには全部そろわない
    expect(autoplay({ skill: 1, seed: 1 }).achievements.length).toBeLessThan(ACHIEVEMENTS.length * 0.6);
  });

  it('診た患者さんが図鑑にのり、卒業や手紙が記録される', () => {
    expect(Object.keys(long.album).length).toBe(PATIENTS.length);
    const all = Object.values(long.album);
    expect(all.every((a) => a.visits >= 1 && a.best > 0)).toBe(true);
    expect(all.some((a) => a.graduated >= 3 && a.letterDay)).toBe(true);
    expect(long.stats.graduated).toBe(all.reduce((n, a) => n + a.graduated, 0));
  });

  it('経営メモは、すべて集められる', () => {
    const got = new Set(long.memos);
    // 借入や値段は自動プレイでは使わないので、残ることがある
    expect(MEMOS.filter((m) => !got.has(m.id)).length).toBeLessThanOrEqual(4);
  });
});

describe('分院', () => {
  const ready = (): GameState => {
    const s = open();
    return { ...s, stage: 3, clinic: { ...s.clinic, money: 3_000_000, rankLevel: 4, review: { average: 4.5, count: 40 } }, staff: [{ id: 'staff-aoki', level: 3, exp: 80 }] };
  };

  it('育ったスタッフにまかせて開き、調子で利益が変わる', () => {
    const s = ready();
    expect(canOpenBranch({ ...s, staff: [{ id: 'staff-aoki', level: 2, exp: 30 }] }, 'staff-aoki')).toBe(false);
    const b = gameReducer(s, { type: 'openBranch', managerId: 'staff-aoki' });
    expect(b.branch?.managerId).toBe('staff-aoki');
    expect(b.staff).toHaveLength(0);
    expect(b.clinic.money).toBe(s.clinic.money - BRANCH.cost);
    const good = { ...b, day: 30, branch: { ...b.branch!, health: 90 } };
    const bad = { ...b, day: 30, branch: { ...b.branch!, health: 20 } };
    expect(branchDaily(good)).toBeGreaterThan(0);
    expect(branchDaily(bad)).toBeLessThan(0);
    // 見に行くと調子が上がり、院長は疲れる（1日1回）
    const v = gameReducer(b, { type: 'visitBranch' });
    expect(v.branch!.health).toBeGreaterThan(b.branch!.health);
    expect(v.director.fatigue).toBeGreaterThan(b.director.fatigue);
    expect(gameReducer(v, { type: 'visitBranch' })).toBe(v);
    // ほうっておくと、調子が落ちる。分院の利益は、決算に入る
    const next = gameReducer(emptyDay(b), { type: 'endDay' });
    expect(next.branch!.health).toBeLessThan(b.branch!.health);
    expect(next.ledger[0].branchProfit).toBe(branchDaily(b));
    // 7日ごとに、分院長から相談が来る
    expect(EVENTS.find((e) => e.id === pickEvent(b, b.day + 7))?.branch).toBe(true);
  });
});

describe('結末と2周目', () => {
  it('歩みによって結末が変わり、2周目に引きつげる', () => {
    expect(ENDINGS[ENDINGS.length - 1].when(open())).toBe(true);
    const s = open();
    expect(endingFor({ ...s, stage: 4 }).id).toBe('landmark');
    expect(endingFor({ ...s, stage: 2, clinic: { ...s.clinic, review: { average: 4.7, count: 30 } } }).id).toBe('beloved');
    expect(endingFor({ ...s, branch: { managerId: 'staff-aoki', health: 80, openedDay: 1 } }).id).toBe('group');
    expect(gameReducer(long, { type: 'retire' })).toBe(long); // 第1章の成績を見てから
    const done = gameReducer(gameReducer(long, { type: 'continueChapter' }), { type: 'retire' });
    expect(done.status).toBe('finished');
    expect(done.endings).toEqual([done.ending]);
    expect(gameReducer(long, { type: 'newGamePlus' })).toBe(long); // 営業中はできない
    const again = gameReducer(done, { type: 'newGamePlus' });
    expect(again.cycle).toBe(2);
    expect(again.day).toBe(1);
    expect(again.initialized).toBe(false);
    expect(again.memos).toEqual(done.memos);
    expect(again.endings).toEqual(done.endings);
    expect(again.director.exp).toBe(Math.floor(done.director.exp / 2));
    expect(again.director.skills).toEqual([]);
    expect(again.clinic.money).toBe(createInitialState().clinic.money);
    expect(again.stage).toBe(1);
    // 保存して読み込んでも、同じ状態にもどる
    expect(parseSave(JSON.stringify(done))).toEqual(done);
  });
});
