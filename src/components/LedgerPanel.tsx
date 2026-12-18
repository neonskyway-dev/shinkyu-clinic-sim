import { GOAL_DAYS, dailyRent } from '../game/business';
import { formatMoney } from '../game/format';
import { useGame } from '../state/GameContext';

/** 目標と、日ごとの収支。 */
export function LedgerPanel() {
  const { state } = useGame();
  const recent = state.ledger.slice(-7).reverse();
  const total = state.ledger.reduce((s, l) => s + l.profit, 0);
  const left = GOAL_DAYS - state.day + 1;
  const chapter1 = state.day <= GOAL_DAYS;
  return (
    <section className="panel" aria-labelledby="ledger-title">
      <div className="panel__head">
        <h2 id="ledger-title" className="panel__title">収支と目標</h2>
        <span className="muted">{chapter1 ? `第1章 残り ${left} 日` : `${state.day}日目`}</span>
      </div>
      <p className="muted">
        {chapter1 ? `はじめの${GOAL_DAYS}日間（第1章）の終わりに、成績が出ます。そのあとも営業は続きます。` : '期限のない営業です。週の目標や実績をめざして、院を育てましょう。'}毎日 {formatMoney(dailyRent(state))} の家賃・光熱費がかかり、所持金が尽きると閉院です。満足できなかった患者さんは通院をやめ、口コミの評判がよいほど新しい患者さんが増えます。
      </p>
      {chapter1 && <div className="goal-bar" aria-label={`${state.day}日目／${GOAL_DAYS}日`}>
        <span style={{ width: `${Math.min(100, ((state.day - 1) / GOAL_DAYS) * 100)}%` }} />
      </div>}
      {recent.length > 0 && (
        <table className="ledger-table">
          <thead>
            <tr><th>日</th><th>患者</th><th>売上</th><th>経費</th><th>収支</th></tr>
          </thead>
          <tbody>
            {recent.map((l) => (
              <tr key={l.day}>
                <td>{l.day}日目</td>
                <td>{l.patients}名</td>
                <td>{formatMoney(l.revenue)}</td>
                <td>{formatMoney(l.expenses)}</td>
                <td className={l.profit >= 0 ? 'plus' : 'minus'}>{l.profit >= 0 ? '+' : '−'}{formatMoney(Math.abs(l.profit))}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr><td colSpan={4}>これまでの合計</td><td className={total >= 0 ? 'plus' : 'minus'}>{total >= 0 ? '+' : '−'}{formatMoney(Math.abs(total))}</td></tr>
          </tfoot>
        </table>
      )}
    </section>
  );
}
