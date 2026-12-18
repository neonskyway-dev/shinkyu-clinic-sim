/** 実績：遊んでいるうちに達成する、いろいろな目標。達成すると記録に残る。 */
import { MEMOS } from './memos';
import { PATIENTS } from './patients';
import { SKILLS } from './skills';
import { STAGES } from './stages';
import type { GameState } from '../types/game';

export interface Achievement {
  id: string;
  group: '診療' | '経営' | '院づくり' | 'やり込み';
  label: string;
  description: string;
  test: (s: GameState) => boolean;
  /** 達成するまで、内容をかくす */
  secret?: boolean;
}

const album = (s: GameState) => Object.values(s.album);

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'first', group: '診療', label: 'はじめの一歩', description: 'はじめての患者さんを診た', test: (s) => album(s).length >= 1 },
  { id: 'p50', group: '診療', label: 'なじみの顔', description: '来院のべ50名', test: (s) => s.clinic.totalPatients >= 50 },
  { id: 'p300', group: '診療', label: 'まちの頼れる院', description: '来院のべ300名', test: (s) => s.clinic.totalPatients >= 300 },
  { id: 'p1000', group: '診療', label: '千客万来', description: '来院のべ2,000名', test: (s) => s.clinic.totalPatients >= 2000 },
  { id: 'perfect10', group: '診療', label: '心をつかむ', description: '満足度95以上を10回', test: (s) => s.stats.perfect >= 10 },
  { id: 'perfect50', group: '診療', label: '名人の手', description: '満足度95以上を150回', test: (s) => s.stats.perfect >= 150 },
  { id: 'grad5', group: '診療', label: '卒業、おめでとう', description: '10回、通院の卒業を見届けた', test: (s) => s.stats.graduated >= 10 },
  { id: 'grad30', group: '診療', label: '送り出す喜び', description: '100回、通院の卒業を見届けた', test: (s) => s.stats.graduated >= 100 },
  { id: 'allPatients', group: '診療', label: 'みんなの顔がわかる', description: '登録されている患者さん全員を診た', test: (s) => PATIENTS.every((p) => s.album[p.id]) },
  { id: 'letters5', group: '診療', label: '宝物の引き出し', description: '手紙を5通もらった', test: (s) => album(s).filter((a) => a.letterDay).length >= 5 },
  { id: 'lettersAll', group: '診療', label: '全員からの手紙', description: '全員から手紙をもらった', test: (s) => PATIENTS.every((p) => s.album[p.id]?.letterDay), secret: true },
  { id: 'star45', group: '経営', label: '評判の院', description: '口コミ20件以上で、平均4.5以上', test: (s) => s.clinic.review.count >= 20 && s.clinic.review.average >= 4.5 },
  { id: 'black14', group: '経営', label: '安定経営', description: '14日つづけて黒字', test: (s) => s.stats.bestBlackStreak >= 14 },
  { id: 'black60', group: '経営', label: 'ゆるがない土台', description: '60日つづけて黒字', test: (s) => s.stats.bestBlackStreak >= 60 },
  { id: 'money1m', group: '経営', label: '100万円', description: '所持金が100万円をこえた', test: (s) => s.clinic.money >= 1_000_000 },
  { id: 'money5m', group: '経営', label: '500万円', description: '所持金が500万円をこえた', test: (s) => s.clinic.money >= 5_000_000 },
  { id: 'money10m', group: '経営', label: '1,000万円', description: '所持金が1,000万円をこえた', test: (s) => s.clinic.money >= 10_000_000, secret: true },
  { id: 'goals5', group: '経営', label: '有言実行', description: '週の目標を5回達成', test: (s) => s.week.log.filter((w) => w.achieved).length >= 5 },
  { id: 'loanPaid', group: '経営', label: '完済', description: '借入を返し終えた', test: (s) => (s.stats.loansPaid ?? 0) >= 1 },
  { id: 'refer5', group: '経営', label: '紹介の輪', description: '紹介で5人が来てくれた', test: (s) => s.stats.referrals >= 5 },
  { id: 'memosAll', group: '経営', label: '経営ノート完成', description: '経営メモをすべて集めた', test: (s) => MEMOS.every((m) => s.memos.includes(m.id)) },
  { id: 'chapter', group: '院づくり', label: '開業1か月', description: '第1章を終えた', test: (s) => !!s.chapter },
  { id: 'gradeS', group: '院づくり', label: '最高のスタート', description: '第1章の成績が S', test: (s) => s.chapter?.grade === 'S' },
  { id: 'tenant', group: '院づくり', label: '駅前へ', description: '駅前のテナントに移った', test: (s) => s.stage >= 2 },
  { id: 'wide', group: '院づくり', label: 'ひろびろ', description: '広めのテナントに移った', test: (s) => s.stage >= 3 },
  { id: 'own', group: '院づくり', label: '一国一城', description: '自分の建物を手に入れた', test: (s) => s.stage >= STAGES.length },
  { id: 'rank5', group: '院づくり', label: '地域でいちばん', description: '施設ランク5になった', test: (s) => s.clinic.rankLevel >= 5 },
  { id: 'staff1', group: '院づくり', label: 'はじめての仲間', description: '施術スタッフを雇った', test: (s) => s.staff.length >= 1 || !!s.branch },
  { id: 'staffMax', group: '院づくり', label: '一人前', description: 'スタッフがレベル5になった', test: (s) => s.staff.some((m) => m.level >= 5) },
  { id: 'branch', group: '院づくり', label: 'のれん分け', description: '分院を開いた', test: (s) => !!s.branch },
  { id: 'skill3', group: 'やり込み', label: '日々これ修行', description: '院長の力を3つ身につけた', test: (s) => s.director.skills.length >= 3 },
  { id: 'skillAll', group: 'やり込み', label: '円熟', description: '院長の力をすべて身につけた', test: (s) => s.director.skills.length >= SKILLS.length },
  { id: 'events10', group: 'やり込み', label: '山あり谷あり', description: '出来事に10回向き合った', test: (s) => s.stats.eventsHandled >= 10 },
  { id: 'rest3', group: 'やり込み', label: '休むのも仕事', description: '休診日を3回とった', test: (s) => s.stats.daysOff >= 3 },
  { id: 'year2', group: 'やり込み', label: '2年目の春', description: '開業から1年がたった', test: (s) => s.day > 112 },
  { id: 'cycle2', group: 'やり込み', label: 'もう一度、最初から', description: '2周目をはじめた', test: (s) => s.cycle >= 2, secret: true },
  { id: 'endings3', group: 'やり込み', label: 'いろいろな院長の道', description: '3種類の結末を見た', test: (s) => (s.endings ?? []).length >= 3, secret: true },
];

export function getAchievement(id: string): Achievement | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}

export function newAchievements(state: GameState): string[] {
  return ACHIEVEMENTS.filter((a) => !state.achievements.includes(a.id) && a.test(state)).map((a) => a.id);
}
