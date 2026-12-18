/**
 * はじめて遊ぶ人への道案内（チュートリアル）。ゲームの状態から、今出すヒントを1つ選ぶ。
 * 「わかった」を押したヒントは localStorage に覚え、二度と出さない（保存データとは別）。
 */
import { canEndDay, todaysAppointments } from '../game/day';
import type { GameState } from '../types/game';

export type HintId = 'walk' | 'analyze' | 'treat' | 'dayEnd' | 'checkup' | 'invest';

export interface Hint {
  id: HintId;
  text: string;
  /** スマホ向けの短い文 */
  short: string;
  /** 矢印で示す患者（予約ID） */
  target?: string;
}

const SEEN_KEY = 'shinkyu-sim:hints';

export function loadSeenHints(): Set<HintId> {
  try {
    return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]') as HintId[]);
  } catch {
    return new Set();
  }
}

export function saveSeenHints(seen: Set<HintId>): void {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...seen]));
  } catch {
    /* 保存できなくても続ける */
  }
}

export function currentHint(state: GameState, seen: ReadonlySet<HintId>): Hint | null {
  const today = todaysAppointments(state);
  const pick = (h: Hint) => (seen.has(h.id) ? null : h);
  const ret = today.find((a) => a.visit === 'return' && a.status !== 'treated');
  if (ret) {
    const h = pick({ id: 'checkup', target: ret.id, short: '再診は、話と確かめる質問から経過を読み取って方針を決めよう。', text: '「再診」の患者さんは、前回からの経過を話してくれます。遠慮して本当のことを言わない人もいるので、気になったら2問まで確かめよう。「変わらない」ときは、仕事の負担のせいか、アドバイスを続けられていないのかで、合う方針が変わります。' });
    if (h) return h;
  }
  const interviewed = today.find((a) => a.status === 'interviewed');
  if (interviewed) return pick({ id: 'analyze', target: interviewed.id, short: '「分析」の吹き出しの患者さんに話しかけよう。', text: '問診が終わった患者さんに「分析」の吹き出しが出ています。話しかけて、症例を分析しよう。' });
  const analyzed = today.find((a) => a.status === 'analyzed');
  if (analyzed) return pick({ id: 'treat', target: analyzed.id, short: '「施術」の吹き出しの患者さんに話しかけよう。', text: '分析が終わったら「施術」。話しかけて、施術の方針を決めよう。' });
  const nobodyYet = !Object.values(state.interviews).some((r) => r.completed);
  const waiting = today.find((a) => a.status === 'waiting' || a.status === 'inInterview');
  if (waiting && nobodyYet) {
    return pick({ id: 'walk', target: waiting.id, short: '▼の患者さんをタップして、話しかけよう。聞ける質問には限りがあります。', text: 'ようこそ、院長。患者さんのそばまで歩いて、話しかけよう。（タップ／クリックした場所へ歩きます。矢印キーでもOK）聞ける質問の数には限りがあります。' });
  }
  if (canEndDay(state) && today.length > 0 && state.ledger.length === 0) {
    return pick({ id: 'dayEnd', short: '全員終わったら「本日の診療を終える」で決算。', text: '全員の診療が終わったら「本日の診療を終える」で決算。毎日、家賃・光熱費がかかります。あまり満足できなかった患者さんは通院をやめてしまい、口コミが悪いと新しい患者さんも来にくくなります。' });
  }
  if (state.ledger.length >= 1 && state.clinic.upgrades.length === 0 && state.clinic.money >= 60_000) {
    return pick({ id: 'invest', short: '「帳簿」の「院づくり」から設備投資ができます。', text: '「帳簿」の「院づくり」から設備投資ができます。売上や満足度が上がる設備もあります。お金がたまったら、広い場所への移転も。' });
  }
  return null;
}
