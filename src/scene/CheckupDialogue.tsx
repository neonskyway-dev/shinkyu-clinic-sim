import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChoiceList } from './ChoiceList';
import { getPatient } from '../data/patients';
import { CHECK_BUDGET, CHECK_QUESTIONS, POLICIES, checkAnswer, checkupLines, evaluateCheckup, trendFor, type CheckQuestionId, type PolicyId } from '../game/checkup';
import { reviewComment } from '../game/economy';
import { formatMoney } from '../game/format';
import { getRank, keepsComing } from '../game/rules';
import { satisfactionBonus } from '../game/business';
import { useGame } from '../state/GameContext';
import type { Utterance } from '../types/patient';
import { Face } from './Face';
import { sfx } from '../audio/sfx';
import { moodOf, type Mood } from './expression';
import { TreatmentScene } from './TreatmentScene';
import { careModifier, parseCare } from '../game/care';

interface Line {
  kind: 'doctor' | 'patient' | 'note';
  text: string;
  manner?: string;
}

const CHAR_MS = 32;
const toLines = (us: Utterance[]): Line[] => us.map((u) => ({ kind: 'patient', text: u.text, manner: u.manner }));

/** 受診を勧めて医療機関で診てもらった患者が、はじめて戻ってきた日のあいさつ。 */
function afterReferralLines(redFlag: boolean): Line[] {
  return redFlag
    ? [
        { kind: 'patient', text: '先生に勧められて、病院で診てもらいました。', manner: 'ほっとした表情で' },
        { kind: 'patient', text: '向こうで治療を受けて、だいぶ落ち着いたんです。主治医の先生にも、こちらに通っていいと言われました。' },
        { kind: 'patient', text: 'あのとき言ってもらえて、本当によかったです。' },
      ]
    : [
        { kind: 'patient', text: '病院で診てもらったら、大きな問題はないそうです。', manner: 'ほっとした表情で' },
        { kind: 'patient', text: '安心しました。また、こちらでお願いします。' },
      ];
}

/**
 * 再診：患者の経過の報告を聞き、方針を選ぶ。
 * 経過（よくなった／変わらない／悪くなった）は表示せず、話の内容から判断する。
 */
