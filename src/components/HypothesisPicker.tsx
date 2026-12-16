import type { Hypothesis } from '../types/patient';

interface Props {
  hypotheses: Hypothesis[];
  selected: string | null;
  onSelect: (id: string) => void;
  disabled?: boolean;
}

export function HypothesisPicker({ hypotheses, selected, onSelect, disabled }: Props) {
  return (
    <fieldset className="picker" disabled={disabled}>
      <legend className="picker__legend">見立てを選ぶ</legend>
      <ul className="picker__list">
        {hypotheses.map((h) => (
          <li key={h.id}>
            <label className={`picker__item${selected === h.id ? ' is-checked' : ''}`}>
              <input type="radio" name="hypothesis" checked={selected === h.id} onChange={() => onSelect(h.id)} />
              <span>
                <span className="picker__text picker__text--strong">{h.label}</span>
                <span className="picker__field">{h.description}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}
