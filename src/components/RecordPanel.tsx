import { useState } from 'react';
import { ACHIEVEMENTS } from '../data/achievements';
import { ENDINGS } from '../data/endings';
import { PATIENTS } from '../data/patients';
import { SKILLS, SKILL_BRANCHES, type Skill } from '../data/skills';
import { canLearn, directorLevel, hasSkill, nextLevelExp, skillPoints } from '../game/growth';
import { useGame } from '../state/GameContext';
import { sfx } from '../audio/sfx';
import { Face } from '../scene/Face';
import { ReviewsPanel } from './ReviewsPanel';

type Sub = 'director' | 'achievements' | 'album' | 'reviews';
const SUBS: { id: Sub; label: string }[] = [
  { id: 'director', label: '院長' },
  { id: 'achievements', label: '実績' },
  { id: 'album', label: '患者図鑑' },
  { id: 'reviews', label: '口コミ' },
];

/** 記録：院長の成長・実績・患者図鑑・口コミ。 */
export function RecordPanel() {
  const { state } = useGame();
  const [sub, setSub] = useState<Sub>(skillPoints(state) > 0 ? 'director' : 'achievements');
  return (
    <>
      <div className="subtabs" role="tablist" aria-label="記録の種類">
        {SUBS.map((s) => (
          <button key={s.id} type="button" role="tab" aria-selected={sub === s.id} className={`subtab${sub === s.id ? ' is-active' : ''}`} onClick={() => { sfx.select(); setSub(s.id); }}>
            {s.label}
            {s.id === 'director' && skillPoints(state) > 0 && <i aria-label="身につけられる力があります">!</i>}
          </button>
        ))}
      </div>
      {sub === 'director' && <DirectorPanel />}
      {sub === 'achievements' && <AchievementPanel />}
      {sub === 'album' && <AlbumPanel />}
      {sub === 'reviews' && <ReviewsPanel appointments={state.appointments} treatments={state.treatments} />}
    </>
  );
}

function DirectorPanel() {
  const { state, dispatch } = useGame();
  const { exp } = state.director;
  const level = directorLevel(exp);
  const next = nextLevelExp(exp);
  const points = skillPoints(state);
  const branches = Object.keys(SKILL_BRANCHES) as Skill['branch'][];
  return (
    <section className="panel" aria-labelledby="dir-title">
      <div className="panel__head">
        <h2 id="dir-title" className="panel__title">院長の成長</h2>
        <span className="muted">Lv.{level}{state.cycle > 1 ? `・${state.cycle}周目` : ''}</span>
      </div>
      <p className="muted">診療をするたびに経験がたまります（満足度が高いほど多い）。レベルが上がるたびに、力を1つ身につけられます。</p>
      <div className="fatigue" aria-label={`経験 ${exp}`}>
        <span className="fatigue__label">経験</span>
        <span className="fatigue__bar"><span style={{ width: next ? `${Math.min(100, (exp / next) * 100)}%` : '100%' }} data-level="ok" /></span>
        <span className="fatigue__text">{next ? `次のレベルまで ${next - exp}` : '最高レベル'}</span>
      </div>
      {points > 0 && <p className="skill-points">身につけられる力：あと {points} つ</p>}
      <div className="skills">
        {branches.map((b) => (
          <div key={b} className="skills__col">
            <h3>{SKILL_BRANCHES[b]}</h3>
            {SKILLS.filter((s) => s.branch === b).map((s) => {
              const have = hasSkill(state, s.id);
              const can = canLearn(state, s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  className={`skill${have ? ' is-have' : can ? ' is-can' : ''}`}
                  disabled={!can || state.status !== 'playing'}
                  onClick={() => { sfx.pay(); dispatch({ type: 'learnSkill', id: s.id }); }}
                >
                  <b>{have ? '✓ ' : ''}{s.label}</b>
                  <small>{s.description}</small>
                  {can && <em>身につける</em>}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}

function AchievementPanel() {
  const { state } = useGame();
  const groups = [...new Set(ACHIEVEMENTS.map((a) => a.group))];
  const seen = state.endings ?? [];
  return (
    <section className="panel" aria-labelledby="ach-title">
      <div className="panel__head">
        <h2 id="ach-title" className="panel__title">実績</h2>
        <span className="muted">{state.achievements.length}／{ACHIEVEMENTS.length}</span>
      </div>
      {groups.map((g) => (
        <div key={g} className="ach-group">
          <h3>{g}</h3>
          <ul className="achs">
            {ACHIEVEMENTS.filter((a) => a.group === g).map((a) => {
              const got = state.achievements.includes(a.id);
              return (
                <li key={a.id} className={`ach${got ? ' is-got' : ''}`}>
                  <span className="ach__mark" aria-hidden="true">{got ? '★' : '☆'}</span>
                  <span>
                    <b>{got || !a.secret ? a.label : '？？？'}</b>
                    <small>{got || !a.secret ? a.description : '達成すると、内容がわかります'}</small>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <div className="ach-group">
        <h3>見た結末（{seen.length}／{ENDINGS.length}）</h3>
        <ul className="achs">
          {ENDINGS.map((e) => (
            <li key={e.id} className={`ach${seen.includes(e.id) ? ' is-got' : ''}`}>
              <span className="ach__mark" aria-hidden="true">{seen.includes(e.id) ? '★' : '☆'}</span>
              <span><b>{seen.includes(e.id) ? e.title : '？？？'}</b><small>院長を引退すると、それまでの歩みで結末が決まります</small></span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function AlbumPanel() {
  const { state } = useGame();
  const [open, setOpen] = useState<string | null>(null);
  const met = PATIENTS.filter((p) => state.album[p.id]).length;
  return (
    <section className="panel" aria-labelledby="album-title">
      <div className="panel__head">
        <h2 id="album-title" className="panel__title">患者図鑑</h2>
        <span className="muted">{met}／{PATIENTS.length}名</span>
      </div>
      <p className="muted">診た患者さんの記録です（すべて架空の人物）。3度目からの卒業を、よく満足して迎えると、手紙が届きます。</p>
      <ul className="album">
        {PATIENTS.map((p) => {
          const a = state.album[p.id];
          if (!a) return <li key={p.id} className="album__card album__card--unknown">まだ会っていない方</li>;
          const status = state.progress[p.id]?.status;
          const label = status === 'active' ? '通院中' : status === 'recovered' ? '卒業' : status === 'referred' ? '医療機関へ' : status === 'dropped' ? 'お休み中' : '';
          return (
            <li key={p.id} className="album__card">
              <Face id={p.id} mood={a.best >= 80 ? 'smile' : 'normal'} className="album__face" />
              <div className="album__info">
                <p className="album__name">{p.name}<em>{label}</em></p>
                <p className="album__nums">来院 {a.visits}回・最高の満足度 {a.best}・卒業 {a.graduated}回</p>
                {a.letterDay ? (
                  <button type="button" className="album__letter" aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? null : p.id)}>💌 手紙を読む</button>
                ) : (
                  <p className="album__nums">手紙はまだ届いていません</p>
                )}
                {open === p.id && (
                  <blockquote className="letter">
                    <p>先生へ</p>
                    <p>{p.treatment.reviews.high}</p>
                    <p>おかげさまで、毎日を気持ちよく過ごせています。また何かあったら、相談させてください。</p>
                    <footer>{a.letterDay}日目に届いた手紙</footer>
                  </blockquote>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
