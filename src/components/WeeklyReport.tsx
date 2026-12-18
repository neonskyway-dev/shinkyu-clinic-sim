import { useState } from 'react';
import { WEEKLY_GOALS, getWeeklyGoal, goalAchieved } from '../data/weeklyGoals';
import { formatMoney } from '../game/format';
import { kpiOf, weekRows } from '../game/kpi';
import { useGame } from '../state/GameContext';
import { sfx } from '../audio/sfx';

const signed = (n: number) => `${n >= 0 ? '+' : '−'}${formatMoney(Math.abs(n))}`;

/** 週の決算：7日ごとに、先週の数字をふり返り、次の週の目標を1つ選ぶ。 */
export function WeeklyReport() {
  const { state, dispatch } = useGame();
  const week = state.week.pending;
  const [goal, setGoal] = useState<string>(state.week.goal ?? 'care');
  if (week === null) return null;
  const k = kpiOf(weekRows(state, week));
  const before = kpiOf(weekRows(state, week - 1));
  const g = getWeeklyGoal(state.week.goal);
  const achieved = goalAchieved(state, state.week.goal, week);
  const diff = (now: number, prev: number, unit = '') => (before.days ? <small className={now >= prev ? 'plus' : 'minus'}>（前の週より {now >= prev ? '+' : '−'}{Math.abs(Math.round(now - prev)).toLocaleString('ja-JP')}{unit}）</small> : null);
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="week-title">
      <div className="modal__card modal__card--wide">
        <p className="home__eyebrow">第 {week} 週の決算</p>
        <h2 id="week-title" className="modal__title">
          今週の利益 <span className={k.profit >= 0 ? 'plus' : 'minus'}>{signed(k.profit)}</span>
        </h2>
        <dl className="ledger">
          <div><dt>売上</dt><dd>{formatMoney(k.revenue)} {diff(k.revenue, before.revenue, '円')}</dd></div>
          <div><dt>来院</dt><dd>{k.patients}名 {diff(k.patients, before.patients, '名')}</dd></div>
          <div><dt>1人あたりの売上（客単価）</dt><dd>{formatMoney(k.perPatient)}</dd></div>
          <div><dt>再来率／稼働率</dt><dd>{Math.round(k.repeatRate * 100)}%／{Math.round(k.utilization * 100)}%</dd></div>
          {k.satisfaction !== null && <div><dt>満足度の平均</dt><dd>{k.satisfaction}</dd></div>}
        </dl>
        {g ? (
          <p className={`week-goal${achieved ? ' is-done' : ''}`}>
            <b>今週の目標「{g.label}」</b>
            {g.format(g.value(state, week))}（目安 {g.format(g.target(state, week))}）
            <span>{achieved ? `達成！ ごほうび ${formatMoney(g.reward)}` : 'あと一歩でした。'}</span>
          </p>
        ) : (
          <p className="muted">週のはじめに目標を1つ決めると、達成したときにごほうびが出ます。</p>
        )}
        <h3 className="modal__sub">次の週の目標</h3>
        <div className="choice-row choice-row--goals" role="radiogroup" aria-label="次の週の目標">
          {WEEKLY_GOALS.map((x) => (
            <button key={x.id} type="button" role="radio" aria-checked={goal === x.id} className={`choice${goal === x.id ? ' is-on' : ''}`} onClick={() => { sfx.select(); setGoal(x.id); }}>
              <b>{x.label}</b>
              <small>{x.format(x.target(state, week + 1))} 以上・ごほうび {formatMoney(x.reward)}</small>
            </button>
          ))}
        </div>
        <p className="muted week-hint">{getWeeklyGoal(goal)?.hint}</p>
        <div className="modal__actions">
          <button type="button" className="btn btn--primary" onClick={() => { sfx.pay(); dispatch({ type: 'closeWeek', goal }); }}>
            この目標で、次の週へ
          </button>
        </div>
      </div>
    </div>
  );
}
