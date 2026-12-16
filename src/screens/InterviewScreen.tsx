import { useMemo, useState } from 'react';
import { AppHeader } from '../components/AppHeader';
import { ClinicBackdrop } from '../components/art/ClinicBackdrop';
import { ConversationLog } from '../components/ConversationLog';
import { InterviewChart } from '../components/InterviewChart';
import { PatientProfile } from '../components/PatientProfile';
import { QuestionList } from '../components/QuestionList';
import { getPatient } from '../data/patients';
import {
  buildChart,
  buildTranscript,
  canCompleteInterview,
  getAvailableQuestions,
  getProgress,
} from '../game/interview';
import { useGame } from '../state/GameContext';
import type { Navigate } from './types';

type MobileTab = 'talk' | 'chart' | 'profile';

const TABS: { id: MobileTab; label: string }[] = [
  { id: 'talk', label: '会話' },
  { id: 'chart', label: '問診票' },
  { id: 'profile', label: '受付票' },
];

export function InterviewScreen({ appointmentId, navigate }: { appointmentId: string; navigate: Navigate }) {
  const { state, dispatch } = useGame();
  const [tab, setTab] = useState<MobileTab>('talk');
  const record = state.interviews[appointmentId];
  const patient = record ? getPatient(record.patientId) : undefined;
  const asked = record?.askedQuestionIds ?? [];

  const view = useMemo(() => {
    if (!patient) return null;
    const transcript = buildTranscript(patient, asked);
    const available = getAvailableQuestions(patient, asked);
    const before = new Set(getAvailableQuestions(patient, asked.slice(0, -1)).map((q) => q.id));
    const newQuestionIds = new Set(asked.length ? available.filter((q) => !before.has(q.id)).map((q) => q.id) : []);
    const last = transcript[transcript.length - 1];
    const newFactIds = new Set(last.kind === 'patient' ? last.newFacts.map((f) => f.id) : []);
    return {
      transcript,
      available,
      newQuestionIds,
      newFactIds,
      chart: buildChart(patient, asked),
      progress: getProgress(patient, asked),
      canFinish: canCompleteInterview(patient, asked),
    };
  }, [patient, asked]);

  if (!record || !patient || !view) {
    return (
      <main className="page">
        <p>問診データが見つかりません。</p>
        <button type="button" className="btn" onClick={() => navigate({ name: 'clinic' })}>院内へ戻る</button>
      </main>
    );
  }

  const finish = () => {
    dispatch({ type: 'completeInterview', appointmentId });
    navigate({ name: 'interviewSummary', appointmentId });
  };

  const { progress } = view;

  return (
    <>
      <AppHeader clinicName={state.clinic.name} day={state.day} onBack={() => navigate({ name: 'clinic' })} backLabel="中断して院内へ" />
      <main className="page interview">
        <div className="banner banner--room">
          <ClinicBackdrop scene="room" />
        </div>
        <div className="interview__heading">
          <div>
            <p className="home__eyebrow">問診</p>
            <h1 className="interview__title">{patient.name} 様</h1>
          </div>
          <div className="progress" aria-label={`聴取できた情報 ${progress.revealed} / ${progress.total}`}>
            <span className="progress__label">聴取 {progress.revealed} / {progress.total}</span>
            <span className="progress__bar">
              <span style={{ width: `${(progress.revealed / progress.total) * 100}%` }} />
            </span>
          </div>
        </div>

        <div className="tabs" role="tablist" aria-label="表示の切り替え">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={`tabs__tab${tab === t.id ? ' is-active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
              {t.id === 'chart' && view.newFactIds.size > 0 && <span className="tabs__dot" aria-label="更新あり" />}
            </button>
          ))}
        </div>

        <div className="interview__layout">
          <div className={`interview__main pane${tab === 'talk' ? ' is-active' : ''}`}>
            <section className="panel interview__talk" aria-label="会話">
              <ConversationLog entries={view.transcript} patient={patient} />
            </section>
            <section className="panel" aria-labelledby="questions-title">
              <h2 id="questions-title" className="panel__title">質問する</h2>
              <QuestionList
                questions={view.available}
                newIds={view.newQuestionIds}
                onAsk={(questionId) => dispatch({ type: 'askQuestion', appointmentId, questionId })}
              />
              <div className="interview__finish">
                <button type="button" className="btn btn--primary btn--block" disabled={!view.canFinish} onClick={finish}>
                  問診を終える
                </button>
                <p className="muted interview__finish-note">
                  {view.canFinish
                    ? view.available.length > 0
                      ? '必要な情報はそろいました。さらに詳しく聞くこともできます。'
                      : 'すべての情報を聴取しました。'
                    : `問診を終えるには、基本的な情報があと ${progress.requiredRemaining} 項目必要です。`}
                </p>
              </div>
            </section>
          </div>

          <aside className="interview__side">
            <div className={`pane${tab === 'chart' ? ' is-active' : ''}`}>
              <InterviewChart entries={view.chart} highlightIds={view.newFactIds} />
            </div>
            <div className={`pane${tab === 'profile' ? ' is-active' : ''}`}>
              <PatientProfile patient={patient} />
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}
