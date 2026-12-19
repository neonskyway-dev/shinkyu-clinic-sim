/**
 * クラウド保存。アーティファクトの「db」機能に、利用者ごとの非公開の場所（data/users/<id>/）で保存する。
 * 他の人（持ち主を含む）には読めない。アーティファクトの外（開発中のブラウザ等）では使えず、何もしない。
 * 記録は gzip で小さくし、1つの書類の上限（256KiB）を超えないよう分けて入れる。
 */
import { parseSave } from './storage';
import type { GameState } from '../types/game';

export interface CloudMeta {
  /** 保存した時刻（ミリ秒）。このブラウザの保存時刻と同じ値を使う */
  savedAt: number;
  /** 記録をおさめた部品の数 */
  parts: number;
  enc: 'gzip' | 'plain';
  /** 一覧に出すための要約 */
  day: number;
  money: number;
  name: string;
  cycle: number;
}

export interface CloudBackend {
  readMeta(): Promise<CloudMeta | null>;
  readState(meta: CloudMeta): Promise<GameState | null>;
  write(state: GameState, savedAt: number): Promise<CloudMeta>;
  clear(): Promise<void>;
}

/** 1部品あたりの文字数（書類の上限 256KiB より十分に小さく） */
export const CHUNK = 150_000;

// ---- 符号化（保存する形 ⇄ 文字列） ----

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function fromBase64(text: string): Uint8Array {
  const bin = atob(text);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function pipeBytes(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const source = new ReadableStream<Uint8Array>({
    start(c) {
      c.enqueue(bytes);
      c.close();
    },
  });
  const out = new Response(source.pipeThrough(stream as unknown as ReadableWritablePair<Uint8Array, Uint8Array>));
  return new Uint8Array(await out.arrayBuffer());
}

export async function encodeSave(json: string): Promise<{ enc: CloudMeta['enc']; chunks: string[] }> {
  let enc: CloudMeta['enc'] = 'plain';
  let text = json;
  if (typeof CompressionStream !== 'undefined') {
    try {
      text = toBase64(await pipeBytes(new TextEncoder().encode(json), new CompressionStream('gzip')));
      enc = 'gzip';
    } catch {
      text = json;
    }
  }
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += CHUNK) chunks.push(text.slice(i, i + CHUNK));
  return { enc, chunks: chunks.length ? chunks : [''] };
}

export async function decodeSave(enc: CloudMeta['enc'], chunks: string[]): Promise<string> {
  const text = chunks.join('');
  if (enc === 'plain') return text;
  return new TextDecoder().decode(await pipeBytes(fromBase64(text), new DecompressionStream('gzip')));
}

export function summarize(state: GameState, savedAt: number): Omit<CloudMeta, 'parts' | 'enc'> {
  return { savedAt, day: state.day, money: state.clinic.money, name: state.clinic.name, cycle: state.cycle ?? 1 };
}

function isMeta(v: unknown): v is CloudMeta {
  const m = v as Partial<CloudMeta> | undefined;
  return !!m && typeof m.savedAt === 'number' && typeof m.parts === 'number' && (m.enc === 'gzip' || m.enc === 'plain') && typeof m.day === 'number';
}

// ---- アーティファクトの db を使う実装 ----

/** 使う部分だけの型（必要なものは claude.use で受け取る） */
interface DocSnap { exists: boolean; data(): Record<string, unknown> | undefined }
interface DocRef {
  get(): Promise<DocSnap>;
  set(d: Record<string, unknown>): Promise<void>;
  delete(): Promise<void>;
  collection(p: string): { doc(id: string): DocRef };
}
interface Db { doc(path: string): DocRef }
interface UserCap { id(): Promise<string | null> }
type ClaudeApi = { use(name: string): Promise<unknown> };

export function makeBackend(db: Db, uid: string): CloudBackend {
  const base = db.doc(`data/users/${uid}/save`);
  const parts = base.collection('parts');
  const partId = (savedAt: number, i: number) => `${savedAt}_${i}`;
  let known: CloudMeta | null = null;

  return {
    async readMeta() {
      const snap = await base.get();
      const d = snap.exists ? snap.data() : undefined;
      known = isMeta(d) ? d : null;
      return known;
    },
    async readState(meta) {
      const chunks: string[] = [];
      for (let i = 0; i < meta.parts; i++) {
        const snap = await parts.doc(partId(meta.savedAt, i)).get();
        const d = snap.exists ? snap.data()?.d : undefined;
        if (typeof d !== 'string') return null;
        chunks.push(d);
      }
      try {
        return parseSave(await decodeSave(meta.enc, chunks));
      } catch {
        return null;
      }
    },
    async write(state, savedAt) {
      const { enc, chunks } = await encodeSave(JSON.stringify(state));
      // 先に部品を入れ、最後に目次を書く（途中で止まっても、前の記録は壊れない）
      for (let i = 0; i < chunks.length; i++) await parts.doc(partId(savedAt, i)).set({ d: chunks[i] });
      const meta: CloudMeta = { ...summarize(state, savedAt), parts: chunks.length, enc };
      const before = known;
      await base.set(meta as unknown as Record<string, unknown>);
      known = meta;
      if (before && before.savedAt !== savedAt) {
        for (let i = 0; i < before.parts; i++) await parts.doc(partId(before.savedAt, i)).delete().catch(() => undefined);
      }
      return meta;
    },
    async clear() {
      const meta = known ?? (await this.readMeta());
      if (meta) for (let i = 0; i < meta.parts; i++) await parts.doc(partId(meta.savedAt, i)).delete().catch(() => undefined);
      await base.delete();
      known = null;
    },
  };
}

/** このページがアーティファクトとして開かれていて、クラウド保存が使えるときだけ返す */
export async function artifactBackend(): Promise<CloudBackend | null> {
  const api = (window as unknown as { claude?: ClaudeApi }).claude;
  if (!api?.use) return null;
  try {
    const [db, user] = (await Promise.all([api.use('db'), api.use('user')])) as [Db | null, UserCap | null];
    const uid = db && user ? await user.id() : null;
    return db && uid ? makeBackend(db, uid) : null;
  } catch {
    return null;
  }
}
