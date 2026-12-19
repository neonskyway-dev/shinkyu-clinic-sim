/**
 * 保存処理。保存先を変える（例：サーバー保存）場合はこのファイルだけを差し替える。
 */
import { getPatient } from '../data/patients';
import { evaluateAnalysis } from '../game/analysis';
import { settleTreatment } from '../game/economy';
import { evaluateTreatment } from '../game/treatment';
import { initialScore, trendFor } from '../game/checkup';
import { fillExtras } from './defaults';
import { SAVE_VERSION, type ClinicState, type GameState, type TreatmentRecord } from '../types/game';

export const STORAGE_KEY = 'shinkyu-sim:save';
/** このブラウザに最後に保存した時刻（クラウドの記録と、どちらが新しいかを比べるのに使う） */
export const SAVED_AT_KEY = 'shinkyu-sim:savedAt';

let lastLocalSavedAt = 0;

/** このブラウザの記録の保存時刻（ミリ秒）。ないときは 0。 */
export function localSavedAt(): number {
  if (lastLocalSavedAt) return lastLocalSavedAt;
  try {
    return Number(window.localStorage.getItem(SAVED_AT_KEY)) || 0;
  } catch {
    return 0;
  }
}

/** 保存時刻を書きとめる（クラウドから読み込んだ直後などに使う） */
export function markLocalSavedAt(at: number): void {
  lastLocalSavedAt = at;
  try {
    window.localStorage.setItem(SAVED_AT_KEY, String(at));
  } catch {
    /* noop */
  }
}

export interface SaveStorage {
  load(): GameState | null;
  save(state: GameState): void;
  clear(): void;
}

function isGameState(value: unknown): value is GameState {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<GameState>;
  return (
    v.version === SAVE_VERSION &&
    typeof v.initialized === 'boolean' &&
    typeof v.day === 'number' &&
    !!v.clinic &&
    typeof v.clinic.name === 'string' &&
    typeof v.clinic.money === 'number' &&
    Array.isArray(v.appointments) &&
    !!v.interviews &&
    typeof v.interviews === 'object' &&
    !!v.analyses &&
    typeof v.analyses === 'object' &&
    !!v.treatments &&
    typeof v.treatments === 'object' &&
    !!v.progress &&
    typeof v.progress === 'object' &&
    Array.isArray(v.ledger) &&
    Array.isArray(v.clinic.upgrades) &&
    typeof v.status === 'string' &&
    typeof v.initialMoney === 'number' &&
    typeof v.seed === 'number' &&
    !!v.settings &&
    typeof v.settings.difficulty === 'string'
  );
}

/** v3 の施術済みデータにも、診療報酬・口コミ・ランクを順に反映する。 */
function migrateV3toV4(old: GameState): GameState {
  let clinic: ClinicState = old.clinic;
  const treatments: Record<string, TreatmentRecord> = {};
  for (const appt of old.appointments) {
    const t = old.treatments?.[appt.id] as Partial<TreatmentRecord> | undefined;
    const rec = old.interviews?.[appt.id];
    const an = old.analyses?.[appt.id];
    const patient = rec && getPatient(rec.patientId);
    if (!t || !patient || !an || !t.planId || !t.communicationId || !t.adviceIds) continue;
    const rating = evaluateAnalysis(patient, rec.askedQuestionIds, an.findingIds, an.hypothesisId)?.rating;
    const result = rating && evaluateTreatment(patient, rating, { planId: t.planId, communicationId: t.communicationId, adviceIds: t.adviceIds });
    if (!result) continue;
    const settled = settleTreatment(clinic, result.satisfaction);
    clinic = settled.clinic;
    treatments[appt.id] = {
      patientId: patient.id,
      planId: t.planId,
      communicationId: t.communicationId,
      adviceIds: t.adviceIds,
      satisfaction: result.satisfaction,
      revenue: settled.revenue,
      reviewStars: settled.reviewStars,
      rankBefore: settled.rankBefore,
      rankAfter: settled.rankAfter,
    };
  }
  // 途中段階（v4）の形のまま、次の移行へ渡す
  return { ...old, version: 4, clinic, treatments } as unknown as GameState;
}

