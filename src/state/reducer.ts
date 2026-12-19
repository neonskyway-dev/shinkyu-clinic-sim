import { INITIAL_APPOINTMENTS } from '../data/schedule';
import { getPatient } from '../data/patients';
import { canSubmitAnalysis, evaluateAnalysis } from '../game/analysis';
import { canEndDay, planNextDay } from '../game/day';
import { GOAL_DAYS, finalResult, canBuyUpgrade, extraRevenue, getUpgrade, satisfactionBonus, todaysLedger, type UpgradeId } from '../game/business';
import { DELEGATE_PENALTY, delegatePolicy, evaluateCheckup, initialScore, trendFor, type PolicyId } from '../game/checkup';
import { evaluateConsideration, interviewCtx, pickCircumstance } from '../game/circumstance';
import { difficultyRule } from '../game/difficulty';
import { settleTreatment } from '../game/economy';
import { evaluateTreatment } from '../game/treatment';
import { careModifier, isReferralPlan, parseCare } from '../game/care';
import { canAsk, canCompleteInterview } from '../game/interview';
import { CLINIC_NAME_MAX_LENGTH, DEFAULT_CLINIC_NAME, FEE_PER_PATIENT, FEE_RETURN, REFERRAL_RESTART_SCORE } from '../game/rules';
import { SAVE_VERSION, type Difficulty, type GameState, type PriceId } from '../types/game';
import { getNextStage } from '../data/stages';
import { newMemos } from '../data/memos';
import { getWeeklyGoal, goalAchieved } from '../data/weeklyGoals';
import { weekOf } from '../game/kpi';
import { canBorrow, getLoan, payoffAmount } from '../game/loan';
import { CARDS, FLYER, PRICES, directorCapacity, effectSatisfaction, fatiguePenalty, getPrice, nextFatigue, priced, staysWith } from '../game/market';
import { HIRE_COST, TRAINING, canHire, canTrain, growStaff, isClosedToday, staffDay } from '../game/staffing';
import { computeRankLevel, starsFromSatisfaction } from '../game/economy';
import { chance } from '../game/difficulty';
import { canLearn, expFor, hasSkill } from '../game/growth';
import { newAchievements } from '../data/achievements';
import { endingFor } from '../data/endings';
import { getEvent } from '../data/events';
import { applyOutcome, canChoose, pickEvent } from '../game/events';
import { BRANCH, canOpenBranch } from '../game/branch';
import { defaultExtras } from './defaults';

/** 新しく始めるときの院の段階 */
export const START_STAGE = 1;

export type GameAction =
  | { type: 'openClinic'; name: string; difficulty?: Difficulty }
  | { type: 'setDifficulty'; difficulty: Difficulty }
  | { type: 'delegateCheckup'; appointmentId: string }
  | { type: 'startInterview'; appointmentId: string }
  | { type: 'askQuestion'; appointmentId: string; questionId: string }
  | { type: 'completeInterview'; appointmentId: string }
  | { type: 'completeAnalysis'; appointmentId: string; findingIds: string[]; hypothesisId: string }
  | { type: 'completeTreatment'; appointmentId: string; planId: string; communicationId: string; adviceIds: string[]; careIds?: string[]; considerId?: string }
  | { type: 'completeCheckup'; appointmentId: string; policyId: PolicyId; careIds?: string[]; delegated?: boolean }
  | { type: 'buyUpgrade'; id: UpgradeId }
  | { type: 'setPrice'; price: PriceId }
  | { type: 'buyFlyer' }
  | { type: 'buyCards' }
  | { type: 'setHours'; hours: 'normal' | 'long' }
  | { type: 'setClosedTomorrow'; closed: boolean }
  | { type: 'closeWeek'; goal: string | null }
  | { type: 'moveStage' }
  | { type: 'hire'; id: string }
  | { type: 'fire'; id: string }
  | { type: 'train'; id: string }
  | { type: 'takeLoan'; id: string }
  | { type: 'repayLoan' }
  | { type: 'chooseEvent'; choiceId: string }
  | { type: 'dismissEvent' }
  | { type: 'learnSkill'; id: string }
  | { type: 'ackAchievements' }
  | { type: 'openBranch'; managerId: string }
  | { type: 'visitBranch' }
  | { type: 'newGamePlus' }
  | { type: 'continueChapter' }
  | { type: 'retire' }
  | { type: 'endDay' }
  | { type: 'resetGame' }
  | { type: 'loadSave'; state: GameState };
