import { CHART_FIELD_LABELS, type InterviewFact } from '../types/patient';

interface Props {
  findings: InterviewFact[];
  selected: string[];
  max: number;
  onToggle: (id: string) => void;
  disabled?: boolean;
}

export function FindingPicker({ findings, selected, max, onToggle, disabled }: Props) {
  const full = selected.length >= max;
  return (
    <fieldset className="picker" disabled={disabled}>
      <legend className="picker__legend">
        重要だと思う所見を選ぶ <span className="picker__count">{selected.length} / {max}</span>
      </legend>
      <ul className="picker__list">
        {findings.map((f) => {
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
                <span>
                  <span className="picker__field">{CHART_FIELD_LABELS[f.field]}</span>
                  <span className="picker__text">{f.text}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
