import type { Appointment } from '../types/game';

/**
 * 1 日目の予約表。
 * Phase 2 以降で日の進行を実装するときは、ここを日ごとの予約生成に置き換える。
 */
export const INITIAL_APPOINTMENTS: readonly Omit<Appointment, 'status'>[] = [
  { id: 'd1-1', patientId: 'sato-misaki', time: '10:00' },
  { id: 'd1-2', patientId: 'tanaka-yoshio', time: '11:00' },
];
