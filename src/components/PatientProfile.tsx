import type { Patient } from '../types/patient';
import { PatientAvatar } from './PatientAvatar';

/** 受付票：来院時点で分かっている患者情報。 */
export function PatientProfile({ patient }: { patient: Patient }) {
  return (
    <section className="panel patient-profile" aria-labelledby="profile-title">
      <h2 id="profile-title" className="panel__title">受付票</h2>
      <div className="patient-profile__head">
        <PatientAvatar name={patient.name} size="lg" />
        <div>
          <p className="patient-profile__kana">{patient.kana}</p>
          <p className="patient-profile__name">{patient.name} 様</p>
          <p className="patient-profile__basic">
            {patient.age}歳・{patient.gender}・初診
          </p>
        </div>
      </div>
      <dl className="field-list">
        <div>
          <dt>職業</dt>
          <dd>{patient.occupation}</dd>
        </div>
        <div>
          <dt>症状</dt>
          <dd>{patient.symptom}</dd>
        </div>
        <div>
          <dt>来院理由</dt>
          <dd>{patient.visitReason}</dd>
        </div>
        <div>
          <dt>院長メモ（性格）</dt>
          <dd>{patient.personality}</dd>
        </div>
      </dl>
    </section>
  );
}
