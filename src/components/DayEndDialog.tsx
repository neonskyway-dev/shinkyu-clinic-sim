import { GOAL_DAYS, todaysExpenses, todaysLedger } from '../game/business';
import { formatMoney } from '../game/format';
import { useGame } from '../state/GameContext';
import { useCountUp } from './anim';
import { sfx } from '../audio/sfx';

/** 1日の終わりの決算。経費を払って翌日へ進む。 */
export function DayEndDialog({ onClose, onDone }: { onClose: () => void; onDone?: () => void }) {
  const { state, dispatch } = useGame();
  const ledger = todaysLedger(state);
  const e = todaysExpenses(state);
  const after = state.clinic.money - e.total;
  const shown = useCountUp(Math.abs(ledger.profit), 700);
  const last = state.day >= GOAL_DAYS;

  return (
    <div className="modal" role="dialog" aria-labelledby="dayend-title">
      <div className="modal__card">
        <p className="home__eyebrow">{state.day} 日目の決算</p>
        <h2 id="dayend-title" className="modal__title">
          本日の収支 <span className={ledger.profit >= 0 ? 'plus' : 'minus'}>{ledger.profit >= 0 ? '+' : '−'}{formatMoney(shown)}</span>
        </h2>
        <dl className="ledger">
          <div><dt>診療報酬（{ledger.patients} 名）</dt><dd className="plus">+{formatMoney(ledger.revenue)}</dd></div>
          <div><dt>家賃・光熱費</dt><dd className="minus">−{formatMoney(e.rent)}</dd></div>
          <div><dt>消耗品</dt><dd className="minus">−{formatMoney(e.supplies)}</dd></div>
          {e.wages > 0 && <div><dt>スタッフの日給</dt><dd className="minus">−{formatMoney(e.wages)}</dd></div>}
          <div className="ledger__total"><dt>支払い後の所持金</dt><dd className={after < 0 ? 'minus' : ''}>{formatMoney(after)}</dd></div>
        </dl>
        {after < 0 && <p className="modal__warn">所持金が足りません。このまま1日を終えると、閉院になります。</p>}
        <div className="modal__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>まだ終えない</button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              sfx.pay();
              dispatch({ type: 'endDay' });
              onDone?.();
              onClose();
            }}
          >
            {last ? '30日間の営業を終える' : '支払って翌日へ'}
          </button>
        </div>
      </div>
    </div>
  );
}
