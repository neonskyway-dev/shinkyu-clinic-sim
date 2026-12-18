/**
 * 出来事：ときどき朝に起こり、どうするかを選ぶ。正解は1つではなく、院の状況で得な選び方が変わる。
 * すべて架空の出来事で、数値はゲーム用の目安。
 */
import type { GameState } from '../types/game';

export interface Outcome {
  /** 所持金の増減 */
  money?: number;
  /** 院長の疲れの増減 */
  fatigue?: number;
  /** 院長の経験 */
  exp?: number;
  /** スタッフ全員の経験 */
  staffExp?: number;
  /** 口コミが1件つく（星） */
  review?: number;
  /** 数日つづく効果 */
  effect?: { label: string; days: number; demand?: number; satisfaction?: number };
  /** 分院の調子の増減 */
  branch?: number;
}

export interface EventChoice {
  id: string;
  label: string;
  /** 選ぶ前に見える、ひとこと */
  note: string;
  /** 選んだあとの文 */
  result: string;
  outcome: Outcome;
}

export interface GameEvent {
  id: string;
  title: string;
  text: string[];
  /** 起こる条件（なければ、いつでも） */
  when?: (s: GameState) => boolean;
  /** 分院長からの相談（分院のある週に1度） */
  branch?: boolean;
  choices: EventChoice[];
}

const season = (s: GameState) => Math.floor((s.day - 1) / 28) % 4;

