/**
 * 院内シーンの動かし方と描き方。React には依存しない。
 * 院長と患者は「スプライト」（Blender で描いた4方向×4コマの画像）で表示し、
 * 背景は 1 枚の画像、当たり判定と経路は world.ts が担当する。
 */
import { LAYOUT, VIEW, dirOf, findPath, nearestWalkable, screenToWorld, stepToward, waitingSpot, worldToScreen, type Dir, type Vec } from './world';

export interface SpriteMeta {
  frameW: number;
  frameH: number;
  footX: number;
  footY: number;
}

export interface SceneAssets {
  background: HTMLImageElement;
  sprites: Map<string, HTMLImageElement>;
  meta: SpriteMeta;
}

export type Marker = 'talk' | 'analyze' | 'treat' | null;

export interface ScenePatient {
  appointmentId: string;
  patientId: string;
  name: string;
  marker: Marker;
}

interface Actor {
  id: string;
  sprite: string;
  pos: Vec;
  dir: Dir;
  path: Vec[];
  walkClock: number;
  label?: string;
  marker?: Marker;
  appear: number; // 0→1 でふわっと現れる
}

const WALK_SPEED = 2.5; // m/秒
const NPC_SPEED = 1.9;
const TALK_DISTANCE = 1.35; // この近さなら話しかけられる
const DIR_ROW: Record<Dir, number> = { down: 0, left: 1, right: 2, up: 3 };
const SPRITE_SCALE = 2; // 画像は2倍の解像度で描いてある

/** 画面を行き来しても位置が保たれるよう、セッション中の位置を覚えておく。 */
const memory: { doctor: Vec | null; placed: Map<string, Vec> } = { doctor: null, placed: new Map() };

export const MARKER_TEXT: Record<Exclude<Marker, null>, string> = { talk: '話す', analyze: '分析', treat: '施術' };

export class SceneEngine {
  private doctor: Actor;
  private npcs = new Map<string, Actor & { patient: ScenePatient }>();
  private time = 0;
  /** 患者のもとへ歩いている最中なら、その予約ID。着いたら onReach が呼ばれる。 */
  private goal: string | null = null;
  private heldKeys = { x: 0, y: 0 };
  /** 画面に映す範囲（背景画像の座標）。ズームすると院長を追いかける。 */
  private zoom = 1;
  private aspect = VIEW.imgW / VIEW.imgH;
  private view = { x: 0, y: 0 };
  onReach: (appointmentId: string) => void = () => {};

  constructor(private assets: SceneAssets) {
    this.doctor = {
      id: 'doctor',
      sprite: 'director',
      pos: memory.doctor ?? { ...LAYOUT.spots.doctorStart },
      dir: 'down',
      path: [],
      walkClock: 0,
      appear: 1,
    };
  }

  /** 今日の患者を同期する。新しく来た患者は入口から歩いて入る。 */
  setPatients(patients: ScenePatient[]): void {
    const keep = new Set(patients.map((p) => p.appointmentId));
    for (const id of [...this.npcs.keys()]) if (!keep.has(id)) this.npcs.delete(id);
    patients.forEach((p, i) => {
      const spot = waitingSpot(i);
      const existing = this.npcs.get(p.appointmentId);
      if (existing) {
        existing.patient = p;
        existing.marker = p.marker;
        return;
      }
      const placed = memory.placed.get(p.appointmentId);
      const actor: Actor & { patient: ScenePatient } = {
        id: p.appointmentId,
        sprite: p.patientId,
        pos: placed ? { ...spot } : { ...LAYOUT.spots.door },
        dir: placed ? 'down' : 'up',
        path: placed ? [] : [...findPath(LAYOUT.spots.door, spot), spot].filter(Boolean),
        walkClock: 0,
        label: p.name,
        marker: p.marker,
        appear: placed ? 1 : 0,
        patient: p,
      };
      memory.placed.set(p.appointmentId, spot);
      this.npcs.set(p.appointmentId, actor);
    });
  }

  setHeldDirection(x: number, y: number): void {
    this.heldKeys = { x, y };
    if (x || y) {
      this.doctor.path = [];
      this.goal = null;
    }
  }

  /** 床をタップ／クリックしたとき。 */
  walkTo(world: Vec): void {
    this.goal = null;
    const target = nearestWalkable(world);
    if (!target) return;
    this.doctor.path = findPath(this.doctor.pos, target);
  }

  /** 患者をタップしたとき：すぐそばまで歩いて、着いたら話しかける。 */
  walkToPatient(appointmentId: string): void {
    const npc = this.npcs.get(appointmentId);
    if (!npc) return;
    if (this.distanceTo(appointmentId) <= TALK_DISTANCE) {
      this.onReach(appointmentId);
      return;
    }
    const target = nearestWalkable({ x: npc.pos.x, y: npc.pos.y - 0.9 }) ?? npc.pos;
    this.doctor.path = findPath(this.doctor.pos, target);
    this.goal = appointmentId;
  }

