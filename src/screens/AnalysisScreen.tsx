import { useMemo, useState } from 'react';
import { AnalysisResultCard } from '../components/AnalysisResultCard';
import { AppHeader } from '../components/AppHeader';
import { ClinicBackdrop } from '../components/art/ClinicBackdrop';
import { FindingPicker } from '../components/FindingPicker';
import { HypothesisPicker } from '../components/HypothesisPicker';
import { InterviewChart } from '../components/InterviewChart';
import { getPatient } from '../data/patients';
import { canSubmitAnalysis, evaluateAnalysis, getSelectableFindings } from '../game/analysis';
import { buildChart } from '../game/interview';
import { useGame } from '../state/GameContext';
import type { Navigate } from './types';

export function AnalysisScreen({ appointmentId, navigate }: { appointmentId: string; navigate: Navigate }) {
  const { state, dispatch } = useGame();
  const record = state.interviews[appointmentId];
  const patient = record ? getPatient(record.patientId) : undefined;
  const saved = state.analyses[appointmentId];

  const [findingIds, setFindingIds] = useState<string[]>([]);
  const [hypothesisId, setHypothesisId] = useState<string | null>(null);

  const asked = record?.askedQuestionIds ?? [];
  const findings = useMemo(() => (patient ? getSelectableFindings(patient, asked) : []), [patient, asked]);
  const goHome = () => navigate({ name: 'home' });

  if (!record || !patient || !record.completed) {
    return (
      <main className="page">
        <p>先に問診を終えてください。</p>
        <button type="button" className="btn" onClick={goHome}>ホームへ戻る</button>
      </main>
    );
  }

  const shownFindingIds = saved ? saved.findingIds : findingIds;
  const shownHypothesisId = saved ? saved.hypothesisId : hypothesisId;
  const result = saved ? evaluateAnalysis(patient, asked, saved.findingIds, saved.hypothesisId) : null;
  const max = patient.analysis.maxFindings;
  const ready = canSubmitAnalysis(patient, asked, findingIds, hypothesisId);

  const toggle = (id: string) =>
    setFindingIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length < max ? [...cur, id] : cur));

  const submit = () => {
    if (!hypothesisId || !ready) return;
    dispatch({ type: 'completeAnalysis', appointmentId, findingIds, hypothesisId });
  };

  return (
    <>
      <AppHeader clinicName={state.clinic.name} day={state.day} onBack={goHome} />
      <main className="page analysis">
        <div className="banner banner--room">
          <ClinicBackdrop scene="room" />
        </div>
        <div>
          <p className="home__eyebrow">症例の分析</p>
          <h1 className="interview__title">{patient.name} 様</h1>
          <p className="muted">
            問診票から重要な所見を最大 {max} つ選び、見立てを整理します。内容はゲーム用の架空のもので、実際の診断ではありません。
          </p>
        </div>

        <div className="interview__layout">
          <div className="interview__main">
            <section className="panel">
              <h2 className="panel__title">ステップ1　所見を選ぶ</h2>
              <FindingPicker findings={findings} selected={shownFindingIds} max={max} onToggle={toggle} disabled={!!saved} />
            </section>
            <section className="panel">
              <h2 className="panel__title">ステップ2　見立てを選ぶ</h2>
              <HypothesisPicker
                hypotheses={patient.analysis.hypotheses}
                selected={shownHypothesisId}
                onSelect={setHypothesisId}
                disabled={!!saved}
              />
            </section>

            {result ? (
              <>
                <AnalysisResultCard result={result} />
                <section className="panel summary__next">
                  <h2 className="panel__title">次の工程</h2>
                  <p className="muted">施術のシミュレーションは、次のアップデートで追加予定です。</p>
                  <button type="button" className="btn btn--block" disabled>施術へ進む（準備中）</button>
                </section>
                <button type="button" className="btn btn--primary btn--large btn--block" onClick={goHome}>
                  ホームへ戻る
                </button>
              </>
            ) : (
              <div className="analysis__submit">
                <button type="button" className="btn btn--primary btn--large btn--block" disabled={!ready} onClick={submit}>
                  見立てを確定する
                </button>
                <p className="muted">
                  {ready ? '確定すると、やり直しはできません。' : '所見を1つ以上と、見立てを1つ選んでください。'}
                </p>
              </div>
            )}
          </div>
          <aside className="interview__side">
            <InterviewChart entries={buildChart(patient, asked)} />
          </aside>
        </div>
      </main>
    </>
  );
}
