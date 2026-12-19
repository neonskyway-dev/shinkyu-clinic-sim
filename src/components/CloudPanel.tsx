import { useState } from 'react';
import { formatMoney } from '../game/format';
import { useCloud } from '../state/CloudContext';
import { formatStamp } from './CloudPrompt';

const STATUS_TEXT = {
  off: '',
  checking: 'クラウドを確かめています…',
  ready: 'クラウドの記録を待っています',
  saving: 'クラウドに保存しています…',
  saved: 'クラウドに保存しました',
  error: 'クラウドに保存できませんでした',
} as const;

/** 「その他」の、クラウド保存の欄。 */
export function CloudPanel() {
  const cloud = useCloud();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  if (cloud.status === 'off') {
    return (
      <div className="cloud">
        <p><b>セーブデータ</b></p>
        <p className="muted">ここでは、このブラウザの中にだけ保存しています。アーティファクトのページで遊ぶと、クラウドにも自動で保存され、ウインドウを閉じても続きから遊べます。</p>
      </div>
    );
  }

  const run = async (fn: () => Promise<unknown>, done: string) => {
    setBusy(true);
    setNote('');
    try {
      const r = await fn();
      setNote(r === false ? 'うまくいきませんでした。もう一度ためしてください。' : done);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="cloud">
      <p><b>クラウドのセーブデータ</b></p>
      <p className={`cloud__status cloud__status--${cloud.status}`} role="status">
        {STATUS_TEXT[cloud.status]}
        {cloud.status === 'saved' && cloud.meta ? `（${formatStamp(cloud.meta.savedAt)}）` : ''}
      </p>
      {cloud.status === 'error' && (
        <p className="muted">閲覧のみの権限のときや、通信できないときは保存できません。このブラウザの中には保存されています。</p>
      )}
      {cloud.meta ? (
        <p className="muted">クラウドの記録：{cloud.meta.name}（{cloud.meta.cycle > 1 ? `${cloud.meta.cycle}周目・` : ''}{cloud.meta.day}日目・所持金 {formatMoney(cloud.meta.money)}）</p>
      ) : (
        <p className="muted">クラウドには、まだ記録がありません。</p>
      )}
      <p className="muted">診療を進めると、自動でクラウドに保存されます。この記録は、あなただけが読めます。</p>
      <div className="cloud__actions">
        <button type="button" className="btn btn--small" disabled={busy} onClick={() => run(cloud.saveNow, 'いまの記録を、クラウドに保存しました。')}>
          いま保存する
        </button>
        <button
          type="button"
          className="btn btn--small btn--ghost"
          disabled={busy || !cloud.meta}
          onClick={() => {
            if (window.confirm('クラウドの記録を読み込みます。いまの記録は、クラウドの記録に置きかわります。よいですか？')) {
              void run(cloud.loadFromCloud, 'クラウドの記録を読み込みました。');
            }
          }}
        >
          クラウドから読み込む
        </button>
      </div>
      {note && <p className="muted" role="status">{note}</p>}
    </div>
  );
}
