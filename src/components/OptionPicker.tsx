export interface PickerOption {
  id: string;
  label: string;
  description?: string;
}

interface Props {
  name: string;
  legend: string;
  options: PickerOption[];
  selected: string[];
  /** 1 なら単一選択（ラジオ）、2 以上なら複数選択（チェック） */
  max: number;
  onChange: (selected: string[]) => void;
  disabled?: boolean;
}

/** 選択肢の一覧。単一選択・複数選択の両方に使う。 */
export function OptionPicker({ name, legend, options, selected, max, onChange, disabled }: Props) {
  const single = max === 1;
  const full = selected.length >= max;

  const toggle = (id: string) => {
    if (single) return onChange([id]);
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : full ? selected : [...selected, id]);
  };

  return (
    <fieldset className="picker" disabled={disabled}>
      <legend className="picker__legend">
        {legend}
        {!single && (
          <span className="picker__count">
            {selected.length} / {max}
          </span>
        )}
      </legend>
      <ul className="picker__list">
        {options.map((o) => {
          const checked = selected.includes(o.id);
          return (
            <li key={o.id}>
              <label className={`picker__item${checked ? ' is-checked' : ''}${!single && !checked && full ? ' is-off' : ''}`}>
                <input
                  type={single ? 'radio' : 'checkbox'}
                  name={name}
                  checked={checked}
                  disabled={!single && !checked && full}
                  onChange={() => toggle(o.id)}
                />
                <span>
                  <span className="picker__text picker__text--strong">{o.label}</span>
                  {o.description && <span className="picker__field">{o.description}</span>}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
