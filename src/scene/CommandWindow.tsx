import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { ChoiceList } from './ChoiceList';

export interface CommandItem {
  id: string;
  label: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
  /** 聞き終えた質問など（押せないが、薄く残す） */
  done?: boolean;
  /** 先へ進む大事なコマンド（色をつける） */
  primary?: boolean;
  title?: string;
}

export interface CommandSection {
  id: string;
  title?: ReactNode;
  meta?: ReactNode;
  items: CommandItem[];
  /** 長くなる一覧は、窓の中でスクロールする */
  scroll?: boolean;
}

/**
 * RPG のコマンド窓。▶ のカーソルは、マウスを乗せる／上下キーで動かす。Enter で決定。
 * 会話の窓（直前のせりふ）は下に残したまま、この窓を重ねて出す。
 */
export function CommandWindow({ sections, hint, label }: { sections: CommandSection[]; hint?: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);

  // 開いたら、最初に押せるコマンドにカーソルを置く
  useEffect(() => {
    const first = ref.current?.querySelector<HTMLButtonElement>('.cmd__item:not(:disabled)');
    first?.focus({ preventScroll: true });
  }, []);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const items = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('.cmd__item:not(:disabled)') ?? []);
    if (!items.length) return;
    e.preventDefault();
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
    items[next].focus();
    items[next].scrollIntoView({ block: 'nearest' });
  };

  return (
    <div className="cmd" ref={ref} role="menu" aria-label={label} onKeyDown={onKey} onClick={(e) => e.stopPropagation()}>
      {sections.map((sec) => {
        const items = sec.items.map((it) => (
          <li key={it.id}>
            <button
              type="button"
              role="menuitem"
              className={`cmd__item${it.primary ? ' cmd__item--primary' : ''}${it.done ? ' is-done' : ''}`}
              disabled={it.disabled || it.done}
              title={it.title}
              onClick={it.onSelect}
            >
              {it.label}
            </button>
          </li>
        ));
        return (
          <section key={sec.id} className={`cmd__sec${sec.scroll ? ' cmd__sec--scroll' : ''}`}>
            {(sec.title || sec.meta) && (
              <p className="cmd__head">
                <span className="cmd__title">{sec.title}</span>
                {sec.meta && <span className="cmd__meta">{sec.meta}</span>}
              </p>
            )}
            {sec.scroll ? (
              <ChoiceList count={sec.items.length} className="cmd__list cmd__list--scroll">
                {items}
              </ChoiceList>
            ) : (
              <ul className="cmd__list">{items}</ul>
            )}
          </section>
        );
      })}
      {hint && <p className="cmd__hint">{hint}</p>}
    </div>
  );
}

/** のこり回数の玉（●●○） */
export function Pips({ total, left }: { total: number; left: number }) {
  return (
    <span className="cmd__pips" aria-label={`あと ${left} 回`}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < left ? 'is-left' : ''} aria-hidden="true" />
      ))}
    </span>
  );
}
