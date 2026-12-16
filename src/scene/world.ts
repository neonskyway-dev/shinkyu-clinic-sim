/**
 * 院内の「世界」の計算（描画・Reactに依存しない純粋な関数）。
 * 座標はメートル。x=右、y=奥。レイアウトは src/data/clinicLayout.json を唯一の元データにする。
 */
import layoutJson from '../data/clinicLayout.json';
import viewJson from '../data/clinicView.json';

export interface Vec {
  x: number;
  y: number;
}

export interface Prop {
  id: string;
  kind: string;
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  solid?: boolean;
}

export const LAYOUT = layoutJson as unknown as {
  room: { w: number; d: number; wallH: number };
  pxPerUnit: number;
  props: Prop[];
  windows: { x: number; w: number }[];
  spots: { door: Vec; doctorStart: Vec; waiting: Vec[] };
};
export const VIEW = viewJson as { imgW: number; imgH: number; originX: number; originY: number; pxPerY: number; pxPerZ: number };

export const CELL = 0.2; // 経路探索の格子（メートル）
const BODY = 0.28; // 家具からあける距離
const MARGIN = 0.35; // 壁からあける距離
export const MIN_Y = -1.0; // 入口の外（手前）まで歩ける
const MAX_Y = LAYOUT.room.d - 0.5;

export function worldToScreen(x: number, y: number, z = 0): Vec {
  return { x: VIEW.originX + x * LAYOUT.pxPerUnit, y: VIEW.originY - y * VIEW.pxPerY - z * VIEW.pxPerZ };
}

/** 画面（背景画像）上の点を、床の上の位置に戻す。 */
export function screenToWorld(px: number, py: number): Vec {
  return { x: (px - VIEW.originX) / LAYOUT.pxPerUnit, y: (VIEW.originY - py) / VIEW.pxPerY };
}

const COLS = Math.ceil(LAYOUT.room.w / CELL);
const ROWS = Math.ceil((MAX_Y - MIN_Y) / CELL) + 1;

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
  const solids = LAYOUT.props.filter((p) => p.solid !== false);
  for (let cy = 0; cy < ROWS; cy++) {
    for (let cx = 0; cx < COLS; cx++) {
      const x = cellX(cx);
      const y = cellY(cy);
      let b = x < MARGIN || x > LAYOUT.room.w - MARGIN || y > MAX_Y;
      // 入口の外側（y<0）は、床が見えている範囲だけ通れる
      for (const p of solids) {
        if (x > p.x - BODY && x < p.x + p.w + BODY && y > p.y - BODY && y < p.y + p.d + BODY) b = true;
      }
      blocked[cy * COLS + cx] = b;
    }
  }
  return blocked;
}

const BLOCKED = buildBlocked();

export function isWalkable(p: Vec): boolean {
  const { cx, cy } = toCell(p);
  return !BLOCKED[cy * COLS + cx];
}

/** 歩けない場所を指したとき、いちばん近い歩ける場所に直す。 */
export function nearestWalkable(p: Vec): Vec | null {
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
export function findPath(from: Vec, to: Vec): Vec[] {
  const goalPoint = isWalkable(to) ? to : nearestWalkable(to);
  const startPoint = isWalkable(from) ? from : nearestWalkable(from);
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
      return simplify(pts.slice(1));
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
function simplify(pts: Vec[]): Vec[] {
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
    if (!clearLine(anchor, next)) {
      out.push(pts[i]);
      anchor = pts[i];
    }
  }
  return out;
}

function clearLine(a: Vec, b: Vec): boolean {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (CELL / 2));
  for (let i = 0; i <= n; i++) {
    const t = n === 0 ? 0 : i / n;
    if (!isWalkable({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })) return false;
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
export function waitingSpot(index: number): Vec {
  const spots = LAYOUT.spots.waiting;
  return spots[index % spots.length];
}
