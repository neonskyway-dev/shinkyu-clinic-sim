import { useEffect, useRef } from 'react';
import type { TranscriptEntry } from '../game/interview';
import { CHART_FIELD_LABELS, type Patient } from '../types/patient';
import { PatientAvatar } from './PatientAvatar';

interface Props {
  entries: TranscriptEntry[];
  patient: Patient;
}

export function ConversationLog({ entries, patient }: Props) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [entries.length]);

  return (
    <div className="conversation" role="log" aria-live="polite" aria-label="問診の会話">
      {entries.map((e) =>
        e.kind === 'doctor' ? (
          <div key={e.key} className="utterance utterance--doctor">
            <span className="utterance__speaker">院長</span>
            <p className="bubble bubble--doctor">{e.text}</p>
          </div>
        ) : (
          <div key={e.key} className="utterance utterance--patient">
            <PatientAvatar patient={patient} />
            <div className="utterance__body">
              <span className="utterance__speaker">{patient.name}</span>
              <div className="bubble bubble--patient">
                {e.lines.map((line, i) => (
                  <p key={i}>
                    {line.manner && <span className="manner">（{line.manner}）</span>}
                    「{line.text}」
                  </p>
                ))}
              </div>
              {e.newFacts.length > 0 && (
                <ul className="fact-notes" aria-label="問診票に記入した項目">
                  {e.newFacts.map((f) => (
                    <li key={f.id}>
                      <span aria-hidden="true">✓</span> 問診票に記入：{CHART_FIELD_LABELS[f.field]}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ),
      )}
      <div ref={endRef} />
    </div>
  );
}
