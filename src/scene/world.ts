/**
 * 院内の「世界」の計算（描画・Reactに依存しない純粋な関数）。
 * 座標はメートル。x=右、y=奥。レイアウトは src/data/layouts/ を唯一の元データにする。
 */
import { DEFAULT_ROOM, getRoom, type Layout, type Prop, type RoomDef, type RoomView, type Vec, type WaitSpot } from '../data/layouts';

export type { Prop, Vec, WaitSpot };

/** いま使っている院内（setRoom で切り替える）。 */
export let ROOM: RoomDef = getRoom(DEFAULT_ROOM);
export let LAYOUT: Layout = ROOM.layout;
export let VIEW: RoomView = ROOM.view;
/** いま置かれている家具（導入していない設備の家具は含まない） */
export let PROPS: Prop[] = [];

export const CELL = 0.2; // 経路探索の格子（メートル）
const BODY = 0.28; // 家具からあける距離
const MARGIN = 0.35; // 壁からあける距離
export const MIN_Y = -1.0; // 入口の外（手前）まで歩ける
/** 人のまわりの、ほかの人が入れない半径 */
export const PERSON_RADIUS = 0.42;

let MAX_Y = 0;
let COLS = 0;
let ROWS = 0;
let BLOCKED: boolean[] = [];

export function worldToScreen(x: number, y: number, z = 0): Vec {
  return { x: VIEW.originX + x * LAYOUT.pxPerUnit, y: VIEW.originY - y * VIEW.pxPerY - z * VIEW.pxPerZ };
}

/** 画面（背景画像）上の点を、床の上の位置に戻す。 */
export function screenToWorld(px: number, py: number): Vec {
  return { x: (px - VIEW.originX) / LAYOUT.pxPerUnit, y: (VIEW.originY - py) / VIEW.pxPerY };
}

const cellX = (cx: number) => cx * CELL + CELL / 2;
const cellY = (cy: number) => MIN_Y + cy * CELL + CELL / 2;

function toCell(p: Vec): { cx: number; cy: number } {
  return {
    cx: Math.min(COLS - 1, Math.max(0, Math.floor(p.x / CELL))),
    cy: Math.min(ROWS - 1, Math.max(0, Math.floor((p.y - MIN_Y) / CELL))),
  };
}

function buildBlocked(): boolean[] {
  const blocked = new Array<boolean>(COLS * ROWS).fill(false);
  const solids = PROPS.filter((p) => p.solid !== false);
  for (let cy = 0; cy < ROWS; cy++) {
    for (let cx = 0; cx < COLS; cx++) {
      const x = cellX(cx);
      const y = cellY(cy);
      let b = x < MARGIN || x > LAYOUT.room.w - MARGIN || y > MAX_Y;
      for (const p of solids) {
        // 小さい家具（丸いすなど）は、あける距離も小さく
        const body = Math.min(p.w, p.d) < 0.5 ? 0.16 : BODY;
        if (x > p.x - body && x < p.x + p.w + body && y > p.y - body && y < p.y + p.d + body) b = true;
      }
      blocked[cy * COLS + cx] = b;
    }
  }
  return blocked;
}

/** 院内を切り替える。owned＝導入済みの設備（その設備の家具が置かれる）。 */
export function setRoom(roomId: string = DEFAULT_ROOM, owned: readonly string[] = []): void {
  ROOM = getRoom(roomId);
  LAYOUT = ROOM.layout;
  VIEW = ROOM.view;
  PROPS = LAYOUT.props.filter((p) => !p.requires || owned.includes(p.requires));
  MAX_Y = LAYOUT.room.d - 0.5;
  COLS = Math.ceil(LAYOUT.room.w / CELL);
  ROWS = Math.ceil((MAX_Y - MIN_Y) / CELL) + 1;
  BLOCKED = buildBlocked();
}
setRoom();

/** 立っている人たち（obstacles）のまわりも通れない、として調べるための表を作る。 */
function withObstacles(obstacles: readonly Vec[]): boolean[] {
  if (!obstacles.length) return BLOCKED;
  const b = BLOCKED.slice();
  const r = Math.ceil(PERSON_RADIUS / CELL);
  for (const o of obstacles) {
    const c = toCell(o);
    for (let cy = c.cy - r; cy <= c.cy + r; cy++) {
      for (let cx = c.cx - r; cx <= c.cx + r; cx++) {
        if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) continue;
        if (Math.hypot(cellX(cx) - o.x, cellY(cy) - o.y) < PERSON_RADIUS) b[cy * COLS + cx] = true;
      }
    }
  }
  return b;
}



export function isWalkable(p: Vec, obstacles: readonly Vec[] = []): boolean {
  const { cx, cy } = toCell(p);
  if (BLOCKED[cy * COLS + cx]) return false;
  return !obstacles.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < PERSON_RADIUS);
}

