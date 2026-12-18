import type { ChartEntries } from '../game/interview';
import { CHART_FIELD_LABELS } from '../types/patient';
import { getTerm } from '../data/glossary';
import { Term } from './Term';

interface Props {
  entries: ChartEntries;
  /** 直近の回答で追加された情報 id（強調表示） */
  highlightIds?: ReadonlySet<string>;
  title?: string;
}

/** 問診票：判明した情報を欄ごとに表示する。 */
export function InterviewChart({ entries, highlightIds, title = '問診票' }: Props) {
  return (
    <section className="panel chart" aria-labelledby="chart-title">
      <h2 id="chart-title" className="panel__title">{title}</h2>
      <dl className="chart__list">
        {entries.map(({ field, facts }) => (
          <div key={field} className={`chart__row${facts.length ? '' : ' chart__row--empty'}`}>
            <dt>{getTerm(field) ? <Term id={field}>{CHART_FIELD_LABELS[field]}</Term> : CHART_FIELD_LABELS[field]}</dt>
            <dd>
              {facts.length === 0 ? (
                <span className="chart__blank">未聴取</span>
              ) : (
                <ul>
                  {facts.map((f) => (
                    <li key={f.id} className={highlightIds?.has(f.id) ? 'is-new' : undefined}>
                      {f.text}
                    </li>
                  ))}
                </ul>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
