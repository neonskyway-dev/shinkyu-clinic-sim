import { TIER_LABEL, type TreatmentResult } from '../game/treatment';
import type { Patient } from '../types/patient';
import { Face } from '../scene/Face';
import { moodForTier } from '../scene/expression';
import { Confetti } from './anim';

export function TreatmentResultCard({ patient, result }: { patient: Patient; result: TreatmentResult }) {
  return (
    <>
      <section className={`panel result celebrate result--tier-${result.tier}`} aria-labelledby="treat-result-title">
        {result.tier === 'high' && <Confetti />}
        <h2 id="treat-result-title" className="panel__title">施術の結果</h2>
        <p className="result__rating">{TIER_LABEL[result.tier]}</p>
        <div className="satisfaction" aria-label={`満足度 ${result.satisfaction}`}>
          <span className="satisfaction__label">患者の満足度</span>
          <span className="satisfaction__bar">
            <span style={{ width: `${result.satisfaction}%` }} />
          </span>
          <span className="satisfaction__value">{result.satisfaction}</span>
        </div>

        <div className="summary__farewell reaction">
          <div className="reaction-face">
            <Face id={patient.id} mood={moodForTier(result.tier)} active bounceKey={result.tier} />
          </div>
          <div>
            {result.reaction.map((line, i) => (
              <p key={i}>
                {line.manner && <span className="manner">（{line.manner}）</span>}「{line.text}」
              </p>
            ))}
          </div>
        </div>
      </section>

      <section className="panel" aria-labelledby="breakdown-title">
        <h2 id="breakdown-title" className="panel__title">選択の振り返り</h2>
        <ul className="breakdown">
          {result.items.map((i) => (
            <li key={i.option.id}>
              <div className="breakdown__head">
                <span className="breakdown__cat">{i.category}</span>
                <span className={`breakdown__pts${i.option.points < 0 ? ' is-minus' : ''}`}>
                  {i.option.points > 0 ? '+' : ''}{i.option.points}
                </span>
              </div>
              <p className="breakdown__label">{i.option.label}</p>
              <p className="muted">{i.option.feedback}</p>
            </li>
          ))}
          {result.analysisModifier !== 0 && (
            <li>
              <div className="breakdown__head">
                <span className="breakdown__cat">見立ての影響</span>
                <span className="breakdown__pts is-minus">{result.analysisModifier}</span>
              </div>
              <p className="muted">症例の分析で見立てがずれていたため、施術の狙いも少しずれてしまいました。</p>
            </li>
          )}
        </ul>
        <p className="breakdown__follow"><strong>今後の方針メモ：</strong>{result.followUp}</p>
      </section>
    </>
  );
}