// Phase 2 以降はここにアクションを追加する（例：施術の実施、日の終了、設備の購入）。

export function createInitialState(difficulty: Difficulty = 'normal', seed: number = 1): GameState {
  const money = difficultyRule(difficulty).money;
  return {
    version: SAVE_VERSION,
    initialized: false,
    day: 1,
    clinic: {
      name: DEFAULT_CLINIC_NAME,
      money,
      totalPatients: 0,
      rankLevel: 1,
      review: { average: 0, count: 0 },
      upgrades: [],
    },
    appointments: INITIAL_APPOINTMENTS.map((a) => ({ ...a, day: 1, visit: 'new' as const, status: 'waiting' as const, circ: pickCircumstance(seed, a.patientId, 1) })),
    interviews: {},
    analyses: {},
    treatments: {},
    progress: {},
    ledger: [],
    status: 'playing',
    initialMoney: money,
    seed,
    settings: { difficulty },
    ...defaultExtras(START_STAGE),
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
      ...added.map((a) => ({ ...a, day: 1, visit: 'new' as const, status: 'waiting' as const, circ: pickCircumstance(state.seed, a.patientId, 1) })),
    ].sort((a, b) => a.day - b.day || a.time.localeCompare(b.time)),
  };
}

/** 周回ごとに変わる乱数のたね */
export function newSeed(): number {
  return Math.floor(Math.random() * 2_000_000_000) + 1;
}

export function normalizeClinicName(raw: string): string {
  const name = raw.trim().slice(0, CLINIC_NAME_MAX_LENGTH);
  return name || DEFAULT_CLINIC_NAME;
}

/** 操作を反映し、そのあとで新しく達成した実績を記録する。 */
export function gameReducer(state: GameState, action: GameAction): GameState {
  const next = reduce(state, action);
  if (next === state || !next.initialized || action.type === 'ackAchievements') return next;
  const got = newAchievements(next);
  return got.length ? { ...next, achievements: [...next.achievements, ...got], unseen: [...(next.unseen ?? []), ...got] } : next;
}

