import { AppHeader } from '../components/AppHeader';
import { Confetti, useCountUp } from '../components/anim';
import { GOAL_DAYS, finalResult } from '../game/business';
import { formatMoney } from '../game/format';
import { getRank } from '../game/rules';
import { getStage } from '../data/stages';
import { ENDINGS, endingFor } from '../data/endings';

const getEnding = (id?: string) => ENDINGS.find((e) => e.id === id);
import { useGame } from '../state/GameContext';
import { resetSceneMemory } from '../scene/engine';

/** 30日間の営業を終えた／閉院したときの成績。 */
export function EndingScreen({ chapter = false }: { chapter?: boolean }) {
  const { state, dispatch } = useGame();
  const r = (chapter && state.chapter) || finalResult(state, state.initialMoney);
  const bankrupt = state.status === 'bankrupt';
  const ending = !chapter && !bankrupt ? getEnding(state.ending) ?? endingFor(state) : null;
  const score = useCountUp(r.score, 1200);
  const restart = () => {
    if (window.confirm('保存データを消して、新しく開業しますか？')) {
      resetSceneMemory();
      dispatch({ type: 'resetGame' });
    }
  };
  return (
    <>
      <AppHeader clinicName={state.clinic.name} day={state.day} />
      <main className="page ending">
        <section className={`panel ending__card celebrate${bankrupt ? ' is-bankrupt' : ''}`}>
          {!bankrupt && (ending || r.grade === 'S' || r.grade === 'A') && <Confetti count={60} />}
          <p className="home__eyebrow">{bankrupt ? `${state.day}日目` : chapter ? `第1章　開業から${GOAL_DAYS}日` : `${state.day}日間の営業`}</p>
          <h1 className="ending__title">{bankrupt ? '資金が尽きて、閉院しました' : chapter ? '開業1か月、おつかれさまでした' : '営業おつかれさまでした'}</h1>
          {ending && (
            <div className="ending__story">
              <p className="ending__name">{ending.title}</p>
              {ending.text.map((t) => <p key={t}>{t}</p>)}
            </div>
          )}
          {!bankrupt && !ending && (
            <>
              <p className="ending__grade" aria-label={`評価 ${r.grade}`}>{r.grade}</p>
              <p className="ending__name">{r.title}</p>
              <p className="muted">総合点 {score}</p>
            </>
          )}
          <dl className="ending__stats">
            <div><dt>所持金</dt><dd>{formatMoney(state.clinic.money)}</dd></div>
            <div><dt>院の値うち</dt><dd>{formatMoney(state.initialMoney + r.profit)}<small>（開業時から {r.profit >= 0 ? '+' : '−'}{formatMoney(Math.abs(r.profit))}）</small></dd></div>
            <div><dt>建物</dt><dd>{getStage(state.stage).label}</dd></div>
            <div><dt>来院患者数</dt><dd>{state.clinic.totalPatients} 名</dd></div>
            <div><dt>口コミ</dt><dd>★{state.clinic.review.average.toFixed(1)}（{state.clinic.review.count} 件）</dd></div>
            <div><dt>施設ランク</dt><dd>Lv.{state.clinic.rankLevel}「{getRank(state.clinic.rankLevel).label}」</dd></div>
            <div><dt>導入した設備</dt><dd>{state.clinic.upgrades.length} 件</dd></div>
          </dl>
          {bankrupt && <p className="muted">毎日の家賃と設備の費用に対して、売上が足りませんでした。投資は、払い終えたあとの所持金も考えて決めましょう。</p>}
          {chapter ? (
            <>
              <p className="muted">ここからは、期限のない営業です。院を大きくするのも、いまの大きさでていねいに続けるのも、院長しだい。季節がめぐり、いろいろな出来事も起こります。</p>
              <button type="button" className="btn btn--primary btn--large" onClick={() => dispatch({ type: 'continueChapter' })}>営業を続ける</button>
            </>
          ) : (
            <div className="ending__actions">
              <button type="button" className="btn btn--primary btn--large" onClick={() => { resetSceneMemory(); dispatch({ type: 'newGamePlus' }); }}>{state.cycle + 1}周目をはじめる</button>
              <p className="muted">経営メモ・実績・見た結末と、院長の経験の半分を引きつぎます。</p>
              <button type="button" className="btn btn--ghost btn--small" onClick={restart}>すべて消して、新しく開業する</button>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
