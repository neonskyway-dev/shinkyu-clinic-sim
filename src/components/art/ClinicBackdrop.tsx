import { useId } from 'react';

export type BackdropScene = 'reception' | 'room';

/**
 * 鍼灸院の背景イラスト（SVG）。白壁・木の床・障子風の窓で、落ち着いた院内を描く。
 * 将来、写真やイラスト素材に差し替える場合はこのコンポーネントの中身だけ変える。
 */
export function ClinicBackdrop({ scene }: { scene: BackdropScene }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      className="backdrop"
      viewBox="0 0 800 240"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${uid}w`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbf8f2" />
          <stop offset="1" stopColor="#efe6d6" />
        </linearGradient>
        <linearGradient id={`${uid}f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d2b48c" />
          <stop offset="1" stopColor="#b8956a" />
        </linearGradient>
        <radialGradient id={`${uid}l`} cx=".25" cy=".3" r=".7">
          <stop offset="0" stopColor="#fff" stopOpacity=".7" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 壁と床 */}
      <rect width="800" height="240" fill={`url(#${uid}w)`} />
      <rect y="176" width="800" height="64" fill={`url(#${uid}f)`} />
      <g stroke="#a98259" strokeWidth="1" opacity=".35">
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M0 ${188 + i * 15}H800`} />
        ))}
        {[60, 180, 330, 470, 610, 740].map((x, i) => (
          <path key={x} d={`M${x} ${i % 2 ? 176 : 191}v${i % 2 ? 15 : 15}`} />
        ))}
      </g>
      <rect y="172" width="800" height="6" fill="#8a6a47" opacity=".5" />

      {/* 障子風の窓 */}
      <g transform="translate(70 28)">
        <rect width="170" height="120" rx="3" fill="#fffdf8" stroke="#b89a74" strokeWidth="5" />
        <g stroke="#b89a74" strokeWidth="2.5">
          <path d="M57 0v120M113 0v120M0 40h170M0 80h170" />
        </g>
        <rect width="170" height="120" fill={`url(#${uid}l)`} />
      </g>

      {scene === 'reception' ? (
        <>
          {/* 受付カウンター */}
          <g transform="translate(330 104)">
            <rect width="250" height="76" rx="4" fill="#caa87c" />
            <rect y="0" width="250" height="10" fill="#e1c7a0" />
            <path d="M0 24h250" stroke="#a98259" opacity=".4" />
            <rect x="170" y="-26" width="46" height="28" rx="2" fill="#f4efe6" stroke="#b9ab97" />
            <path d="M178 -18h30M178 -11h22" stroke="#b9ab97" strokeWidth="2" />
          </g>
          {/* 壁掛けの木札 */}
          <g transform="translate(400 40)">
            <rect width="110" height="34" rx="3" fill="#8a6a47" />
            <rect x="4" y="4" width="102" height="26" rx="2" fill="none" stroke="#e1c7a0" opacity=".7" />
          </g>
          {/* 待合のベンチ */}
          <g transform="translate(620 126)">
            <rect width="130" height="14" rx="3" fill="#b88f60" />
            <rect x="12" y="14" width="8" height="40" fill="#8a6a47" />
            <rect x="110" y="14" width="8" height="40" fill="#8a6a47" />
          </g>
        </>
      ) : (
        <>
          {/* 施術ベッド */}
          <g transform="translate(330 120)">
            <rect x="0" y="0" width="270" height="26" rx="8" fill="#fbf9f4" stroke="#d8ccb8" />
            <rect x="0" y="26" width="270" height="10" rx="3" fill="#ddd0ba" />
            <rect x="24" y="36" width="10" height="26" fill="#8a6a47" />
            <rect x="236" y="36" width="10" height="26" fill="#8a6a47" />
            <rect x="12" y="-10" width="66" height="14" rx="7" fill="#e8f0e8" stroke="#c6d5c6" />
          </g>
          {/* 棚 */}
          <g transform="translate(640 60)">
            <rect width="110" height="6" fill="#8a6a47" />
            <rect x="14" y="-26" width="22" height="26" rx="3" fill="#e7eee6" stroke="#c6d5c6" />
            <rect x="44" y="-18" width="18" height="18" rx="3" fill="#f6ecd9" stroke="#e0cfae" />
            <rect x="0" y="48" width="110" height="6" fill="#8a6a47" />
            <rect x="20" y="28" width="30" height="20" rx="2" fill="#fff" stroke="#d8ccb8" />
          </g>
        </>
      )}

      {/* 観葉植物 */}
      <g transform="translate(26 120)">
        <path d="M24 56c-14-18-18-34-8-52 4 18 12 30 8 52zM26 56c2-22 10-36 24-46-2 20-10 36-24 46zM25 56c-2-16 0-28 4-40 8 14 8 28-4 40z" fill="#7a9a7e" />
        <path d="M10 56h32l-4 22H14z" fill="#e9dfcf" stroke="#cdbfa8" />
      </g>

      {/* ペンダントライト */}
      <g>
        <path d="M600 0v38" stroke="#8a6a47" strokeWidth="2" />
        <path d="M580 62q20-30 40 0z" fill="#f6ecd9" stroke="#d9c7a3" />
        <ellipse cx="600" cy="64" rx="22" ry="3" fill="#fff4d6" opacity=".9" />
      </g>
    </svg>
  );
}