/** 古い形式や壊れたデータは読み込まず null を返す（新規開始になる）。 */
export function parseSave(raw: string | null): GameState | null {
  if (!raw) return null;
  try {
    let data: unknown = JSON.parse(raw);
    // 旧バージョンからの移行（SAVE_VERSION を上げるたびにここへ追加する）
    const versionOf = (d: unknown) => (d as { version?: unknown } | null)?.version;
    if (data && typeof data === 'object' && versionOf(data) === 1) {
      data = { ...(data as object), version: 2, analyses: {} }; // v1→v2：症例の分析を追加
    }
    if (data && typeof data === 'object' && versionOf(data) === 2) {
      data = { ...(data as object), version: 3, treatments: {} }; // v2→v3：施術を追加
    }
    if (data && typeof data === 'object' && versionOf(data) === 3) {
      data = migrateV3toV4(data as GameState); // v3→v4：施術の結果を診療報酬・口コミに反映
    }
    if (data && typeof data === 'object' && versionOf(data) === 4) {
      const old = data as GameState;
      data = {
        ...old,
        version: 5,
        // v4→v5：予約に「何日目か」と「初診／再診」を追加（既存の予約はすべて 1 日目の初診）
        appointments: old.appointments.map((a) => ({ ...a, day: 1, visit: 'new' as const })),
      };
    }
    if (data && typeof data === 'object' && versionOf(data) === 5) {
      data = migrateV5toV6(data as GameState); // v5→v6：回復の度合いと、経過を聞く再診
    }
    if (data && typeof data === 'object' && versionOf(data) === 6) {
      const old = data as GameState;
      // v6→v7：経費・設備投資・30日の目標。これまでの所持金はそのまま、開業時の所持金は旧ルールの額
      data = {
        ...old,
        version: 7,
        clinic: { ...old.clinic, upgrades: [] },
        ledger: [],
        status: 'playing',
        initialMoney: 500_000,
      };
    }
    if (data && typeof data === 'object' && versionOf(data) === 7) {
      // v7→v8：難易度（これまでのデータは「ふつう」）と、周回ごとの乱数のたね
      const old = data as GameState;
      data = { ...old, version: 8, seed: 1 + old.day * 7919 + old.clinic.name.length * 104729, settings: { difficulty: 'normal' } };
    }
    if (data && typeof data === 'object' && versionOf(data) === 8) {
      // v8→v9：経営の方針・院の段階・スタッフ・院長の成長・実績など（足りない項目をはじめの値で埋める）
      data = { ...fillExtras(data as GameState), version: SAVE_VERSION };
    }
    // 同じ版でも、あとから増えた項目があれば埋める
    if (data && typeof data === 'object' && versionOf(data) === SAVE_VERSION) data = fillExtras(data as GameState);
    return isGameState(data) ? data : null;
  } catch {
    return null;
  }
}

/** v5→v6：これまでの施術から回復の度合いを作り、施術待ちの再診を「経過を聞く再診」にする。 */
function migrateV5toV6(old: GameState): GameState {
  const progress: GameState['progress'] = {};
  const ordered = [...old.appointments].sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));
  for (const a of ordered) {
    const t = old.treatments[a.id];
    if (!t) continue;
    const prev = progress[a.patientId];
    if (!prev || a.visit === 'new') {
      progress[a.patientId] = {
        score: initialScore(t.satisfaction),
        status: t.planId === 'p_refer' ? 'referred' : 'active',
        since: a.day,
      };
    } else {
      prev.score = Math.min(100, prev.score + 10);
    }
  }
  const appointments = old.appointments.map((a) => {
    if (a.visit !== 'return' || old.treatments[a.id]) return a;
    const patient = getPatient(a.patientId);
    const pr = progress[a.patientId];
    if (!patient || !pr) return a;
    return { ...a, status: 'waiting' as const, trend: trendFor(patient, pr, a.day) };
  });
  return { ...old, version: 6, appointments, progress } as unknown as GameState;
}

export const localSaveStorage: SaveStorage = {
  load() {
    try {
      return parseSave(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      return null;
    }
  },
  save(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      markLocalSavedAt(Date.now());
    } catch {
      // プライベートブラウズ等で保存できない場合はプレイのみ継続する
    }
  },
  clear() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(SAVED_AT_KEY);
      lastLocalSavedAt = 0;
    } catch {
      /* noop */
    }
  },
};
