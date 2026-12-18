/** 結末：院長を引退するとき、それまでの歩みで変わる。どれが上ということはない。 */
import { STAGES } from './stages';
import type { GameState } from '../types/game';

export interface Ending {
  id: string;
  title: string;
  text: string[];
  when: (s: GameState) => boolean;
}

/** 上から順に調べて、最初に当てはまったものになる。 */
export const ENDINGS: readonly Ending[] = [
  {
    id: 'group',
    title: '地域に根をはる、鍼灸院グループ',
    text: ['本院と分院、どちらにも「ここなら安心」と通う人がいます。', '院長が大切にしてきた考えは、育てたスタッフたちの手で、次の世代へ受けつがれていきます。'],
    when: (s) => !!s.branch && s.branch.health >= 55,
  },
  {
    id: 'mentor',
    title: '人が育つ院',
    text: ['この院で学んだスタッフは、どこへ行っても頼りにされます。', '「先生に教わったことは、いまも毎日つかっています」——そんな便りが、ときどき届きます。'],
    when: (s) => s.staff.filter((m) => m.level >= 5).length >= 2,
  },
  {
    id: 'landmark',
    title: 'まちの名物院',
    text: ['自分の建物をかまえ、看板はすっかり町の風景になりました。', '「あの角の鍼灸院」と言えば、だれもが場所を思いうかべます。'],
    when: (s) => s.stage >= STAGES.length,
  },
  {
    id: 'beloved',
    title: '小さくても、愛される院',
    text: ['大きくはしませんでした。そのかわり、ひとりひとりの顔と暮らしを、よく知っています。', '待合室には、きょうも「ただいま」と言いたくなる空気が流れています。'],
    when: (s) => s.stage <= 2 && s.clinic.review.count >= 20 && s.clinic.review.average >= 4.5,
  },
  {
    id: 'steady',
    title: '堅実な、まちの鍼灸院',
    text: ['派手さはなくても、毎日を積み重ねてきました。', '通ってくれた人たちの数だけ、この院の物語があります。'],
    when: () => true,
  },
];

export function endingFor(state: GameState): Ending {
  return ENDINGS.find((e) => e.when(state)) ?? ENDINGS[ENDINGS.length - 1];
}
