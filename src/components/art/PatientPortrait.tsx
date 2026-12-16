import type { PatientAppearance } from '../../types/patient';

/** 患者の立ち絵（胸から上）。外見データから SVG で描く。 */
export function PatientPortrait({ appearance: a }: { appearance: PatientAppearance }) {
  const back = a.hairStyle === 'bob' || a.hairStyle === 'long';
  return (
    <svg viewBox="0 0 120 120" className="portrait" aria-hidden="true" focusable="false">
      {/* 後ろ髪 */}
      {a.hairStyle === 'bob' && (
        <path d="M33 54C31 26 47 18 60 18s29 8 27 36l1 28c-8 5-17 3-19-2H51c-2 5-11 7-19 2z" fill={a.hair} />
      )}
      {a.hairStyle === 'long' && (
        <path d="M32 54C30 26 46 18 60 18s30 8 28 36l3 50H29z" fill={a.hair} />
      )}
      {a.hairStyle === 'bun' && <circle cx="60" cy="16" r="11" fill={a.hair} />}
      {/* 服・首 */}
      <path d="M8 120c2-26 24-36 52-36s50 10 52 36z" fill={a.clothes} />
      <path d="M48 84c4 8 20 8 24 0l-4-12H52z" fill={a.skin} />
      <path d="M52 72h16v6c-5 3-11 3-16 0z" fill="#000" opacity=".07" />
      {/* 顔 */}
      <ellipse cx="60" cy="52" rx="24" ry="28" fill={a.skin} />
      {/* 前髪 */}
      {a.hairStyle === 'parted' ? (
        <path d="M35 50C33 28 46 21 60 21s27 7 25 29c-5-8-12-13-21-15-8 6-17 11-29 15z" fill={a.hair} />
      ) : a.hairStyle === 'short' ? (
        <path d="M36 48C34 28 46 20 60 20s26 8 24 28c-6-9-14-13-24-13S42 39 36 48z" fill={a.hair} />
      ) : (
        <path d="M35 52C33 30 46 22 60 22s27 8 25 30c-6-10-14-15-24-17-9 5-16 11-26 17z" fill={a.hair} />
      )}
      {back && <path d="M35 52c0 6 1 12 3 18-3-6-4-12-3-18z" fill={a.hair} />}
      {/* 目・眉・口・頬 */}
      <g fill="#3a2f2a">
        <ellipse cx="50" cy="56" rx="2.3" ry="2.8" />
        <ellipse cx="70" cy="56" rx="2.3" ry="2.8" />
      </g>
      <g stroke="#3a2f2a" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity=".75">
        <path d="M44 48q6-3 11-1" />
        <path d="M65 47q5-2 11 1" />
        <path d="M54 70q6 4 12 0" stroke="#a45a4c" strokeWidth="1.8" />
      </g>
      <circle cx="43" cy="65" r="4.5" fill="#e8998d" opacity=".25" />
      <circle cx="77" cy="65" r="4.5" fill="#e8998d" opacity=".25" />
      {a.glasses && (
        <g fill="none" stroke="#4a3f38" strokeWidth="1.6">
          <circle cx="50" cy="56" r="8" />
          <circle cx="70" cy="56" r="8" />
          <path d="M58 56h4" />
        </g>
      )}
    </svg>
  );
}
