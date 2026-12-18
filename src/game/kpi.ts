/** 経営の数字（帳簿から計算する）。画面に依存しない純粋関数。 */
import type { DailyLedger, GameState } from '../types/game';

export interface Kpi {
  days: number;
  revenue: number;
  expenses: number;
  profit: number;
  patients: number;
  newPatients: number;
  returnPatients: number;
  /** 客単価＝売上÷患者数 */
  perPatient: number;
  /** 再来率＝再診の人数÷患者数（0〜1） */
  repeatRate: number;
  /** 稼働率＝診た人数÷診られる人数（0〜1） */
  utilization: number;
  /** 1日あたりの固定費と、患者1人あたりの変動費 */
  fixedPerDay: number;
  variablePerPatient: number;
  /** 損益分岐点＝固定費をまかなうのに必要な、1日の患者数 */
  breakEven: number | null;
  /** 満足度の平均（院長が診た分） */
  satisfaction: number | null;
}

/** 帳簿の何日分かをまとめる。 */
export function kpiOf(rows: readonly DailyLedger[]): Kpi {
  const sum = (f: (l: DailyLedger) => number) => rows.reduce((s, l) => s + f(l), 0);
  const open = rows.filter((l) => !l.closed);
  const revenue = sum((l) => l.revenue);
  const expenses = sum((l) => l.expenses);
  const patients = sum((l) => l.patients);
  const newPatients = sum((l) => l.newPatients ?? 0);
  const returnPatients = sum((l) => l.returnPatients ?? 0);
  const capacity = open.reduce((s, l) => s + (l.capacity ?? l.patients), 0);
  const fixed = sum((l) => l.fixed ?? l.expenses - l.patients * 500);
  const variable = sum((l) => l.variable ?? l.patients * 500);
  const perPatient = patients ? Math.round(revenue / patients) : 0;
  const variablePerPatient = patients ? Math.round(variable / patients) : 500;
  const fixedPerDay = rows.length ? Math.round(fixed / rows.length) : 0;
  const margin = perPatient - variablePerPatient;
  const sats = rows.filter((l) => l.satisfaction !== undefined);
  return {
    days: rows.length,
    revenue,
    expenses,
    profit: sum((l) => l.profit),
    patients,
    newPatients,
    returnPatients,
    perPatient,
    repeatRate: newPatients + returnPatients ? returnPatients / (newPatients + returnPatients) : 0,
    utilization: capacity ? Math.min(1, patients / capacity) : 0,
    fixedPerDay,
    variablePerPatient,
    breakEven: margin > 0 && rows.length ? Math.ceil((fixedPerDay / margin) * 10) / 10 : null,
    satisfaction: sats.length ? Math.round(sats.reduce((s, l) => s + (l.satisfaction ?? 0), 0) / sats.length) : null,
  };
}

/** 何週目か（7日でひと区切り） */
export function weekOf(day: number): number {
  return Math.floor((day - 1) / 7) + 1;
}

export function weekRows(state: Pick<GameState, 'ledger'>, week: number): DailyLedger[] {
  return state.ledger.filter((l) => weekOf(l.day) === week);
}

export function recentRows(state: Pick<GameState, 'ledger'>, days: number): DailyLedger[] {
  return state.ledger.slice(-days);
}
