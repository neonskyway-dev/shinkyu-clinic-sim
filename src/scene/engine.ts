/**
 * 院内シーンの動かし方と描き方。React には依存しない。
 * 院長と患者は「スプライト」（Blender で描いた4方向×4コマの画像）で表示し、
 * 背景は部屋の画像＋家具ごとの画像（奥から順に、人と一緒に重ねて描く）。当たり判定と経路は world.ts が担当する。
 */
import { LAYOUT, PROPS, ROOM, VIEW, dirOf, findPath, isWalkable, nearestWalkable, screenToWorld, stepToward, waitingSpot, worldToScreen, type Dir, type Prop, type Vec, type WaitSpot } from './world';

export interface SpriteMeta {
  frameW: number;
  frameH: number;
  footX: number;
  footY: number;
}

export interface SceneAssets {
  background: HTMLImageElement;
  /** 家具ごとの画像（家具の id → 画像） */
  props: Map<string, HTMLImageElement>;
  sprites: Map<string, HTMLImageElement>;
  meta: SpriteMeta;
}

export type Marker = 'talk' | 'checkup' | 'analyze' | 'treat' | 'ask' | null;

/** 院内にいるスタッフ（助手など）。決まった場所に立っていて、話しかけられる。 */
export interface SceneStaff {
  id: string;
  sprite: string;
  name: string;
  pos: Vec;
  /** 話しかけるときに院長が立つ場所 */
  talk: Vec;
  /** 「相談」の吹き出しを出す */
  marker?: boolean;
}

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
  phase: number; // 呼吸のずれ
  puffTimer: number;
  /** いすに座っている */
  sit?: boolean;
  /** 歩き出すまでの待ち時間（秒） */
  delay?: number;
}

/** 施術を終えて帰る患者：受付で会計 → 出口へ */
interface Leaver extends Actor {
  stage: 'toCounter' | 'paying' | 'toDoor';
  wait: number;
}

interface Fx {
  kind: 'puff' | 'emote';
  x: number; // 背景画像の座標
  y: number;
  age: number;
  life: number;
  text?: string;
}

/** 空気中のほこり（光の中をただよう）。位置は 0〜1 の割合。 */
const MOTES = Array.from({ length: 22 }, (_, i) => {
  const r = (n: number) => ((i * 7919 + n * 104729) % 10007) / 10007;
  return { x: r(1), y: r(2), speed: 0.015 + r(3) * 0.03, sway: 0.02 + r(4) * 0.03, size: 1.2 + r(5) * 2, phase: r(6) * 6.28 };
});

const WALK_SPEED = 2.5; // m/秒
const NPC_SPEED = 1.9;
const TALK_DISTANCE = 1.35; // この近さなら話しかけられる
const DIR_ROW: Record<Dir, number> = { down: 0, left: 1, right: 2, up: 3 };
const SPRITE_SCALE = 2; // 画像は2倍の解像度で描いてある
const SEAT_Z = 0.22; // 座ったときに体が上がる高さ（メートル）

/** 重ね順を決める奥行き。この値より奥にいる人は、この家具に隠れる。 */
export function propDepth(p: Prop): number {
  return p.y + p.d / 2;
}

/** 画面を行き来しても位置が保たれるよう、セッション中の位置を覚えておく。 */
const memory: { doctor: Vec | null; room: string; placed: Map<string, { spot: WaitSpot; sprite: string }>; left: Set<string> } = { doctor: null, room: '', placed: new Map(), left: new Set() };

export const MARKER_TEXT: Record<Exclude<Marker, null>, string> = { talk: '話す', checkup: '再診', analyze: '分析', treat: '施術', ask: '相談' };

