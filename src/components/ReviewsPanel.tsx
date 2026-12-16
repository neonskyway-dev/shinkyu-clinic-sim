import { getPatient } from '../data/patients';
import { reviewComment, reviewerLabel } from '../game/economy';
import type { Appointment, TreatmentRecord } from '../types/game';
import { ReviewStars } from './ReviewStars';

interface Props {
  appointments: Appointment[];
  treatments: Record<string, TreatmentRecord>;
}

/** 院に届いた口コミの一覧（施術の記録から作る）。 */
export function ReviewsPanel({ appointments, treatments }: Props) {
  const reviews = appointments
    .filter((a) => treatments[a.id])
    .map((a) => ({ id: a.id, t: treatments[a.id], patient: getPatient(treatments[a.id].patientId) }))
    .reverse();
  if (reviews.length === 0) return null;

  return (
    <section className="panel" aria-labelledby="reviews-title">
      <div className="panel__head">
        <h2 id="reviews-title" className="panel__title">届いた口コミ</h2>
        <span className="muted">{reviews.length} 件</span>
      </div>
      <ul className="review-list">
        {reviews.map(({ id, t, patient }) => (
          <li key={id}>
            <div className="review-list__head">
              <ReviewStars average={t.reviewStars} count={1} />
              <span className="muted">{patient ? reviewerLabel(patient) : '来院者'}</span>
            </div>
            <p>{patient ? reviewComment(patient, t.satisfaction) : ''}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
