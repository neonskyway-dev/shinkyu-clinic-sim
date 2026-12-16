/**
 * 保存処理。保存先を変える（例：サーバー保存）場合はこのファイルだけを差し替える。
 */
import { SAVE_VERSION, type GameState } from '../types/game';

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
    typeof v.analyses === 'object'
  );
}

/** 古い形式や壊れたデータは読み込まず null を返す（新規開始になる）。 */
export function parseSave(raw: string | null): GameState | null {
  if (!raw) return null;
  try {
    let data: unknown = JSON.parse(raw);
    // 旧バージョンからの移行（SAVE_VERSION を上げるたびにここへ追加する）
    if (data && typeof data === 'object' && (data as { version?: unknown }).version === 1) {
      data = { ...(data as object), version: SAVE_VERSION, analyses: {} }; // v1→v2：症例の分析を追加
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