  distanceTo(appointmentId: string): number {
    const npc = this.npcs.get(appointmentId);
    return npc ? Math.hypot(npc.pos.x - this.doctor.pos.x, npc.pos.y - this.doctor.pos.y) : Infinity;
  }

  /** 話しかけられる距離にいる、いちばん近い患者。 */
  nearbyPatient(): ScenePatient | null {
    let best: { d: number; p: ScenePatient } | null = null;
    for (const npc of this.npcs.values()) {
      const d = this.distanceTo(npc.id);
      if (d <= TALK_DISTANCE && (!best || d < best.d)) best = { d, p: npc.patient };
    }
    return best ? best.p : null;
  }

  /** 開発・テスト用：患者の胴あたりが、表示領域のどこ（0〜1）にあるか。 */
  patientViewFraction(appointmentId: string): { fx: number; fy: number } | null {
    const npc = this.npcs.get(appointmentId);
    if (!npc) return null;
    const v = this.viewport();
    const s = worldToScreen(npc.pos.x, npc.pos.y, 0.55);
    return { fx: (s.x - v.x) / v.w, fy: (s.y - v.y) / v.h };
  }

  /** 画面（背景画像座標）の点にいる患者。 */
  patientAt(px: number, py: number): string | null {
    let hit: { id: string; y: number } | null = null;
    for (const npc of this.npcs.values()) {
      const s = worldToScreen(npc.pos.x, npc.pos.y);
      const { frameW, frameH, footX, footY } = this.assets.meta;
      const left = s.x - footX + frameW * 0.18;
      const right = s.x - footX + frameW * 0.82;
      const top = s.y - footY + frameH * 0.1;
      const bottom = s.y + 12;
      if (px >= left && px <= right && py >= top && py <= bottom && (!hit || npc.pos.y < hit.y)) hit = { id: npc.id, y: npc.pos.y };
    }
    return hit ? hit.id : null;
  }

  update(dt: number): void {
    this.time += dt;
    // 院長
    const d = this.doctor;
    let moving = false;
    if (this.heldKeys.x || this.heldKeys.y) {
      const len = Math.hypot(this.heldKeys.x, this.heldKeys.y);
      const step = WALK_SPEED * dt;
      const next = { x: d.pos.x + (this.heldKeys.x / len) * step, y: d.pos.y + (this.heldKeys.y / len) * step };
      const ok = findPath(d.pos, next).length > 0 && nearestWalkable(next) && Math.hypot(nearestWalkable(next)!.x - next.x, nearestWalkable(next)!.y - next.y) < 0.15;
      if (ok) {
        d.dir = dirOf(this.heldKeys.x, this.heldKeys.y, d.dir);
        d.pos = next;
        moving = true;
      }
    } else if (d.path.length) {
      moving = this.advance(d, WALK_SPEED * dt);
      if (!d.path.length && this.goal) {
        const id = this.goal;
        this.goal = null;
        const npc = this.npcs.get(id);
        if (npc) d.dir = dirOf(npc.pos.x - d.pos.x, npc.pos.y - d.pos.y, d.dir);
        this.onReach(id);
      }
    }
    d.walkClock = moving ? d.walkClock + dt : 0;
    memory.doctor = { ...d.pos };

    // 患者
    for (const npc of this.npcs.values()) {
      npc.appear = Math.min(1, npc.appear + dt * 2.5);
      const m = npc.path.length ? this.advance(npc, NPC_SPEED * dt) : false;
      npc.walkClock = m ? npc.walkClock + dt : 0;
      if (!npc.path.length) {
        // 着いたら、院長のほうを向く（話しかけやすいように）
        const near = this.distanceTo(npc.id) < 3;
        npc.dir = near ? dirOf(d.pos.x - npc.pos.x, d.pos.y - npc.pos.y, 'down') : 'down';
      }
    }
  }

  private advance(a: Actor, dist: number): boolean {
    let left = dist;
    let moved = false;
    while (left > 0 && a.path.length) {
      const target = a.path[0];
      const r = stepToward(a.pos, target, left);
      const used = Math.hypot(r.pos.x - a.pos.x, r.pos.y - a.pos.y);
      if (used > 0) a.dir = dirOf(r.pos.x - a.pos.x, r.pos.y - a.pos.y, a.dir);
      a.pos = r.pos;
      left -= used || left;
      moved = true;
      if (r.arrived) a.path.shift();
    }
    return moved;
  }

  /** zoom=1 で背景全体。aspect は表示領域の 幅/高さ。 */
  setViewIfChanged(zoom: number, aspect: number): void {
    if (zoom === this.zoom && aspect === this.aspect) return;
    this.zoom = zoom;
    this.aspect = aspect;
    this.followDoctor(true);
  }

