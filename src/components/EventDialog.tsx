import { getEvent, type Outcome } from '../data/events';
import { formatMoney } from '../game/format';
import { canChoose } from '../game/events';
import { useGame } from '../state/GameContext';
import { sfx } from '../audio/sfx';

/** 結果を、短いことばで（何がどう変わったか） */
function outcomeTags(o: Outcome): string[] {
  const tags: string[] = [];
  if (o.money) tags.push(`所持金 ${o.money > 0 ? '+' : '−'}${formatMoney(Math.abs(o.money))}`);
  if (o.fatigue) tags.push(o.fatigue > 0 ? '院長の疲れ ↑' : '院長の疲れ ↓');
  if (o.exp) tags.push(`院長の経験 +${o.exp}`);
  if (o.staffExp) tags.push('スタッフが成長');
  if (o.review) tags.push('よい口コミが1件');
  if (o.branch) tags.push(o.branch > 0 ? '分院の調子 ↑' : '分院の調子 ↓');
  if (o.effect) {
    const e = o.effect;
    const parts = [e.demand ? `来院 ${e.demand >= 1 ? '+' : '−'}${Math.round(Math.abs(e.demand - 1) * 100)}%` : '', e.satisfaction ? `満足度 ${e.satisfaction > 0 ? '+' : '−'}${Math.abs(e.satisfaction)}` : ''].filter(Boolean);
    tags.push(`${e.days}日間：${parts.join('・')}`);
  }
  return tags;
}

/** 朝の出来事。どうするかを選ぶと、結果が出る。 */
export function EventDialog() {
  const { state, dispatch } = useGame();
  const ev = state.event && getEvent(state.event.id);
  if (!state.event || !ev) return null;
  const chosen = ev.choices.find((c) => c.id === state.event?.choice);
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="event-title">
      <div className="modal__card modal__card--wide event">
        <p className="home__eyebrow">{ev.branch ? '分院からの相談' : '今朝の出来事'}</p>
        <h2 id="event-title" className="event__title">{ev.title}</h2>
        {ev.text.map((t) => <p key={t} className="event__text">{t}</p>)}
        {chosen ? (
          <>
            <p className="event__result">{chosen.result}</p>
            {outcomeTags(chosen.outcome).length > 0 && (
              <ul className="event__tags">{outcomeTags(chosen.outcome).map((t) => <li key={t}>{t}</li>)}</ul>
            )}
            <div className="modal__actions">
              <button type="button" className="btn btn--primary" onClick={() => { sfx.select(); dispatch({ type: 'dismissEvent' }); }}>診療をはじめる</button>
            </div>
          </>
        ) : (
          <div className="event__choices">
            {ev.choices.map((c) => {
              const ok = canChoose(state, ev.id, c.id);
              return (
                <button key={c.id} type="button" className="choice" disabled={!ok} onClick={() => { sfx.select(); dispatch({ type: 'chooseEvent', choiceId: c.id }); }}>
                  <b>{c.label}</b>
                  <small>{ok ? c.note : `${c.note}（お金が足りません）`}</small>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
