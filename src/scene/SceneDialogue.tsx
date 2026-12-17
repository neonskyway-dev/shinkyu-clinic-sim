import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChoiceList } from './ChoiceList';
import { getPatient } from '../data/patients';
import { buildTranscript, canCompleteInterview, getAvailableQuestions, hasRequiredFacts, interviewBudget, questionsLeft } from '../game/interview';
import { CutIn } from '../components/anim';
import { Face } from './Face';
import { sfx } from '../audio/sfx';
import { moodOf, type Mood } from './expression';
import { useGame } from '../state/GameContext';
import type { Navigate } from '../screens/types';

interface Line {
  kind: 'doctor' | 'patient' | 'note';
  text: string;
  manner?: string;
}

interface Props {
  appointmentId: string;
  navigate: Navigate;
  onClose: () => void;
}

const CHAR_MS = 32;

/**
 * ゲームらしいメッセージウィンドウでの問診。
 * 質問の選択・回答・問診票への記入は、これまでの問診画面と同じロジック（askQuestion など）を使う。
 */
export function SceneDialogue({ appointmentId, navigate, onClose }: Props) {
  const { state, dispatch } = useGame();
  const record = state.interviews[appointmentId];
  const patient = record ? getPatient(record.patientId) : undefined;
  const asked = useMemo(() => record?.askedQuestionIds ?? [], [record]);

  const [queue, setQueue] = useState<Line[]>(() => {
    if (!patient) return [];
    const t = buildTranscript(patient, asked);
    const last = [...t].reverse().find((e) => e.kind === 'patient');
    const lines = last && last.kind === 'patient' ? last.lines : patient.greeting;
    return lines.map((l) => ({ kind: 'patient' as const, text: l.text, manner: l.manner }));
  });
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(0);
  const [menu, setMenu] = useState(false);
  const [cutIn, setCutIn] = useState(asked.length === 0);
  const [patientMood, setPatientMood] = useState<Mood>('normal');
  const [lineNo, setLineNo] = useState(0);

  const line = queue[index];
  const length = line ? line.text.length : 0;
  const typing = !!line && shown < length;

  useEffect(() => {
    if (!line || shown >= length) return;
    if (shown % 2 === 0 && line.kind !== 'note') sfx.blip(line.kind === 'doctor' ? 'doctor' : 'patient');
    if (shown === 0 && line.kind === 'note') sfx.write();
    const t = window.setTimeout(() => setShown((n) => n + 1), CHAR_MS);
    return () => window.clearTimeout(t);
  }, [line, shown, length]);

  useEffect(() => {
    if (line?.kind === 'patient') setPatientMood(moodOf(line.manner));
    setLineNo((n) => n + 1);
  }, [line]);

  const advance = useCallback(() => {
    if (menu || !line) return;
    if (shown < length) {
      setShown(length);
      return;
    }
    if (index < queue.length - 1) {
      setIndex(index + 1);
      setShown(0);
    } else {
      setMenu(true);
    }
  }, [menu, line, shown, length, index, queue.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        advance();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance, onClose]);

  if (!patient || !record) return null;

  const left = questionsLeft(patient, asked);
  const available = left > 0 ? getAvailableQuestions(patient, asked) : [];
  const canFinish = canCompleteInterview(patient, asked);
  const enough = hasRequiredFacts(patient, asked);

  const ask = (questionId: string) => {
    const q = patient.questions.find((x) => x.id === questionId);
    if (!q) return;
    const t = buildTranscript(patient, [...asked, questionId]);
    const last = t[t.length - 1];
    const newFacts = last.kind === 'patient' ? last.newFacts : [];
    const lines: Line[] = [
      { kind: 'doctor', text: q.prompt },
      ...q.answer.map((l) => ({ kind: 'patient' as const, text: l.text, manner: l.manner })),
    ];
    if (newFacts.length) lines.push({ kind: 'note', text: `問診票に記入：${newFacts.map((f) => f.text).join(' ／ ')}` });
    sfx.select();
    dispatch({ type: 'askQuestion', appointmentId, questionId });
    setQueue(lines);
    setIndex(0);
    setShown(0);
    setMenu(false);
  };

  const finish = () => {
    dispatch({ type: 'completeInterview', appointmentId });
    navigate({ name: 'interviewSummary', appointmentId });
  };

  const speaker = line?.kind === 'doctor' ? 'doctor' : 'patient';
  const speakerName = line?.kind === 'doctor' ? '院長' : line?.kind === 'note' ? '' : patient.name;
  const budget = interviewBudget(patient);

  return (
    <div className="dlg" role="dialog" aria-label={`${patient.name}様との問診`}>
      <Face
        id={patient.id}
        mood={patientMood}
        talking={speaker === 'patient' && !menu && typing}
        active={speaker === 'patient' && !menu}
        bounceKey={lineNo}
        className="dlg__face dlg__face--patient"
      />
      <Face
        id="director"
        mood="normal"
        talking={speaker === 'doctor' && !menu && typing}
        active={speaker === 'doctor' || menu}
        bounceKey={lineNo}
        className="dlg__face dlg__face--doctor"
      />
      {cutIn && <CutIn text="問診スタート！" sub={`${patient.name} 様`} onDone={() => setCutIn(false)} />}
      <div className="dlg__window" onClick={advance}>
        {!menu && line && (
          <>
            {speakerName && <div className="dlg__name">{speakerName}</div>}
            {line.manner && <p className="dlg__manner">（{line.manner}）</p>}
            <p className={`dlg__text${line.kind === 'note' ? ' dlg__text--note' : ''}`} aria-live="polite">
              {line.kind === 'patient' ? '「' : ''}
              {line.text.slice(0, shown)}
              {line.kind === 'patient' && !typing ? '」' : ''}
            </p>
            {!typing && <span className="dlg__next" aria-hidden="true">▼</span>}
          </>
        )}
        {menu && (
          <div className="dlg__menu" onClick={(e) => e.stopPropagation()}>
            <div className="dlg__name">院長</div>
            <p className="dlg__prompt">
              {left > 0 ? '何をたずねますか？' : '問診の時間が終わりました。'}
              <span className="dlg__progress" aria-label={`あと ${left} 問聞けます`}>
                {Array.from({ length: budget }, (_, i) => (
                  <i key={i} className={i < left ? 'is-left' : ''} aria-hidden="true" />
                ))}
                のこり {left} 問
              </span>
            </p>
            <ChoiceList count={available.length}>
              {available.map((q) => (
                <li key={q.id}>
                  <button type="button" className="dlg__choice" onClick={() => ask(q.id)}>
                    <span aria-hidden="true">▶</span> {q.prompt}
                  </button>
                </li>
              ))}
              {available.length === 0 && left > 0 && <li className="dlg__none">聞けることは、すべて聞きました。</li>}
            </ChoiceList>
            <div className="dlg__footer">
              <button type="button" className="btn btn--primary btn--small" onClick={finish} disabled={!canFinish}>
                問診をおえて問診票を見る
              </button>
              <button type="button" className="btn btn--ghost btn--small" onClick={onClose}>
                いったん席をはずす
              </button>
            </div>
            {!canFinish && <p className="dlg__hint">問診票に必要な情報が、まだそろっていません。</p>}
            {canFinish && !enough && <p className="dlg__hint dlg__hint--warn">大事な情報を聞きもらしたまま、問診票をまとめることになります。</p>}
          </div>
        )}
      </div>
    </div>
  );
}
