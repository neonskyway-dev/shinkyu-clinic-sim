import type { ChartEntries } from '../game/interview';
import { CHART_FIELD_LABELS } from '../types/patient';

interface Props {
  /** 問診票の欄ごとの情報（聞けていない欄は空） */
  entries: ChartEntries;
  selected: string[];
  max: number;
  onToggle: (id: string) => void;
  disabled?: boolean;
}

/** 問診票そのものから、重要な所見にしるしをつける（問診票と所見の一覧を二重に出さない）。 */
export function FindingPicker({ entries, selected, max, onToggle, disabled }: Props) {
  const full = selected.length >= max;
  return (
    <fieldset className="picker" disabled={disabled}>
      <legend className="picker__legend">
        問診票から、重要だと思う所見にしるしをつける <span className="picker__count">{selected.length} / {max}</span>
      </legend>
      <div className="picker__chart">
        {entries.map(({ field, facts }) => (
          <div key={field} className={`picker__group${facts.length ? '' : ' picker__group--empty'}`}>
            <p className="picker__field">{CHART_FIELD_LABELS[field]}</p>
            {facts.length === 0 ? (
              <p className="chart__blank">未聴取</p>
            ) : (
              <ul className="picker__list">
                {facts.map((f) => {
                  const checked = selected.includes(f.id);
                  return (
                    <li key={f.id}>
                      <label className={`picker__item${checked ? ' is-checked' : ''}${!checked && full ? ' is-off' : ''}`}>
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={!checked && full}
                          onChange={() => onToggle(f.id)}
                        />
                        <span className="picker__text">{f.text}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ))}
      </div>
    </fieldset>
  );
}
