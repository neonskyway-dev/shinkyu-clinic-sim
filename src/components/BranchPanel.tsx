import { getTherapist } from '../data/staff';
import { BRANCH, branchDaily, canOpenBranch } from '../game/branch';
import { formatMoney } from '../game/format';
import { useGame } from '../state/GameContext';
import { sfx } from '../audio/sfx';
import { Face } from '../scene/Face';

/** 分院：育ったスタッフにまかせて、もう1つの院を開く。 */
export function BranchPanel() {
  const { state, dispatch } = useGame();
  const b = state.branch;
  const playing = state.status === 'playing';
  if (state.stage < BRANCH.minStage && !b) return null;
  if (b) {
    const m = getTherapist(b.managerId);
    const daily = branchDaily(state);
    const mood = b.health >= 75 ? 'とても順調' : b.health >= 50 ? 'まずまず' : b.health >= 35 ? '少し心配' : 'うまくいっていない';
    return (
      <section className="panel" aria-labelledby="branch-title">
        <div className="panel__head">
          <h2 id="branch-title" className="panel__title">分院</h2>
          <span className="muted">開いて {state.day - b.openedDay + 1} 日目</span>
        </div>
        <div className="staff-card">
          <Face id={b.managerId} mood={b.health >= 50 ? 'smile' : 'worried'} className="staff-card__face" />
          <div className="staff-card__info">
            <p className="staff-card__name">分院長　{m?.name}</p>
            <p className="staff-card__desc">調子：{mood}</p>
            <p className="staff-card__nums">1日の利益 {daily >= 0 ? '+' : '−'}{formatMoney(Math.abs(daily))}</p>
          </div>
          <div className="staff-card__act">
            <button type="button" className="btn btn--small" disabled={!playing || b.visitedDay === state.day} onClick={() => { sfx.select(); dispatch({ type: 'visitBranch' }); }}>
              {b.visitedDay === state.day ? '今日は見に行った' : '見に行く'}
            </button>
          </div>
        </div>
        <div className="fatigue" aria-label={`分院の調子 ${b.health}／100`}>
          <span className="fatigue__label">分院の調子</span>
          <span className="fatigue__bar"><span style={{ width: `${b.health}%` }} data-level={b.health >= 50 ? 'ok' : b.health >= 35 ? 'tired' : 'worn'} /></span>
          <span className="fatigue__text">{b.health}</span>
        </div>
        <p className="muted">分院は、ほうっておくと少しずつ調子が落ちます。見に行くと調子が上がりますが、院長は疲れます。週に一度、分院長から相談が来ます。</p>
      </section>
    );
  }
  const ready = state.staff.filter((m) => m.level >= BRANCH.minManagerLevel);
  return (
    <section className="panel" aria-labelledby="branch-title">
      <div className="panel__head">
        <h2 id="branch-title" className="panel__title">分院を開く</h2>
        <span className="muted">{formatMoney(BRANCH.cost)}</span>
      </div>
      <p className="muted">
        レベル{BRANCH.minManagerLevel}以上のスタッフを分院長にして、もう1つの院をまかせます（施設ランク{BRANCH.minRank}から）。分院長になったスタッフは本院を離れます。
      </p>
      {ready.length === 0 && <p className="muted">まだ、分院をまかせられるスタッフがいません。</p>}
      <ul className="staff-list">
        {ready.map((m) => {
          const t = getTherapist(m.id);
          return (
            <li key={m.id} className="staff-card">
              <Face id={m.id} mood="smile" className="staff-card__face" />
              <div className="staff-card__info">
                <p className="staff-card__name">{t?.name}<em>Lv.{m.level}</em></p>
                <p className="staff-card__desc">{t?.profile}</p>
              </div>
              <div className="staff-card__act">
                <button
                  type="button"
                  className="btn btn--small"
                  disabled={!playing || !canOpenBranch(state, m.id)}
                  onClick={() => {
                    if (window.confirm(`${t?.name}さんに分院をまかせますか？（${formatMoney(BRANCH.cost)}）`)) { sfx.pay(); dispatch({ type: 'openBranch', managerId: m.id }); }
                  }}
                >
                  {state.clinic.rankLevel < BRANCH.minRank ? `ランク${BRANCH.minRank}から` : state.clinic.money < BRANCH.cost ? 'お金が足りない' : 'まかせる'}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
