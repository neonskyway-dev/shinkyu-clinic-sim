import type { Patient } from '../types/patient';
import { PatientPortrait } from './art/PatientPortrait';

interface Props {
  patient: Pick<Patient, 'name' | 'appearance'>;
  size?: 'md' | 'lg';
}

/** 患者の立ち絵を円形に切り抜いて表示する。 */
export function PatientAvatar({ patient, size = 'md' }: Props) {
  return (
    <span className={`avatar avatar--${size}`} aria-hidden="true">
      <PatientPortrait appearance={patient.appearance} />
    </span>
  );
}
