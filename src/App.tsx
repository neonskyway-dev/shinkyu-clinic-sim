import { useCallback, useEffect, useState } from 'react';
import { AnalysisScreen } from './screens/AnalysisScreen';
import { InterviewSummaryScreen } from './screens/InterviewSummaryScreen';
import { ClinicScene } from './scene/ClinicScene';
import { EndingScreen } from './screens/EndingScreen';
import { SetupScreen } from './screens/SetupScreen';
import { TreatmentScreen } from './screens/TreatmentScreen';
import type { Screen } from './screens/types';
import { useGame } from './state/GameContext';

export function App() {
  const { state } = useGame();
  const [screen, setScreen] = useState<Screen>({ name: 'clinic' });

  const [wipe, setWipe] = useState<'in' | 'out' | null>(null);

  // 画面を切り替えるときは、円がとじて→ひらく演出をはさむ
  const navigate = useCallback((next: Screen) => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setScreen(next);
      window.scrollTo({ top: 0 });
      return;
    }
    setWipe('in');
    window.setTimeout(() => {
      setScreen(next);
      window.scrollTo({ top: 0 });
      setWipe('out');
      window.setTimeout(() => setWipe(null), 400);
    }, 300);
  }, []);

  // データ削除後などは初期画面に戻す
  useEffect(() => {
    if (!state.initialized) setScreen({ name: 'clinic' });
    window.scrollTo({ top: 0 }); // 開業の画面でスクロールした位置を持ち越さない
  }, [state.initialized]);

  if (!state.initialized) return <SetupScreen />;
  if (state.status !== 'playing') return <EndingScreen />;
  // 30日目を終えたら、第1章の成績発表。見たあとは、そのまま営業を続けられる
  if (state.chapter && !state.chapterDone) return <EndingScreen chapter />;

  const view = renderScreen();
  return (
    <>
      {view}
      {wipe && (
        <div className={`wipe wipe--${wipe}`} aria-hidden="true">
          <span>鍼</span>
        </div>
      )}
    </>
  );

  function renderScreen() {
  switch (screen.name) {
    case 'clinic':
      return <ClinicScene navigate={navigate} />;
    case 'analysis':
      return <AnalysisScreen appointmentId={screen.appointmentId} navigate={navigate} />;
    case 'treatment':
      return <TreatmentScreen appointmentId={screen.appointmentId} navigate={navigate} />;
    case 'interviewSummary':
      return <InterviewSummaryScreen appointmentId={screen.appointmentId} navigate={navigate} />;
  }
  }
}
