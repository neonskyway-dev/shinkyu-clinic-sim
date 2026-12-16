/**
 * 画面の種類。Phase 2 以降の画面（施術・経営・設備など）はここに追加し、
 * App.tsx の switch に対応する画面を加える。
 */
export type Screen =
  | { name: 'clinic' }
  | { name: 'home' }
  | { name: 'interview'; appointmentId: string }
  | { name: 'interviewSummary'; appointmentId: string }
  | { name: 'analysis'; appointmentId: string }
  | { name: 'treatment'; appointmentId: string };

export type Navigate = (screen: Screen) => void;
