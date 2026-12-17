import { reviewComment, reviewerLabel } from '../game/economy';
import { formatMoney } from '../game/format';
import { FEES, getRank, keepsComing } from '../game/rules';
import { isReferralPlan } from '../game/care';
import type { TreatmentRecord, VisitType } from '../types/game';
import type { Patient } from '../types/patient';
import { ReviewStars } from './ReviewStars';
import { Confetti, useCountUp } from './anim';
import { useEffect } from 'react';
import { sfx } from '../audio/sfx';

/** 施術の確定で得られた診療報酬・口コミ・ランクの変化。 */
export function SettlementCard({
  patient,
  record,
  visit = 'new',
}: {
  patient: Patient;
  record: TreatmentRecord;
  visit?: VisitType;
}) {
  const amount = useCountUp(record.revenue);
  useEffect(() => {
    sfx.coin();
    if (record.rankAfter > record.rankBefore) window.setTimeout(() => sfx.fanfare(), 500);
  }, [record]);
  const rankedUp = record.rankAfter > record.rankBefore;
  const rank = getRank(record.rankAfter);
  const next = isReferralPlan(record.planId)
    ? { kind: 'referred', text: '医療機関で診てもらってから、また来院する予定です。' }
    : keepsComing(record.satisfaction)
      ? { kind: 'active', text: '次回の予約が入りました。' }
      : { kind: 'dropped', text: `次の予約は入れずに帰っていきました。あまり満足できなかったため、${patient.name.split(' ')[0]}さんは通院をやめてしまいました。` };
  return (
    <section className="panel celebrate" aria-labelledby="settle-title">
      {rankedUp && <Confetti count={48} />}
      <h2 id="settle-title" className="panel__title">診療報酬と口コミ</h2>

      <dl className="field-list">
        <div>
          <dt>診療報酬</dt>
          <dd>
            <span className="settle__amount">+{formatMoney(amount)}</span>
            <span className="muted">
              {visit === 'return'
                ? `　再診：施術料 ${formatMoney(FEES.treatment)}`
                : `　初診料 ${formatMoney(FEES.firstVisit)} ＋ 施術料 ${formatMoney(FEES.treatment)}`}
            </span>
          </dd>
        </div>
        <div>
          <dt>投稿された口コミ（{reviewerLabel(patient)}）</dt>
          <dd>
            <span className="stars-pop"><ReviewStars average={record.reviewStars} count={1} /></span>
            <p className="settle__comment">「{reviewComment(patient, record.satisfaction, record.planId)}」</p>
          </dd>
        </div>
        <div>
          <dt>次の来院</dt>
          <dd className={next.kind === 'dropped' ? 'settle__dropped' : undefined}>{next.text}</dd>
        </div>
      </dl>

      {rankedUp && (
        <p className="rankup" role="status">
          <span aria-hidden="true">✦</span> 施設ランクが上がりました：Lv.{record.rankBefore} → Lv.{record.rankAfter}「{rank.label}」
        </p>
      )}
    </section>
  );
}
