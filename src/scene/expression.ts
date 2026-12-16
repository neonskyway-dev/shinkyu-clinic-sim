/** 顔グラフィックの表情。画像は Blender で表情ごとに描いてある（public/art/faces/<id>/<表情>.png）。 */
export const EXPRESSIONS = ['normal', 'talk', 'smile', 'worried', 'worriedTalk', 'surprised', 'blink'] as const;
export type Expr = (typeof EXPRESSIONS)[number];
export type Mood = 'normal' | 'smile' | 'worried' | 'surprised';

const SMILE = ['笑', '明る', 'ほっと', '嬉', 'うれし', '安心', '楽し', 'にこ', 'ありがと', 'すっきり', '軽く'];
const WORRY = ['不安', '緊張', 'うつむ', '困', 'つら', '辛', 'ため息', '心配', '言いにく', '戸惑', '落ち込', 'しんど', '疲', '気まずそう', '小声', '曇', '力なく'];
const SURPRISE = ['驚', 'はっと', 'びっくり', '目を丸'];

/** 発言のト書き（様子）から、顔の気分を決める。 */
export function moodOf(manner?: string): Mood {
  if (!manner) return 'normal';
  if (SURPRISE.some((k) => manner.includes(k))) return 'surprised';
  if (WORRY.some((k) => manner.includes(k))) return 'worried';
  if (SMILE.some((k) => manner.includes(k))) return 'smile';
  return 'normal';
}

/** 気分・口の開閉・まばたきから、表示する画像を選ぶ。 */
export function exprFor(mood: Mood, mouthOpen: boolean, blink: boolean): Expr {
  if (blink && !mouthOpen && mood !== 'smile') return 'blink';
  switch (mood) {
    case 'smile':
      return 'smile';
    case 'surprised':
      return 'surprised';
    case 'worried':
      return mouthOpen ? 'worriedTalk' : 'worried';
    default:
      return mouthOpen ? 'talk' : 'normal';
  }
}

/** 満足度の段階から、施術後の顔の気分。 */
export function moodForTier(tier: 'high' | 'mid' | 'low'): Mood {
  return tier === 'high' ? 'smile' : tier === 'mid' ? 'normal' : 'worried';
}

export function faceUrl(base: string, id: string, expr: Expr): string {
  return `${base}art/faces/${id}/${expr}.png`;
}
