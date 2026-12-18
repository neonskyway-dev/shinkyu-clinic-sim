import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LedgerMenu } from '../components/LedgerMenu';
import { getPatient } from '../data/patients';
import { PATIENTS } from '../data/patients';
import { canEndDay, todaysAppointments } from '../game/day';
import { formatMoney } from '../game/format';
import { getRank } from '../game/rules';
import { useGame } from '../state/GameContext';
import type { Navigate } from '../screens/types';
import { SceneEngine, loadSceneAssets, type Marker, type ScenePatient, type SceneStaff } from './engine';
import { AssistantDialogue } from './AssistantDialogue';
import { ASSISTANT, THERAPISTS, getTherapist } from '../data/staff';
import { getStage } from '../data/stages';
import { assistantHasTip } from '../game/assistant';
import { POLICIES } from '../game/checkup';
import type { LedgerTab } from '../components/LedgerMenu';
import { CutIn } from '../components/anim';
import { DayEndDialog } from '../components/DayEndDialog';
import { WeeklyReport } from '../components/WeeklyReport';
import { EventDialog } from '../components/EventDialog';
import { getAchievement } from '../data/achievements';
import { FATIGUE, seasonOf, yearOf } from '../game/market';
import { isClosedToday } from '../game/staffing';
import { GOAL_DAYS } from '../game/business';
import { SceneDialogue } from './SceneDialogue';
import { CheckupDialogue } from './CheckupDialogue';
import { currentHint, loadSeenHints, saveSeenHints, type HintId } from './guide';
import { Face } from './Face';
import { sfx } from '../audio/sfx';
import { FullscreenButton } from '../components/FullscreenButton';
import { MuteButton } from '../audio/MuteButton';
import { LAYOUT, VIEW, setRoom } from './world';

const BASE = import.meta.env.BASE_URL;
/** 「N日目」のカードを出した最後の日（画面を行き来しても繰り返さない） */
let lastAnnouncedDay = 0;
const SPRITE_IDS = ['director', ASSISTANT.id, ...THERAPISTS.map((t) => t.id), ...PATIENTS.map((p) => p.id)];

const KEY_DIR: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
  ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
  ArrowUp: [0, 1], w: [0, 1], W: [0, 1],
  ArrowDown: [0, -1], s: [0, -1], S: [0, -1],
};

const ACTION_LABEL = { talk: '話しかける', checkup: '経過を聞く', analyze: '症例を分析する', treat: '施術を行う', ask: '相談する' } as const;

/**
 * 表示の大きさに合わせた拡大率（1 で背景の横幅いっぱい）。小さい画面では院長のまわりを拡大して、
 * キャラクターを読みやすくする。縦が余るときは engine が背景の上下に帯をつける。
 */
function viewZoom(w: number, h: number): number {
  if (h < 460) return 1; // 高さが低い画面＝スマホの横向きなど（横幅いっぱいに映す）
  if (w < 720) return 1.8; // スマホの縦向き
  if (w < h) return 1.6; // タブレットの縦向き
  return 1;
}