function reduce(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'openClinic': {
      // 開業前なら、選んだ難易度で最初からつくり直す（資金などが難易度で変わる）
      const base = !state.initialized && action.difficulty && action.difficulty !== state.settings.difficulty ? createInitialState(action.difficulty, state.seed) : state;
      return { ...base, initialized: true, clinic: { ...base.clinic, name: normalizeClinicName(action.name) } };
    }

    case 'setDifficulty':
      return { ...state, settings: { ...state.settings, difficulty: action.difficulty } };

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
      if (!canAsk(patient, record.askedQuestionIds, action.questionId, interviewCtx(state, action.appointmentId))) return state;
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
      if (!canCompleteInterview(patient, record.askedQuestionIds, interviewCtx(state, action.appointmentId))) return state;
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
      // その日の事情への配慮（事情のある来院だけ。受診を勧めた日は施術をしないので、なし）
      const apptNow = state.appointments.find((a) => a.id === action.appointmentId);
      const considerId = apptNow?.circ && !isReferralPlan(action.planId) ? action.considerId ?? 'usual' : undefined;
      const consider = evaluateConsideration(apptNow?.circ, considerId);
      if (considerId && !consider) return state;
      const result = rating && evaluateTreatment(patient, rating, input, care, consider);
      if (!result) return state;
      // 診療報酬・口コミ・施設ランクを反映する。再診は初診料がなく、来院患者数はここで数える
      const appt = state.appointments.find((a) => a.id === action.appointmentId);
      const isReturn = appt?.visit === 'return';
      const before = isReturn ? { ...state.clinic, totalPatients: state.clinic.totalPatients + 1 } : state.clinic;
      const satisfaction = Math.max(0, Math.min(100, result.satisfaction + satisfactionBonus(state.clinic) + visitModifier(state)));
      const fee = priced(state, isReturn ? FEE_RETURN : FEE_PER_PATIENT) + extraRevenue(state.clinic);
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
              status: isReferralPlan(input.planId) ? ('referred' as const) : stays(state, satisfaction) ? ('active' as const) : ('dropped' as const),
              since: state.day,
            },
      };
      return {
        ...afterVisit(state, action.appointmentId, satisfaction, false, isReturn ? undefined : progress[patient.id].status),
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
            ...(consider && considerId ? { considerId } : {}),
            satisfaction,
            revenue: settled.revenue,
            reviewStars: settled.reviewStars,
            rankBefore: settled.rankBefore,
            rankAfter: settled.rankAfter,
          },
        },
      };
    }

    case 'delegateCheckup': {
      // 助手に再診をまかせる：助手が方針を選ぶ。悪くなっている患者は、助手には決められない
      const appt = state.appointments.find((a) => a.id === action.appointmentId);
      const patient = appt && getPatient(appt.patientId);
      const prev = patient && state.progress[patient.id];
      if (!appt || !patient || !prev || appt.visit !== 'return' || appt.status === 'treated' || appt.delegated === false) return state;
      const trend = appt.trend ?? trendFor(patient, prev, appt.day);
      const policyId = delegatePolicy(trend, appt.cause, difficultyRule(state.settings.difficulty).delegateSkill, `${state.seed}:${appt.id}`);
      if (!policyId) {
        // 「院長にお願いします」と戻される（もうまかせられない）
        return { ...state, appointments: state.appointments.map((a) => (a.id === appt.id ? { ...a, delegated: false } : a)) };
      }
      const done = gameReducer(state, { type: 'completeCheckup', appointmentId: appt.id, policyId, delegated: true });
      return done;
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
      const satisfaction = Math.max(0, Math.min(100, result.satisfaction + careModifier(care) + satisfactionBonus(state.clinic) + visitModifier(state, !!action.delegated) - (action.delegated ? DELEGATE_PENALTY : 0)));
      const revenue = result.revenue > 0 ? priced(state, result.revenue) + extraRevenue(state.clinic) : 0;
      const settled = settleTreatment(before, satisfaction, revenue);
      // 通院を続ける方針でも、満足できなかった患者は通院をやめる
      const next = result.next === 'active' && !stays(state, satisfaction) ? 'dropped' : result.next;
      return {
        ...afterVisit(state, appt.id, satisfaction, !!action.delegated, next),
        clinic: settled.clinic,
        appointments: state.appointments.map((a) => (a.id === appt.id ? { ...a, status: 'treated', trend, ...(action.delegated ? { delegated: true } : {}) } : a)),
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
      if (!u || state.status !== 'playing' || !canBuyUpgrade(state.clinic, action.id, state.stage)) return state;
      return {
        ...state,
        clinic: { ...state.clinic, money: state.clinic.money - u.cost, upgrades: [...state.clinic.upgrades, u.id] },
      };
    }

    case 'setPrice':
      return PRICES.some((p) => p.id === action.price) ? { ...state, biz: { ...state.biz, price: action.price } } : state;

    case 'buyFlyer': {
      if (state.clinic.money < FLYER.cost || state.biz.flyerUntil >= state.day) return state;
      // 通院をやめた方のうち何人かが、チラシを見てまた来てくれる（卒業した方と同じく、はじめから診る）
      let back = FLYER.comeback;
      const progress = Object.fromEntries(
        Object.entries(state.progress).map(([id, pr]) => (pr.status === 'dropped' && back-- > 0 ? [id, { ...pr, status: 'recovered' as const, since: state.day - 30 }] : [id, pr])),
      );
      return { ...state, progress, clinic: { ...state.clinic, money: state.clinic.money - FLYER.cost }, biz: { ...state.biz, flyerUntil: state.day + FLYER.days } };
    }

    case 'buyCards':
      if (state.biz.cards || state.clinic.money < CARDS.cost) return state;
      return { ...state, clinic: { ...state.clinic, money: state.clinic.money - CARDS.cost }, biz: { ...state.biz, cards: true } };

    case 'setHours':
      return { ...state, biz: { ...state.biz, hours: action.hours } };

    case 'setClosedTomorrow':
      return { ...state, biz: { ...state.biz, closedTomorrow: action.closed } };

    case 'closeWeek': {
      // 週の決算：先週の目標の結果を記録し、ごほうびを受け取り、次の目標を決める
      const week = state.week.pending;
      if (week === null) return state;
      const achieved = goalAchieved(state, state.week.goal, week);
      const reward = achieved ? getWeeklyGoal(state.week.goal)?.reward ?? 0 : 0;
      return {
        ...state,
        clinic: { ...state.clinic, money: state.clinic.money + reward },
        week: { goal: getWeeklyGoal(action.goal) ? action.goal : null, pending: null, log: [...state.week.log, { week, goal: state.week.goal, achieved }] },
      };
    }

    case 'moveStage': {
      const next = getNextStage(state.stage);
      if (!next || state.clinic.money < next.moveCost || state.clinic.rankLevel < next.minRank) return state;
      return { ...state, stage: next.level, clinic: { ...state.clinic, money: state.clinic.money - next.moveCost } };
    }

    case 'hire':
      if (!canHire(state, action.id)) return state;
      return { ...state, clinic: { ...state.clinic, money: state.clinic.money - HIRE_COST }, staff: [...state.staff, { id: action.id, level: 1, exp: 0 }] };

    case 'fire':
      return { ...state, staff: state.staff.filter((m) => m.id !== action.id) };

    case 'train':
      if (!canTrain(state, action.id)) return state;
      return {
        ...state,
        clinic: { ...state.clinic, money: state.clinic.money - TRAINING.cost },
        staff: state.staff.map((m) => (m.id === action.id ? { ...m, trainingUntil: state.day + TRAINING.days - 1 } : m)),
      };

    case 'takeLoan': {
      const l = getLoan(action.id);
      if (!l || !canBorrow(state, action.id)) return state;
      return { ...state, clinic: { ...state.clinic, money: state.clinic.money + l.principal }, biz: { ...state.biz, loan: { principal: l.principal, daily: l.daily, daysLeft: l.days } } };
    }

    case 'repayLoan': {
      const cost = payoffAmount(state);
      if (!state.biz.loan || state.clinic.money < cost) return state;
      return { ...state, clinic: { ...state.clinic, money: state.clinic.money - cost }, biz: { ...state.biz, loan: null }, stats: { ...state.stats, loansPaid: (state.stats.loansPaid ?? 0) + 1 } };
    }

    case 'chooseEvent': {
      const ev = state.event && getEvent(state.event.id);
      const choice = ev?.choices.find((c) => c.id === action.choiceId);
      if (!state.event || state.event.choice || !ev || !choice || !canChoose(state, ev.id, choice.id)) return state;
      const applied = applyOutcome(state, choice.outcome);
      return { ...applied, event: { ...state.event, choice: choice.id }, stats: { ...applied.stats, eventsHandled: applied.stats.eventsHandled + 1 } };
    }

    case 'dismissEvent':
      return state.event?.choice ? { ...state, event: null } : state;

    case 'learnSkill':
      return canLearn(state, action.id) ? { ...state, director: { ...state.director, skills: [...state.director.skills, action.id] } } : state;

    case 'ackAchievements':
      return state.unseen?.length ? { ...state, unseen: [] } : state;

    case 'openBranch':
      if (!canOpenBranch(state, action.managerId)) return state;
      return {
        ...state,
        clinic: { ...state.clinic, money: state.clinic.money - BRANCH.cost },
        staff: state.staff.filter((m) => m.id !== action.managerId),
        branch: { managerId: action.managerId, health: 60, openedDay: state.day },
      };

    case 'visitBranch':
      if (!state.branch || state.branch.visitedDay === state.day) return state;
      return {
        ...state,
        branch: { ...state.branch, health: Math.min(100, state.branch.health + 6), visitedDay: state.day },
        director: { ...state.director, fatigue: Math.min(100, state.director.fatigue + 12) },
      };

    case 'newGamePlus': {
      // 2周目：経営メモ・実績・見た結末と、院長の経験の半分を引きついで、最初から
      if (state.status === 'playing') return state;
      const fresh = createInitialState(state.settings.difficulty, newSeed());
      return {
        ...fresh,
        cycle: state.cycle + 1,
        memos: state.memos,
        achievements: state.achievements,
        endings: state.endings ?? [],
        director: { ...fresh.director, exp: Math.floor(state.director.exp / 2) },
      };
    }

    case 'continueChapter':
      return state.chapter ? { ...state, chapterDone: true } : state;

    case 'retire':
      // 院長を引退して、物語を終える（第1章を終えてから）
      if (!state.chapterDone || state.status !== 'playing') return state;
      {
        const ending = endingFor(state).id;
        return { ...state, status: 'finished', ending, endings: [...new Set([...(state.endings ?? []), ending])] };
      }

    case 'endDay': {
      if (state.status !== 'playing' || !canEndDay(state)) return state;
      return endDay(state);
    }

    case 'resetGame':
      return createInitialState(state.settings.difficulty, newSeed());

    case 'loadSave':
      // クラウドなど、よそから読み込んだ記録にまるごと置き換える
      return withSchedule(action.state);
  }
}

