import { formatMoney } from '../game/format';
import type { CloudMeta } from '../state/cloud';
import type { GameState } from '../types/game';

export function formatStamp(at: number): string {
  const d = new Date(at);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}月${d.getDate()}日 ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function Line({ label, name, day, money, cycle, at }: { label: string; name: string; day: number; money: number; cycle: number; at: number | null }) {
  return (
    <div className="cloudcmp__row">
      <b>{label}</b>
      <span>{name}（{cycle > 1 ? `${cycle}周目・` : ''}{day}日目・所持金 {formatMoney(money)}）</span>
      {at ? <small>{formatStamp(at)} に保存</small> : null}
    </div>
  );
}

/** 起動したとき、クラウドの記録のほうが新しければ、どちらで続けるかを選んでもらう。 */
export function CloudPrompt({
  meta,
  local,
  loading,
  onLoad,
  onKeepLocal,
}: {
  meta: CloudMeta;
  local: GameState;
  loading: boolean;
  onLoad: () => void;
  onKeepLocal: () => void;
}) {
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="cloud-title">
      <div className="modal__card modal__card--wide">
        <p className="home__eyebrow">クラウドのセーブデータ</p>
        <h2 id="cloud-title" className="modal__title">クラウドに、新しい記録があります</h2>
        <div className="cloudcmp">
          <Line label="クラウド" name={meta.name} day={meta.day} money={meta.money} cycle={meta.cycle} at={meta.savedAt} />
          <Line label="このブラウザ" name={local.clinic.name} day={local.day} money={local.clinic.money} cycle={local.cycle ?? 1} at={null} />
        </div>
        <p className="muted">
          クラウドの記録は、あなただけが読めます。「このまま続ける」を選ぶと、クラウドの記録は、いまの記録で置きかわります。
        </p>
        <div className="modal__actions">
          <button type="button" className="btn btn--ghost" disabled={loading} onClick={onKeepLocal}>このまま続ける</button>
          <button type="button" className="btn btn--primary" disabled={loading} onClick={onLoad}>
            {loading ? '読みこんでいます…' : 'クラウドの記録を読み込む'}
          </button>
        </div>
      </div>
    </div>
  );
}
