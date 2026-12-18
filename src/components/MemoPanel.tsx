import { useState } from 'react';
import { MEMOS } from '../data/memos';
import { useGame } from '../state/GameContext';

/** 経営メモ：遊んでいるうちに増えていく、経営の考え方のノート。 */
export function MemoPanel() {
  const { state } = useGame();
  const have = MEMOS.filter((m) => state.memos.includes(m.id));
  const [open, setOpen] = useState<string | null>(state.memos[state.memos.length - 1] ?? null);
  return (
    <section className="panel" aria-labelledby="memo-title">
      <div className="panel__head">
        <h2 id="memo-title" className="panel__title">経営メモ</h2>
        <span className="muted">{have.length}／{MEMOS.length}</span>
      </div>
      <p className="muted">院を続けるうちに気づいたことが、ここに書き足されます。ゲーム向けにやさしくした考え方で、実際の経営の助言ではありません。</p>
      {have.length === 0 && <p className="muted">まだ何も書かれていません。まずは1日を終えてみましょう。</p>}
      <ul className="memos">
        {have.map((m) => (
          <li key={m.id} className={`memo${open === m.id ? ' is-open' : ''}`}>
            <button type="button" className="memo__head" aria-expanded={open === m.id} onClick={() => setOpen(open === m.id ? null : m.id)}>
              <span aria-hidden="true">✎</span>{m.title}
            </button>
            {open === m.id && (
              <div className="memo__body">
                {m.body.map((t) => <p key={t}>{t}</p>)}
                <p className="memo__game"><b>このゲームでは</b>{m.inGame}</p>
              </div>
            )}
          </li>
        ))}
        {have.length < MEMOS.length && <li className="memo memo--locked">？？？（あと {MEMOS.length - have.length} 枚）</li>}
      </ul>
    </section>
  );
}