/** この満足度以上で卒業すると、手紙が届く */
export const LETTER_ABOVE = 85;

/** その日の来院に共通する、満足度の増減（料金への納得感・院長の疲れ・出来事・院長の力）。 */
function visitModifier(state: GameState, delegated = false): number {
  return getPrice(state.biz.price).satisfaction + effectSatisfaction(state) - (delegated ? 0 : fatiguePenalty(state)) + (!delegated && hasSkill(state, 'warm') ? 2 : 0);
}

/** 通院を続けてくれるか（院長の「信頼の積み重ね」で、離れにくくなる） */
function stays(state: GameState, satisfaction: number): boolean {
  return staysWith(state, satisfaction + (hasSkill(state, 'trust') ? 5 : 0));
}

/** 診療を終えたあとの、院長の経験・紹介・記録。 */
function afterVisit(state: GameState, appointmentId: string, satisfaction: number, delegated = false, outcome?: string): GameState {
  const patientId = state.appointments.find((a) => a.id === appointmentId)?.patientId ?? '';
  const prev = state.album[patientId] ?? { visits: 0, best: 0, graduated: 0 };
  const graduated = outcome === 'recovered';
  const entry = {
    ...prev,
    visits: prev.visits + 1,
    best: Math.max(prev.best, satisfaction),
    graduated: prev.graduated + (graduated ? 1 : 0),
    // 3度目からの卒業で、よく満足していると、手紙が届く
    ...(graduated && satisfaction >= LETTER_ABOVE && prev.graduated >= 2 && !prev.letterDay ? { letterDay: state.day } : {}),
  };
  const rate = CARDS.rate + (hasSkill(state, 'word') ? 0.2 : 0);
  const referral = state.biz.cards && satisfaction >= CARDS.above && chance(`${state.seed}:card:${appointmentId}`) < rate;
  return {
    ...state,
    album: patientId ? { ...state.album, [patientId]: entry } : state.album,
    director: delegated ? state.director : { ...state.director, exp: state.director.exp + expFor(satisfaction) },
    biz: referral ? { ...state.biz, referrals: state.biz.referrals + 1 } : state.biz,
    stats: {
      ...state.stats,
      referrals: state.stats.referrals + (referral ? 1 : 0),
      perfect: state.stats.perfect + (satisfaction >= 95 ? 1 : 0),
      delegated: state.stats.delegated + (delegated ? 1 : 0),
      graduated: state.stats.graduated + (graduated ? 1 : 0),
      dropped: state.stats.dropped + (outcome === 'dropped' ? 1 : 0),
    },
  };
}

