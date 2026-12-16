import type { Appointment } from '../types/game';

/**
 * 1 日目の予約表。
 * Phase 2 以降で日の進行を実装するときは、ここを日ごとの予約生成に置き換える。
 */
export const INITIAL_APPOINTMENTS: readonly Omit<Appointment, 'status'>[] = [
  { id: 'd1-1', patientId: 'sato-misaki', time: '10:00' },
  { id: 'd1-2', patientId: 'tanaka-yoshio', time: '11:00' },
  { id: 'd1-3', patientId: 'suzuki-kenichi', time: '12:00' },
  { id: 'd1-4', patientId: 'ito-miho', time: '14:00' },
  { id: 'd1-5', patientId: 'nakamura-keiko', time: '15:00' },
  { id: 'd1-6', patientId: 'kato-ren', time: '16:00' },
  { id: 'd1-7', patientId: 'kobayashi-osamu', time: '17:00' },
];
