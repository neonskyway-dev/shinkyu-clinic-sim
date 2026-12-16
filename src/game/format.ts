const yen = new Intl.NumberFormat('ja-JP');

export function formatMoney(value: number): string {
  return `¥${yen.format(value)}`;
}
