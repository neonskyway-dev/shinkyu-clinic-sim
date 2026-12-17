import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChoiceList } from './ChoiceList';
import { sfx } from '../audio/sfx';
import type { CareEvent, CareMood, CareOption } from '../data/careEvents';
import { careEventsFor, careKey, type Visit } from '../game/care';
import treatView from '../data/treatView.json';
import type { Patient } from '../types/patient';

const BASE = import.meta.env.BASE_URL;
const CHAR_MS = 32;
const RELAX_MS = 2600;

type PatientMood = CareMood | 'sleep';
type Beat =
  | { kind: 'line'; who: 'doctor' | 'patient'; text: string; manner?: string; mood?: PatientMood; reaction?: number }
  | { kind: 'relax' }
  | { kind: 'choice'; event: number }
  | { kind: 'end' };

interface Layer {
  x: number;
  y: number;
  w: number;
  h: number;
}
const VIEW = treatView as { w: number; h: number; layers: Record<string, Layer> };

function layerStyle(l: Layer): React.CSSProperties {
  return { left: `${(l.x / VIEW.w) * 100}%`, top: `${(l.y / VIEW.h) * 100}%`, width: `${(l.w / VIEW.w) * 100}%` };
}

function patientExpr(mood: PatientMood, talking: boolean, mouth: boolean): string {
  if (mood === 'sleep') return 'blink';
  if (mood === 'smile') return 'smile';
  const open = talking && mouth;
  if (mood === 'worried') return open ? 'worriedTalk' : 'worried';
  return open ? 'talk' : 'normal';
}

interface Props {
  patient: Patient;
  appointmentId: string;
  /** 初診か再診か（再診は出来事が1つの短い施術） */
  visit?: Visit;
  /** 施術を終えたら、出来事への対応（「出来事id:選択肢id」）を返す */
  onDone: (careIds: string[]) => void;
}

/**
 * 施術中の場面。ベッドに横になった患者さんと、そばに立つ院長を描き、
 * 施術中に起こる出来事（寒い・不安・気分が悪い など）への対応を選ぶ。
 * 手技そのもの（どこに・どのように）は描かず、扱わない。
 */