  /** 今映している範囲（背景画像の座標）。 */
  viewport(): { x: number; y: number; w: number; h: number } {
    const w = VIEW.imgW / this.zoom;
    return { x: this.view.x, y: this.view.y, w, h: Math.min(VIEW.imgH, w / this.aspect) };
  }

  private followDoctor(snap: boolean): void {
    const { w, h } = this.viewport();
    const s = worldToScreen(this.doctor.pos.x, this.doctor.pos.y, 0.6);
    const tx = Math.min(VIEW.imgW - w, Math.max(0, s.x - w / 2));
    const ty = Math.min(VIEW.imgH - h, Math.max(0, s.y - h / 2));
    const f = snap ? 1 : 0.12;
    this.view = { x: this.view.x + (tx - this.view.x) * f, y: this.view.y + (ty - this.view.y) * f };
  }

  /** canvasWidth = 描画先の横幅（実ピクセル） */
  draw(ctx: CanvasRenderingContext2D, canvasWidth: number): void {
    this.followDoctor(false);
    const z = canvasWidth / this.viewport().w;
    ctx.setTransform(z, 0, 0, z, -this.view.x * z, -this.view.y * z);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.assets.background, 0, 0, VIEW.imgW, VIEW.imgH);
    const actors: Actor[] = [this.doctor, ...this.npcs.values()];
    actors.sort((a, b) => b.pos.y - a.pos.y); // 奥にいる人から描く
    for (const a of actors) this.drawActor(ctx, a);
    for (const a of actors) if (a.marker) this.drawMarker(ctx, a);
  }

  private drawActor(ctx: CanvasRenderingContext2D, a: Actor): void {
    const img = this.assets.sprites.get(a.sprite);
    if (!img) return;
    const { frameW, frameH, footX, footY } = this.assets.meta;
    const s = worldToScreen(a.pos.x, a.pos.y);
    // 影
    ctx.save();
    ctx.globalAlpha = 0.22 * a.appear;
    ctx.fillStyle = '#3b2a1c';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 2, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const moving = a.walkClock > 0;
    const frame = moving ? Math.floor(a.walkClock * 8) % 4 : 0;
    const bob = moving && frame % 2 === 0 ? 0 : moving ? -2 : 0;
    ctx.save();
    ctx.globalAlpha = a.appear;
    ctx.drawImage(
      img,
      frame * frameW * SPRITE_SCALE,
      DIR_ROW[a.dir] * frameH * SPRITE_SCALE,
      frameW * SPRITE_SCALE,
      frameH * SPRITE_SCALE,
      s.x - footX,
      s.y - footY + bob,
      frameW,
      frameH,
    );
    ctx.restore();
  }

  private drawMarker(ctx: CanvasRenderingContext2D, a: Actor): void {
    if (!a.marker || a.appear < 1) return;
    const s = worldToScreen(a.pos.x, a.pos.y, 1.55);
    const text = MARKER_TEXT[a.marker];
    const bounce = Math.sin(this.time * 4) * 3;
    ctx.save();
    ctx.font = '700 15px "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", sans-serif';
    const w = ctx.measureText(text).width + 22;
    const x = s.x - w / 2;
    const y = s.y - 30 + bounce;
    ctx.fillStyle = a.marker === 'talk' ? '#fffaf0' : '#e8f3e6';
    ctx.strokeStyle = '#8c6a43';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 26, 13);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath(); // ふきだしのしっぽ
    ctx.moveTo(s.x - 6, y + 25);
    ctx.lineTo(s.x, y + 33);
    ctx.lineTo(s.x + 6, y + 25);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a4630';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, s.x, y + 14);
    ctx.restore();
    if (a.label) {
      const base = worldToScreen(a.pos.x, a.pos.y);
      ctx.save();
      ctx.font = '600 12px "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255,250,240,0.9)';
      ctx.fillStyle = '#5a4630';
      ctx.strokeText(a.label, base.x, base.y + 22);
      ctx.fillText(a.label, base.x, base.y + 22);
      ctx.restore();
    }
  }

  clientToWorld(px: number, py: number): Vec {
    return screenToWorld(px, py);
  }
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`画像を読み込めませんでした: ${src}`));
    img.src = src;
  });
}

export async function loadSceneAssets(spriteIds: string[], base: string): Promise<SceneAssets> {
  const [background, meta, ...imgs] = await Promise.all([
    loadImage(`${base}art/clinic.png`),
    fetch(`${base}art/sprites/meta.json`).then((r) => r.json() as Promise<SpriteMeta>),
    ...spriteIds.map((id) => loadImage(`${base}art/sprites/${id}.png`)),
  ]);
  const sprites = new Map<string, HTMLImageElement>();
  spriteIds.forEach((id, i) => sprites.set(id, imgs[i] as HTMLImageElement));
  return { background: background as HTMLImageElement, sprites, meta: meta as SpriteMeta };
}

/** リセットなどで、覚えていた位置を消す。 */
export function resetSceneMemory(): void {
  memory.doctor = null;
  memory.placed.clear();
}
