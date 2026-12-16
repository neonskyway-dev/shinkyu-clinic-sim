import { formatMoney } from '../game/format';
import type { TreatmentRecord } from '../types/game';

/** 本日の診療結果。予約がすべて終わったときに表示する。 */
export function DaySummary({ treatments }: { treatments: TreatmentRecord[] }) {
  const revenue = treatments.reduce((sum, t) => sum + t.revenue, 0);
  const avg = treatments.reduce((sum, t) => sum + t.satisfaction, 0) / treatments.length;
  return (
    <section className="panel day-summary" aria-labelledby="day-title">
      <h2 id="day-title" className="panel__title">本日の診療結果</h2>
      <dl className="day-summary__grid">
        <div>
          <dt>診療した患者</dt>
          <dd>{treatments.length} 名</dd>
        </div>
        <div>
          <dt>本日の売上</dt>
          <dd>{formatMoney(revenue)}</dd>
        </div>
        <div>
          <dt>平均満足度</dt>
          <dd>{Math.round(avg)}</dd>
        </div>
      </dl>
    </section>
  );
}
