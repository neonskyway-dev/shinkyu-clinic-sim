/**
 * 効果音。音声ファイルは使わず、Web Audio でその場で合成する（軽くて、著作権の心配がない）。
 * ブラウザの決まりで、最初のタップ／キー操作のあとから鳴る。消音の設定は localStorage に保存する。
 */
const MUTE_KEY = 'shinkyu-sim:mute';

let ctx: AudioContext | null = null;
let muted = (() => {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
})();
const listeners = new Set<(m: boolean) => void>();

function audio(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try {
    ctx ??= new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** 1音。type＝波形、f＝周波数、t＝開始までの秒、d＝長さ、v＝音量 */
function tone(f: number, d: number, { t = 0, v = 0.08, type = 'sine' as OscillatorType, slide = 0 } = {}) {
  const a = audio();
  if (!a) return;
  const start = a.currentTime + t;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, start);
  if (slide) osc.frequency.exponentialRampToValueAtTime(f * slide, start + d);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(v, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + d);
  osc.connect(gain).connect(a.destination);
  osc.start(start);
  osc.stop(start + d + 0.02);
}

let lastBlip = 0;

export const sfx = {
  /** 会話の文字送り（しゃべる人で高さを変える） */
  blip(voice: 'doctor' | 'patient' = 'patient') {
    const now = performance.now();
    if (now - lastBlip < 70) return;
    lastBlip = now;
    tone(voice === 'doctor' ? 330 : 520 + Math.random() * 60, 0.05, { v: 0.035, type: 'square' });
  },
  /** 選択肢を選んだ */
  select() {
    tone(660, 0.07, { v: 0.06, type: 'triangle' });
    tone(990, 0.09, { t: 0.05, v: 0.05, type: 'triangle' });
  },
  /** お金が入った */
  coin() {
    tone(988, 0.08, { v: 0.06, type: 'square' });
    tone(1319, 0.25, { t: 0.07, v: 0.05, type: 'square' });
  },
  /** 支払い */
  pay() {
    tone(440, 0.12, { v: 0.05, type: 'triangle', slide: 0.7 });
  },
  /** 患者が来た（ドアのチャイム） */
  chime() {
    tone(784, 0.35, { v: 0.05 });
    tone(622, 0.5, { t: 0.18, v: 0.05 });
  },
  /** うまくいった・ランクアップ */
  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { t: i * 0.09, v: 0.06, type: 'triangle' }));
  },
  /** 問診票に書き込んだ */
  write() {
    tone(1200, 0.04, { v: 0.03, type: 'square' });
    tone(1500, 0.05, { t: 0.04, v: 0.03, type: 'square' });
  },
  isMuted: () => muted,
  setMuted(m: boolean) {
    muted = m;
    try {
      localStorage.setItem(MUTE_KEY, m ? '1' : '0');
    } catch {
      /* 保存できなくても動作は続ける */
    }
    listeners.forEach((l) => l(m));
  },
  subscribe(l: (m: boolean) => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};
