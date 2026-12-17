import { INITIAL_APPOINTMENTS } from '../data/schedule';
import { getPatient } from '../data/patients';
import { canSubmitAnalysis, evaluateAnalysis } from '../game/analysis';
import { canEndDay, planNextDay } from '../game/day';
import { GOAL_DAYS, canBuyUpgrade, extraRevenue, getUpgrade, satisfactionBonus, todaysLedger, type UpgradeId } from '../game/business';
import { evaluateCheckup, initialScore, trendFor, type PolicyId } from '../game/checkup';
import { settleTreatment } from '../game/economy';
import { evaluateTreatment } from '../game/treatment';
import { careModifier, isReferralPlan, parseCare } from '../game/care';
import { canAsk, canCompleteInterview } from '../game/interview';
import { CLINIC_NAME_MAX_LENGTH, DEFAULT_CLINIC_NAME, FEE_PER_PATIENT, FEE_RETURN, INITIAL_MONEY, REFERRAL_RESTART_SCORE, keepsComing } from '../game/rules';
import { SAVE_VERSION, type GameState } from '../types/game';

export type GameAction =
  | { type: 'openClinic'; name: string }
  | { type: 'startInterview'; appointmentId: string }
  | { type: 'askQuestion'; appointmentId: string; questionId: string }
  | { type: 'completeInterview'; appointmentId: string }
  | { type: 'completeAnalysis'; appointmentId: string; findingIds: string[]; hypothesisId: string }
  | { type: 'completeTreatment'; appointmentId: string; planId: string; communicationId: string; adviceIds: string[]; careIds?: string[] }
  | { type: 'completeCheckup'; appointmentId: string; policyId: PolicyId; careIds?: string[] }
  | { type: 'buyUpgrade'; id: UpgradeId }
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
      upgrades: [],
    },
    appointments: INITIAL_APPOINTMENTS.map((a) => ({ ...a, day: 1, visit: 'new' as const, status: 'waiting' as const })),
    interviews: {},
    analyses: {},
    treatments: {},
    progress: {},
    ledger: [],
    status: 'playing',
    initialMoney: INITIAL_MONEY,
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
      // 施術中の出来事への対応。受診を勧めた（施術をしない）ときはなし
      const careIds = isReferralPlan(action.planId) ? [] : action.careIds ?? [];
      const visit = state.appointments.find((a) => a.id === action.appointmentId)?.visit ?? 'new';
      const care = careIds.length ? parseCare(patient, action.appointmentId, careIds, visit) : [];
      if (!care) return state;
      const result = rating && evaluateTreatment(patient, rating, input, care);
      if (!result) return state;
      // 診療報酬・口コミ・施設ランクを反映する。再診は初診料がなく、来院患者数はここで数える
      const appt = state.appointments.find((a) => a.id === action.appointmentId);
      const isReturn = appt?.visit === 'return';
      const before = isReturn ? { ...state.clinic, totalPatients: state.clinic.totalPatients + 1 } : state.clinic;
      const satisfaction = Math.min(100, result.satisfaction + satisfactionBonus(state.clinic));
      const fee = (isReturn ? FEE_RETURN : FEE_PER_PATIENT) + extraRevenue(state.clinic);
      const settled = settleTreatment(before, satisfaction, fee);
      const prev = state.progress[patient.id];
      const progress = {
        ...state.progress,
        [patient.id]: isReturn && prev
          ? { ...prev, score: Math.min(100, prev.score + 10) }
          : {
              score: initialScore(result.satisfaction),
              // 施術を見合わせて受診を勧めた患者は、医療機関へ（診てもらったあと戻ってくる）。
              // 満足できなかった患者は、次の予約を入れずに通院をやめる
              status: isReferralPlan(input.planId) ? ('referred' as const) : keepsComing(satisfaction) ? ('active' as const) : ('dropped' as const),
              since: state.day,
            },
      };
      return {
        ...state,
        progress,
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
            ...(careIds.length ? { careIds: [...careIds] } : {}),
            satisfaction,
            revenue: settled.revenue,
            reviewStars: settled.reviewStars,
            rankBefore: settled.rankBefore,
            rankAfter: settled.rankAfter,
          },
        },
      };
    }

    case 'completeCheckup': {
      const appt = state.appointments.find((a) => a.id === action.appointmentId);
      const patient = appt && getPatient(appt.patientId);
      const prev = patient && state.progress[patient.id];
      if (!appt || !patient || !prev || appt.visit !== 'return' || appt.status === 'treated' || state.treatments[appt.id]) return state;
      const trend = appt.trend ?? trendFor(patient, prev, appt.day);
      const result = evaluateCheckup(trend, action.policyId, appt.cause);
      // 施術をした日は、施術中の気配りも満足度に入る（受診を勧めた日は施術をしない）
      const careIds = action.policyId === 'refer' ? [] : action.careIds ?? [];
      const care = careIds.length ? parseCare(patient, appt.id, careIds, 'return') : [];
      if (!care) return state;
      const before = { ...state.clinic, totalPatients: state.clinic.totalPatients + 1 };
      const satisfaction = Math.max(0, Math.min(100, result.satisfaction + careModifier(care) + satisfactionBonus(state.clinic)));
      const revenue = result.revenue > 0 ? result.revenue + extraRevenue(state.clinic) : 0;
      const settled = settleTreatment(before, satisfaction, revenue);
      // 通院を続ける方針でも、満足できなかった患者は通院をやめる
      const next = result.next === 'active' && !keepsComing(satisfaction) ? 'dropped' : result.next;
      return {
        ...state,
        clinic: settled.clinic,
        appointments: state.appointments.map((a) => (a.id === appt.id ? { ...a, status: 'treated', trend } : a)),
        treatments: {
          ...state.treatments,
          [appt.id]: {
            patientId: patient.id,
            planId: `checkup:${action.policyId}`,
            communicationId: '',
            adviceIds: [],
            ...(careIds.length ? { careIds: [...careIds] } : {}),
            satisfaction,
            revenue: settled.revenue,
            reviewStars: settled.reviewStars,
            rankBefore: settled.rankBefore,
            rankAfter: settled.rankAfter,
          },
        },
        progress: {
          ...state.progress,
          [patient.id]: {
            // 医療機関から戻ってきた日は、回復の度合いを仕切り直す
            score: Math.max(0, Math.min(100, (appt.afterReferral ? REFERRAL_RESTART_SCORE : prev.score) + result.scoreDelta)),
            status: next,
            since: next === prev.status ? prev.since : state.day,
            ...(prev.cleared || appt.afterReferral ? { cleared: true } : {}),
          },
        },
      };
    }

    case 'buyUpgrade': {
      const u = getUpgrade(action.id);
      if (!u || state.status !== 'playing' || !canBuyUpgrade(state.clinic, action.id)) return state;
      return {
        ...state,
        clinic: { ...state.clinic, money: state.clinic.money - u.cost, upgrades: [...state.clinic.upgrades, u.id] },
      };
    }

    case 'endDay': {
      if (state.status !== 'playing' || !canEndDay(state)) return state;
      // 1日の終わりに経費を払い、収支を記録する
      const ledger = todaysLedger(state);
      const clinic = { ...state.clinic, money: state.clinic.money - ledger.expenses };
      const closed = { ...state, clinic, ledger: [...state.ledger, ledger] };
      if (clinic.money < 0) return { ...closed, status: 'bankrupt' };
      if (state.day >= GOAL_DAYS) return { ...closed, status: 'finished' };
      const plan = planNextDay(closed);
      return {
        ...closed,
        day: state.day + 1,
        appointments: [...state.appointments, ...plan.appointments],
      };
    }

    case 'resetGame':
      return createInitialState();
  }
}
