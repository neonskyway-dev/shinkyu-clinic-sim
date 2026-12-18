import { useEffect, useRef, useState, type ReactNode } from 'react';
import { GLOSSARY, getTerm } from '../data/glossary';

/** むずかしい言葉：点線の下線つきで出し、押すと短い説明が出る。 */
export function Term({ id, children }: { id: string; children?: ReactNode }) {
  const term = getTerm(id);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', close);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', close);
    };
  }, [open]);
  if (!term) return <>{children}</>;
  return (
    <span className="term" ref={ref}>
      <button type="button" className="term__word" aria-expanded={open} onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}>
        {children ?? term.word}
        <span className="term__q" aria-hidden="true">?</span>
      </button>
      {open && (
        <span className="term__pop" role="note">
          <b>{term.word}{term.kana ? `（${term.kana}）` : ''}</b>
          {term.text}
        </span>
      )}
    </span>
  );
}

/** 文の中に出てくる用語（最初の1回ずつ）に、説明を付ける。 */
export function WithTerms({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let rest = text;
  const used = new Set<string>();
  let key = 0;
  for (;;) {
    let best: { i: number; id: string; word: string } | null = null;
    for (const t of GLOSSARY) {
      if (used.has(t.id)) continue;
      const i = rest.indexOf(t.word);
      if (i >= 0 && (!best || i < best.i || (i === best.i && t.word.length > best.word.length))) best = { i, id: t.id, word: t.word };
    }
    if (!best) break;
    if (best.i > 0) parts.push(rest.slice(0, best.i));
    parts.push(<Term key={key++} id={best.id} />);
    used.add(best.id);
    rest = rest.slice(best.i + best.word.length);
  }
  parts.push(rest);
  return <>{parts}</>;
}
