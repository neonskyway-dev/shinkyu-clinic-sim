import { useEffect, useRef } from 'react';

/**
 * 結果が出た瞬間に、その結果の場所までスクロールする。
 * 画面を開いた時点ですでに結果がある（見返しているだけ）なら動かさない。
 */
export function useRevealOnDone<T extends HTMLElement>(done: boolean) {
  const ref = useRef<T>(null);
  const initiallyDone = useRef(done);
  useEffect(() => {
    if (!done || initiallyDone.current) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    // 描画が終わってから動かす
    const t = window.setTimeout(() => ref.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }), 60);
    return () => window.clearTimeout(t);
  }, [done]);
  return ref;
}
