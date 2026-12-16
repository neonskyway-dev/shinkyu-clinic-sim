import type { ReactNode } from 'react';

interface Props {
  label: string;
  value: ReactNode;
  note?: ReactNode;
}

export function StatCard({ label, value, note }: Props) {
  return (
    <div className="stat-card">
      <dt className="stat-card__label">{label}</dt>
      <dd className="stat-card__value">{value}</dd>
      {note && <dd className="stat-card__note">{note}</dd>}
    </div>
  );
}
