import { useEffect, useRef, useState } from 'react';

/** 数字が 0 から目標値まで、勢いよく増えていく。 */
export function useCountUp(target: number, ms = 900): number {
  const [v, setV] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setV(target);
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      setV(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, ms]);
  return v;
}

const CONFETTI_COLORS = ['#e9b44c', '#7f9a86', '#c98f7a', '#8aa0b8', '#d8b78a', '#fffaf0'];

/** お祝いの紙吹雪（CSSだけで動く）。 */
export function Confetti({ count = 36 }: { count?: number }) {
  const pieces = Array.from({ length: count }, (_, i) => {
    const r = (n: number) => ((i * 9301 + n * 49297) % 233280) / 233280; // 毎回同じ見た目になる擬似乱数
    return {
      left: `${Math.round(r(1) * 100)}%`,
      delay: `${(r(2) * 0.6).toFixed(2)}s`,
      dur: `${(1.8 + r(3) * 1.6).toFixed(2)}s`,
      drift: `${Math.round((r(4) - 0.5) * 120)}px`,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      rot: `${Math.round(r(5) * 720)}deg`,
    };
  });
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <i
          key={i}
          style={{ left: p.left, animationDelay: p.delay, animationDuration: p.dur, background: p.color, ['--drift' as string]: p.drift, ['--rot' as string]: p.rot }}
        />
      ))}
    </div>
  );
}

/** 画面を斜めに横切る、見出しの帯（「問診スタート！」など）。 */
export function CutIn({ text, sub, onDone, ms = 1500 }: { text: string; sub?: string; onDone?: () => void; ms?: number }) {
  useEffect(() => {
    const t = window.setTimeout(() => onDone?.(), ms);
    return () => window.clearTimeout(t);
  }, [onDone, ms]);
  return (
    <div className="cutin" style={{ animationDuration: `${ms}ms` }} aria-live="polite">
      <div className="cutin__band">
        {sub && <small>{sub}</small>}
        <strong>{text}</strong>
      </div>
    </div>
  );
}
