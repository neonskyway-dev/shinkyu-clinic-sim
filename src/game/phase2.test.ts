/** 料金・集客・疲れ・週の決算・経営の数字・経営メモの検査。 */
import { describe, expect, it } from 'vitest';
import { MEMOS } from '../data/memos';
import { WEEKLY_GOALS } from '../data/weeklyGoals';
import { createInitialState, gameReducer } from '../state/reducer';
import { parseSave } from '../state/storage';
import { SAVE_VERSION, type GameState } from '../types/game';
import { autoplay } from './autoplay';
import { kpiOf } from './kpi';
import { FATIGUE, FLYER, directorCapacity, dropoutBelow, fatiguePenalty, nextFatigue, priced } from './market';
import { FEE_RETURN } from './rules';

const open = () => gameReducer(createInitialState('normal', 3), { type: 'openClinic', name: 'テスト' });
const emptyDay = (s: GameState): GameState => ({ ...s, appointments: s.appointments.filter((a) => a.day !== s.day) });

describe('料金', () => {
  it('控えめは安く・離れにくく、高めは高く・離れやすい', () => {
    const s = open();
    const low = gameReducer(s, { type: 'setPrice', price: 'low' });
    const high = gameReducer(s, { type: 'setPrice', price: 'high' });
    expect(priced(low, FEE_RETURN)).toBeLessThan(priced(s, FEE_RETURN));
    expect(priced(high, FEE_RETURN)).toBeGreaterThan(priced(s, FEE_RETURN));
    expect(dropoutBelow(low)).toBeLessThan(dropoutBelow(high));
  });
});

describe('集客', () => {
  it('チラシは代金がかかり、通院をやめた方が戻ってくる', () => {
    let s = open();
    s = { ...s, progress: { 'sato-misaki': { score: 20, status: 'dropped', since: 1 } } };
    const after = gameReducer(s, { type: 'buyFlyer' });
    expect(after.clinic.money).toBe(s.clinic.money - FLYER.cost);
    expect(after.progress['sato-misaki'].status).toBe('recovered');
    expect(gameReducer(after, { type: 'buyFlyer' })).toBe(after);
  });
});

describe('院長の疲れと休診日', () => {
  it('たくさん診ると疲れ、休診日で回復する', () => {
    const s = open();
    expect(nextFatigue(s, 7, false)).toBeGreaterThan(0);
    expect(nextFatigue(s, 3, false)).toBe(0);
    const tired = { ...s, director: { ...s.director, fatigue: 70 } };
    expect(fatiguePenalty(tired)).toBeGreaterThan(0);
    expect(nextFatigue(tired, 0, true)).toBe(70 - FATIGUE.dayOff);
  });

  it('明日を休診日にすると、予約が入らない', () => {
    let s = emptyDay(open());
    s = gameReducer(s, { type: 'setClosedTomorrow', closed: true });
    s = gameReducer(s, { type: 'endDay' });
    expect(s.day).toBe(2);
    expect(s.appointments.filter((a) => a.day === 2)).toHaveLength(0);
    expect(s.biz.closedOn).toBe(2);
    expect(s.biz.closedTomorrow).toBe(false);
    s = gameReducer(s, { type: 'endDay' });
    expect(s.ledger[1].closed).toBe(true);
    expect(s.appointments.filter((a) => a.day === 3).length).toBeGreaterThan(0);
  });

  it('営業時間をのばすと、受け入れが1つ増える', () => {
    const s = { ...open(), stage: 2 };
    expect(directorCapacity(gameReducer(s, { type: 'setHours', hours: 'long' }))).toBe(directorCapacity(s) + 1);
  });
});

describe('週の決算', () => {
  it('7日目の終わりに決算が出て、目標を選ぶと閉じる', () => {
    const s = autoplay({ skill: 1, seed: 2 });
    expect(s.week.log.length).toBeGreaterThanOrEqual(4);
    expect(s.week.log.some((w) => w.achieved)).toBe(true);
    for (const g of WEEKLY_GOALS) expect(g.reward).toBeGreaterThan(0);
  });
});

describe('経営の数字', () => {
  it('売上＝患者数×客単価、損益分岐点が出る', () => {
    const s = autoplay({ skill: 0.8, seed: 4 });
    const k = kpiOf(s.ledger.slice(-7));
    expect(Math.abs(k.perPatient * k.patients - k.revenue)).toBeLessThan(k.patients);
    expect(k.breakEven).toBeGreaterThan(0);
    expect(k.utilization).toBeGreaterThan(0);
    expect(k.utilization).toBeLessThanOrEqual(1);
  });
});

describe('経営メモ', () => {
  it('遊んでいるうちに増える。id は重ならない', () => {
    expect(new Set(MEMOS.map((m) => m.id)).size).toBe(MEMOS.length);
    const s = autoplay({ skill: 0.8, seed: 4 });
    expect(s.memos.length).toBeGreaterThanOrEqual(5);
    expect(new Set(s.memos).size).toBe(s.memos.length);
  });
});

describe('保存データ', () => {
  it('前の版（v8）を読み込める', () => {
    const { biz, stage, staff, director, memos, week, achievements, event, effects, branch, chapterDone, cycle, album, stats, ...old } = open();
    void [biz, stage, staff, director, memos, week, achievements, event, effects, branch, chapterDone, cycle, album, stats];
    const loaded = parseSave(JSON.stringify({ ...old, version: 8 }));
    expect(loaded?.version).toBe(SAVE_VERSION);
    expect(loaded?.stage).toBe(2);
    expect(loaded?.biz.price).toBe('std');
  });
});
