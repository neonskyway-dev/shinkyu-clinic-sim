/**
 * 保存処理。保存先を変える（例：サーバー保存）場合はこのファイルだけを差し替える。
 */
import { getPatient } from '../data/patients';
import { evaluateAnalysis } from '../game/analysis';
import { settleTreatment } from '../game/economy';
import { evaluateTreatment } from '../game/treatment';
import { SAVE_VERSION, type ClinicState, type GameState, type TreatmentRecord } from '../types/game';

export const STORAGE_KEY = 'shinkyu-sim:save';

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
    typeof v.treatments === 'object'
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
        version: SAVE_VERSION,
        // v4→v5：予約に「何日目か」と「初診／再診」を追加（既存の予約はすべて 1 日目の初診）
        appointments: old.appointments.map((a) => ({ ...a, day: 1, visit: 'new' as const })),
      };
    }
    return isGameState(data) ? data : null;
  } catch {
    return null;
  }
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
    } catch {
      // プライベートブラウズ等で保存できない場合はプレイのみ継続する
    }
  },
  clear() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* noop */
    }
  },
};
