import { useEffect, useState } from 'react';

/**
 * 全画面の切り替えボタン。全画面に対応していない環境（iPhone の Safari、
 * 全画面が許可されていない埋め込み表示など）では表示しない。
 */
export function FullscreenButton({ className = '' }: { className?: string }) {
  const [on, setOn] = useState(() => typeof document !== 'undefined' && !!document.fullscreenElement);
  useEffect(() => {
    const update = () => setOn(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);
  if (typeof document === 'undefined' || !document.fullscreenEnabled) return null;
  return (
    <button
      type="button"
      className={`mute ${className}`}
      aria-pressed={on}
      aria-label={on ? '全画面を終了する' : '全画面で遊ぶ'}
      title={on ? '全画面を終了' : '全画面'}
      onClick={() => {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen().catch(() => {});
      }}
    >
      {on ? '⤡' : '⤢'}
    </button>
  );
}
