import { getPatient } from '../data/patients';
import type { Appointment, AppointmentStatus } from '../types/game';

const STATUS_LABEL: Record<AppointmentStatus, string> = {
  waiting: '来院予定',
  inInterview: '問診中',
  interviewed: '問診済み',
  analyzed: '施術待ち',
  treated: '施術済み',
};

export function AppointmentList({ appointments }: { appointments: Appointment[] }) {
  if (appointments.length === 0) {
    return <p className="muted">本日の予約はありません。</p>;
  }
  return (
    <ul className="appointment-list">
      {appointments.map((a) => {
        const p = getPatient(a.patientId);
        return (
          <li key={a.id} className={`appointment appointment--${a.status}`}>
            <span className="appointment__time">{a.time}</span>
            <span className="appointment__body">
              <span className="appointment__name">{p ? `${p.name} 様` : '（不明な患者）'}</span>
              <span className="appointment__meta">
                {p ? `${p.age}歳・${a.visit === 'return' ? '再診' : '初診'}・${p.symptom}` : ''}
              </span>
            </span>
            <span className={`tag tag--${a.status}`}>{STATUS_LABEL[a.status]}</span>
          </li>
        );
      })}
    </ul>
  );
}
