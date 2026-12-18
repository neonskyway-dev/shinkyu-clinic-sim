import { useState } from 'react';
import { formatMoney } from '../game/format';
import type { DailyLedger } from '../types/game';

const signed = (n: number) => `${n >= 0 ? '+' : '−'}${formatMoney(Math.abs(n))}`;

/**
 * 日ごとの収支の棒グラフ（1系列）。黒字は基準線の上、赤字は下に伸びる（向きで区別し、色には頼らない）。
 * 棒にふれると、その日の内訳が出る。同じ数字は下の表にもある。
 */
export function ProfitChart({ rows }: { rows: readonly DailyLedger[] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (rows.length < 2) return null;
  const W = 320;
  const H = 132;
  const padL = 34;
  const padR = 6;
  const top = 10;
  const bottom = 18;
  const max = Math.max(1, ...rows.map((l) => l.profit));
  const min = Math.min(0, ...rows.map((l) => l.profit));
  const span = max - min;
  const y = (v: number) => top + ((max - v) / span) * (H - top - bottom);
  const band = (W - padL - padR) / rows.length;
  const bar = Math.min(24, Math.max(3, band - 2));
  const zero = y(0);
  const unit = (v: number) => (Math.abs(v) >= 10_000 ? `${Math.round(v / 10_000)}万` : `${Math.round(v / 1000)}千`);
  const h = hover !== null ? rows[hover] : null;
  return (
    <figure className="pchart">
      <figcaption className="pchart__cap">日ごとの収支（直近 {rows.length} 日）</figcaption>
      <div className="pchart__plot">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`日ごとの収支の棒グラフ。直近${rows.length}日。くわしい数字は下の表にあります。`} onPointerLeave={() => setHover(null)}>
          <line x1={padL} x2={W - padR} y1={y(max)} y2={y(max)} className="pchart__grid" />
          {min < 0 && <line x1={padL} x2={W - padR} y1={y(min)} y2={y(min)} className="pchart__grid" />}
          <text x={padL - 4} y={y(max) + 3} className="pchart__tick" textAnchor="end">{unit(max)}</text>
          <text x={padL - 4} y={zero + 3} className="pchart__tick" textAnchor="end">0</text>
          {min < 0 && <text x={padL - 4} y={y(min) + 3} className="pchart__tick" textAnchor="end">−{unit(-min)}</text>}
          {rows.map((l, i) => {
            const x = padL + band * i + (band - bar) / 2;
            const yy = y(l.profit);
            const up = l.profit >= 0;
            const hgt = Math.max(1.5, Math.abs(yy - zero));
            const r = Math.min(4, bar / 2, hgt);
            // 基準線の側は四角、先は丸く
            const d = up
              ? `M${x},${zero} V${zero - hgt + r} Q${x},${zero - hgt} ${x + r},${zero - hgt} H${x + bar - r} Q${x + bar},${zero - hgt} ${x + bar},${zero - hgt + r} V${zero} Z`
              : `M${x},${zero} V${zero + hgt - r} Q${x},${zero + hgt} ${x + r},${zero + hgt} H${x + bar - r} Q${x + bar},${zero + hgt} ${x + bar},${zero + hgt - r} V${zero} Z`;
            return (
              <g key={l.day}>
                <path d={d} className={`pchart__bar${hover === i ? ' is-hover' : ''}`} />
                <rect x={padL + band * i} y={0} width={band} height={H} fill="transparent" onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)} />
              </g>
            );
          })}
          <line x1={padL} x2={W - padR} y1={zero} y2={zero} className="pchart__zero" />
          <text x={padL + band / 2} y={H - 4} className="pchart__tick" textAnchor="middle">{rows[0].day}日</text>
          <text x={W - padR - band / 2} y={H - 4} className="pchart__tick" textAnchor="middle">{rows[rows.length - 1].day}日</text>
        </svg>
        {h && hover !== null && (
          <div className="pchart__tip" style={{ left: `${((padL + band * (hover + 0.5)) / W) * 100}%` }} data-side={hover > rows.length / 2 ? 'left' : 'right'}>
            <b>{h.day}日目{h.closed ? '（休診）' : ''}</b>
            <span>収支 {signed(h.profit)}</span>
            <span>売上 {formatMoney(h.revenue)}／経費 {formatMoney(h.expenses)}</span>
            <span>患者 {h.patients}名</span>
          </div>
        )}
      </div>
    </figure>
  );
}
