import { AppHeader } from '../components/AppHeader';
import { SceneBanner } from '../scene/SceneBanner';
import { DaySummary } from '../components/DaySummary';
import { ReviewsPanel } from '../components/ReviewsPanel';
import { AppointmentList } from '../components/AppointmentList';
import { Disclaimer } from '../components/Disclaimer';
import { DayEndDialog } from '../components/DayEndDialog';
import { LedgerPanel } from '../components/LedgerPanel';
import { UpgradeShop } from '../components/UpgradeShop';
import { useState } from 'react';
import { ReviewStars } from '../components/ReviewStars';
import { StatCard } from '../components/StatCard';
import { getPatient } from '../data/patients';
import { canEndDay, todaysAppointments } from '../game/day';
import { formatMoney } from '../game/format';
import { getNextRank, getRank } from '../game/rules';
import { useGame } from '../state/GameContext';
import type { Navigate } from './types';

export function HomeScreen({ navigate }: { navigate: Navigate }) {
  const { state, dispatch } = useGame();
  const [dayEnd, setDayEnd] = useState(false);
  const { clinic } = state;
  const appointments = todaysAppointments(state);
  const rank = getRank(clinic.rankLevel);
  const nextRank = getNextRank(clinic.rankLevel);
  const req = nextRank?.requirement;
  const treated = appointments.filter((a) => state.treatments[a.id]).map((a) => state.treatments[a.id]);
  const returning = appointments.filter((a) => a.visit === 'return').length;

  // 対応が途中の患者を優先し、なければ次の来院予定の患者
  const next =
    appointments.find((a) => a.status === 'analyzed') ??
    appointments.find((a) => a.status === 'interviewed') ??
    appointments.find((a) => a.status === 'inInterview') ??
    appointments.find((a) => a.status === 'waiting');
  const nextPatient = next && getPatient(next.patientId);
  // 会計・口コミを実装したら、「終了」の条件をそちらに移す
  const remaining = appointments.filter((a) => a.status !== 'treated').length;

  const CTA_LABEL = {
    waiting: '院内で患者に話しかける',
    inInterview: '院内で問診を再開する',
    interviewed: '症例を分析する',
    analyzed: '施術を行う',
    treated: '',
  } as const;
  const ctaLabel = next ? CTA_LABEL[next.status] : '患者を診察する';

  const startConsultation = () => {
    if (!next) return;
    if (next.status === 'interviewed') {
      navigate({ name: 'analysis', appointmentId: next.id });
      return;
    }
    if (next.status === 'analyzed') {
      navigate({ name: 'treatment', appointmentId: next.id });
      return;
    }
    // 問診と再診は、院内で患者に話しかけて行う
    navigate({ name: 'clinic' });
  };

  const reset = () => {
    if (window.confirm('保存データを削除して、最初からやり直しますか？この操作は取り消せません。')) {
      dispatch({ type: 'resetGame' });
    }
  };

  return (
    <>
      <AppHeader clinicName={clinic.name} day={state.day} onBack={() => navigate({ name: 'clinic' })} backLabel="院内へ" />
      <main className="page home">
        <SceneBanner
          area="reception"
          speaker="doctor"
          line={remaining > 0 ? `今日の予約は残り${remaining}名。受付の準備はできている。` : '今日もおつかれさま。帳簿をつけて、明日にそなえよう。'}
        />
        <section className="home__hero">
          <p className="home__eyebrow">本日の診療</p>
          <h1 className="home__title">{clinic.name}</h1>
          <p className="home__lead">
            {remaining > 0
              ? `本日の予約は残り ${remaining} 名です。${returning > 0 ? `（再診 ${returning} 名を含む）` : ''}`
              : '本日の予約はすべて終了しました。おつかれさまでした。'}
          </p>
        </section>

        <dl className="stats">
          <StatCard label="所持金" value={formatMoney(clinic.money)} />
          <StatCard label="来院患者数" value={<>{clinic.totalPatients}<small> 名</small></>} note="累計" />
          <StatCard label="施設ランク" value={<>Lv.{rank.level}</>} note={
              <>
                {rank.label}
                {req && (
                  <span className="stat-card__next">
                    次のランク：来院{req.patients}名・口コミ{req.review.toFixed(1)}以上
                  </span>
                )}
              </>
            }
          />
          <StatCard
            label="口コミ評価"
            value={<ReviewStars average={clinic.review.average} count={clinic.review.count} />}
            note={clinic.review.count > 0 ? `${clinic.review.count} 件` : 'まだ口コミはありません'}
          />
        </dl>

        <section className="panel" aria-labelledby="schedule-title">
          <div className="panel__head">
            <h2 id="schedule-title" className="panel__title">本日の予約</h2>
            <span className="muted">{appointments.length} 件</span>
          </div>
          <AppointmentList appointments={appointments} />
        </section>

        {remaining === 0 && treated.length > 0 && <DaySummary treatments={treated} />}
        {dayEnd && <DayEndDialog onClose={() => setDayEnd(false)} onDone={() => window.scrollTo({ top: 0 })} />}
        <LedgerPanel />
        <UpgradeShop />
        <ReviewsPanel appointments={state.appointments} treatments={state.treatments} />

        <div className="home__cta">
          {canEndDay(state) ? (
            <button
              type="button"
              className="btn btn--primary btn--large btn--block"
              onClick={() => setDayEnd(true)}
            >
              本日の診療を終える（決算）
            </button>
          ) : (
            <button
              type="button"
              className="btn btn--primary btn--large btn--block"
              onClick={startConsultation}
              disabled={!next}
            >
              {ctaLabel}
            </button>
          )}
          <p className="home__cta-note muted">
            {canEndDay(state)
              ? '翌日は、新しい患者や、経過を見たい患者が来院します'
              : nextPatient
                ? `${next!.time}　${nextPatient.name} 様`
                : '次の患者はいません'}
          </p>
        </div>

        <footer className="page-footer">
          <Disclaimer />
          <button type="button" className="link-button" onClick={reset}>
            データを削除して最初から
          </button>
        </footer>
      </main>
    </>
  );
}