export function ClinicScene({ navigate }: { navigate: Navigate }) {
  const { state, dispatch } = useGame();
  // 院内の見た目：建物と、導入した設備・スタッフの人数で決まる
  const roomId = getStage(state.stage).room;
  const owned = [...state.clinic.upgrades, ...state.staff.map((_, i) => `staff:${i + 1}`)];
  const roomKey = `${roomId}|${owned.join(',')}`;
  useMemo(() => setRoom(roomId, owned), [roomKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<SceneEngine | null>(null);
  const [dayCard, setDayCard] = useState(lastAnnouncedDay !== state.day);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [near, setNear] = useState<ScenePatient | null>(null);
  const [dialogueFor, setDialogueFor] = useState<string | null>(null);
  const [dayEnd, setDayEnd] = useState(false);
  const [book, setBook] = useState<LedgerTab | null>(null);
  const [nearStaff, setNearStaff] = useState<SceneStaff | null>(null);
  // 助手との会話（opening があれば、その報告から始める）
  const [assistant, setAssistant] = useState<{ opening?: string[] } | null>(null);
  const [seenHints, setSeenHints] = useState<Set<HintId>>(() => loadSeenHints());
  const hint = currentHint(state, seenHints);
  const dismissHint = () => {
    if (!hint) return;
    const next = new Set(seenHints).add(hint.id);
    saveSeenHints(next);
    setSeenHints(next);
  };
  const [checkupFor, setCheckupFor] = useState<string | null>(null);
  const eventOpen = !!state.event && state.event.day === state.day && state.week.pending === null && state.status === 'playing';
  const dialogueOpen = dialogueFor !== null || checkupFor !== null || book !== null || dayEnd || assistant !== null || state.week.pending !== null || eventOpen;
  const toast = (state.unseen ?? []).length > 0 && !dialogueOpen;

  const appointments = todaysAppointments(state);
  const scenePatients = useMemo<ScenePatient[]>(
    () =>
      appointments
        .filter((a) => a.status !== 'treated')
        .map((a) => {
          const p = getPatient(a.patientId)!;
          const marker: Marker = a.visit === 'return' ? 'checkup' : a.status === 'interviewed' ? 'analyze' : a.status === 'analyzed' ? 'treat' : 'talk';
          return { appointmentId: a.id, patientId: a.patientId, name: `${p.name} 様`, marker };
        }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.appointments, state.day],
  );
  useEffect(() => {
    if (lastAnnouncedDay !== state.day) {
      lastAnnouncedDay = state.day;
      setDayCard(true);
    }
  }, [state.day]);

  const scenePatientsRef = useRef(scenePatients);
  scenePatientsRef.current = scenePatients;

  // 院内にいるスタッフ（助手）
  const tip = assistantHasTip(state);
  const sceneStaff = useMemo<SceneStaff[]>(() => {
    const spot = LAYOUT.spots.assistant;
    const list: SceneStaff[] = spot ? [{ id: ASSISTANT.id, sprite: ASSISTANT.id, name: ASSISTANT.name, pos: { x: spot.x, y: spot.y }, talk: spot.talk, marker: tip }] : [];
    // 施術スタッフ（研修や休診の日は、院内にいない）
    if (!isClosedToday(state)) {
      state.staff.forEach((m, i) => {
        const at = LAYOUT.spots.staff?.[i];
        const t = getTherapist(m.id);
        if (at && t && (m.trainingUntil ?? 0) < state.day) list.push({ id: m.id, sprite: m.id, name: t.name, pos: { ...at }, talk: { x: at.x, y: at.y - 0.8 } });
      });
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tip, roomKey, state.staff, state.day, state.biz.closedOn]);
  const sceneStaffRef = useRef(sceneStaff);
  sceneStaffRef.current = sceneStaff;
  useEffect(() => {
    engineRef.current?.setStaff(sceneStaff);
  }, [sceneStaff]);

  /** 再診を助手にまかせる。結果は、助手の報告として出す。 */
  const delegate = (appointmentId: string) => {
    const ap = state.appointments.find((a) => a.id === appointmentId);
    const p = ap && getPatient(ap.patientId);
    if (!ap || !p) return;
    sfx.select();
    dispatch({ type: 'delegateCheckup', appointmentId });
    setDelegated(appointmentId);
  };
  const [delegated, setDelegated] = useState<string | null>(null);
  useEffect(() => {
    if (!delegated) return;
    const ap = state.appointments.find((a) => a.id === delegated);
    const p = ap && getPatient(ap.patientId);
    const t = state.treatments[delegated];
    setDelegated(null);
    if (!ap || !p) return;
    if (t) {
      const policy = POLICIES.find((x) => `checkup:${x.id}` === t.planId);
      setAssistant({ opening: [`${p.name}さん、わたしがお引き受けしました。`, `方針は「${policy?.label ?? ''}」にしました。満足度は ${t.satisfaction} でした。`] });
    } else {
      setAssistant({ opening: [`院長、${p.name}さんなんですが……少し気になるご様子なんです。`, 'この方は、院長が直接お話を聞いてあげてください。'] });
    }
  }, [delegated, state.appointments, state.treatments]);

  const talkStaff = (id: string) => (id === ASSISTANT.id ? setAssistant({}) : setBook('shop'));

  const interact = useCallback(
    (appointmentId: string) => {
      const ap = state.appointments.find((a) => a.id === appointmentId);
      if (!ap) return;
      if (ap.status === 'interviewed') return navigate({ name: 'analysis', appointmentId });
      if (ap.status === 'analyzed') return navigate({ name: 'treatment', appointmentId });
      engineRef.current?.emote('!', appointmentId);
      sfx.select();
      if (ap.visit === 'return') return setCheckupFor(appointmentId);
      if (ap.status === 'waiting') dispatch({ type: 'startInterview', appointmentId });
      setDialogueFor(appointmentId);
    },
    [state.appointments, dispatch, navigate],
  );
  const interactRef = useRef(interact);
  interactRef.current = interact;

  // 画像を読み込んで、シーンを動かし始める
  useEffect(() => {
    let raf = 0;
    let stopped = false;
    let engine: SceneEngine | null = null;
    loadSceneAssets(SPRITE_IDS, BASE)
      .then((assets) => {
        if (stopped) return;
        engine = new SceneEngine(assets);
        engine.onReach = (id) => interactRef.current(id);
        engine.onReachStaff = (id) => (id === ASSISTANT.id ? setAssistant({}) : setBook('shop'));
        engine.setStaff(sceneStaffRef.current);
        engine.onArrive = () => sfx.chime();
        engine.setPatients(scenePatientsRef.current);
        engineRef.current = engine;
        if (import.meta.env.DEV) (window as unknown as { __scene?: SceneEngine }).__scene = engine;
        setReady(true);
        let last = performance.now();
        const frame = (now: number) => {
          const canvas = canvasRef.current;
          const ctx = canvas?.getContext('2d');
          if (canvas && ctx && engine) {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = Math.round(canvas.clientWidth * dpr);
            const h = Math.round(canvas.clientHeight * dpr);
            if (canvas.width !== w || canvas.height !== h) {
              canvas.width = w;
              canvas.height = h;
            }
            engine.setViewIfChanged(viewZoom(canvas.clientWidth, canvas.clientHeight), canvas.clientWidth / canvas.clientHeight);
            engine.update(Math.min(0.05, (now - last) / 1000));
            engine.draw(ctx, canvas.width);
            const n = engine.nearbyPatient();
            setNear((prev) => (prev?.appointmentId === n?.appointmentId && prev?.marker === n?.marker ? prev : n));
            const st = n ? null : engine.nearbyStaff();
            setNearStaff((prev) => (prev?.id === st?.id ? prev : st));
          }
          last = now;
          raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      engineRef.current = null;
      setReady(false);
    };
  }, [roomKey]);

  useEffect(() => {
    engineRef.current?.setPatients(scenePatients);
  }, [scenePatients]);

  useEffect(() => {
    if (engineRef.current) engineRef.current.highlight = hint?.target ?? null;
  });

  // キーボード（矢印・WASD で歩く、スペース/Enter で話しかける）
  useEffect(() => {
    if (dialogueOpen) {
      engineRef.current?.setHeldDirection(0, 0);
      return;
    }
    const held = new Set<string>();
    const apply = () => {
      let x = 0;
      let y = 0;
      held.forEach((k) => {
        x += KEY_DIR[k][0];
        y += KEY_DIR[k][1];
      });
      engineRef.current?.setHeldDirection(Math.sign(x), Math.sign(y));
    };
    const down = (e: KeyboardEvent) => {
      if (e.key in KEY_DIR) {
        e.preventDefault();
        held.add(e.key);
        apply();
      } else if ((e.key === ' ' || e.key === 'Enter') && !(e.target instanceof HTMLButtonElement)) {
        const n = engineRef.current?.nearbyPatient();
        if (n) {
          e.preventDefault();
          interactRef.current(n.appointmentId);
        } else if (engineRef.current?.nearbyStaff()) {
          e.preventDefault();
          talkStaff(engineRef.current.nearbyStaff()!.id);
        }
      }
    };
    const up = (e: KeyboardEvent) => {
      held.delete(e.key);
      apply();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      engineRef.current?.setHeldDirection(0, 0);
    };
  }, [dialogueOpen]);

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const engine = engineRef.current;
    if (!engine || dialogueOpen) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const v = engine.viewport();
    const px = v.x + ((e.clientX - rect.left) / rect.width) * v.w;
    const py = v.y + ((e.clientY - rect.top) / rect.height) * v.h;
    const hit = engine.patientAt(px, py);
    const staffHit = hit ? null : engine.staffAt(px, py);
    if (hit) engine.walkToPatient(hit);
    else if (staffHit) engine.walkToStaff(staffHit);
    else engine.walkTo(engine.clientToWorld(px, py));
  };

  // 向かい先の患者の状態が変わった等で、ダイアログ対象がなくなったら閉じる
  const dialogueAppointment = dialogueFor ? state.appointments.find((a) => a.id === dialogueFor) : undefined;
  useEffect(() => {
    if (dialogueFor && dialogueAppointment && dialogueAppointment.status !== 'inInterview') setDialogueFor(null);
  }, [dialogueFor, dialogueAppointment]);

  const rank = getRank(state.clinic.rankLevel);
  const remaining = appointments.filter((a) => a.status !== 'treated').length;
  const endable = canEndDay(state);

  return (
    <main className="scene-page">
      <div className="scene">
        <canvas
          ref={canvasRef}
          className="scene__canvas"
          width={VIEW.imgW}
          height={VIEW.imgH}
          onPointerDown={onPointer}
          role="img"
          aria-label="院内の様子。タップした場所へ院長が歩きます。"
        />
        <header className="hud" aria-label="院の状況">
          <div className="hud__plate hud__plate--clinic">
            <span className="hud__mark" aria-hidden="true">鍼</span>
            <span className="hud__clinic">
              <b>{state.clinic.name}</b>
              <small>{state.day}日目<span className="hud__sep">／</span>{state.day <= GOAL_DAYS ? `のこり${GOAL_DAYS - state.day + 1}日` : `${yearOf(state.day)}年目・${seasonOf(state.day).label}`}</small>
            </span>
          </div>
          <div className="hud__stats">
            <span className="hud__stat hud__stat--money"><i aria-hidden="true">¥</i><span className="sr-only">所持金</span>{formatMoney(state.clinic.money).replace('¥', '')}</span>
            <span className="hud__stat hud__stat--star"><i aria-hidden="true">★</i><span className="sr-only">口コミ</span>{state.clinic.review.count > 0 ? state.clinic.review.average.toFixed(1) : '―'}</span>
            <span className="hud__stat hud__stat--rank"><i aria-hidden="true">Lv</i><span className="sr-only">施設ランク</span>{rank.level}</span>
            <span className="hud__stat hud__stat--people"><i aria-hidden="true">予約</i>{isClosedToday(state) ? '休診日' : remaining > 0 ? `あと${remaining}名` : '終了'}</span>
            {state.director.fatigue >= FATIGUE.tired && <button type="button" className="hud__stat hud__stat--tired" onClick={() => setBook('policy')}><i aria-hidden="true">疲</i>{state.director.fatigue >= FATIGUE.worn ? 'くたくた' : '疲れぎみ'}</button>}
          </div>
          <div className="hud__tools">
            <button type="button" className="hud__book" onClick={() => { sfx.select(); setBook('today'); }}>
              <span aria-hidden="true" className="hud__book-icon" />帳簿
            </button>
            <FullscreenButton className="hud__icon" />
            <MuteButton className="hud__icon" />
          </div>
        </header>
        {hint && !dialogueOpen && ready && !dayCard && (
          <div className="guide" role="note">
            <Face id="director" mood="smile" className="guide__face" />
            <p>
              <span className="guide__long">{hint.text}</span>
              <span className="guide__short">{hint.short}</span>
            </p>
            <button type="button" className="btn btn--small" onClick={dismissHint}>わかった</button>
          </div>
        )}
        {!ready && !error && <div className="scene__loading">院内を準備しています…</div>}
        {error && <div className="scene__loading" role="alert">{error}</div>}
        {!dialogueOpen && near && (
          <div className="scene__actions">
            <button type="button" className="scene__action" onClick={() => interact(near.appointmentId)}>
              {near.name}：{ACTION_LABEL[near.marker ?? 'talk']}
              <kbd>Space</kbd>
            </button>
            {near.marker === 'checkup' && appointments.find((a) => a.id === near.appointmentId)?.delegated !== false && (
              <button type="button" className="scene__action scene__action--sub" onClick={() => delegate(near.appointmentId)}>
                助手にまかせる
              </button>
            )}
          </div>
        )}
        {!dialogueOpen && !near && nearStaff && (
          <div className="scene__actions">
            <button type="button" className="scene__action" onClick={() => talkStaff(nearStaff.id)}>
              {nearStaff.name}：{nearStaff.id === ASSISTANT.id ? '相談する' : '様子を見る'}
              <kbd>Space</kbd>
            </button>
          </div>
        )}
        {!dialogueOpen && !near && !nearStaff && endable && ready && (
          <button type="button" className="scene__action scene__action--end" onClick={() => setDayEnd(true)}>
            本日の診療を終える（決算）
          </button>
        )}
        {dayCard && !dialogueOpen && ready && (
          <CutIn text={`${state.day} 日目`} sub={state.clinic.name} onDone={() => setDayCard(false)} ms={1700} />
        )}
        {checkupFor && <CheckupDialogue appointmentId={checkupFor} onClose={() => setCheckupFor(null)} />}
        {dialogueFor && (
          <SceneDialogue appointmentId={dialogueFor} navigate={navigate} onClose={() => setDialogueFor(null)} />
        )}
        {assistant && <AssistantDialogue opening={assistant.opening} onClose={() => setAssistant(null)} onOpenGuide={() => { setAssistant(null); setBook('guide'); }} />}
        {book && <LedgerMenu initialTab={book} onClose={() => setBook(null)} />}
      </div>
      {dayEnd && <DayEndDialog onClose={() => setDayEnd(false)} />}
      {state.week.pending !== null && state.status === 'playing' && !dayEnd && <WeeklyReport />}
      {eventOpen && !dayEnd && <EventDialog />}
      {toast && (
        <div className="ach-toast" role="status">
          <p className="ach-toast__head">実績を達成！</p>
          <ul>{(state.unseen ?? []).slice(0, 4).map((id) => <li key={id}><b>★ {getAchievement(id)?.label}</b><small>{getAchievement(id)?.description}</small></li>)}</ul>
          {(state.unseen ?? []).length > 4 && <p className="muted">ほか {(state.unseen ?? []).length - 4} 件</p>}
          <button type="button" className="btn btn--small" onClick={() => dispatch({ type: 'ackAchievements' })}>とじる</button>
        </div>
      )}
    </main>
  );
}
