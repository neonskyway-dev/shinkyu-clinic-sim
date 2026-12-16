import { useCallback, useEffect, useState } from 'react';
import { AnalysisScreen } from './screens/AnalysisScreen';
import { HomeScreen } from './screens/HomeScreen';
import { InterviewScreen } from './screens/InterviewScreen';
import { InterviewSummaryScreen } from './screens/InterviewSummaryScreen';
import { ClinicScene } from './scene/ClinicScene';
import { SetupScreen } from './screens/SetupScreen';
import { TreatmentScreen } from './screens/TreatmentScreen';
import type { Screen } from './screens/types';
import { useGame } from './state/GameContext';

export function App() {
  const { state } = useGame();
  const [screen, setScreen] = useState<Screen>({ name: 'clinic' });

  const navigate = useCallback((next: Screen) => {
    setScreen(next);
    window.scrollTo({ top: 0 });
  }, []);

  // データ削除後などは初期画面に戻す
  useEffect(() => {
    if (!state.initialized) setScreen({ name: 'clinic' });
  }, [state.initialized]);

  if (!state.initialized) return <SetupScreen />;

  switch (screen.name) {
    case 'clinic':
      return <ClinicScene navigate={navigate} />;
    case 'home':
      return <HomeScreen navigate={navigate} />;
    case 'interview':
      return <InterviewScreen appointmentId={screen.appointmentId} navigate={navigate} />;
    case 'analysis':
      return <AnalysisScreen appointmentId={screen.appointmentId} navigate={navigate} />;
    case 'treatment':
      return <TreatmentScreen appointmentId={screen.appointmentId} navigate={navigate} />;
    case 'interviewSummary':
      return <InterviewSummaryScreen appointmentId={screen.appointmentId} navigate={navigate} />;
  }
}
