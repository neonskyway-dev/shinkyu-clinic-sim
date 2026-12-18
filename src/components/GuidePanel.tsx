import { GLOSSARY } from '../data/glossary';
import { DIFFICULTIES, DIFFICULTY_ORDER } from '../game/difficulty';
import { useGame } from '../state/GameContext';
import { sfx } from '../audio/sfx';

const STEPS = [
  { title: '1. 問診', text: '患者さんに話しかけて質問します。聞ける数には限りがあるので、問診票に必要なことから。「最近の生活」をたずねると、その日の事情が分かります。' },
  { title: '2. 分析', text: '問診票から、大事な情報（所見）と見立てを選びます。' },
  { title: '3. 施術', text: '方針・声かけ・生活アドバイスと、今日の配慮を選びます。施術中は患者さんの様子に気を配りましょう。' },
  { title: '4. 再診', text: '2回目からは、経過を聞いて方針を決めます。助手にまかせることもできます（少し満足度が下がります）。' },
  { title: '5. 決算', text: '全員終わったら「本日の診療を終える」。家賃などの経費を払って、翌日へ進みます。' },
];

const GROW = [
  { title: '方針', text: '料金・チラシ・紹介カード・営業時間・休診日・借入を決めます。院長の疲れがたまると満足度が下がるので、ときどき休みましょう。' },
  { title: '院づくり', text: '自宅の一室から始まり、お金と施設ランクがそろうと広い場所へ移れます。設備やスタッフを増やすと、院内の見た目も変わります。' },
  { title: 'スタッフと分院', text: 'スタッフは、口コミで決まる「来たい人」を診て売上をつくります。育ったスタッフには、分院をまかせられます。' },
  { title: '週の決算', text: '7日ごとに、数字をふり返って次の目標を選びます。達成すると、ごほうびが出ます。' },
  { title: '出来事と季節', text: '朝に出来事が起こることがあります。正解は1つではありません。季節によって、来院の多さも変わります。' },
  { title: '記録', text: '院長の成長（力を身につける）・実績・患者図鑑・口コミを見られます。' },
  { title: '第1章と、その先', text: '開業30日目の終わりに成績が出ます。そのあとも営業は続き、「その他」から引退すると、歩みに合った結末になります。' },
];

/** 帳簿の「手引き」：遊び方・難易度・用語集。 */
export function GuidePanel() {
  const { state, dispatch } = useGame();
  const current = state.settings.difficulty;
  const groups = ['問診・施術', '経営'] as const;
  return (
    <div className="guidebook">
      <section className="panel">
        <h3 className="panel__title">1日の流れ</h3>
        <ol className="guidebook__steps">
          {STEPS.map((s) => (
            <li key={s.title}>
              <b>{s.title}</b>
              <span>{s.text}</span>
            </li>
          ))}
        </ol>
        <p className="muted">受付にいる助手に話しかけると、今日やることや、診療のふり返りを教えてくれます。</p>
      </section>
      <section className="panel">
        <h3 className="panel__title">院を育てる</h3>
        <ol className="guidebook__steps">
          {GROW.map((s) => (
            <li key={s.title}>
              <b>{s.title}</b>
              <span>{s.text}</span>
            </li>
          ))}
        </ol>
      </section>
      <section className="panel">
        <h3 className="panel__title">難易度</h3>
        <div className="difficulty" role="radiogroup" aria-label="難易度">
          {DIFFICULTY_ORDER.map((id) => {
            const d = DIFFICULTIES[id];
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={current === id}
                className={`difficulty__item${current === id ? ' is-selected' : ''}`}
                onClick={() => {
                  if (current === id) return;
                  sfx.select();
                  dispatch({ type: 'setDifficulty', difficulty: id });
                }}
              >
                <b>{d.label}</b>
                <span>{d.description}</span>
              </button>
            );
          })}
        </div>
        <p className="muted">途中で変えられます。変えたあとの問診・再診・経費から反映されます（開業時の資金は変わりません）。成績の倍率：やさしい ×0.8／ふつう ×1.0／本格 ×1.3。</p>
      </section>
      <section className="panel">
        <h3 className="panel__title">用語集</h3>
        {groups.map((g) => (
          <div key={g} className="glossary">
            <h4 className="glossary__group">{g}</h4>
            <dl>
              {GLOSSARY.filter((t) => t.group === g).map((t) => (
                <div key={t.id} className="glossary__row">
                  <dt>{t.word}{t.kana && <small>（{t.kana}）</small>}</dt>
                  <dd>{t.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
        <p className="muted">ゲームを遊ぶための説明です。医療や経営の正確な定義ではありません。</p>
      </section>
    </div>
  );
}
