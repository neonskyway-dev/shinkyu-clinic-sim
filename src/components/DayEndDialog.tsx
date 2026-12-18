import { GOAL_DAYS, todaysExpenses, todaysLedger } from '../game/business';
import { formatMoney } from '../game/format';
import { useGame } from '../state/GameContext';
import { useCountUp } from './anim';
import { isClosedToday } from '../game/staffing';
import { sfx } from '../audio/sfx';

/** 1日の終わりの決算。経費を払って翌日へ進む。 */
export function DayEndDialog({ onClose, onDone }: { onClose: () => void; onDone?: () => void }) {
  const { state, dispatch } = useGame();
  const ledger = todaysLedger(state);
  const e = todaysExpenses(state);
  const after = state.clinic.money + (ledger.staffRevenue ?? 0) + (ledger.branchProfit ?? 0) - e.total;
  const closed = isClosedToday(state);
  const shown = useCountUp(Math.abs(ledger.profit), 700);
  const last = state.day === GOAL_DAYS && !state.chapter;

  return (
    <div className="modal" role="dialog" aria-labelledby="dayend-title">
      <div className="modal__card">
        <p className="home__eyebrow">{state.day} 日目の決算{closed ? '（休診日）' : ''}</p>
        <h2 id="dayend-title" className="modal__title">
          本日の収支 <span className={ledger.profit >= 0 ? 'plus' : 'minus'}>{ledger.profit >= 0 ? '+' : '−'}{formatMoney(shown)}</span>
        </h2>
        <dl className="ledger">
          <div><dt>院長の診療（{ledger.patients - (ledger.staffPatients ?? 0)} 名）</dt><dd className="plus">+{formatMoney(ledger.revenue - (ledger.staffRevenue ?? 0))}</dd></div>
          {state.staff.length > 0 && <div><dt>スタッフの診療（{ledger.staffPatients ?? 0} 名／来たい人 {ledger.demand ?? 0} 名）</dt><dd className="plus">+{formatMoney(ledger.staffRevenue ?? 0)}</dd></div>}
          {!!ledger.branchProfit && <div><dt>分院の利益</dt><dd className={ledger.branchProfit >= 0 ? 'plus' : 'minus'}>{ledger.branchProfit >= 0 ? '+' : '−'}{formatMoney(Math.abs(ledger.branchProfit))}</dd></div>}
          <div><dt><span className="tag tag--fixed">固定費</span>家賃・光熱費</dt><dd className="minus">−{formatMoney(e.rent)}</dd></div>
          {e.wages > 0 && <div><dt><span className="tag tag--fixed">固定費</span>人件費</dt><dd className="minus">−{formatMoney(e.wages)}</dd></div>}
          {e.loan > 0 && <div><dt><span className="tag tag--fixed">固定費</span>借入の返済</dt><dd className="minus">−{formatMoney(e.loan)}</dd></div>}
          <div><dt><span className="tag tag--var">変動費</span>消耗品</dt><dd className="minus">−{formatMoney(e.supplies)}</dd></div>
          <div className="ledger__total"><dt>支払い後の所持金</dt><dd className={after < 0 ? 'minus' : ''}>{formatMoney(after)}</dd></div>
        </dl>
        {state.biz.closedTomorrow && <p className="muted">明日は休診日です。予約は入りません。</p>}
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
            {last ? '支払って、第1章の成績へ' : '支払って翌日へ'}
          </button>
        </div>
      </div>
    </div>
  );
}
