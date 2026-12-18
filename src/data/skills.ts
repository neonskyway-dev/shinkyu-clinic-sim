/** 院長の成長で身につく力。3つの系統から、レベルが上がるたびに1つ選ぶ。 */
export interface Skill {
  id: string;
  branch: 'listen' | 'explain' | 'manage';
  label: string;
  description: string;
  /** 先に必要な力 */
  needs?: string;
}

export const SKILL_BRANCHES = { listen: '聞く力', explain: '伝える力', manage: '経営の力' } as const;

export const SKILLS: readonly Skill[] = [
  { id: 'listen1', branch: 'listen', label: '聞き上手', description: '問診で聞ける数 +1' },
  { id: 'insight', branch: 'listen', label: '見ぬく目', description: '再診で確かめられる数 +1', needs: 'listen1' },
  { id: 'listen2', branch: 'listen', label: '聞きもらさない', description: '問診で聞ける数 さらに +1', needs: 'insight' },
  { id: 'warm', branch: 'explain', label: '安心感', description: '院長が診たときの満足度 +2' },
  { id: 'trust', branch: 'explain', label: '信頼の積み重ね', description: '通院をやめる境目が下がる（満足度 5 ぶん、離れにくい）', needs: 'warm' },
  { id: 'word', branch: 'explain', label: '口コミを呼ぶ説明', description: '紹介が生まれやすくなる', needs: 'trust' },
  { id: 'pace', branch: 'manage', label: '無理のない段取り', description: '1日の疲れが 4 ぶん軽くなる' },
  { id: 'teach', branch: 'manage', label: '教え上手', description: 'スタッフの成長が 1.5倍', needs: 'pace' },
  { id: 'brand', branch: 'manage', label: '院の看板', description: '来たい人が 15% 増える', needs: 'teach' },
];

export function getSkill(id: string): Skill | undefined {
  return SKILLS.find((s) => s.id === id);
}