export function CheckupDialogue({ appointmentId, onClose }: { appointmentId: string; onClose: () => void }) {
  const { state, dispatch } = useGame();
  const appt = state.appointments.find((a) => a.id === appointmentId);
  const patient = appt ? getPatient(appt.patientId) : undefined;
  const progress = patient ? state.progress[patient.id] : undefined;
  const trend = useMemo(
    () => (appt && patient && progress ? appt.trend ?? trendFor(patient, progress, appt.day) : 'same'),
    // 選んだあとで予約が更新されても、経過は変わらない
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [appointmentId],
  );

  const [queue, setQueue] = useState<Line[]>(() =>
    patient
      ? [
          ...(appt?.afterReferral
            ? afterReferralLines(!!patient.redFlag)
            : [
                { kind: 'patient' as const, text: 'こんにちは。前回はありがとうございました。' },
                ...toLines(checkupLines(patient, trend, appt?.day ?? 1, !!appt?.masked)),
              ]),
        ]
      : [],
  );
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(0);
  // report＝経過を聞く / menu＝方針を選ぶ / pre＝ベッドへ案内 / scene＝施術中の場面 / after＝結果
  const [phase, setPhase] = useState<'report' | 'menu' | 'pre' | 'scene' | 'after'>('report');
  const [pending, setPending] = useState<PolicyId | null>(null);
  // 確かめる質問で聞いたこと
  const [asked, setAsked] = useState<CheckQuestionId[]>([]);
  // これまでに聞いた話（「もう一度話を聞く」で読み返す）
  const [heard, setHeard] = useState<Line[]>([]);
  const [mood, setMood] = useState<Mood>('normal');
  const [lineNo, setLineNo] = useState(0);

  const line = queue[index];
  const length = line ? line.text.length : 0;
  const typing = !!line && shown < length;
  const menu = phase === 'menu';

  useEffect(() => {
    if (!line || shown >= length) return;
    if (shown % 2 === 0 && line.kind !== 'note') sfx.blip(line.kind === 'doctor' ? 'doctor' : 'patient');
    if (shown === 0 && line.kind === 'note') sfx.write();
    const t = window.setTimeout(() => setShown((n) => n + 1), CHAR_MS);
    return () => window.clearTimeout(t);
  }, [line, shown, length]);

  useEffect(() => {
    if (line?.kind === 'patient') setMood(moodOf(line.manner));
    setLineNo((n) => n + 1);
  }, [line]);

  const advance = useCallback(() => {
    if (menu || phase === 'scene' || !line) return;
    if (shown < length) return setShown(length);
    if (index < queue.length - 1) {
      setIndex(index + 1);
      setShown(0);
    } else if (phase === 'report') {
      setHeard((h) => (h.length && h[h.length - 1] === queue[queue.length - 1] ? h : [...h, ...queue]));
      setPhase('menu');
    } else if (phase === 'pre') {
      setPhase('scene');
    } else {
      onClose();
    }
  }, [menu, line, shown, length, index, queue.length, phase, onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        advance();
      } else if (e.key === 'Escape' && (phase === 'report' || phase === 'menu')) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance, onClose, phase]);

  if (!appt || !patient) return null;

  // 確かめる質問：院長がたずね、患者が答える。聞き終わると方針の選択に戻る
  const ask = (questionId: CheckQuestionId) => {
    if (asked.includes(questionId) || asked.length >= CHECK_BUDGET) return;
    const q = CHECK_QUESTIONS.find((x) => x.id === questionId)!;
    sfx.select();
    setAsked([...asked, questionId]);
    setQueue([{ kind: 'doctor', text: q.text }, ...toLines(checkAnswer(patient, questionId, trend, appt.cause, appt.day))]);
    setIndex(0);
    setShown(0);
    setPhase('report');
  };

  // 施術をする方針なら、ベッドへ案内して施術中の場面へ。受診を勧める方針は施術をしないので、すぐ結果へ
  const choose = (policyId: PolicyId) => {
    const policy = POLICIES.find((p) => p.id === policyId)!;
    sfx.select();
    if (policyId === 'refer') return finish(policyId, []);
    setPending(policyId);
    setQueue([
      { kind: 'doctor', text: policy.line },
      { kind: 'doctor', text: 'では、ベッドのほうへどうぞ。' },
    ]);
    setIndex(0);
    setShown(0);
    setPhase('pre');
  };

  const finish = (policyId: PolicyId, careIds: string[]) => {
    const policy = POLICIES.find((p) => p.id === policyId)!;
    const result = evaluateCheckup(trend, policyId, appt.cause);
    const care = parseCare(patient, appointmentId, careIds, 'return') ?? [];
    // 満足度は reducer と同じ計算（設備の上乗せも含む）
    const satisfaction = Math.max(0, Math.min(100, result.satisfaction + careModifier(care) + satisfactionBonus(state.clinic)));
    if (result.revenue > 0) window.setTimeout(() => sfx.coin(), 250);
    if (result.fit === 'best') window.setTimeout(() => sfx.fanfare(), 600);
    dispatch({ type: 'completeCheckup', appointmentId, policyId, careIds });
    const lines: Line[] = [...(careIds.length ? [] : [{ kind: 'doctor' as const, text: policy.line }]), ...toLines(result.reaction)];
    const money = result.revenue > 0 ? `診療報酬 +${formatMoney(result.revenue)}（再診：施術料）` : '施術を見合わせたため、診療報酬はありません';
    lines.push({ kind: 'note', text: `${money}　口コミ「${reviewComment(patient, satisfaction, `checkup:${policyId}`)}」` });
    if (result.next === 'recovered') lines.push({ kind: 'note', text: `${patient.name}さんは、通院を卒業しました。` });
    if (result.next === 'referred') lines.push({ kind: 'note', text: `${patient.name}さんは、医療機関で診てもらうことになりました。落ち着いたら、また来院する予定です。` });
    if (result.next === 'active' && !keepsComing(satisfaction))
      lines.push({ kind: 'note', text: `${patient.name}さんは、次の予約を入れずに帰っていきました。あまり満足できず、通院をやめてしまったようです。` });
    setQueue(lines);
    setIndex(0);
    setShown(0);
    setPhase('after');
  };

  // 方針を決めたあとのランクアップ
  const rec = state.treatments[appointmentId];
  const rankUp = phase === 'after' && rec && rec.rankAfter > rec.rankBefore && index === queue.length - 1 && !typing;

  const speaker = line?.kind === 'doctor' ? 'doctor' : 'patient';
  const speakerName = line?.kind === 'doctor' ? '院長' : line?.kind === 'note' ? '' : patient.name;

  if (phase === 'scene' && pending) {
    return <TreatmentScene patient={patient} appointmentId={appointmentId} visit="return" onDone={(ids) => finish(pending, ids)} />;
  }

  return (
    <div className="dlg" role="dialog" aria-label={`${patient.name}様の再診`}>
      <Face id={patient.id} mood={mood} talking={speaker === 'patient' && !menu && typing} active={speaker === 'patient' && !menu} bounceKey={lineNo} className="dlg__face dlg__face--patient" />
      <Face id="director" mood="normal" talking={speaker === 'doctor' && !menu && typing} active={speaker === 'doctor' || menu} bounceKey={lineNo} className="dlg__face dlg__face--doctor" />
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
            {rankUp && <p className="dlg__text--note">✦ 施設ランクが上がりました：Lv.{rec.rankAfter}「{getRank(rec.rankAfter).label}」</p>}
            {!typing && <span className="dlg__next" aria-hidden="true">▼</span>}
          </>
        )}
        {menu && (
          <div className="dlg__menu" onClick={(e) => e.stopPropagation()}>
            <div className="dlg__name">院長</div>
            <p className="dlg__prompt">今日の方針を決めましょう。</p>
            <div className="dlg__asks">
              <span className="dlg__asks-label">
                確かめる
                <span className="dlg__progress" aria-label={`あと ${CHECK_BUDGET - asked.length} 問聞けます`}>
                  {Array.from({ length: CHECK_BUDGET }, (_, i) => (
                    <i key={i} className={i < CHECK_BUDGET - asked.length ? 'is-left' : ''} aria-hidden="true" />
                  ))}
                </span>
              </span>
              {CHECK_QUESTIONS.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  className="dlg__ask"
                  title={q.text}
                  disabled={asked.includes(q.id) || asked.length >= CHECK_BUDGET}
                  onClick={() => ask(q.id)}
                >
                  {q.short}
                </button>
              ))}
            </div>
            <ChoiceList count={POLICIES.length}>
              {POLICIES.map((p) => (
                <li key={p.id}>
                  <button type="button" className="dlg__choice" onClick={() => choose(p.id)}>
                    <span aria-hidden="true">▶</span> {p.label}
                  </button>
                </li>
              ))}
            </ChoiceList>
            <div className="dlg__footer">
              <button
                type="button"
                className="btn btn--ghost btn--small"
                onClick={() => {
                  setQueue(heard.length ? heard : queue);
                  setIndex(0);
                  setShown(0);
                  setPhase('report');
                }}
              >
                もう一度話を聞く
              </button>
              <button type="button" className="btn btn--ghost btn--small" onClick={onClose}>
                いったん席をはずす
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
