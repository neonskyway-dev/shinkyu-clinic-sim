import { describe, expect, it } from 'vitest';
import { LAYOUT, VIEW, dirOf, findPath, isWalkable, nearestWalkable, screenToWorld, stepToward, waitingSpot, worldToScreen } from './world';

describe('院内の座標', () => {
  it('画面⇔世界の変換が往復で戻る', () => {
    const w = { x: 4.2, y: 3.1 };
    const s = worldToScreen(w.x, w.y);
    const back = screenToWorld(s.x, s.y);
    expect(back.x).toBeCloseTo(w.x, 5);
    expect(back.y).toBeCloseTo(w.y, 5);
  });

  it('奥にあるほど画面の上に描かれる', () => {
    expect(worldToScreen(5, 6).y).toBeLessThan(worldToScreen(5, 2).y);
  });
});

describe('歩ける場所と経路', () => {
  it('家具の上は歩けない', () => {
    const desk = LAYOUT.props.find((p) => p.id === 'desk')!;
    expect(isWalkable({ x: desk.x + desk.w / 2, y: desk.y + desk.d / 2 })).toBe(false);
  });

  it('入口・院長の初期位置・患者の待機位置はすべて歩ける', () => {
    expect(isWalkable(LAYOUT.spots.door)).toBe(true);
    expect(isWalkable(LAYOUT.spots.doctorStart)).toBe(true);
    LAYOUT.spots.waiting.filter((s) => !s.sit).forEach((s) => expect(isWalkable(s)).toBe(true));
  });

  it('入口から全ての待機位置、および待機位置どうしへ経路がある', () => {
    for (const s of LAYOUT.spots.waiting) {
      expect(findPath(LAYOUT.spots.door, s).length).toBeGreaterThan(0);
      expect(findPath(LAYOUT.spots.doctorStart, s).length).toBeGreaterThan(0);
    }
  });

  it('経路のどの点も歩ける場所にあり、最後は目的地', () => {
    const goal = { x: LAYOUT.spots.waiting[3].x, y: LAYOUT.spots.waiting[3].y };
    const path = findPath(LAYOUT.spots.doctorStart, goal);
    path.forEach((p) => expect(isWalkable(p)).toBe(true));
    expect(path[path.length - 1]).toEqual(goal);
  });

  it('家具の中を指すと、近くの歩ける場所に直る', () => {
    const bed = LAYOUT.props.find((p) => p.id === 'bed')!;
    const p = nearestWalkable({ x: bed.x + 1, y: bed.y + 0.5 });
    expect(p).not.toBeNull();
    expect(isWalkable(p!)).toBe(true);
  });

  it('待機位置は人数分以上ある（1日の最大来院数）', () => {
    expect(LAYOUT.spots.waiting.length).toBeGreaterThanOrEqual(7);
    expect(waitingSpot(7)).toEqual(LAYOUT.spots.waiting[7 % LAYOUT.spots.waiting.length]);
  });
});

describe('院内のつくり', () => {
  it('丸いすは素通りできない', () => {
    const stool = LAYOUT.props.find((p) => p.id === 'chair')!;
    expect(isWalkable({ x: stool.x + stool.w / 2, y: stool.y + stool.d / 2 })).toBe(false);
  });

  it('立っている人のまわりは通れず、よけて歩く', () => {
    const person = { x: 3.4, y: 1.0 };
    expect(isWalkable({ x: 3.5, y: 1.1 }, [person])).toBe(false);
    const path = findPath({ x: 2.0, y: 0.4 }, { x: 5.0, y: 1.0 }, [person]);
    expect(path.length).toBeGreaterThan(0);
    path.forEach((p) => expect(isWalkable(p, [person])).toBe(true));
  });

  it('受付の前（会計の場所）と出口に行ける', () => {
    expect(isWalkable(LAYOUT.spots.counter)).toBe(true);
    for (const w of LAYOUT.spots.waiting) expect(findPath(w, LAYOUT.spots.counter).length).toBeGreaterThan(0);
    expect(findPath(LAYOUT.spots.counter, LAYOUT.spots.door).length).toBeGreaterThan(0);
  });

  it('家具の画像の位置が、置いてある家具すべてにある', () => {
    for (const p of LAYOUT.props.filter((q) => q.kind !== 'rug')) expect(VIEW.props[p.id], p.id).toBeTruthy();
  });
});

describe('移動の補助', () => {
  it('stepToward は距離分だけ進み、届けば到着', () => {
    expect(stepToward({ x: 0, y: 0 }, { x: 10, y: 0 }, 1)).toEqual({ pos: { x: 1, y: 0 }, arrived: false });
    expect(stepToward({ x: 0, y: 0 }, { x: 0.5, y: 0 }, 1).arrived).toBe(true);
  });

  it('向き：横に動けば左右、縦なら手前/奥', () => {
    expect(dirOf(1, 0.2)).toBe('right');
    expect(dirOf(-1, 0)).toBe('left');
    expect(dirOf(0, 1)).toBe('up');
    expect(dirOf(0, -1)).toBe('down');
    expect(dirOf(0, 0, 'left')).toBe('left');
  });
});