export class SceneEngine {
  private doctor: Actor;
  private npcs = new Map<string, Actor & { patient: ScenePatient }>();
  private leavers: Leaver[] = [];
  private staff: (Actor & { info: SceneStaff })[] = [];
  /** スタッフのもとへ歩いている最中なら、その id */
  private staffGoal: string | null = null;
  onReachStaff: (staffId: string) => void = () => {};
  private time = 0;
  private fx: Fx[] = [];
  /** 患者のもとへ歩いている最中なら、その予約ID。着いたら onReach が呼ばれる。 */
  private goal: string | null = null;
  private heldKeys = { x: 0, y: 0 };
  /** 画面に映す範囲（背景画像の座標）。ズームすると院長を追いかける。 */
  private zoom = 1;
  private aspect = VIEW.imgW / VIEW.imgH;
  private view = { x: 0, y: 0 };
  onReach: (appointmentId: string) => void = () => {};
  /** 患者が待合に着いたとき（チャイムを鳴らすなど） */
  onArrive: () => void = () => {};
  /** 目印の矢印を出す患者（チュートリアル用） */
  highlight: string | null = null;

  constructor(private assets: SceneAssets) {
    if (memory.room !== ROOM.id) {
      // 院内が変わったら、覚えていた位置は使わない
      memory.room = ROOM.id;
      memory.doctor = null;
      memory.placed.clear();
    }
    if (memory.doctor && !isWalkable(memory.doctor)) memory.doctor = nearestWalkable(memory.doctor);
    this.doctor = {
      id: 'doctor',
      sprite: 'director',
      pos: memory.doctor ?? { ...LAYOUT.spots.doctorStart },
      dir: 'down',
      path: [],
      walkClock: 0,
      appear: 1,
      phase: 0,
      puffTimer: 0,
    };
  }

  /** 今日の患者を同期する。新しく来た患者は入口から歩いて入り、施術を終えた患者は会計をして帰る。 */
  setPatients(patients: ScenePatient[]): void {
    const keep = new Set(patients.map((p) => p.appointmentId));
    for (const id of [...this.npcs.keys()]) {
      if (keep.has(id)) continue;
      const npc = this.npcs.get(id)!;
      this.npcs.delete(id);
      this.leave(id, npc.sprite, npc.pos);
    }
    // 別の画面（施術など）に行っている間に終わった患者も、戻ってきたときに帰っていく
    for (const [id, m] of memory.placed) {
      if (!keep.has(id) && !memory.left.has(id)) this.leave(id, m.sprite, m.spot);
    }
    let entering = 0;
    patients.forEach((p, i) => {
      const existing = this.npcs.get(p.appointmentId);
      if (existing) {
        existing.patient = p;
        existing.marker = p.marker;
        return;
      }
      const placed = memory.placed.has(p.appointmentId);
      // 前にいた場所があればそこへ。はじめて来たなら、空いている席へ
      const taken = [...memory.placed.values()].map((m) => m.spot);
      const free = LAYOUT.spots.waiting.find((w) => !taken.some((t) => t.x === w.x && t.y === w.y));
      const spot = memory.placed.get(p.appointmentId)?.spot ?? free ?? waitingSpot(i);
      const actor: Actor & { patient: ScenePatient } = {
        id: p.appointmentId,
        sprite: p.patientId,
        pos: placed ? { x: spot.x, y: spot.y } : { ...LAYOUT.spots.door },
        dir: placed ? 'down' : 'up',
        path: placed ? [] : [...findPath(LAYOUT.spots.door, spot), { x: spot.x, y: spot.y }],
        walkClock: 0,
        label: p.name,
        marker: p.marker,
        appear: placed ? 1 : 0,
        phase: i * 1.7,
        puffTimer: 0,
        sit: placed && !!spot.sit,
        delay: placed ? 0 : entering++ * 0.9, // 1人ずつ、間をあけて入ってくる
        patient: p,
      };
      memory.placed.set(p.appointmentId, { spot, sprite: p.patientId });
      this.npcs.set(p.appointmentId, actor);
    });
  }

  /** 院内にいるスタッフを同期する。 */
  setStaff(list: SceneStaff[]): void {
    this.staff = list.map((info, i) => ({
      id: `staff-${info.id}`,
      sprite: info.sprite,
      pos: { ...info.pos },
      dir: 'down' as Dir,
      path: [],
      walkClock: 0,
      marker: info.marker ? ('ask' as Marker) : null,
      appear: 1,
      phase: 2.3 + i,
      puffTimer: 0,
      info,
    }));
  }

