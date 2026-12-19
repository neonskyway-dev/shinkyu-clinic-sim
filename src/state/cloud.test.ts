import { describe, expect, it } from 'vitest';
import { CHUNK, decodeSave, encodeSave, makeBackend } from './cloud';
import { createInitialState } from './reducer';
import { beforeAll } from 'vitest';

// jsdom には圧縮の部品がないので、node のものを借りる（ブラウザには最初からある）
beforeAll(async () => {
  const g = globalThis as unknown as Record<string, unknown>;
  if (!g.CompressionStream) {
    const web = (await import(/* @vite-ignore */ 'node:stream/web' as string)) as Record<string, unknown>;
    g.CompressionStream = web.CompressionStream;
    g.DecompressionStream = web.DecompressionStream;
  }
});

/** 記憶の中だけで動く、db のまねっこ */
function fakeDb() {
  const store = new Map<string, Record<string, unknown>>();
  const ref = (path: string): any => ({
    get: async () => ({ exists: store.has(path), data: () => store.get(path) }),
    set: async (d: Record<string, unknown>) => void store.set(path, JSON.parse(JSON.stringify(d))),
    delete: async () => void store.delete(path),
    collection: (p: string) => ({ doc: (id: string) => ref(`${path}/${p}/${id}`) }),
  });
  return { store, db: { doc: ref } };
}

function bigState() {
  const s = createInitialState('normal', 7);
  // 長く遊んだ記録のように、大きく・毎回ちがう文字を持たせる
  let x = 12345;
  const noise = Array.from({ length: 60000 }, () => ((x = (x * 1103515245 + 12345) & 0x7fffffff), (x % 50).toString(36))).join(',');
  return { ...s, initialized: true, day: 123, clinic: { ...s.clinic, name: 'こもれび鍼灸院', money: 987654 }, memos: [noise] as unknown as typeof s.memos };
}

describe('クラウド保存', () => {
  it('符号化して戻すと、同じ文字列になる', async () => {
    const json = JSON.stringify(bigState());
    const { enc, chunks } = await encodeSave(json);
    expect(await decodeSave(enc, chunks)).toBe(json);
  });

  it('1部品は上限より小さく、大きな記録は圧縮されて少ない部品におさまる', async () => {
    const json = JSON.stringify(bigState());
    const { chunks } = await encodeSave(json);
    expect(chunks.every((c) => c.length <= CHUNK)).toBe(true);
    expect(chunks.join('').length).toBeLessThan(json.length / 2);
  });

  it('書いたものを読める。古い部品は消える', async () => {
    const { db, store } = fakeDb();
    const b = makeBackend(db, 'u_1');
    expect(await b.readMeta()).toBeNull();
    const s1 = { ...createInitialState('normal', 1), initialized: true, day: 5 };
    await b.write(s1, 1000);
    const m = await b.readMeta();
    expect(m).toMatchObject({ savedAt: 1000, day: 5 });
    expect((await b.readState(m!))?.day).toBe(5);
    const s2 = { ...s1, day: 9 };
    await b.write(s2, 2000);
    const m2 = (await b.readMeta())!;
    expect(m2.savedAt).toBe(2000);
    expect((await b.readState(m2))?.day).toBe(9);
    expect([...store.keys()].filter((k) => k.includes('/parts/1000_'))).toEqual([]);
  });

  it('自分の非公開の場所にだけ書く', async () => {
    const { db, store } = fakeDb();
    await makeBackend(db, 'u_9').write({ ...createInitialState('normal', 1), initialized: true }, 1);
    expect([...store.keys()].every((k) => k.startsWith('data/users/u_9/'))).toBe(true);
  });

  it('部品がたりない・こわれているときは、読み込まない', async () => {
    const { db, store } = fakeDb();
    const b = makeBackend(db, 'u_1');
    const m = await b.write({ ...createInitialState('normal', 1), initialized: true }, 5);
    store.delete([...store.keys()].find((k) => k.includes('/parts/'))!);
    expect(await b.readState(m)).toBeNull();
  });

  it('消すと、目次も部品もなくなる', async () => {
    const { db, store } = fakeDb();
    const b = makeBackend(db, 'u_1');
    await b.write({ ...createInitialState('normal', 1), initialized: true }, 5);
    await b.clear();
    expect(store.size).toBe(0);
  });
});
