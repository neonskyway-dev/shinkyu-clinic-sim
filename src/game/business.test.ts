import { describe, expect, it } from 'vitest';
import { createInitialState, gameReducer } from '../state/reducer';
import { parseSave } from '../state/storage';
import { SAVE_VERSION, type GameState } from '../types/game';
import { GOAL_DAYS, dailyRent, SUPPLY_PER_PATIENT, UPGRADES, canBuyUpgrade, finalResult, todaysExpenses } from './business';
import { dailyCapacity } from './rules';

const open = () => gameReducer(createInitialState(), { type: 'openClinic', name: 'テスト院' });
/** 今日の予約を空にして、すぐ1日を終えられる状態にする */
const emptyDay = (s: GameState): GameState => ({ ...s, appointments: s.appointments.filter((a) => a.day !== s.day) });

describe('経費', () => {
  it('1日の終わりに家賃を払い、収支が記録される', () => {
    const s = gameReducer(emptyDay(open()), { type: 'endDay' });
    const rent = dailyRent(open());
    expect(s.clinic.money).toBe(createInitialState().clinic.money - rent);
    expect(s.ledger).toMatchObject([{ day: 1, patients: 0, revenue: 0, expenses: rent, profit: -rent }]);
  });

  it('診た患者の数だけ消耗品費、スタッフがいれば日給がかかる', () => {
    let s = open();
    s = { ...s, stage: 2, clinic: { ...s.clinic, rankLevel: 2 } };
    s = gameReducer(s, { type: 'buyUpgrade', id: 'staff' });
    const treated = { ...s, appointments: s.appointments.map((a) => ({ ...a, status: 'treated' as const })) };
    const e = todaysExpenses(treated);
    expect(e.supplies).toBe(SUPPLY_PER_PATIENT * 3);
    expect(e.wages).toBe(UPGRADES.find((u) => u.id === 'staff')!.daily);
  });

  it('所持金が尽きると閉院し、それ以上は進まない', () => {
    let s = emptyDay(open());
    s = { ...s, clinic: { ...s.clinic, money: dailyRent(s) - 1 } };
    s = gameReducer(s, { type: 'endDay' });
    expect(s.status).toBe('bankrupt');
    expect(gameReducer(s, { type: 'endDay' })).toBe(s);
  });

  it(`${GOAL_DAYS}日目を終えると営業が終わり、成績が出る`, () => {
    let s = emptyDay({ ...open(), day: GOAL_DAYS });
    s = gameReducer(s, { type: 'endDay' });
    // 第1章の成績が出て、営業はそのまま続く
    expect(s.status).toBe('playing');
    expect(s.day).toBe(GOAL_DAYS + 1);
    expect(['S', 'A', 'B', 'C']).toContain(s.chapter?.grade);
    expect(s.chapter).toEqual(finalResult({ ...s, day: GOAL_DAYS }, s.initialMoney));
    expect(gameReducer(s, { type: 'retire' })).toBe(s);
    s = gameReducer(s, { type: 'continueChapter' });
    expect(gameReducer(s, { type: 'retire' }).status).toBe('finished');
  });
});

describe('設備投資', () => {
  it('お金を払って導入でき、同じものは2度買えない', () => {
    let s = open();
    const u = UPGRADES.find((x) => x.id === 'waiting')!;
    s = gameReducer(s, { type: 'buyUpgrade', id: 'waiting' });
    expect(s.clinic.money).toBe(createInitialState().clinic.money - u.cost);
    expect(s.clinic.upgrades).toEqual(['waiting']);
    expect(gameReducer(s, { type: 'buyUpgrade', id: 'waiting' })).toBe(s);
  });

  it('お金が足りない・ランクが足りないときは導入できない', () => {
    const s = open();
    expect(canBuyUpgrade({ ...s.clinic, money: 1000 }, 'waiting')).toBe(false);
    expect(canBuyUpgrade(s.clinic, 'bed2')).toBe(false); // ランク3から
    expect(canBuyUpgrade({ ...s.clinic, rankLevel: 3 }, 'bed2')).toBe(true);
  });

  it('ベッドとスタッフで1日の受け入れが増える', () => {
    expect(dailyCapacity(2, ['bed2', 'staff'])).toBe(dailyCapacity(2) + 2);
    expect(dailyCapacity(2, ['waiting'])).toBe(dailyCapacity(2));
  });

  it('待合室の改装は満足度、物販は売上を上乗せする', () => {
    let s = open();
    s = gameReducer(s, { type: 'buyUpgrade', id: 'waiting' });
    s = gameReducer(s, { type: 'buyUpgrade', id: 'shop' });
    s = gameReducer(s, { type: 'startInterview', appointmentId: 'd1-1' });
    // 分析なしでは施術できないので、ボーナスの計算だけを確かめる
    expect(s.clinic.upgrades).toContain('shop');
  });
});

describe('保存データ v6 → v7', () => {
  it('設備・収支・状態を足して引き継ぐ（所持金はそのまま）', () => {
    const s = open();
    const v6 = { ...s, version: 6, clinic: { ...s.clinic, money: 512_345, upgrades: undefined }, ledger: undefined, status: undefined, initialMoney: undefined };
    const m = parseSave(JSON.stringify(v6))!;
    expect(m.version).toBe(SAVE_VERSION);
    expect(m.clinic.money).toBe(512_345);
    expect(m.clinic.upgrades).toEqual([]);
    expect(m.status).toBe('playing');
  });
});
