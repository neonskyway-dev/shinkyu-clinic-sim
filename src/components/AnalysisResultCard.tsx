import { RATING_LABEL, type AnalysisResult } from '../game/analysis';
import { CHART_FIELD_LABELS } from '../types/patient';

export function AnalysisResultCard({ result }: { result: AnalysisResult }) {
  return (
    <section className={`panel result result--${result.rating}`} aria-labelledby="result-title">
      <h2 id="result-title" className="panel__title">分析の結果</h2>
      <p className="result__rating">{RATING_LABEL[result.rating]}</p>
      <p className="result__hypothesis">あなたの見立て：{result.hypothesisLabel}</p>
      <p className="result__feedback">{result.hypothesisFeedback}</p>

      <dl className="field-list">
        <div>
          <dt>根拠として押さえられた所見</dt>
          <dd>
            {result.hitFindings.length === 0
              ? '重要な所見は選ばれていませんでした。'
              : result.hitFindings.map((f) => `${CHART_FIELD_LABELS[f.field]}：${f.text}`).join(' ／ ')}
          </dd>
        </div>
        {result.missedFindings.length > 0 && (
          <div>
            <dt>見落としていた重要な所見</dt>
            <dd>{result.missedFindings.map((f) => `${CHART_FIELD_LABELS[f.field]}：${f.text}`).join(' ／ ')}</dd>
          </div>
        )}
        {result.unheardCount > 0 && (
          <div>
            <dt>問診で聞けていなかった情報</dt>
            <dd>見立ての根拠になる情報が、あと {result.unheardCount} 件ありました。次回は問診で聞いてみましょう。</dd>
          </div>
        )}
      </dl>
    </section>
  );
}
