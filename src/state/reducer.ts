import { INITIAL_APPOINTMENTS } from '../data/schedule';
import { getPatient } from '../data/patients';
import { canSubmitAnalysis, evaluateAnalysis } from '../game/analysis';
import { canEndDay, planNextDay } from '../game/day';
import { settleTreatment } from '../game/economy';
import { evaluateTreatment } from '../game/treatment';
import { canAsk, canCompleteInterview } from '../game/interview';
import { CLINIC_NAME_MAX_LENGTH, DEFAULT_CLINIC_NAME, FEE_PER_PATIENT, FEE_RETURN, INITIAL_MONEY } from '../game/rules';
import { SAVE_VERSION, type GameState } from '../types/game';

export type GameAction =
  | { type: 'openClinic'; name: string }
  | { type: 'startInterview'; appointmentId: string }
  | { type: 'askQuestion'; appointmentId: string; questionId: string }
  | { type: 'completeInterview'; appointmentId: string }
  | { type: 'completeAnalysis'; appointmentId: string; findingIds: string[]; hypothesisId: string }
  | { type: 'completeTreatment'; appointmentId: string; planId: string; communicationId: string; adviceIds: string[] }
  | { type: 'endDay' }
  | { type: 'resetGame' };
// Phase 2 以降はここにアクションを追加する（例：施術の実施、日の終了、設備の購入）。

export function createInitialState(): GameState {
  return {
    version: SAVE_VERSION,
    initialized: false,
    day: 1,
    clinic: {
      name: DEFAULT_CLINIC_NAME,
      money: INITIAL_MONEY,
      totalPatients: 0,
      rankLevel: 1,
      review: { average: 0, count: 0 },
    },
    appointments: INITIAL_APPOINTMENTS.map((a) => ({ ...a, day: 1, visit: 'new' as const, status: 'waiting' as const })),
    interviews: {},
    analyses: {},
    treatments: {},
  };
}

/**
 * 保存データに、予約表へ後から追加された予約（新しい患者）を足す。
 * 既存の予約・進行状況は変えない。
 */
export function withSchedule(state: GameState): GameState {
  const have = new Set(state.appointments.map((a) => a.id));
  const added = INITIAL_APPOINTMENTS.filter((a) => !have.has(a.id) && getPatient(a.patientId));
  if (state.day !== 1 || added.length === 0) return state;
  return {
    ...state,
    appointments: [
      ...state.appointments,
      ...added.map((a) => ({ ...a, day: 1, visit: 'new' as const, status: 'waiting' as const })),
    ].sort((a, b) => a.day - b.day || a.time.localeCompare(b.time)),
  };
}

export function normalizeClinicName(raw: string): string {
  const name = raw.trim().slice(0, CLINIC_NAME_MAX_LENGTH);
  return name || DEFAULT_CLINIC_NAME;
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'openClinic':
      return { ...state, initialized: true, clinic: { ...state.clinic, name: normalizeClinicName(action.name) } };

    case 'startInterview': {
      const appt = state.appointments.find((a) => a.id === action.appointmentId);
      if (!appt || (appt.status !== 'waiting' && appt.status !== 'inInterview') || !getPatient(appt.patientId)) return state;
      return {
        ...state,
        appointments: state.appointments.map((a) =>
          a.id === appt.id ? { ...a, status: 'inInterview' } : a,
        ),
        interviews: {
          ...state.interviews,
          [appt.id]: state.interviews[appt.id] ?? {
            patientId: appt.patientId,
            askedQuestionIds: [],
            completed: false,
          },
        },
      };
    }

    case 'askQuestion': {
      const record = state.interviews[action.appointmentId];
      const patient = record && getPatient(record.patientId);
      if (!record || !patient || record.completed) return state;
      if (!canAsk(patient, record.askedQuestionIds, action.questionId)) return state;
      return {
        ...state,
        interviews: {
          ...state.interviews,
          [action.appointmentId]: {
            ...record,
            askedQuestionIds: [...record.askedQuestionIds, action.questionId],
          },
        },
      };
    }

    case 'completeInterview': {
      const record = state.interviews[action.appointmentId];
      const patient = record && getPatient(record.patientId);
      if (!record || !patient || record.completed) return state;
      if (!canCompleteInterview(patient, record.askedQuestionIds)) return state;
      // Phase 1 では来院患者数のみ加算。料金・口コミは Phase 2（施術・経営）で扱う。
      return {
        ...state,
        clinic: { ...state.clinic, totalPatients: state.clinic.totalPatients + 1 },
        appointments: state.appointments.map((a) =>
          a.id === action.appointmentId ? { ...a, status: 'interviewed' } : a,
        ),
        interviews: { ...state.interviews, [action.appointmentId]: { ...record, completed: true } },
      };
    }

    case 'completeAnalysis': {
      const record = state.interviews[action.appointmentId];
      const patient = record && getPatient(record.patientId);
      if (!record || !patient || !record.completed || state.analyses[action.appointmentId]) return state;
      if (!canSubmitAnalysis(patient, record.askedQuestionIds, action.findingIds, action.hypothesisId)) return state;
      return {
        ...state,
        appointments: state.appointments.map((a) =>
          a.id === action.appointmentId ? { ...a, status: 'analyzed' } : a,
        ),
        analyses: {
          ...state.analyses,
          [action.appointmentId]: {
            patientId: patient.id,
            findingIds: [...action.findingIds],
            hypothesisId: action.hypothesisId,
          },
        },
      };
    }

    case 'completeTreatment': {
      const record = state.interviews[action.appointmentId];
      const patient = record && getPatient(record.patientId);
      const analysis = state.analyses[action.appointmentId];
      if (!record || !patient || !analysis || state.treatments[action.appointmentId]) return state;
      const input = { planId: action.planId, communicationId: action.communicationId, adviceIds: action.adviceIds };
      const rating = evaluateAnalysis(patient, record.askedQuestionIds, analysis.findingIds, analysis.hypothesisId)?.rating;
      const result = rating && evaluateTreatment(patient, rating, input);
      if (!result) return state;
      // 診療報酬・口コミ・施設ランクを反映する。再診は初診料がなく、来院患者数はここで数える
      const appt = state.appointments.find((a) => a.id === action.appointmentId);
      const isReturn = appt?.visit === 'return';
      const before = isReturn ? { ...state.clinic, totalPatients: state.clinic.totalPatients + 1 } : state.clinic;
      const settled = settleTreatment(before, result.satisfaction, isReturn ? FEE_RETURN : FEE_PER_PATIENT);
      return {
        ...state,
        clinic: settled.clinic,
        appointments: state.appointments.map((a) =>
          a.id === action.appointmentId ? { ...a, status: 'treated' } : a,
        ),
        treatments: {
          ...state.treatments,
          [action.appointmentId]: {
            patientId: patient.id,
            ...input,
            adviceIds: [...input.adviceIds],
            satisfaction: result.satisfaction,
            revenue: settled.revenue,
            reviewStars: settled.reviewStars,
            rankBefore: settled.rankBefore,
            rankAfter: settled.rankAfter,
          },
        },
      };
    }

    case 'endDay': {
      if (!canEndDay(state)) return state;
      const plan = planNextDay(state);
      if (plan.appointments.length === 0) return state;
      return {
        ...state,
        day: state.day + 1,
        appointments: [...state.appointments, ...plan.appointments],
        interviews: { ...state.interviews, ...plan.interviews },
        analyses: { ...state.analyses, ...plan.analyses },
      };
    }

    case 'resetGame':
      return createInitialState();
  }
}