export function TreatmentScene({ patient, appointmentId, visit = 'new', onDone }: Props) {
  const events = useMemo(() => careEventsFor(patient, appointmentId, visit), [patient, appointmentId, visit]);
  const [beats, setBeats] = useState<Beat[]>(() => [
    { kind: 'line', who: 'doctor', text: visit === 'return'
        ? `${patient.name.split(' ')[0]}さん、今日もよろしくお願いします。楽にしていてくださいね。`
        : `${patient.name.split(' ')[0]}さん、楽にしていてくださいね。では、始めます。`, mood: 'normal' },
    ...events.flatMap((e: CareEvent, i): Beat[] => [
      { kind: 'relax' },
      { kind: 'line', who: 'patient', text: e.line.text, manner: e.line.manner, mood: e.mood },
      { kind: 'choice', event: i },
    ]),
    { kind: 'relax' },
    { kind: 'line', who: 'doctor', text: 'おつかれさまでした。ゆっくり起き上がってくださいね。', mood: 'normal' },
    { kind: 'end' },
  ]);
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(0);
  const [mood, setMood] = useState<PatientMood>('normal');
  const [careIds, setCareIds] = useState<string[]>([]);
  const [mouth, setMouth] = useState(false);
  const [reaction, setReaction] = useState<{ points: number; key: number } | null>(null);
  const [loaded, setLoaded] = useState(false);

  const beat = beats[index];
  const text = beat?.kind === 'line' ? beat.text : '';
  const typing = beat?.kind === 'line' && shown < text.length;
  const progress = Math.round((index / (beats.length - 1)) * 100);

  // 画像を先に読み込む
  useEffect(() => {
    const urls = [
      `${BASE}art/treat/room.jpg`,
      ...['normal', 'talk', 'blink', 'smile', 'worried', 'worriedTalk'].map((e) => `${BASE}art/treat/${patient.id}/${e}.webp`),
      ...['normal', 'talk', 'smile', 'worried'].map((e) => `${BASE}art/treat/director/${e}.webp`),
    ];
    let left = urls.length;
    const done = () => {
      left -= 1;
      if (left <= 0) setLoaded(true);
    };
    urls.forEach((u) => {
      const img = new Image();
      img.onload = done;
      img.onerror = done;
      img.src = u;
    });
    const t = window.setTimeout(() => setLoaded(true), 4000); // 読み込みが遅くても先へ進める
    return () => window.clearTimeout(t);
  }, [patient.id]);

  // 1拍ごとの処理：表情の切り替え、くつろぐ時間の自動進行
  useEffect(() => {
    if (!loaded || !beat) return;
    if (beat.kind === 'line' && beat.mood) setMood(beat.mood);
    if (beat.kind === 'line' && beat.reaction !== undefined) setReaction({ points: beat.reaction, key: index });
    if (beat.kind === 'relax') {
      setMood('sleep');
      const t = window.setTimeout(() => setIndex((i) => i + 1), RELAX_MS);
      return () => window.clearTimeout(t);
    }
    if (beat.kind === 'end') {
      setMood('smile');
      const t = window.setTimeout(() => onDone(careIds), 900);
      return () => window.clearTimeout(t);
    }
  }, [index, loaded]); // eslint-disable-line react-hooks/exhaustive-deps

  // 文字送りと口パク
  useEffect(() => {
    if (!loaded || !typing) return;
    if (shown % 2 === 0) sfx.blip(beat.kind === 'line' && beat.who === 'doctor' ? 'doctor' : 'patient');
    const t = window.setTimeout(() => setShown((n) => n + 1), CHAR_MS);
    return () => window.clearTimeout(t);
  }, [loaded, typing, shown, beat]);
  useEffect(() => {
    if (!typing) {
      setMouth(false);
      return;
    }
    const t = window.setInterval(() => setMouth((m) => !m), 140);
    return () => window.clearInterval(t);
  }, [typing]);

  const advance = useCallback(() => {
    if (!beat) return;
    if (beat.kind === 'line') {
      if (typing) {
        setShown(text.length);
        return;
      }
      setIndex((i) => i + 1);
      setShown(0);
    } else if (beat.kind === 'relax') {
      setIndex((i) => i + 1); // 早送り
    }
  }, [beat, typing, text.length]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.key === ' ' || e.key === 'Enter') && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [advance]);

  const choose = (eventIndex: number, option: CareOption) => {
    if (option.points > 0) sfx.chime();
    else sfx.select();
    setCareIds((ids) => [...ids, careKey(events[eventIndex].id, option.id)]);
    setBeats((b) => [
      ...b.slice(0, index + 1),
      { kind: 'line', who: 'doctor', text: option.doctor },
      { kind: 'line', who: 'patient', text: option.reply.text, manner: option.reply.manner, mood: option.mood, reaction: option.points },
      ...b.slice(index + 1),
    ]);
    setIndex((i) => i + 1);
    setShown(0);
  };

  const pLayer = VIEW.layers[patient.id];
  const dLayer = VIEW.layers.director;
  const doctorTalking = typing && beat.kind === 'line' && beat.who === 'doctor';
  const patientTalking = typing && beat.kind === 'line' && beat.who === 'patient';
  const dExpr = doctorTalking ? (mouth ? 'talk' : 'normal') : mood === 'smile' ? 'smile' : mood === 'worried' ? 'worried' : 'normal';
  const pExpr = patientExpr(mood, patientTalking, mouth);
  const choice = beat?.kind === 'choice' ? events[beat.event] : undefined;

  return (
    <div className="ts" role="dialog" aria-modal="true" aria-label={`${patient.name}さんの施術`}>
      <div className="ts__frame">
        <div className="ts__stage">
          <div className="ts__art">
            <img className="ts__room" src={`${BASE}art/treat/room.jpg`} alt="" />
            {dLayer && <img className="ts__layer" style={layerStyle(dLayer)} src={`${BASE}art/treat/director/${dExpr}.webp`} alt="" />}
            {pLayer && (
              <img
                className={`ts__layer ts__patient${mood === 'sleep' ? ' is-sleeping' : ''}`}
                style={layerStyle(pLayer)}
                src={`${BASE}art/treat/${patient.id}/${pExpr}.webp`}
                alt={`ベッドに横になっている${patient.name}さん`}
              />
            )}
            {pLayer && mood === 'sleep' && (
              <span className="ts__zzz" style={{ left: `${((pLayer.x + pLayer.w * 0.72) / VIEW.w) * 100}%`, top: `${((pLayer.y + pLayer.h * 0.05) / VIEW.h) * 100}%` }} aria-hidden="true">
                <i>z</i><i>z</i><i>z</i>
              </span>
            )}
            {pLayer && reaction && (
              <span
                key={reaction.key}
                className={`ts__react ${reaction.points > 0 ? 'is-good' : reaction.points < 0 ? 'is-bad' : ''}`}
                style={{ left: `${((pLayer.x + pLayer.w * 0.28) / VIEW.w) * 100}%`, top: `${((pLayer.y + pLayer.h * 0.02) / VIEW.h) * 100}%` }}
                aria-hidden="true"
              >
                {reaction.points > 0 ? '♡' : reaction.points < 0 ? '💧' : '…'}
              </span>
            )}
          </div>
          <div className={`ts__light${mood === 'sleep' ? ' is-on' : ''}`} aria-hidden="true" />
          <div className="ts__hud">
            <span className="ts__badge">施術中</span>
            <span className="ts__progress" aria-label={`進み具合 ${progress}%`}>
              <span style={{ width: `${progress}%` }} />
            </span>
          </div>
          {!loaded && <div className="scene__loading">準備しています…</div>}
        </div>

        <div className="ts__window dlg__window" onClick={choice ? undefined : advance}>
          {choice ? (
            <>
              <span className="dlg__name">院長</span>
              <p className="dlg__prompt">どうしますか？</p>
              <ChoiceList count={choice.options.length}>
                {choice.options.map((o) => (
                  <li key={o.id}>
                    <button type="button" className="dlg__choice" onClick={() => choose(beat.kind === 'choice' ? beat.event : 0, o)}>
                      <span>▶</span>
                      {o.label}
                    </button>
                  </li>
                ))}
              </ChoiceList>
            </>
          ) : beat?.kind === 'line' ? (
            <>
              <span className="dlg__name">{beat.who === 'doctor' ? '院長' : patient.name}</span>
              {beat.manner && <p className="dlg__manner">（{beat.manner}）</p>}
              <p className="dlg__text">
                {beat.who === 'patient' ? '「' : ''}
                {text.slice(0, shown)}
                {beat.who === 'patient' && !typing ? '」' : ''}
              </p>
              {!typing && <span className="dlg__next" aria-hidden="true">▼</span>}
            </>
          ) : (
            <>
              <p className="dlg__text dlg__text--note">
                {beat?.kind === 'end' ? '施術が終わりました。' : '……静かな時間が流れる。'}
              </p>
              {beat?.kind === 'relax' && (
                <button
                  type="button"
                  className="btn btn--small ts__skip"
                  onClick={(e) => {
                    e.stopPropagation(); // 窓のクリックと二重に進まないように
                    advance();
                  }}
                >
                  早送り
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
