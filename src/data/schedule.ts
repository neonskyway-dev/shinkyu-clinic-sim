import type { Appointment } from '../types/game';

/**
 * 1 日目の予約表。2 日目以降は src/game/day.ts が、来院状況から自動で作る。
 */
export const INITIAL_APPOINTMENTS: readonly Omit<Appointment, 'status' | 'day' | 'visit'>[] = [
  { id: 'd1-1', patientId: 'sato-misaki', time: '10:00' },
  { id: 'd1-2', patientId: 'tanaka-yoshio', time: '11:00' },
  { id: 'd1-3', patientId: 'suzuki-kenichi', time: '12:00' },
];
