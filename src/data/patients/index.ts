import type { Patient } from '../../types/patient';
import { satoMisaki } from './sato-misaki';
import { tanakaYoshio } from './tanaka-yoshio';

/**
 * 登録されている全患者。
 * 患者を追加するときは、このフォルダにファイルを作って下の配列に加える。
 */
export const PATIENTS: readonly Patient[] = [satoMisaki, tanakaYoshio];

const byId = new Map(PATIENTS.map((p) => [p.id, p]));

export function getPatient(id: string): Patient | undefined {
  return byId.get(id);
}
