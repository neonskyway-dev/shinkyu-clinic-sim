import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * 会話の選択肢の一覧。枠より長いときは、下に「ほかにも あと○つ」を出して、
 * スクロールできることに気づけるようにする（押すと下へ送る）。
 */
export function ChoiceList({ children, count, className = 'dlg__choices' }: { children: ReactNode; count: number; className?: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const [hidden, setHidden] = useState(0);

  const measure = useCallback(() => {
    const ul = ref.current;
    if (!ul) return;
    const bottom = ul.getBoundingClientRect().bottom;
    // 下の端より下にある選択肢の数（半分以上隠れているもの）
    let n = 0;
    for (const li of Array.from(ul.children)) {
      const r = li.getBoundingClientRect();
      if (r.top + r.height / 2 > bottom) n++;
    }
    setHidden(n);
  }, []);

  useEffect(() => {
    measure();
    const ul = ref.current;
    if (!ul) return;
    const ro = new ResizeObserver(measure);
    ro.observe(ul);
    // 選択肢の出だしのアニメーションが終わってから、もう一度はかる
    const t = window.setTimeout(measure, 400);
    return () => {
      ro.disconnect();
      window.clearTimeout(t);
    };
  }, [measure, count]);

  const more = () => ref.current?.scrollBy({ top: ref.current.clientHeight * 0.7, behavior: 'smooth' });

  return (
    <>
      <ul className={className} ref={ref} onScroll={measure}>
        {children}
      </ul>
      {hidden > 0 && (
        <button type="button" className="dlg__more" onClick={more}>
          ▼ ほかにも あと{hidden}つ
        </button>
      )}
    </>
  );
}
