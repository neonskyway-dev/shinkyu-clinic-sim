import { useEffect, useState } from 'react';
import { Face } from './Face';
import type { Mood } from './expression';

const BASE = import.meta.env.BASE_URL;

/** 院内の背景のどこを切り取るか（背景画像に対する位置 %） */
const AREAS = {
  bed: '92% 88%',
  desk: '42% 58%',
  reception: '86% 26%',
} as const;

interface Props {
  area: keyof typeof AREAS;
  /** 話している人のせりふ（1行） */
  line: string;
  speaker: 'doctor' | 'patient';
  patientId?: string;
  patientName?: string;
  mood?: Mood;
}

/**
 * 分析・施術などの画面の上部に出す、ゲームの場面（院内の背景＋顔＋ひとこと）。
 * 院内シーンと見た目をそろえるための部品。
 */
export function SceneBanner({ area, line, speaker, patientId, patientName, mood = 'normal' }: Props) {
  const [shown, setShown] = useState(0);
  useEffect(() => setShown(0), [line]);
  useEffect(() => {
    if (shown >= line.length) return;
    const t = window.setTimeout(() => setShown((n) => n + 1), 30);
    return () => window.clearTimeout(t);
  }, [shown, line]);
  const typing = shown < line.length;

  return (
    <div className="scene-banner" style={{ backgroundImage: `url(${BASE}art/clinic.png)`, backgroundPosition: AREAS[area] }}>
      {patientId && (
        <Face id={patientId} mood={mood} talking={speaker === 'patient' && typing} active={speaker === 'patient'} bounceKey={line} className="scene-banner__face scene-banner__face--patient" />
      )}
      <Face id="director" mood="normal" talking={speaker === 'doctor' && typing} active={speaker === 'doctor'} bounceKey={line} className="scene-banner__face scene-banner__face--doctor" />
      <div className="scene-banner__window">
        <span className="scene-banner__name">{speaker === 'doctor' ? '院長' : patientName}</span>
        <p>
          {speaker === 'patient' ? '「' : ''}
          {line.slice(0, shown)}
          {speaker === 'patient' && !typing ? '」' : ''}
        </p>
      </div>
    </div>
  );
}