/** 歩けない場所を指したとき、いちばん近い歩ける場所に直す。 */
export function nearestWalkable(p: Vec, obstacles: readonly Vec[] = []): Vec | null {
  const BLOCKED = withObstacles(obstacles);
  const start = toCell(p);
  let best: { d: number; cx: number; cy: number } | null = null;
  for (let r = 0; r < 12 && !best; r++) {
    for (let cy = start.cy - r; cy <= start.cy + r; cy++) {
      for (let cx = start.cx - r; cx <= start.cx + r; cx++) {
        if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS || BLOCKED[cy * COLS + cx]) continue;
        const d = Math.hypot(cellX(cx) - p.x, cellY(cy) - p.y);
        if (!best || d < best.d) best = { d, cx, cy };
      }
    }
  }
  return best ? { x: cellX(best.cx), y: cellY(best.cy) } : null;
}

/** A*（8方向）で経路を求める。歩けない目的地は近くの歩ける場所に直す。到達できなければ空。 */
export function findPath(from: Vec, to: Vec, obstacles: readonly Vec[] = []): Vec[] {
  const BLOCKED = withObstacles(obstacles);
  const goalPoint = isWalkable(to, obstacles) ? to : nearestWalkable(to, obstacles);
  const startPoint = isWalkable(from, obstacles) ? from : nearestWalkable(from, obstacles);
  if (!goalPoint || !startPoint) return [];
  const s = toCell(startPoint);
  const g = toCell(goalPoint);
  const idx = (cx: number, cy: number) => cy * COLS + cx;
  const gScore = new Map<number, number>([[idx(s.cx, s.cy), 0]]);
  const came = new Map<number, number>();
  const open: { i: number; f: number }[] = [{ i: idx(s.cx, s.cy), f: 0 }];
  const closed = new Set<number>();
  const h = (cx: number, cy: number) => Math.hypot(cx - g.cx, cy - g.cy);

  while (open.length) {
    let bi = 0;
    for (let k = 1; k < open.length; k++) if (open[k].f < open[bi].f) bi = k;
    const cur = open.splice(bi, 1)[0].i;
    if (closed.has(cur)) continue;
    closed.add(cur);
    const cx = cur % COLS;
    const cy = Math.floor(cur / COLS);
    if (cx === g.cx && cy === g.cy) {
      const cells: number[] = [cur];
      let c = cur;
      while (came.has(c)) {
        c = came.get(c)!;
        cells.push(c);
      }
      cells.reverse();
      const pts = cells.map((i) => ({ x: cellX(i % COLS), y: cellY(Math.floor(i / COLS)) }));
      pts[pts.length - 1] = goalPoint;
      return simplify(pts.slice(1), obstacles);
    }
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || BLOCKED[idx(nx, ny)]) continue;
        // 角をかすめて斜めに抜けない
        if (dx && dy && (BLOCKED[idx(cx + dx, cy)] || BLOCKED[idx(cx, cy + dy)])) continue;
        const ni = idx(nx, ny);
        if (closed.has(ni)) continue;
        const ng = gScore.get(cur)! + (dx && dy ? Math.SQRT2 : 1);
        if (ng < (gScore.get(ni) ?? Infinity)) {
          gScore.set(ni, ng);
          came.set(ni, cur);
          open.push({ i: ni, f: ng + h(nx, ny) });
        }
      }
    }
  }
  return [];
}

/** 一直線に進める区間をまとめて、経路の点を減らす。 */
function simplify(pts: Vec[], obstacles: readonly Vec[]): Vec[] {
  if (pts.length <= 2) return pts;
  const out: Vec[] = [];
  let anchor: Vec | null = null;
  for (let i = 0; i < pts.length; i++) {
    if (!anchor) anchor = pts[i];
    const next = pts[i + 1];
    if (!next) {
      out.push(pts[i]);
      break;
    }
    if (!clearLine(anchor, next, obstacles)) {
      out.push(pts[i]);
      anchor = pts[i];
    }
  }
  return out;
}

function clearLine(a: Vec, b: Vec, obstacles: readonly Vec[]): boolean {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (CELL / 2));
  for (let i = 0; i <= n; i++) {
    const t = n === 0 ? 0 : i / n;
    if (!isWalkable({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, obstacles)) return false;
  }
  return true;
}

/** 目的地へ向かう1フレーム分の移動。到着したら arrived=true。 */
export function stepToward(pos: Vec, target: Vec, dist: number): { pos: Vec; arrived: boolean } {
  const dx = target.x - pos.x;
  const dy = target.y - pos.y;
  const len = Math.hypot(dx, dy);
  if (len <= dist) return { pos: { ...target }, arrived: true };
  return { pos: { x: pos.x + (dx / len) * dist, y: pos.y + (dy / len) * dist }, arrived: false };
}

export type Dir = 'down' | 'left' | 'right' | 'up';

export function dirOf(dx: number, dy: number, fallback: Dir = 'down'): Dir {
  if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) return fallback;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'up' : 'down';
}

/** 患者の待機位置（その日の何番目の患者か）。入口の外には置かない。 */
export function waitingSpot(index: number): WaitSpot {
  const spots = LAYOUT.spots.waiting;
  return spots[index % spots.length];
}