  /** 話しかけられる距離にいるスタッフ。 */
  nearbyStaff(): SceneStaff | null {
    for (const s of this.staff) {
      if (Math.hypot(s.info.talk.x - this.doctor.pos.x, s.info.talk.y - this.doctor.pos.y) <= 0.9) return s.info;
    }
    return null;
  }

  walkToStaff(staffId: string): void {
    const s = this.staff.find((x) => x.info.id === staffId);
    if (!s) return;
    if (this.nearbyStaff()?.id === staffId) {
      this.onReachStaff(staffId);
      return;
    }
    const obs = this.obstacles();
    const target = nearestWalkable(s.info.talk, obs) ?? s.info.talk;
    this.doctor.path = findPath(this.doctor.pos, target, obs);
    this.goal = null;
    this.staffGoal = staffId;
  }

  /** 画面（背景画像座標）の点にいるスタッフ。 */
  staffAt(px: number, py: number): string | null {
    const { frameW, frameH, footX, footY } = this.assets.meta;
    for (const s of this.staff) {
      const at = worldToScreen(s.pos.x, s.pos.y);
      if (px >= at.x - footX + frameW * 0.18 && px <= at.x - footX + frameW * 0.82 && py >= at.y - footY + frameH * 0.1 && py <= at.y + 12) return s.info.id;
    }
    return null;
  }

  private leave(id: string, sprite: string, from: Vec): void {
    if (memory.left.has(id)) return;
    memory.left.add(id);
    memory.placed.delete(id);
    this.leavers.push({
      id: `leave-${id}`,
      sprite,
      pos: { ...from },
      dir: 'down',
      path: findPath(from, LAYOUT.spots.counter),
      walkClock: 0,
      appear: 1,
      phase: 0,
      puffTimer: 0,
      stage: 'toCounter',
      wait: 0,
    });
  }

  /** 院長が通れない場所にする、立っている患者たち。 */
  private obstacles(): Vec[] {
    const out: Vec[] = [];
    for (const n of this.npcs.values()) if (!n.sit && !n.path.length && n.appear > 0) out.push(n.pos);
    for (const l of this.leavers) if (l.stage === 'paying') out.push(l.pos);
    return out;
  }

  setHeldDirection(x: number, y: number): void {
    this.heldKeys = { x, y };
    if (x || y) {
      this.doctor.path = [];
      this.goal = null;
      this.staffGoal = null;
    }
  }

  /** 床をタップ／クリックしたとき。 */
  walkTo(world: Vec): void {
    this.goal = null;
    this.staffGoal = null;
    const obs = this.obstacles();
    const target = nearestWalkable(world, obs);
    if (!target) return;
    this.doctor.path = findPath(this.doctor.pos, target, obs);
  }

