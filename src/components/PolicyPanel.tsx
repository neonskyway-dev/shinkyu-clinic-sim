import { formatMoney } from '../game/format';
import { CARDS, FATIGUE, FLYER, PRICES, activeEffects, directorCapacity, flyerActive, priced } from '../game/market';
import { FEE_PER_PATIENT, FEE_RETURN } from '../game/rules';
import { useGame } from '../state/GameContext';
import { sfx } from '../audio/sfx';
import { LoanPanel } from './LoanPanel';

/** 経営の方針：料金・集客・営業時間・休診日。 */
export function PolicyPanel() {
  const { state, dispatch } = useGame();
  const { biz, clinic, director } = state;
  const playing = state.status === 'playing';
  const tired = director.fatigue >= FATIGUE.worn ? 'くたくた（満足度 −7）' : director.fatigue >= FATIGUE.tired ? '疲れぎみ（満足度 −3）' : director.fatigue >= 35 ? '少し疲れている' : '元気';
  const effects = activeEffects(state);
  return (
    <>
      {effects.length > 0 && (
        <section className="panel" aria-labelledby="pol-eff">
          <h2 id="pol-eff" className="panel__title">いま続いていること</h2>
          <ul className="effects">
            {effects.map((e) => (
              <li key={e.id}>
                <b>{e.label}</b>
                <span>
                  {e.demand ? `来院 ${e.demand >= 1 ? '+' : '−'}${Math.round(Math.abs(e.demand - 1) * 100)}%　` : ''}
                  {e.satisfaction ? `満足度 ${e.satisfaction > 0 ? '+' : '−'}${Math.abs(e.satisfaction)}　` : ''}
                  あと{e.until - state.day + 1}日
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="panel" aria-labelledby="pol-price">
        <div className="panel__head">
          <h2 id="pol-price" className="panel__title">料金</h2>
          <span className="muted">初診 {formatMoney(priced(state, FEE_PER_PATIENT))}／再診 {formatMoney(priced(state, FEE_RETURN))}</span>
        </div>
        <div className="choice-row" role="radiogroup" aria-label="料金">
          {PRICES.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={biz.price === p.id}
              className={`choice${biz.price === p.id ? ' is-on' : ''}`}
              disabled={!playing}
              onClick={() => { sfx.select(); dispatch({ type: 'setPrice', price: p.id }); }}
            >
              <b>{p.label}</b>
              <small>{p.description}</small>
            </button>
          ))}
        </div>
      </section>

      <section className="panel" aria-labelledby="pol-ads">
        <div className="panel__head">
          <h2 id="pol-ads" className="panel__title">集客</h2>
          <span className="muted">所持金 {formatMoney(clinic.money)}</span>
        </div>
        <ul className="shop">
          <li className="shop__item">
            <span className="shop__icon" aria-hidden="true">📰</span>
            <div className="shop__info">
              <p className="shop__name">チラシをまく</p>
              <p className="shop__desc">{FLYER.days}日間、来院が増える。通院をやめた方が、また来てくれることも。</p>
            </div>
            <div className="shop__buy">
              <span className="shop__cost">{formatMoney(FLYER.cost)}</span>
              {flyerActive(state) ? (
                <span className="shop__owned">あと{biz.flyerUntil - state.day + 1}日</span>
              ) : (
                <button type="button" className="btn btn--small" disabled={!playing || clinic.money < FLYER.cost} onClick={() => { sfx.pay(); dispatch({ type: 'buyFlyer' }); }}>まく</button>
              )}
            </div>
          </li>
          <li className={`shop__item${biz.cards ? ' is-owned' : ''}`}>
            <span className="shop__icon" aria-hidden="true">💌</span>
            <div className="shop__info">
              <p className="shop__name">紹介カードを置く</p>
              <p className="shop__desc">よく満足した患者さんが、知り合いを紹介してくれることがある（ずっと続く）。</p>
            </div>
            <div className="shop__buy">
              <span className="shop__cost">{formatMoney(CARDS.cost)}</span>
              {biz.cards ? (
                <span className="shop__owned">設置済み</span>
              ) : (
                <button type="button" className="btn btn--small" disabled={!playing || clinic.money < CARDS.cost} onClick={() => { sfx.pay(); dispatch({ type: 'buyCards' }); }}>置く</button>
              )}
            </div>
          </li>
        </ul>
      </section>

      <section className="panel" aria-labelledby="pol-work">
        <div className="panel__head">
          <h2 id="pol-work" className="panel__title">働き方</h2>
          <span className="muted">院長が診られる数：1日 {directorCapacity(state)}名</span>
        </div>
        <div className="fatigue" aria-label={`院長の疲れ ${director.fatigue}／100。${tired}`}>
          <span className="fatigue__label">院長の疲れ</span>
          <span className="fatigue__bar"><span style={{ width: `${director.fatigue}%` }} data-level={director.fatigue >= FATIGUE.worn ? 'worn' : director.fatigue >= FATIGUE.tired ? 'tired' : 'ok'} /></span>
          <span className="fatigue__text">{tired}</span>
        </div>
        <div className="choice-row" role="radiogroup" aria-label="営業時間">
          <button type="button" role="radio" aria-checked={biz.hours === 'normal'} className={`choice${biz.hours === 'normal' ? ' is-on' : ''}`} disabled={!playing} onClick={() => { sfx.select(); dispatch({ type: 'setHours', hours: 'normal' }); }}>
            <b>いつもどおり</b>
            <small>無理のない営業時間。</small>
          </button>
          <button type="button" role="radio" aria-checked={biz.hours === 'long'} className={`choice${biz.hours === 'long' ? ' is-on' : ''}`} disabled={!playing} onClick={() => { sfx.select(); dispatch({ type: 'setHours', hours: 'long' }); }}>
            <b>夕方までのばす</b>
            <small>受け入れ +1（最大7名）。そのぶん疲れがたまりやすい。翌日の予約から。</small>
          </button>
        </div>
        <label className="check-line">
          <input type="checkbox" checked={biz.closedTomorrow} disabled={!playing} onChange={(e) => dispatch({ type: 'setClosedTomorrow', closed: e.target.checked })} />
          <span>
            <b>明日を休診日にする</b>
            <small>予約を入れず、ゆっくり休む（疲れが大きく回復）。家賃や人件費はかかります。</small>
          </span>
        </label>
      </section>
      <LoanPanel />
    </>
  );
}
