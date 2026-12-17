interface Props {
  clinicName: string;
  day: number;
  onBack?: () => void;
  backLabel?: string;
}

/** 上の見出し。どの画面でも、左に院名と日付、右に「院内へ」（戻れる画面だけ）。 */
export function AppHeader({ clinicName, day, onBack, backLabel = '院内へ' }: Props) {
  return (
    <header className="app-header">
      <div className="app-header__inner">
        <span className="app-header__mark" aria-hidden="true">鍼</span>
        <div className="app-header__title">
          <span className="app-header__name">{clinicName}</span>
          <span className="app-header__day">開業 {day} 日目</span>
        </div>
        {onBack && (
          <button type="button" className="btn btn--ghost btn--small app-header__back" onClick={onBack}>
            <span aria-hidden="true">←</span> {backLabel}
          </button>
        )}
      </div>
    </header>
  );
}
