/**
 * 来院ごとの「その日の事情」と、それに合わせた配慮。
 * 同じ患者でも、来るたびに事情が変わる（答えの丸暗記では高い満足にならない）。
 * 内容は生活上の事情と接し方だけで、医療上の判断は扱わない。すべて架空。
 */
import type { Utterance } from '../types/patient';

export type ConsiderId = 'usual' | 'short' | 'explain' | 'goal' | 'outlook' | 'gentle';

export interface Consideration {
  id: ConsiderId;
  label: string;
  description: string;
}

export const CONSIDERATIONS: readonly Consideration[] = [
  { id: 'usual', label: 'いつもどおりに進める', description: '特別な配慮はせず、落ち着いて普段どおりに。' },
  { id: 'short', label: '要点をしぼって、手短に進める', description: '時間に余裕がない方へ。説明も短くまとめる。' },
  { id: 'explain', label: 'ひとつずつ説明しながら、ゆっくり進める', description: '緊張や不安の強い方へ。次に何をするかを先に伝える。' },
  { id: 'goal', label: '予定に合わせて、当面の目標を一緒に決める', description: '大事な予定が近い方へ。その日までの過ごし方を相談する。' },
  { id: 'outlook', label: '通う回数と費用の見通しを、先に伝える', description: '通院の負担が気になる方へ。目安を示して安心してもらう。' },
  { id: 'gentle', label: '無理のないよう、休み休み進める', description: '疲れのたまっている方へ。こまめに声をかけ、様子を見ながら。' },
];

export interface Circumstance {
  id: string;
  /** 問診票（生活習慣・環境）に書かれる文 */
  chart: string;
  /** たずねたときの答え（来るたびに、どれかを話す） */
  answers: Utterance[][];
  /** この事情に合う配慮 */
  consider: ConsiderId;
  /** 合う配慮を選んだときの講評 */
  feedback: string;
  /** 出やすさ */
  weight: number;
}

/** 問診で「最近の生活」をたずねる質問の id（患者データの質問とは別に、全員に出る） */
export const CIRC_QUESTION_ID = '__circ';
export const CIRC_QUESTION_PROMPT = '最近、生活やお気持ちの面で、変わったことや気がかりはありますか？';

export const CIRCUMSTANCES: readonly Circumstance[] = [
  {
    id: 'none',
    chart: '最近の生活に、大きな変化はない',
    answers: [
      [{ text: 'いえ、特に変わったことはないです。いつもどおりです。', manner: '少し考えて' }],
      [{ text: 'うーん……これといっては。普段どおりに過ごしています。' }],
    ],
    consider: 'usual',
    feedback: '特別な事情はなかったので、普段どおりの落ち着いた進め方が合っていました。',
    weight: 3,
  },
  {
    id: 'busy',
    chart: '仕事（用事）が立て込み、今日は時間に余裕がない',
    answers: [
      [{ text: '実は今、仕事が立て込んでいて……今日もこのあと戻らないといけないんです。', manner: '時計を気にしながら' }],
      [{ text: '今月は用事が重なっていて、ばたばたで。あまり長くはいられなくて……。', manner: '申し訳なさそうに' }],
    ],
    consider: 'short',
    feedback: '時間のない日だったので、要点をしぼった進め方が喜ばれました。',
    weight: 2,
  },
  {
    id: 'anxious',
    chart: '今日は緊張していて、何をするのか不安がある',
    answers: [
      [{ text: '正直、今日はちょっと緊張していて……何をするのか、少し不安なんです。', manner: '肩をすくめて' }],
      [{ text: 'こういう所に慣れていなくて。どきどきしています……。', manner: '小さな声で' }],
    ],
    consider: 'explain',
    feedback: '不安の強い日だったので、ひとつずつ説明する進め方で安心してもらえました。',
    weight: 2,
  },
  {
    id: 'event',
    chart: '近いうちに大事な予定があり、それまでに整えたい',
    answers: [
      [{ text: '来週、大事な予定があって。それまでに少しでも楽になれたら、と思って。', manner: '身を乗り出して' }],
      [{ text: '実はもうすぐ、楽しみにしていた予定があるんです。その日は元気で迎えたくて。', manner: 'はにかんで' }],
    ],
    consider: 'goal',
    feedback: '大事な予定が近かったので、その日までの目標を一緒に決めたのが心強かったようです。',
    weight: 2,
  },
  {
    id: 'cost',
    chart: '通う回数や費用の負担が気になっている',
    answers: [
      [{ text: 'あの……どのくらい通うことになるのか、費用のことも少し気になっていて。', manner: '言いにくそうに' }],
      [{ text: '続けて通えるかな、と。時間もお金も、限りがあるものですから……。', manner: '遠慮がちに' }],
    ],
    consider: 'outlook',
    feedback: '通院の負担を気にしていたので、先に見通しを伝えたことで安心してもらえました。',
    weight: 2,
  },
  {
    id: 'tired',
    chart: '疲れがたまっていて、今日はぼんやりしている',
    answers: [
      [{ text: '最近あまり休めていなくて……今日もなんだか、ぼんやりしています。', manner: 'あくびをこらえて' }],
      [{ text: 'ここのところ疲れが抜けなくて。すみません、元気がなくて……。', manner: '力なく笑って' }],
    ],
    consider: 'gentle',
    feedback: '疲れのたまった日だったので、休み休みの進め方がちょうどよかったようです。',
    weight: 2,
  },
];