/** 1日の終わり：スタッフの売上と経費を精算し、成長・疲れ・返済を進めて、翌日の予約を決める。 */
function endDay(state: GameState): GameState {
  const ledger = todaysLedger(state);
  const staff = staffDay(state);
  const closedToday = isClosedToday(state);
  const seen = ledger.patients - staff.patients;

  // スタッフの診療：売上・口コミ・来院数に入る。経費を払う
  let review = state.clinic.review;
  for (const x of staff.perStaff.filter((p) => p.patients > 0)) {
    review = { average: (review.average * review.count + starsFromSatisfaction(x.satisfaction)) / (review.count + 1), count: review.count + 1 };
  }
  const clinic = {
    ...state.clinic,
    money: state.clinic.money + staff.revenue + (ledger.branchProfit ?? 0) - ledger.expenses,
    totalPatients: state.clinic.totalPatients + staff.patients,
    review,
  };
  clinic.rankLevel = computeRankLevel(clinic);

  const loan = state.biz.loan && state.biz.loan.daysLeft > 1 ? { ...state.biz.loan, daysLeft: state.biz.loan.daysLeft - 1 } : null;
  const loanDone = !!state.biz.loan && !loan;
  const full = !closedToday && seen >= directorCapacity(state) && seen > 0;
  const black = ledger.profit >= 0;
  const blackStreak = black ? state.stats.blackStreak + 1 : 0;
  const week = weekOf(state.day);
  let closed: GameState = {
    ...state,
    clinic,
    ledger: [...state.ledger, ledger],
    staff: growStaff(state, staff),
    director: { ...state.director, fatigue: nextFatigue(state, seen, closedToday) },
    biz: {
      ...state.biz,
      loan,
      // 今日生まれた紹介は、翌日の予約に入る（予約を決めたあとで 0 に戻す）
      referrals: state.biz.referrals + staff.perStaff.filter((p) => p.referral).length,
    },
    stats: {
      ...state.stats,
      staffPatients: state.stats.staffPatients + staff.patients,
      blackStreak,
      bestBlackStreak: Math.max(state.stats.bestBlackStreak, blackStreak),
      fullDays: state.stats.fullDays + (full ? 1 : 0),
      daysOff: state.stats.daysOff + (closedToday ? 1 : 0),
      loansPaid: (state.stats.loansPaid ?? 0) + (loanDone ? 1 : 0),
    },
    // 7日ごとに、週の決算（翌朝に報告を見る）。前の報告を見ていなければ、そのまま流す
    week: state.day % 7 === 0 ? { ...state.week, pending: week } : state.week,
    effects: state.effects.filter((e) => e.until > state.day),
    // 分院は、ほうっておくと少しずつ調子が落ちる（週に一度の相談と、見に行くことで保つ）
    branch: state.branch ? { ...state.branch, health: Math.max(0, state.branch.health - 2) } : null,
  };
  closed = { ...closed, memos: [...closed.memos, ...newMemos(closed)] };
  if (clinic.money < 0) return { ...closed, status: 'bankrupt' };
  // 30日目の終わりに、第1章（開業1か月）の成績が決まる。営業はそのまま続く
  if (state.day === GOAL_DAYS && !closed.chapter) closed = { ...closed, chapter: finalResult(closed, closed.initialMoney) };
  const plan = planNextDay(closed);
  // 翌朝の出来事（休診日には起こらない）
  const eventId = closed.biz.closedTomorrow ? null : pickEvent(closed, state.day + 1, closed.stats.eventSeen);
  return {
    ...closed,
    event: eventId ? { id: eventId, day: state.day + 1 } : null,
    stats: eventId ? { ...closed.stats, eventSeen: { ...closed.stats.eventSeen, [eventId]: state.day + 1 } } : closed.stats,
    day: state.day + 1,
    appointments: [...state.appointments, ...plan.appointments],
    biz: { ...closed.biz, referrals: 0, closedTomorrow: false, ...(closed.biz.closedTomorrow ? { closedOn: state.day + 1 } : {}) },
  };
}
