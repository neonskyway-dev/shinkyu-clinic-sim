/** 助手・スタッフの人物データ（すべて架空）。見た目は staffLooks.json（Blender の描画と共通）。 */
export interface StaffPerson {
  id: string;
  name: string;
  role: string;
}

export const ASSISTANT: StaffPerson = { id: 'assistant', name: '湊 ひより', role: '助手（見習い）' };