  /** 患者をタップしたとき：すぐそばまで歩いて、着いたら話しかける。 */
  walkToPatient(appointmentId: string): void {
    const npc = this.npcs.get(appointmentId);
    if (!npc) return;
    if (this.distanceTo(appointmentId) <= TALK_DISTANCE) {
      this.onReach(appointmentId);
      return;
    }
    const obs = this.obstacles();
    const target = nearestWalkable({ x: npc.pos.x, y: npc.pos.y - 0.9 }, obs) ?? npc.pos;
    this.doctor.path = findPath(this.doctor.pos, target, obs);
    this.goal = appointmentId;
    this.staffGoal = null;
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
    for (const f of this.fx) f.age += dt;
    this.fx = this.fx.filter((f) => f.age < f.life);
    // 院長
    const d = this.doctor;
    let moving = false;
    if (this.heldKeys.x || this.heldKeys.y) {
      const len = Math.hypot(this.heldKeys.x, this.heldKeys.y);
      const step = WALK_SPEED * dt;
      const vx = (this.heldKeys.x / len) * step;
      const vy = (this.heldKeys.y / len) * step;
      const obs = this.obstacles();
      // まっすぐ進めないときは、壁や家具に沿ってすべる
      const tries: Vec[] = [{ x: d.pos.x + vx, y: d.pos.y + vy }, { x: d.pos.x + Math.sign(vx) * step, y: d.pos.y }, { x: d.pos.x, y: d.pos.y + Math.sign(vy) * step }];
      const next = tries.find((t, i) => (i === 0 || (i === 1 ? vx !== 0 : vy !== 0)) && isWalkable(t, obs));
      d.dir = dirOf(this.heldKeys.x, this.heldKeys.y, d.dir);
      if (next) {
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
      } else if (!d.path.length && this.staffGoal) {
        const id = this.staffGoal;
        this.staffGoal = null;
        const st = this.staff.find((x) => x.info.id === id);
        if (st) d.dir = dirOf(st.pos.x - d.pos.x, st.pos.y - d.pos.y, d.dir);
        this.onReachStaff(id);
      }
    }
    d.walkClock = moving ? d.walkClock + dt : 0;
    this.puff(d, moving, dt);
    memory.doctor = { ...d.pos };

    // 患者
    for (const npc of this.npcs.values()) {
      if (npc.delay && npc.delay > 0) {
        npc.delay -= dt;
        continue;
      }
      npc.appear = Math.min(1, npc.appear + dt * 2.5);
      const hadPath = npc.path.length > 0;
      const m = hadPath ? this.advance(npc, NPC_SPEED * dt) : false;
      npc.walkClock = m ? npc.walkClock + dt : 0;
      this.puff(npc, m, dt);
      if (hadPath && !npc.path.length) {
        npc.sit = !!LAYOUT.spots.waiting.find((w) => w.sit && Math.hypot(w.x - npc.pos.x, w.y - npc.pos.y) < 0.05);
        const s = worldToScreen(npc.pos.x, npc.pos.y, 1.45);
        this.fx.push({ kind: 'emote', x: s.x + 22, y: s.y, age: 0, life: 1.1, text: '♪' });
        this.onArrive();
      }
      if (!npc.path.length) {
        // 着いたら、院長のほうを向く（話しかけやすいように）
        const near = this.distanceTo(npc.id) < 3;
        npc.dir = near && !npc.sit ? dirOf(d.pos.x - npc.pos.x, d.pos.y - npc.pos.y, 'down') : 'down';
      }
    }

    // 帰る患者：受付で会計 → 出口へ
    for (const l of this.leavers) {
      if (l.stage === 'paying') {
        l.wait -= dt;
        l.walkClock = 0;
        if (l.wait <= 0) {
          l.stage = 'toDoor';
          l.path = findPath(l.pos, LAYOUT.spots.door);
        }
        continue;
      }
      const m = this.advance(l, NPC_SPEED * dt);
      l.walkClock = m ? l.walkClock + dt : 0;
      this.puff(l, m, dt);
      if (!l.path.length) {
        if (l.stage === 'toCounter') {
          l.stage = 'paying';
          l.wait = 1.6;
          l.dir = 'up';
          const s = worldToScreen(l.pos.x, l.pos.y, 1.45);
          this.fx.push({ kind: 'emote', x: s.x + 22, y: s.y, age: 0, life: 1.1, text: '♪' });
        } else {
          l.appear = Math.max(0, l.appear - dt * 3);
        }
      }
    }
    this.leavers = this.leavers.filter((l) => !(l.stage === 'toDoor' && !l.path.length && l.appear <= 0));
  }

  /** 歩いている間、足もとにほこりの煙を立てる。 */
  private puff(a: Actor, moving: boolean, dt: number): void {
    if (!moving) {
      a.puffTimer = 0;
      return;
    }
    a.puffTimer -= dt;
    if (a.puffTimer <= 0) {
      a.puffTimer = 0.18;
      const s = worldToScreen(a.pos.x, a.pos.y);
      this.fx.push({ kind: 'puff', x: s.x + (Math.random() - 0.5) * 10, y: s.y - 2, age: 0, life: 0.5 });
    }
  }

  /** 感情のふきだし（♪や！）を出す。 */
  emote(text: string, actorId?: string): void {
    const a = actorId ? this.npcs.get(actorId) : this.doctor;
    if (!a) return;
    const s = worldToScreen(a.pos.x, a.pos.y, 1.45);
    this.fx.push({ kind: 'emote', x: s.x + 22, y: s.y, age: 0, life: 1.1, text });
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
    // 表示が背景より縦長のとき（スマホの縦向きなど）は、背景の上下に帯をつけて全体を映す
    return { x: this.view.x, y: this.view.y, w, h: w / this.aspect };
  }

