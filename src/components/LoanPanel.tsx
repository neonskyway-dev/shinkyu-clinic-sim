import { formatMoney } from '../game/format';
import { LOANS, canBorrow, loanTotal, payoffAmount } from '../game/loan';
import { useGame } from '../state/GameContext';
import { sfx } from '../audio/sfx';
import { Term } from './Term';

/** 借入と返済。 */
export function LoanPanel() {
  const { state, dispatch } = useGame();
  const loan = state.biz.loan;
  const playing = state.status === 'playing';
  const payoff = payoffAmount(state);
  return (
    <section className="panel" aria-labelledby="pol-loan">
      <div className="panel__head">
        <h2 id="pol-loan" className="panel__title"><Term id="loan">借入</Term></h2>
        {loan && <span className="muted">返済中：あと{loan.daysLeft}日</span>}
      </div>
      {loan ? (
        <>
          <p className="muted">毎日 {formatMoney(loan.daily)} を返しています（あと {loan.daysLeft} 日・残り {formatMoney(loan.daily * loan.daysLeft)}）。</p>
          <button
            type="button"
            className="btn btn--small"
            disabled={!playing || state.clinic.money < payoff}
            onClick={() => {
              if (window.confirm(`残りをまとめて返しますか？（${formatMoney(payoff)}）`)) { sfx.pay(); dispatch({ type: 'repayLoan' }); }
            }}
          >
            まとめて返す（{formatMoney(payoff)}）
          </button>
        </>
      ) : (
        <ul className="shop">
          {LOANS.map((l) => (
            <li key={l.id} className="shop__item">
              <span className="shop__icon" aria-hidden="true">🏦</span>
              <div className="shop__info">
                <p className="shop__name">{l.label}　{formatMoney(l.principal)}</p>
                <p className="shop__desc">毎日 {formatMoney(l.daily)} × {l.days}日で返す（返す総額 {formatMoney(loanTotal(l))}・利息 {formatMoney(loanTotal(l) - l.principal)}）</p>
              </div>
              <div className="shop__buy">
                <button
                  type="button"
                  className="btn btn--small"
                  disabled={!playing || !canBorrow(state, l.id)}
                  onClick={() => {
                    if (window.confirm(`${formatMoney(l.principal)} を借りますか？毎日 ${formatMoney(l.daily)} の返済が ${l.days} 日間つづきます。`)) { sfx.pay(); dispatch({ type: 'takeLoan', id: l.id }); }
                  }}
                >
                  {state.clinic.rankLevel < l.minRank ? `ランク${l.minRank}から` : '借りる'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
