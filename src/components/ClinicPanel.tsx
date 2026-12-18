import { STAGES, getNextStage, getStage } from '../data/stages';
import { getTherapist } from '../data/staff';
import { dailyRent } from '../game/business';
import { difficultyRule } from '../game/difficulty';
import { formatMoney } from '../game/format';
import { demand } from '../game/market';
import { HIRE_COST, MAX_STAFF_LEVEL, TRAINING, canHire, canTrain, hireable, isTraining, staffCapacity, staffNextExp, staffSatisfaction, wageOf } from '../game/staffing';
import { useGame } from '../state/GameContext';
import { sfx } from '../audio/sfx';
import { Face } from '../scene/Face';
import { Term } from './Term';

/** 院づくり：建物の移転と、施術スタッフ。 */
export function ClinicPanel({ onMoved }: { onMoved?: () => void }) {
  const { state, dispatch } = useGame();
  const { clinic } = state;
  const stage = getStage(state.stage);
  const next = getNextStage(state.stage);
  const playing = state.status === 'playing';
  const rate = difficultyRule(state.settings.difficulty).rentRate;
  const rentOf = (rent: number) => Math.round((rent * rate) / 100) * 100;
  const candidates = hireable(state);
  const full = state.staff.length >= stage.maxTherapists;
  return (
    <>
      <section className="panel" aria-labelledby="stage-title">
        <div className="panel__head">
          <h2 id="stage-title" className="panel__title">建物</h2>
          <span className="muted">所持金 {formatMoney(clinic.money)}</span>
        </div>
        <ol className="stages">
          {STAGES.map((s) => (
            <li key={s.level} className={`stage${s.level === stage.level ? ' is-now' : s.level < stage.level ? ' is-past' : ''}`}>
              <span className="stage__no">{s.level}</span>
              <div>
                <p className="stage__name">{s.label}{s.level === stage.level && <em>いまここ</em>}</p>
                <p className="stage__desc">{s.description}</p>
                <p className="stage__nums">固定費 1日 {formatMoney(rentOf(s.rent))}{s.level > stage.level && <>・移る費用 {formatMoney(s.moveCost)}・ランク{s.minRank}から</>}</p>
              </div>
            </li>
          ))}
        </ol>
        {next ? (
          <div className="stage-move">
            <p className="muted">
              「{next.label}」に移ると、1日の<Term id="fixedCost">固定費</Term>が {formatMoney(dailyRent(state))} → {formatMoney(rentOf(next.rent))} になります。設備とスタッフは、そのまま引きつぎます。
            </p>
            <button
              type="button"
              className="btn btn--primary btn--small"
              disabled={!playing || clinic.money < next.moveCost || clinic.rankLevel < next.minRank}
              onClick={() => {
                if (window.confirm(`「${next.label}」に移りますか？（${formatMoney(next.moveCost)}）`)) {
                  sfx.pay();
                  dispatch({ type: 'moveStage' });
                  onMoved?.();
                }
              }}
            >
              {clinic.rankLevel < next.minRank ? `施設ランク${next.minRank}から` : clinic.money < next.moveCost ? `あと ${formatMoney(next.moveCost - clinic.money)}` : `移る（${formatMoney(next.moveCost)}）`}
            </button>
          </div>
        ) : (
          <p className="muted">いちばん大きな建物です。ここからは、中身をみがいていきましょう。</p>
        )}
      </section>

      <section className="panel" aria-labelledby="staff-title">
        <div className="panel__head">
          <h2 id="staff-title" className="panel__title">施術スタッフ</h2>
          <span className="muted">{state.staff.length}／{stage.maxTherapists}名</span>
        </div>
        {stage.maxTherapists === 0 ? (
          <p className="muted">自宅の一室では、スタッフを雇えません。広い場所に移ると、雇えるようになります。</p>
        ) : (
          <p className="muted">
            スタッフは、院長とは別に「<Term id="demand">来たい人</Term>」を診ます（いま 1日 約{demand(state)}名）。口コミがよいほど、来たい人は増えます。日給は毎日かかる<Term id="fixedCost">固定費</Term>です。
          </p>
        )}
        <ul className="staff-list">
          {state.staff.map((m) => {
            const t = getTherapist(m.id);
            if (!t) return null;
            const nextExp = staffNextExp(m.exp);
            const training = isTraining(state, m);
            return (
              <li key={m.id} className="staff-card">
                <Face id={m.id} mood="smile" className="staff-card__face" />
                <div className="staff-card__info">
                  <p className="staff-card__name">{t.name}<em>Lv.{m.level}</em>{training && <span className="staff-card__tag">研修中</span>}</p>
                  <p className="staff-card__desc">{t.traitLabel}</p>
                  <p className="staff-card__nums">1日 {staffCapacity(m)}名まで・満足度 約{staffSatisfaction(state, m)}・日給 {formatMoney(wageOf(m))}</p>
                  <p className="staff-card__nums">{nextExp === null ? 'いちばん上のレベルです' : `次のレベルまで あと${nextExp - m.exp}名`}</p>
                </div>
                <div className="staff-card__act">
                  <button
                    type="button"
                    className="btn btn--small"
                    disabled={!playing || !canTrain(state, m.id)}
                    onClick={() => {
                      if (window.confirm(`${t.name}さんを研修に出しますか？（${formatMoney(TRAINING.cost)}・${TRAINING.days}日間は院を離れます）`)) { sfx.pay(); dispatch({ type: 'train', id: m.id }); }
                    }}
                  >
                    {m.level >= MAX_STAFF_LEVEL ? '研修ずみ' : `研修 ${formatMoney(TRAINING.cost)}`}
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--small"
                    disabled={!playing}
                    onClick={() => {
                      if (window.confirm(`${t.name}さんとの契約を終えますか？（育てた経験は、なくなります）`)) dispatch({ type: 'fire', id: m.id });
                    }}
                  >
                    契約を終える
                  </button>
                </div>
              </li>
            );
          })}
          {!full && candidates.map((t) => (
            <li key={t.id} className="staff-card staff-card--new">
              <Face id={t.id} mood="normal" className="staff-card__face" />
              <div className="staff-card__info">
                <p className="staff-card__name">{t.name}</p>
                <p className="staff-card__desc">{t.profile}</p>
                <p className="staff-card__nums">{t.traitLabel}・日給 {formatMoney(wageOf({ level: 1 }))}から</p>
              </div>
              <div className="staff-card__act">
                <button
                  type="button"
                  className="btn btn--small"
                  disabled={!playing || !canHire(state, t.id)}
                  onClick={() => {
                    if (window.confirm(`${t.name}さんを雇いますか？（${formatMoney(HIRE_COST)}・日給 ${formatMoney(wageOf({ level: 1 }))}）`)) { sfx.pay(); dispatch({ type: 'hire', id: t.id }); }
                  }}
                >
                  雇う {formatMoney(HIRE_COST)}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
