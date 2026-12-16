/**
 * 選択肢の表示順をシャッフルする。シードが同じなら同じ順番になるので、
 * 再読み込みしても並びが変わらず、データ上の並び（正解が先頭など）も画面に出ない。
 */
function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function stableShuffle<T extends { id: string }>(items: readonly T[], seed: string): T[] {
  return [...items].sort((a, b) => hash(`${seed}:${a.id}`) - hash(`${seed}:${b.id}`));
}
