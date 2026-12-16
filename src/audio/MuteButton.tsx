import { useEffect, useState } from 'react';
import { sfx } from './sfx';

export function MuteButton({ className = '' }: { className?: string }) {
  const [muted, setMuted] = useState(sfx.isMuted());
  useEffect(() => {
    const off = sfx.subscribe(setMuted);
    return () => {
      off();
    };
  }, []);
  return (
    <button
      type="button"
      className={`mute ${className}`}
      aria-pressed={muted}
      aria-label={muted ? '効果音をオンにする' : '効果音をオフにする'}
      onClick={() => {
        sfx.setMuted(!muted);
        if (muted) sfx.select();
      }}
    >
      {muted ? '🔇' : '🔊'}
    </button>
  );
}