  private followDoctor(snap: boolean): void {
    const { w, h } = this.viewport();
    const s = worldToScreen(this.doctor.pos.x, this.doctor.pos.y, 0.6);
    const tx = Math.min(VIEW.imgW - w, Math.max(0, s.x - w / 2));
    // 縦が余るときは、上の帯を少なめ・下の帯（会話や操作ボタンの場所）を多めにする
    const ty = h >= VIEW.imgH ? -(h - VIEW.imgH) * 0.38 : Math.min(VIEW.imgH - h, Math.max(0, s.y - h / 2));
    const f = snap ? 1 : 0.12;
    this.view = { x: this.view.x + (tx - this.view.x) * f, y: this.view.y + (ty - this.view.y) * f };
  }

  /** canvasWidth = 描画先の横幅（実ピクセル） */
  draw(ctx: CanvasRenderingContext2D, canvasWidth: number): void {
    this.followDoctor(false);
    const z = canvasWidth / this.viewport().w;
    if (this.view.y < 0) {
      // 背景の上下の帯（木の壁の色）
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const g = ctx.createLinearGradient(0, 0, 0, ctx.canvas.height);
      g.addColorStop(0, '#6b4f36');
      g.addColorStop(0.5, '#8a6a4a');
      g.addColorStop(1, '#5a4130');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    }
    ctx.setTransform(z, 0, 0, z, -this.view.x * z, -this.view.y * z);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.assets.background, 0, 0, VIEW.imgW, VIEW.imgH);
    // 人と家具を、奥にあるものから順に描く（奥にいる人は、手前の家具に隠れる）
    const actors: Actor[] = [this.doctor, ...this.npcs.values(), ...this.leavers, ...this.staff];
    const items: { key: number; actor?: Actor; prop?: Prop }[] = [
      ...actors.map((a) => ({ key: a.sit ? a.pos.y - 0.32 : a.pos.y, actor: a })),
      ...PROPS.map((p) => ({ key: propDepth(p), prop: p })),
    ];
    items.sort((a, b) => b.key - a.key);
    for (const it of items) {
      if (it.actor) this.drawActor(ctx, it.actor);
      else if (it.prop) this.drawProp(ctx, it.prop);
    }
    this.drawFx(ctx);
    for (const a of actors) if (a.marker) this.drawMarker(ctx, a);
    this.drawHighlight(ctx);
    this.drawLight(ctx);
  }

  /** チュートリアルの矢印（はずむ▼） */
  private drawHighlight(ctx: CanvasRenderingContext2D): void {
    const npc = this.highlight ? this.npcs.get(this.highlight) : undefined;
    if (!npc || npc.appear < 1) return;
    const s = worldToScreen(npc.pos.x, npc.pos.y, 1.55);
    const y = s.y - 62 + Math.abs(Math.sin(this.time * 5)) * -10;
    ctx.save();
    ctx.fillStyle = '#e9b44c';
    ctx.strokeStyle = '#fffaf0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(s.x - 14, y);
    ctx.lineTo(s.x + 14, y);
    ctx.lineTo(s.x, y + 18);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  private drawFx(ctx: CanvasRenderingContext2D): void {
    for (const f of this.fx) {
      const t = f.age / f.life;
      ctx.save();
      if (f.kind === 'puff') {
        ctx.globalAlpha = 0.35 * (1 - t);
        ctx.fillStyle = '#fffaf0';
        ctx.beginPath();
        ctx.arc(f.x, f.y - t * 8, 4 + t * 9, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const pop = t < 0.2 ? t / 0.2 : 1;
        ctx.globalAlpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
        ctx.translate(f.x, f.y - t * 18);
        ctx.scale(0.4 + pop * 0.6, 0.4 + pop * 0.6);
        ctx.font = '700 24px "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#fffaf0';
        ctx.fillStyle = '#c98f7a';
        ctx.strokeText(f.text ?? '♪', 0, 0);
        ctx.fillText(f.text ?? '♪', 0, 0);
      }
      ctx.restore();
    }
  }

  /** 窓からさす光と、ただようほこり。 */
  private drawLight(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    const sway = Math.sin(this.time * 0.5) * 10;
    for (const w of LAYOUT.windows) {
      const x0 = worldToScreen(w.x, LAYOUT.room.d, 0).x;
      const x1 = worldToScreen(w.x + w.w, LAYOUT.room.d, 0).x;
      const top = worldToScreen(0, LAYOUT.room.d, 0.9).y;
      const g = ctx.createLinearGradient(0, top, 0, top + 360);
      g.addColorStop(0, 'rgba(255, 244, 205, 0.30)');
      g.addColorStop(1, 'rgba(255, 244, 205, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x0, top);
      ctx.lineTo(x1, top);
      ctx.lineTo(x1 + 150 + sway, top + 360);
      ctx.lineTo(x0 + 110 + sway, top + 360);
      ctx.closePath();
      ctx.fill();
    }
    for (const m of MOTES) {
      const y = ((m.y - this.time * m.speed) % 1 + 1) % 1;
      const x = m.x + Math.sin(this.time * 0.8 + m.phase) * m.sway;
      ctx.globalAlpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(this.time * 2 + m.phase));
      ctx.fillStyle = '#fff6dc';
      ctx.beginPath();
      ctx.arc(x * VIEW.imgW, y * VIEW.imgH, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawProp(ctx: CanvasRenderingContext2D, p: Prop): void {
    const img = this.assets.props.get(p.id);
    const at = VIEW.props[p.id];
    if (img && at) ctx.drawImage(img, at.x, at.y, at.w, at.h);
  }

  private drawActor(ctx: CanvasRenderingContext2D, a: Actor): void {
    const img = this.assets.sprites.get(a.sprite);
    if (!img || a.appear <= 0) return;
    const { frameW, frameH, footX, footY } = this.assets.meta;
    // 座っているときは、いすの座面の高さに腰かける
    const s = worldToScreen(a.pos.x, a.pos.y, a.sit ? SEAT_Z : 0);
    if (!a.sit) {
      // 影
      ctx.save();
      ctx.globalAlpha = 0.22 * a.appear;
      ctx.fillStyle = '#3b2a1c';
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + 2, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const moving = a.walkClock > 0;
    const frame = moving ? Math.floor(a.walkClock * 8) % 4 : 0;
    const bob = moving && frame % 2 === 0 ? 0 : moving ? -2 : 0;
    // 呼吸（立っているとき、足もとを軸にゆっくり伸び縮み）。歩くときは弾む
    const breathe = moving ? 1 : 1 + 0.018 * Math.sin(this.time * 2.4 + a.phase);
    const squash = moving && frame % 2 === 1 ? 0.97 : 1;
    ctx.save();
    ctx.globalAlpha = a.appear;
    ctx.translate(s.x, s.y);
    ctx.scale(1 / breathe, breathe * squash);
    ctx.translate(-s.x, -s.y);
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
    ctx.fillStyle = a.marker === 'talk' ? '#fffaf0' : a.marker === 'ask' ? '#fdf0c8' : '#e8f3e6';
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
  const propIds = PROPS.filter((p) => VIEW.props[p.id]).map((p) => p.id);
  const [background, meta, sprites, props] = await Promise.all([
    loadImage(`${base}art/rooms/${ROOM.id}.png`),
    fetch(`${base}art/sprites/meta.json`).then((r) => r.json() as Promise<SpriteMeta>),
    Promise.all(spriteIds.map((id) => loadImage(`${base}art/sprites/${id}.png`))),
    Promise.all(propIds.map((id) => loadImage(`${base}art/props/${ROOM.id}/${id}.png`))),
  ]);
  return {
    background,
    meta,
    sprites: new Map(spriteIds.map((id, i) => [id, sprites[i]])),
    props: new Map(propIds.map((id, i) => [id, props[i]])),
  };
}

/** リセットなどで、覚えていた位置を消す。 */
export function resetSceneMemory(): void {
  memory.doctor = null;
  memory.placed.clear();
  memory.left.clear();
}
