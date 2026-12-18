import { kpiOf, recentRows } from '../game/kpi';
import { formatMoney } from '../game/format';
import { demand, seasonOf } from '../game/market';
import { useGame } from '../state/GameContext';
import { ProfitChart } from './ProfitChart';
import { Term } from './Term';

const pct = (n: number) => `${Math.round(n * 100)}%`;

/** 経営の数字（直近7日）。売上を「人数×客単価」に分けて見せ、損益分岐点も出す。 */
export function KpiPanel() {
  const { state } = useGame();
  const rows = recentRows(state, 7);
  const k = kpiOf(rows);
  if (rows.length === 0) {
    return (
      <section className="panel">
        <h2 className="panel__title">経営の数字</h2>
        <p className="muted">1日目の決算を終えると、ここに売上や患者数の内訳が出ます。</p>
      </section>
    );
  }
  const perDay = k.patients / k.days;
  return (
    <section className="panel" aria-labelledby="kpi-title">
      <div className="panel__head">
        <h2 id="kpi-title" className="panel__title">経営の数字</h2>
        <span className="muted">直近 {k.days} 日・{seasonOf(state.day).label}</span>
      </div>
      <p className="kpi-formula" aria-label="売上の内訳">
        <span><small>売上</small><b>{formatMoney(k.revenue)}</b></span>
        <i aria-hidden="true">＝</i>
        <span><small>患者数</small><b>{k.patients}名</b></span>
        <i aria-hidden="true">×</i>
        <span><small>客単価</small><b>{formatMoney(k.perPatient)}</b></span>
      </p>
      <dl className="kpis">
        <div><dt><Term id="unitPrice">客単価</Term>（1人あたりの売上）</dt><dd>{formatMoney(k.perPatient)}</dd></div>
        <div><dt>利益（売上−経費）</dt><dd className={k.profit >= 0 ? 'plus' : 'minus'}>{k.profit >= 0 ? '+' : '−'}{formatMoney(Math.abs(k.profit))}</dd></div>
        <div><dt>はじめての方／再診</dt><dd>{k.newPatients}名／{k.returnPatients}名</dd></div>
        <div><dt><Term id="repeatRate">再来率</Term></dt><dd>{pct(k.repeatRate)}</dd></div>
        <div><dt><Term id="occupancy">稼働率</Term></dt><dd>{pct(k.utilization)}</dd></div>
        <div><dt><Term id="fixedCost">固定費</Term>（1日）</dt><dd>{formatMoney(k.fixedPerDay)}</dd></div>
        <div><dt><Term id="variableCost">変動費</Term>（1人）</dt><dd>{formatMoney(k.variablePerPatient)}</dd></div>
        <div>
          <dt><Term id="breakEven">損益分岐点</Term></dt>
          <dd>{k.breakEven === null ? '―' : <>1日 {k.breakEven}名<small className={perDay >= k.breakEven ? 'plus' : 'minus'}>（いま {perDay.toFixed(1)}名）</small></>}</dd>
        </div>
        {state.staff.length > 0 && <div><dt>来たい人（スタッフが診る）</dt><dd>1日 約{demand(state)}名</dd></div>}
      </dl>
      <ProfitChart rows={recentRows(state, 14)} />
    </section>
  );
}