export const EVENTS: readonly GameEvent[] = [
  {
    id: 'magazine',
    title: '地域の情報誌から、取材の依頼',
    text: ['「まちの気になるお店」のコーナーで、院を紹介したいそうです。', '取材は診療のあと。少し遅くなります。'],
    when: (s) => s.clinic.review.average >= 3.8,
    choices: [
      { id: 'accept', label: '取材を受ける', note: '疲れるが、しばらく来院が増える', result: '記事を見た方から、問い合わせが増えました。', outcome: { fatigue: 12, effect: { label: '情報誌の記事', days: 6, demand: 1.3 } } },
      { id: 'decline', label: '今回は見送る', note: '無理をしない', result: 'ていねいにお断りしました。今日は早めに休めそうです。', outcome: { fatigue: -6 } },
    ],
  },
  {
    id: 'rain',
    title: '長雨の予報',
    text: ['しばらく雨が続くそうです。足もとが悪いと、来院をひかえる方が増えます。'],
    choices: [
      { id: 'towel', label: 'タオルと傘立てを用意する', note: '¥5,000。雨の日も来やすくなる', result: '「雨の日でも気持ちよく来られる」と喜ばれました。', outcome: { money: -5_000, effect: { label: '長雨（備えあり）', days: 3, demand: 0.9, satisfaction: 2 } } },
      { id: 'none', label: 'とくに何もしない', note: '来院が減る', result: '雨の日は、やはり静かです。', outcome: { effect: { label: '長雨', days: 3, demand: 0.7 } } },
    ],
  },
  {
    id: 'bed',
    title: '施術ベッドの脚が、ぐらつく',
    text: ['長く使ってきたベッドの脚が、少しぐらついています。'],
    when: (s) => s.day >= 8,
    choices: [
      { id: 'fix', label: 'すぐに修理をたのむ', note: '¥20,000', result: 'しっかり直りました。安心して使えます。', outcome: { money: -20_000 } },
      { id: 'later', label: 'しばらく様子を見る', note: '気になる患者さんも', result: '「ちょっと揺れますね」と言われてしまいました。', outcome: { effect: { label: 'ベッドのぐらつき', days: 5, satisfaction: -4 } } },
    ],
  },
  {
    id: 'festival',
    title: '商店街のお祭り',
    text: ['近くの商店街でお祭りがあります。協賛すると、ちらしに院の名前がのります。'],
    choices: [
      { id: 'sponsor', label: '協賛する', note: '¥10,000。数日、来院が増える', result: 'ちらしを見て、近所の方が立ち寄ってくれました。', outcome: { money: -10_000, effect: { label: 'お祭りの協賛', days: 5, demand: 1.2 } } },
      { id: 'pass', label: '今回は見送る', note: '何も起こらない', result: 'お祭りの音を聞きながら、いつもどおりの1日です。', outcome: {} },
    ],
  },
  {
    id: 'class',
    title: '公民館から、健康教室の依頼',
    text: ['「体をいたわる暮らしの工夫」について、30分ほど話してほしいそうです。'],
    when: (s) => s.clinic.rankLevel >= 2,
    choices: [
      { id: 'teach', label: '引き受ける', note: '疲れるが、学びになり、評判も上がる', result: '人に伝えることで、自分の考えも整理できました。', outcome: { fatigue: 14, exp: 25, review: 5 } },
      { id: 'decline', label: '診療に専念する', note: '何も起こらない', result: 'また次の機会に、とお伝えしました。', outcome: {} },
    ],
  },
  {
    id: 'staffTired',
    title: 'スタッフが、少し疲れているようす',
    text: ['このところ忙しかったせいか、スタッフの表情がさえません。'],
    when: (s) => s.staff.length >= 1,
    choices: [
      { id: 'listen', label: '時間をとって、話を聞く', note: '院長は疲れるが、スタッフが育つ', result: '話してみると、仕事の進め方に迷いがあったようです。いっしょに整理しました。', outcome: { fatigue: 8, staffExp: 12 } },
      { id: 'bonus', label: '臨時の手当を出す', note: '¥10,000。しばらく雰囲気がよくなる', result: '「がんばります！」と、明るい返事が返ってきました。', outcome: { money: -10_000, effect: { label: 'スタッフのやる気', days: 5, satisfaction: 2 } } },
      { id: 'none', label: 'そっとしておく', note: '雰囲気が少し重くなる', result: '院の空気が、少し重たいままです。', outcome: { effect: { label: 'スタッフの疲れ', days: 5, satisfaction: -3 } } },
    ],
  },
  {
    id: 'rival',
    title: '近くに、新しい院ができた',
    text: ['通りの向こうに、新しい院が開業しました。開業記念の割引もしているようです。'],
    when: (s) => s.stage >= 2 && s.day >= 15,
    choices: [
      { id: 'polish', label: '自分の院のよさを、みがく', note: '一時的に来院は減るが、学びになる', result: '問診の進め方を見直しました。あせらず、いつもどおりに。', outcome: { exp: 20, effect: { label: '近くに新しい院', days: 5, demand: 0.9 } } },
      { id: 'flyer', label: 'こちらも広告を出す', note: '¥15,000。来院を保つ', result: '広告のおかげで、来院は減らずにすみました。', outcome: { money: -15_000, effect: { label: '広告で対抗', days: 5, demand: 1.1 } } },
      { id: 'ignore', label: '気にしない', note: 'しばらく来院が減る', result: 'ためしに向こうへ行ってみる方も、いるようです。', outcome: { effect: { label: '近くに新しい院', days: 6, demand: 0.8 } } },
    ],
  },
  {
    id: 'gift',
    title: '患者さんから、差し入れ',
    text: ['「いつもありがとう」と、畑でとれた野菜をいただきました。'],
    when: (s) => s.clinic.review.average >= 4.2 && s.clinic.review.count >= 8,
    choices: [
      { id: 'thanks', label: 'ありがたく、いただく', note: '心がやすらぐ', result: '今夜はあたたかい鍋にしましょう。疲れがやわらぎました。', outcome: { fatigue: -12 } },
      { id: 'share', label: 'スタッフや患者さんと分ける', note: '院の雰囲気がよくなる', result: '待合室の話題になり、院内がなごやかになりました。', outcome: { effect: { label: 'なごやかな院内', days: 4, satisfaction: 2 } } },
    ],
  },
  {
    id: 'inspection',
    title: '設備の点検の時期',
    text: ['空調や照明の点検をする時期です。'],
    when: (s) => s.day >= 20,
    choices: [
      { id: 'do', label: '点検をたのむ', note: '¥15,000', result: '悪いところは見つからず、ひと安心です。', outcome: { money: -15_000 } },
      { id: 'skip', label: '先送りにする', note: 'しばらく、居心地が少し下がる', result: 'エアコンの効きが、少し悪い気がします。', outcome: { effect: { label: '点検の先送り', days: 7, satisfaction: -2 } } },
    ],
  },
  {
    id: 'heat',
    title: '猛暑の予報',
    text: ['明日からしばらく、きびしい暑さになるそうです。'],
    when: (s) => season(s) === 1,
    choices: [
      { id: 'cool', label: '冷たいお茶とうちわを用意する', note: '¥8,000', result: '「生き返るよ」と、ほっとした顔が見られました。', outcome: { money: -8_000, effect: { label: '猛暑（備えあり）', days: 4, satisfaction: 1 } } },
      { id: 'none', label: 'いつもどおりにする', note: '来院と満足度が下がる', result: '待合室が、少し蒸し暑いようです。', outcome: { effect: { label: '猛暑', days: 4, demand: 0.9, satisfaction: -3 } } },
    ],
  },
  {
    id: 'snow',
    title: '雪の予報',
    text: ['明日は雪になりそうです。'],
    when: (s) => season(s) === 3,
    choices: [
      { id: 'early', label: '早じまいにして、体を休める', note: '来院は減るが、疲れがとれる', result: '早めに帰って、ゆっくり温まりました。', outcome: { fatigue: -12, effect: { label: '雪（早じまい）', days: 1, demand: 0.6 } } },
      { id: 'open', label: '雪かきをして、いつもどおり開ける', note: '疲れるが、来た方に喜ばれる', result: '「開いていて助かった」と言ってもらえました。', outcome: { fatigue: 10, effect: { label: '雪の日も開院', days: 1, satisfaction: 3 } } },
    ],
  },
  {
    id: 'clinic',
    title: '近くのクリニックの先生が、あいさつに',
    text: ['「気になる患者さんがいたら、いつでも紹介してください」と声をかけてくれました。'],
    when: (s) => s.clinic.rankLevel >= 3,
    choices: [
      { id: 'link', label: 'こちらこそ、と連絡先を交換する', note: '信頼が広がる', result: '地域で支え合える関係ができました。', outcome: { review: 5, effect: { label: '地域とのつながり', days: 7, demand: 1.1 } } },
      { id: 'polite', label: 'あいさつだけにしておく', note: '何も起こらない', result: 'ていねいにお礼を伝えました。', outcome: {} },
    ],
  },
  // ---- 分院長からの相談 ----
  {
    id: 'branchStaff',
    branch: true,
    title: '分院長から相談：人手が足りない',
    text: ['「予約がふえてきて、手が回らなくなってきました」とのこと。'],
    choices: [
      { id: 'hire', label: '分院にも、人を増やす', note: '¥40,000。分院の調子が大きく上がる', result: '新しい人が入り、分院に余裕ができました。', outcome: { money: -40_000, branch: 18 } },
      { id: 'advise', label: '段取りの工夫を、いっしょに考える', note: '院長は疲れるが、分院の調子が上がる', result: '予約の入れ方を見直して、流れがよくなりました。', outcome: { fatigue: 10, branch: 10 } },
      { id: 'leave', label: 'まかせる、とだけ伝える', note: '分院の調子が下がる', result: '「わかりました……」と、少し元気のない返事でした。', outcome: { branch: -12 } },
    ],
  },
  {
    id: 'branchPrice',
    branch: true,
    title: '分院長から相談：値引きをしたい',
    text: ['「近くの院に合わせて、値引きをしてもよいでしょうか」とのこと。'],
    choices: [
      { id: 'quality', label: '値引きより、ていねいさで選ばれよう', note: '分院の調子が上がる', result: '「院長の考えがわかって、すっきりしました」と言ってくれました。', outcome: { branch: 12 } },
      { id: 'allow', label: '期間をきめて、認める', note: '分院の調子は少し上がるが、利益がへる', result: 'しばらくは人が増えましたが、利益はうすくなりました。', outcome: { money: -20_000, branch: 6 } },
      { id: 'no', label: '理由を言わずに、だめと言う', note: '分院の調子が下がる', result: '分院長は、納得できていないようすです。', outcome: { branch: -10 } },
    ],
  },
  {
    id: 'branchClaim',
    branch: true,
    title: '分院長から相談：患者さんからの苦情',
    text: ['「待ち時間が長い、とのお声をいただきました」とのこと。'],
    choices: [
      { id: 'visit', label: '分院へ行って、いっしょにおわびする', note: '院長は疲れるが、信頼をとりもどす', result: '顔を見せたことで、患者さんも分院長もほっとしたようです。', outcome: { fatigue: 14, branch: 14 } },
      { id: 'rule', label: '予約の枠を、少し減らすよう伝える', note: '分院の調子が上がる', result: '待ち時間がへり、落ち着いて診られるようになりました。', outcome: { branch: 8 } },
      { id: 'blame', label: '分院長を、きびしくしかる', note: '分院の調子が下がる', result: '分院長は、すっかり自信をなくしてしまいました。', outcome: { branch: -15 } },
    ],
  },
];

export function getEvent(id: string): GameEvent | undefined {
  return EVENTS.find((e) => e.id === id);
}
