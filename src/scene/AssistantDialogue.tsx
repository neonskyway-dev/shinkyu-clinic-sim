import { useCallback, useEffect, useState } from 'react';
import { CommandWindow } from './CommandWindow';
import { Face } from './Face';
import { sfx } from '../audio/sfx';
import { ASSISTANT } from '../data/staff';
import { businessAdvice, reviewAdvice, todayAdvice } from '../game/assistant';
import { useGame } from '../state/GameContext';

const CHAR_MS = 28;

interface Props {
  onClose: () => void;
  /** 帳簿の「手引き」を開く */
  onOpenGuide: () => void;
  /** 最初に話す内容（まかせた結果の報告など）。なければあいさつ */
  opening?: string[];
}

/** 助手との会話：今日やること・ふり返り・経営の相談。 */
export function AssistantDialogue({ onClose, onOpenGuide, opening }: Props) {
  const { state } = useGame();
  const [queue, setQueue] = useState<string[]>(opening ?? ['院長、おつかれさまです！ 何かお手伝いしましょうか？']);
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(0);
  const [menu, setMenu] = useState(false);
  const line = queue[index] ?? '';
  const typing = shown < line.length;

  useEffect(() => {
    if (!typing) return;
    if (shown % 2 === 0) sfx.blip('patient');
    const t = window.setTimeout(() => setShown((n) => n + 1), CHAR_MS);
    return () => window.clearTimeout(t);
  }, [typing, shown]);

  const advance = useCallback(() => {
    if (menu) return;
    if (typing) return setShown(line.length);
    if (index < queue.length - 1) {
      setIndex(index + 1);
      setShown(0);
    } else setMenu(true);
  }, [menu, typing, line.length, index, queue.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        if (e.target instanceof HTMLButtonElement) return;
        e.preventDefault();
        advance();
      } else if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance, onClose]);

  const say = (lines: string[]) => {
    sfx.select();
    setQueue(lines);
    setIndex(0);
    setShown(0);
    setMenu(false);
  };

  return (
    <div className={`dlg${menu ? ' dlg--menu' : ''}`} role="dialog" aria-label={`${ASSISTANT.name}との相談`}>
      <Face id={ASSISTANT.id} mood="smile" talking={!menu && typing} active bounceKey={index} className="dlg__face dlg__face--patient" />
      {menu && (
        <CommandWindow
          label="助手に相談する"
          sections={[
            {
              id: 'ask',
              title: '何を相談する？',
              items: [
                { id: 'today', label: '今日やることを教えて', onSelect: () => say(todayAdvice(state)) },
                { id: 'review', label: 'さっきの診療をふり返りたい', onSelect: () => say(reviewAdvice(state)) },
                { id: 'biz', label: '経営の相談をしたい', onSelect: () => say(businessAdvice(state)) },
                { id: 'guide', label: '用語や遊び方を見る（手引き）', onSelect: onOpenGuide },
              ],
            },
            { id: 'end', items: [{ id: 'leave', label: 'ありがとう、またあとで', onSelect: onClose }] },
          ]}
        />
      )}
      <div className={`dlg__window${menu ? ' dlg__window--recap' : ''}`} onClick={advance}>
        <div className="dlg__name">{ASSISTANT.name}</div>
        <p className="dlg__text" aria-live="polite">
          「{menu ? line : line.slice(0, shown)}{!typing ? '」' : ''}
        </p>
        {!typing && !menu && <span className="dlg__next" aria-hidden="true">▼</span>}
      </div>
    </div>
  );
}
