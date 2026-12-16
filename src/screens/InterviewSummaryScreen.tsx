import { AppHeader } from '../components/AppHeader';
import { InterviewChart } from '../components/InterviewChart';
import { PatientAvatar } from '../components/PatientAvatar';
import { getPatient } from '../data/patients';
import { buildChart, getProgress } from '../game/interview';
import { useGame } from '../state/GameContext';
import type { Navigate } from './types';

export function InterviewSummaryScreen({ appointmentId, navigate }: { appointmentId: string; navigate: Navigate }) {
  const { state } = useGame();
  const record = state.interviews[appointmentId];
  const patient = record ? getPatient(record.patientId) : undefined;
  const goHome = () => navigate({ name: 'home' });

  if (!record || !patient) {
    return (
      <main className="page">
        <p>問診データが見つかりません。</p>
        <button type="button" className="btn" onClick={goHome}>ホームへ戻る</button>
      </main>
    );
  }

  const progress = getProgress(patient, record.askedQuestionIds);

  return (
    <>
      <AppHeader clinicName={state.clinic.name} day={state.day} />
      <main className="page summary">
        <section className="summary__head">
          <p className="home__eyebrow">問診完了</p>
          <h1 className="interview__title">{patient.name} 様の問診票</h1>
          <p className="muted">
            聴取できた情報 {progress.revealed} / {progress.total} 項目・質問 {record.askedQuestionIds.length} 回
          </p>
        </section>

        <section className="panel summary__farewell">
          <PatientAvatar name={patient.name} />
          <div>
            {patient.farewell.map((line, i) => (
              <p key={i}>
                {line.manner && <span className="manner">（{line.manner}）</span>}「{line.text}」
              </p>
            ))}
          </div>
        </section>

        <InterviewChart entries={buildChart(patient, record.askedQuestionIds)} />

        <section className="panel summary__next">
          <h2 className="panel__title">次の工程</h2>
          <p className="muted">症例の分析と施術シミュレーションは、今後のアップデートで追加予定です。</p>
          <button type="button" className="btn btn--block" disabled>
            施術へ進む（準備中）
          </button>
        </section>

        <div className="home__cta">
          <p className="summary__result">来院患者数 +1</p>
          <button type="button" className="btn btn--primary btn--large btn--block" onClick={goHome}>
            ホームへ戻る
          </button>
        </div>
      </main>
    </>
  );
}
