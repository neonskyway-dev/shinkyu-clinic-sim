import { useState } from 'react';
import { AppHeader } from '../components/AppHeader';
import { SceneBanner } from '../scene/SceneBanner';
import { moodForTier, moodOf } from '../scene/expression';
import { InterviewChart } from '../components/InterviewChart';
import { SettlementCard } from '../components/SettlementCard';
import { OptionPicker } from '../components/OptionPicker';
import { TreatmentResultCard } from '../components/TreatmentResultCard';
import { getPatient } from '../data/patients';
import { evaluateAnalysis } from '../game/analysis';
import { buildChart } from '../game/interview';
import { stableShuffle } from '../game/shuffle';
import { canSubmitTreatment, evaluateTreatment } from '../game/treatment';
import { isReferralPlan, parseCare } from '../game/care';
import { CONSIDERATIONS } from '../data/circumstances';
import { evaluateConsideration } from '../game/circumstance';
import { TreatmentScene } from '../scene/TreatmentScene';
import { useRevealOnDone } from '../components/useRevealOnDone';
import { useGame } from '../state/GameContext';
import { interviewCtx } from '../game/circumstance';
import type { Navigate } from './types';

export function TreatmentScreen({ appointmentId, navigate }: { appointmentId: string; navigate: Navigate }) {
  const { state, dispatch } = useGame();
  const record = state.interviews[appointmentId];
  const patient = record ? getPatient(record.patientId) : undefined;
  const analysis = state.analyses[appointmentId];
  const saved = state.treatments[appointmentId];
  const appt = state.appointments.find((a) => a.id === appointmentId);
  const visit = appt?.visit ?? 'new';
  const circ = appt?.circ;

  const [planId, setPlanId] = useState<string[]>([]);
  const [commId, setCommId] = useState<string[]>([]);
  const [adviceIds, setAdviceIds] = useState<string[]>([]);
  const [considerId, setConsiderId] = useState<string[]>([]);
  const [playing, setPlaying] = useState(false);
  const resultRef = useRevealOnDone<HTMLDivElement>(!!saved);
  const goHome = () => navigate({ name: 'clinic' });

  if (!record || !patient || !analysis) {
    return (
      <main className="page">
        <p>先に症例の分析を終えてください。</p>
        <button type="button" className="btn" onClick={goHome}>院内へ戻る</button>
      </main>
    );
  }

  const asked = record.askedQuestionIds;
  const rating = evaluateAnalysis(patient, asked, analysis.findingIds, analysis.hypothesisId)!.rating;
  const t = patient.treatment;
  const order = (list: typeof t.plans, group: string) => stableShuffle(list, `${appointmentId}:${group}`);

  const shown = saved
    ? { plan: [saved.planId], comm: [saved.communicationId], advice: saved.adviceIds, consider: saved.considerId ? [saved.considerId] : [] }
    : { plan: planId, comm: commId, advice: adviceIds, consider: considerId };
  const input = { planId: planId[0] ?? '', communicationId: commId[0] ?? '', adviceIds };
  // 受診を勧める方針のときは、配慮は選ばなくてよい
  const needConsider = !!circ && !isReferralPlan(input.planId);
  const ready = canSubmitTreatment(patient, input) && (!needConsider || considerId.length === 1);
  const result = saved
    ? evaluateTreatment(patient, rating, {
        planId: saved.planId,
        communicationId: saved.communicationId,
        adviceIds: saved.adviceIds,
      }, parseCare(patient, appointmentId, saved.careIds ?? [], visit) ?? [], evaluateConsideration(circ, saved.considerId))
    : null;

  // 施術をする方針なら、施術中の場面を見せてから確定する。受診を勧める方針は施術をしないので、すぐ確定
  const submit = () => {
    if (!ready) return;
    if (isReferralPlan(input.planId)) dispatch({ type: 'completeTreatment', appointmentId, ...input });
    else setPlaying(true);
  };
  const finishScene = (careIds: string[]) => {
    dispatch({ type: 'completeTreatment', appointmentId, ...input, careIds, ...(needConsider ? { considerId: considerId[0] } : {}) });
    setPlaying(false);
  };

  return (
    <>
      <AppHeader clinicName={state.clinic.name} day={state.day} onBack={goHome} />
      {playing && !saved && <TreatmentScene patient={patient} appointmentId={appointmentId} visit={visit} onDone={finishScene} />}
      <main className="page analysis">
        <SceneBanner
          area="bed"
          speaker="patient"
          patientId={patient.id}
          patientName={patient.name}
          line={result ? result.reaction.map((l) => l.text).join('') : '……よろしくお願いします。'}
          mood={result ? moodForTier(result.tier) : moodOf(patient.greeting[0]?.manner)}
        />
        <div>
          <p className="home__eyebrow">施術シミュレーション</p>
          <h1 className="interview__title">{patient.name} 様</h1>
          {visit === 'return' && (
            <p className="return-note">再診：前回のカルテ（問診票・見立て）を引き継いでいます。今回の施術を決めましょう。</p>
          )}
          <p className="muted">
            施術の方針、患者さんへの声かけ、生活アドバイスを選びます。施術中は、横になっている患者さんの様子に気を配りましょう。選択式のゲームであり、具体的な手技や施術方法は扱いません。実際の施術は、必ず有資格者のもとで学んでください。
          </p>
        </div>

        <div className="interview__layout">
          <div className="interview__main">
            <section className="panel">
              <h2 className="panel__title">ステップ1　施術の方針</h2>
              <OptionPicker name="plan" legend="今回の方針を選ぶ" options={order(t.plans, 'plan')} selected={shown.plan} max={1} onChange={setPlanId} disabled={!!saved} />
            </section>
            <section className="panel">
              <h2 className="panel__title">ステップ2　患者さんへの声かけ</h2>
              <OptionPicker name="comm" legend="進め方・説明の仕方を選ぶ" options={order(t.communications, 'comm')} selected={shown.comm} max={1} onChange={setCommId} disabled={!!saved} />
            </section>
            <section className="panel">
              <h2 className="panel__title">ステップ3　生活アドバイス</h2>
              <OptionPicker name="advice" legend="伝える助言を選ぶ" options={order(t.advices, 'advice')} selected={shown.advice} max={t.maxAdvice} onChange={setAdviceIds} disabled={!!saved} />
            </section>

            {circ && (
              <section className="panel">
                <h2 className="panel__title">ステップ4　今日の配慮</h2>
                <p className="muted">同じ患者さんでも、その日の事情はちがいます。問診で「最近の生活」をたずねていれば、問診票の「今日の事情」が手がかりになります。</p>
                <OptionPicker
                  name="consider"
                  legend="今日のこの方に合う進め方を選ぶ"
                  options={CONSIDERATIONS.map((c) => ({ ...c, points: 0, feedback: '' }))}
                  selected={shown.consider}
                  max={1}
                  onChange={setConsiderId}
                  disabled={!!saved}
                />
              </section>
            )}

            {result ? (
              <div ref={resultRef} className="result-anchor">
                <TreatmentResultCard patient={patient} result={result} />
                {saved && <SettlementCard patient={patient} record={saved} visit={visit} />}
                <button type="button" className="btn btn--primary btn--large btn--block" onClick={goHome}>
                  院内へ戻る
                </button>
              </div>
            ) : (
              <div className="analysis__submit">
                <button type="button" className="btn btn--primary btn--large btn--block" disabled={!ready} onClick={submit}>
                  施術を行う
                </button>
                <p className="muted">
                  {ready ? '確定すると、やり直しはできません。' : `方針・声かけ${circ ? '・配慮' : ''}を1つずつと、助言を1〜${t.maxAdvice}つ選んでください。`}
                </p>
              </div>
            )}
          </div>
          <aside className="interview__side">
            <InterviewChart entries={buildChart(patient, asked, interviewCtx(state, appointmentId))} />
          </aside>
        </div>
      </main>
    </>
  );
}
