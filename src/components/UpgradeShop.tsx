import { UPGRADES, canBuyUpgrade, hasUpgrade } from '../game/business';
import { formatMoney } from '../game/format';
import { useGame } from '../state/GameContext';

/** 設備ごとの絵（見た目だけ。データとは分けておく） */
const ICONS: Record<string, string> = { waiting: '🛋️', shop: '🧴', web: '💻', staff: '🙋', bed2: '🛏️' };

/** 設備投資・スタッフの雇用。 */
export function UpgradeShop() {
  const { state, dispatch } = useGame();
  const { clinic } = state;
  return (
    <section className="panel" aria-labelledby="shop-title">
      <div className="panel__head">
        <h2 id="shop-title" className="panel__title">設備投資</h2>
        <span className="muted">所持金 {formatMoney(clinic.money)}</span>
      </div>
      <ul className="shop">
        {UPGRADES.map((u) => {
          const owned = hasUpgrade(clinic, u.id);
          const lockedRank = clinic.rankLevel < (u.minRank ?? 1);
          const lockedStage = state.stage < (u.minStage ?? 1);
          return (
            <li key={u.id} className={`shop__item${owned ? ' is-owned' : ''}`}>
              <span className="shop__icon" aria-hidden="true">{ICONS[u.id] ?? '🛠️'}</span>
              <div className="shop__info">
                <p className="shop__name">{u.label}</p>
                <p className="shop__desc">{u.description}</p>
              </div>
              <div className="shop__buy">
                <span className="shop__cost">{formatMoney(u.cost)}</span>
                {owned ? (
                  <span className="shop__owned">導入済み</span>
                ) : (
                  <button
                    type="button"
                    className="btn btn--small"
                    disabled={!canBuyUpgrade(clinic, u.id, state.stage) || state.status !== 'playing'}
                    onClick={() => {
                      if (window.confirm(`${u.label}（${formatMoney(u.cost)}）を導入しますか？`)) dispatch({ type: 'buyUpgrade', id: u.id });
                    }}
                  >
                    {lockedStage ? '移転してから' : lockedRank ? `ランク${u.minRank}から` : '導入する'}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
