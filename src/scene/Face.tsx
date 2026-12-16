import { useEffect, useState } from 'react';
import { EXPRESSIONS, exprFor, faceUrl, type Mood } from './expression';

const BASE = import.meta.env.BASE_URL;
const preloaded = new Set<string>();

function preload(id: string) {
  if (preloaded.has(id)) return;
  preloaded.add(id);
  EXPRESSIONS.forEach((e) => {
    const img = new Image();
    img.src = faceUrl(BASE, id, e);
  });
}

interface Props {
  id: string;
  mood: Mood;
  /** しゃべっている間、口をぱくぱくさせる */
  talking?: boolean;
  /** 話し手なら明るく、跳ねる */
  active?: boolean;
  /** 発言が変わるたびに増やすと、はずむ動きをやり直す */
  bounceKey?: string | number;
  className?: string;
}

/** 表情の入れ替え・まばたき・口パクで動く顔グラフィック。 */
export function Face({ id, mood, talking = false, active = true, bounceKey, className = '' }: Props) {
  const [open, setOpen] = useState(false);
  const [blink, setBlink] = useState(false);

  useEffect(() => preload(id), [id]);

  useEffect(() => {
    if (!talking) {
      setOpen(false);
      return;
    }
    const t = window.setInterval(() => setOpen((o) => !o), 150);
    return () => window.clearInterval(t);
  }, [talking]);

  useEffect(() => {
    let t: number;
    const loop = () => {
      t = window.setTimeout(() => {
        setBlink(true);
        t = window.setTimeout(() => {
          setBlink(false);
          loop();
        }, 130);
      }, 2200 + Math.random() * 2800);
    };
    loop();
    return () => window.clearTimeout(t);
  }, []);

  const expr = exprFor(mood, open, blink);
  return (
    <div className={`face ${active ? 'is-active' : ''} ${className}`}>
      <div key={active ? bounceKey : 'idle'} className={`face__inner${active ? ' face__inner--pop' : ''}`}>
        <img src={faceUrl(BASE, id, expr)} alt="" draggable={false} />
      </div>
    </div>
  );
}
