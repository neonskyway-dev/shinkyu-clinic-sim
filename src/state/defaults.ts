/** 保存データの、あとから増えた項目のはじめの値。古いデータを読み込むときにも、足りない項目をこれで埋める。 */
import type { BizState, CareerStats, DirectorState, GameState, WeekState } from '../types/game';

export const DEFAULT_BIZ: BizState = { price: 'std', flyerUntil: 0, cards: false, hours: 'normal', closedTomorrow: false, loan: null, referrals: 0 };
export const DEFAULT_DIRECTOR: DirectorState = { exp: 0, skills: [], fatigue: 0 };
export const DEFAULT_WEEK: WeekState = { goal: null, pending: null, log: [] };
export const DEFAULT_STATS: CareerStats = {
  referrals: 0,
  graduated: 0,
  dropped: 0,
  perfect: 0,
  delegated: 0,
  staffPatients: 0,
  blackStreak: 0,
  bestBlackStreak: 0,
  fullDays: 0,
  eventsHandled: 0,
  daysOff: 0,
};

export type Extras = Pick<GameState, 'biz' | 'stage' | 'staff' | 'director' | 'memos' | 'week' | 'achievements' | 'event' | 'effects' | 'branch' | 'chapterDone' | 'cycle' | 'album' | 'stats'>;

export function defaultExtras(stage: number): Extras {
  return {
    biz: { ...DEFAULT_BIZ },
    stage,
    staff: [],
    director: { ...DEFAULT_DIRECTOR },
    memos: [],
    week: { ...DEFAULT_WEEK, log: [] },
    achievements: [],
    event: null,
    effects: [],
    branch: null,
    chapterDone: false,
    cycle: 1,
    album: {},
    stats: { ...DEFAULT_STATS },
  };
}

/** 足りない項目を、はじめの値で埋める（古い保存データ用）。stage は、古いデータなら駅前のテナント（2）。 */
export function fillExtras<T extends object>(old: T): T & Extras {
  const d = defaultExtras(2);
  const o = old as Partial<Extras>;
  return {
    ...old,
    biz: { ...d.biz, ...(o.biz ?? {}) },
    stage: o.stage ?? d.stage,
    staff: o.staff ?? d.staff,
    director: { ...d.director, ...(o.director ?? {}) },
    memos: o.memos ?? d.memos,
    week: { ...d.week, ...(o.week ?? {}) },
    achievements: o.achievements ?? d.achievements,
    event: o.event ?? d.event,
    effects: o.effects ?? d.effects,
    branch: o.branch ?? d.branch,
    chapterDone: o.chapterDone ?? d.chapterDone,
    cycle: o.cycle ?? d.cycle,
    album: o.album ?? d.album,
    stats: { ...d.stats, ...(o.stats ?? {}) },
  };
}
