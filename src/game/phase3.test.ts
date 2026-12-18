/** 院の段階・施術スタッフ・借入・院内の間取りの検査。 */
import { describe, expect, it } from 'vitest';
import { ROOMS } from '../data/layouts';
import { STAGES, getStage } from '../data/stages';
import { THERAPISTS } from '../data/staff';
import { findPath, isWalkable, setRoom } from '../scene/world';
import { createInitialState, gameReducer } from '../state/reducer';
import type { GameState } from '../types/game';
import { dailyRent, netWorth, todaysExpenses, todaysLedger, UPGRADES } from './business';
import { LOANS, loanTotal, payoffAmount } from './loan';
import { demand, directorCapacity } from './market';
import { HIRE_COST, staffCapacity, staffDay, wageOf } from './staffing';

// 画像ファイルの一覧（あるかどうかを確かめる）
const ART = Object.keys(import.meta.glob('../../public/art/**/*.png'));
const existsSync = (path: string) => ART.some((k) => k.endsWith(path.replace('public/', '/public/')));

const open = () => gameReducer(createInitialState('normal', 3), { type: 'openClinic', name: 'テスト' });
const emptyDay = (s: GameState): GameState => ({ ...s, appointments: s.appointments.filter((a) => a.day !== s.day) });
const rich = (s: GameState, rank = 5): GameState => ({ ...s, clinic: { ...s.clinic, money: 5_000_000, rankLevel: rank, review: { average: 4.6, count: 30 } } });

describe('院の段階', () => {
  it('自宅の一室から始まり、条件を満たすと広い場所へ移れる', () => {
    let s = open();
    expect(s.stage).toBe(1);
    expect(directorCapacity(s)).toBeLessThanOrEqual(getStage(1).maxDirector);
    expect(gameReducer(s, { type: 'moveStage' })).toBe(s); // ランクが足りない
    s = rich(s);
    const before = s.clinic.money;
    const moved = gameReducer(s, { type: 'moveStage' });
    expect(moved.stage).toBe(2);
    expect(moved.clinic.money).toBe(before - getStage(2).moveCost);
    expect(dailyRent(moved)).toBeGreaterThan(dailyRent(s));
    // 移転に使ったお金は、院の値うちに残る
    expect(netWorth(moved)).toBeGreaterThan(moved.clinic.money);
    let top = moved;
    for (let i = 0; i < 5; i++) top = gameReducer(top, { type: 'moveStage' });
    expect(top.stage).toBe(STAGES.length);
  });

  it('どの段階にも、院内の絵と間取りがある', () => {
    for (const st of STAGES) {
      const room = ROOMS[st.room];
      expect(room, st.room).toBeTruthy();
      expect(existsSync(`public/art/rooms/${st.room}.png`)).toBe(true);
      const owned = [...UPGRADES.map((u) => u.id), 'staff:1', 'staff:2', 'staff:3'];
      for (const set of [[], owned]) {
        setRoom(st.room, set);
        const { spots, props, room: r } = room.layout;
        for (const p of props) {
          expect(p.x >= 0 && p.x + p.w <= r.w && p.y >= 0 && p.y + p.d <= r.d, `${st.room}/${p.id}`).toBe(true);
          if (p.kind !== 'rug') {
            expect(room.view.props[p.id], `${st.room}/${p.id} の画像`).toBeTruthy();
            expect(existsSync(`public/art/props/${st.room}/${p.id}.png`), `${st.room}/${p.id}.png`).toBe(true);
          }
        }
        // 院長は、どの待合の場所・受付・助手・スタッフのところへも歩いていける
        const stand = (v: { x: number; y: number; sit?: boolean }) => (v.sit ? { x: v.x, y: v.y - 0.75 } : v);
        const goals = [...spots.waiting.map(stand), spots.counter, spots.assistant!.talk, ...(spots.staff ?? []).map((v) => ({ x: v.x, y: v.y - 0.8 }))];
        expect(isWalkable(spots.doctorStart), `${st.room} 院長の位置`).toBe(true);
        for (const g of goals) expect(findPath(spots.doctorStart, g).length, `${st.room} → ${g.x},${g.y}`).toBeGreaterThan(0);
        expect(spots.waiting.length).toBeGreaterThanOrEqual(Math.min(7, st.maxDirector));
        expect((spots.staff ?? []).length).toBeGreaterThanOrEqual(st.maxTherapists);
      }
    }
    setRoom();
  });
});

describe('施術スタッフ', () => {
  it('雇える人数は建物で決まり、来たい人を診て売上をつくる', () => {
    let s = rich(open());
    expect(gameReducer(s, { type: 'hire', id: THERAPISTS[0].id })).toBe(s); // 自宅では雇えない
    s = gameReducer(s, { type: 'moveStage' });
    const hired = gameReducer(s, { type: 'hire', id: THERAPISTS[0].id });
    expect(hired.staff).toHaveLength(1);
    expect(hired.clinic.money).toBe(s.clinic.money - HIRE_COST);
    expect(gameReducer(hired, { type: 'hire', id: THERAPISTS[1].id })).toBe(hired); // テナントは1名まで
    const d = staffDay(hired);
    expect(d.patients).toBe(Math.min(staffCapacity(hired.staff[0]), demand(hired)));
    expect(d.revenue).toBeGreaterThan(0);
    expect(todaysExpenses(hired).wages).toBe(wageOf(hired.staff[0]));
    const ended = gameReducer(emptyDay(hired), { type: 'endDay' });
    expect(ended.ledger[0].staffPatients).toBe(d.patients);
    expect(ended.clinic.totalPatients).toBe(hired.clinic.totalPatients + d.patients);
    expect(ended.staff[0].exp).toBe(d.patients);
  });

  it('研修に出すと、その間は院におらず、戻ると成長している', () => {
    let s = gameReducer(rich(open()), { type: 'moveStage' });
    s = gameReducer(s, { type: 'hire', id: THERAPISTS[0].id });
    s = gameReducer(s, { type: 'train', id: THERAPISTS[0].id });
    expect(staffDay(s).patients).toBe(0);
    s = gameReducer(emptyDay(s), { type: 'endDay' });
    s = gameReducer(emptyDay(s), { type: 'endDay' });
    expect(s.staff[0].exp).toBeGreaterThanOrEqual(40);
    expect(s.staff[0].level).toBeGreaterThan(1);
    expect(staffDay(s).patients).toBeGreaterThan(0);
  });
});

describe('借入', () => {
  it('借りるとお金が増え、毎日の返済が固定費になり、返し終わると消える', () => {
    let s = open();
    const l = LOANS[0];
    expect(loanTotal(l)).toBeGreaterThan(l.principal);
    const before = s.clinic.money;
    s = gameReducer(s, { type: 'takeLoan', id: l.id });
    expect(s.clinic.money).toBe(before + l.principal);
    expect(gameReducer(s, { type: 'takeLoan', id: l.id })).toBe(s);
    expect(todaysLedger(emptyDay(s)).fixed).toBe(dailyRent(s) + l.daily);
    // 借りたお金は、院の値うちには入らない（返す分を引く）
    expect(netWorth(s)).toBeLessThan(before);
    const paid = gameReducer(s, { type: 'repayLoan' });
    expect(paid.biz.loan).toBeNull();
    expect(paid.clinic.money).toBe(s.clinic.money - payoffAmount(s));
    for (let i = 0; i < l.days; i++) s = gameReducer(emptyDay({ ...s, clinic: { ...s.clinic, money: 1_000_000 } }), { type: 'endDay' });
    expect(s.biz.loan).toBeNull();
  });
});
