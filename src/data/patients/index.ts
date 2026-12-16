import type { Patient } from '../../types/patient';
import { satoMisaki } from './sato-misaki';
import { itoMiho } from './ito-miho';
import { katoRen } from './kato-ren';
import { kobayashiOsamu } from './kobayashi-osamu';
import { nakamuraKeiko } from './nakamura-keiko';
import { suzukiKenichi } from './suzuki-kenichi';
import { tanakaYoshio } from './tanaka-yoshio';
import { yamamotoSakura } from './yamamoto-sakura';
import { watanabeKenta } from './watanabe-kenta';
import { moriHikari } from './mori-hikari';
import { takahashiKazuko } from './takahashi-kazuko';
import { matsumotoDaisuke } from './matsumoto-daisuke';

/**
 * 登録されている全患者。
 * 患者を追加するときは、このフォルダにファイルを作って下の配列に加える。
 */
export const PATIENTS: readonly Patient[] = [
  satoMisaki,
  tanakaYoshio,
  suzukiKenichi,
  itoMiho,
  nakamuraKeiko,
  katoRen,
  kobayashiOsamu,
  yamamotoSakura,
  watanabeKenta,
  takahashiKazuko,
  moriHikari,
  matsumotoDaisuke,
];

const byId = new Map(PATIENTS.map((p) => [p.id, p]));

export function getPatient(id: string): Patient | undefined {
  return byId.get(id);
}
