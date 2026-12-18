/** 助手・スタッフの人物データ（すべて架空）。見た目は staffLooks.json（Blender の描画と共通）。 */
export interface StaffPerson {
  id: string;
  name: string;
  role: string;
}

export const ASSISTANT: StaffPerson = { id: 'assistant', name: '湊 ひより', role: '助手（見習い）' };

export interface Therapist extends StaffPerson {
  /** 人がら（ひとこと） */
  profile: string;
  /** 持ち味：careful＝満足度が高い / quick＝1日に診られる数が多い / warm＝紹介が生まれやすい */
  trait: 'careful' | 'quick' | 'warm';
  traitLabel: string;
}

/** 雇える施術スタッフ（すべて架空の人物）。 */
export const THERAPISTS: readonly Therapist[] = [
  { id: 'staff-aoki', name: '青木 誠', role: '施術スタッフ', profile: '口数は少ないが、仕事はていねい。', trait: 'careful', traitLabel: 'ていねい（満足度が高め）' },
  { id: 'staff-shiraishi', name: '白石 文', role: '施術スタッフ', profile: '段取りがよく、時間どおりに進める。', trait: 'quick', traitLabel: '手ぎわがよい（1日に診られる数 +1）' },
  { id: 'staff-ogawa', name: '小川 つむぎ', role: '施術スタッフ', profile: '明るく、だれとでもすぐ打ちとける。', trait: 'warm', traitLabel: '人あたりがよい（紹介が生まれやすい）' },
];

export function getTherapist(id: string): Therapist | undefined {
  return THERAPISTS.find((t) => t.id === id);
}
