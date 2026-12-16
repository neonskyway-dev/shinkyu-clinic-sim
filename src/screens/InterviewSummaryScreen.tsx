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
  const goHome = () => navigate({ name: 'clinic' });

  if (!record || !patient) {
    return (
      <main className="page">
        <p>問診データが見つかりません。</p>
        <button type="button" className="btn" onClick={goHome}>院内へ戻る</button>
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
          <PatientAvatar patient={patient} />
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
          <p className="muted">集めた情報から重要な所見を選び、見立てを整理します。</p>
          <button
            type="button"
            className="btn btn--primary btn--block"
            onClick={() => navigate({ name: 'analysis', appointmentId })}
          >
            {state.analyses[appointmentId] ? '症例の分析結果を見る' : '症例を分析する'}
          </button>
        </section>

        <div className="home__cta">
          <p className="summary__result">来院患者数 +1</p>
          <button type="button" className="btn btn--primary btn--large btn--block" onClick={goHome}>
            院内へ戻る
          </button>
        </div>
      </main>
    </>
  );
}
