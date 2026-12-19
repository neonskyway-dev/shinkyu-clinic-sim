import { useEffect, useState } from 'react';
import { AppointmentList } from './AppointmentList';
import { DaySummary } from './DaySummary';
import { Disclaimer } from './Disclaimer';
import { LedgerPanel } from './LedgerPanel';
import { ReviewStars } from './ReviewStars';
import { RecordPanel } from './RecordPanel';
import { BranchPanel } from './BranchPanel';
import { StatCard } from './StatCard';
import { UpgradeShop } from './UpgradeShop';
import { todaysAppointments } from '../game/day';
import { formatMoney } from '../game/format';
import { getNextRank, getRank } from '../game/rules';
import { useGame } from '../state/GameContext';
import { sfx } from '../audio/sfx';
import { GuidePanel } from './GuidePanel';
import { skillPoints } from '../game/growth';
import { ClinicPanel } from './ClinicPanel';
import { KpiPanel } from './KpiPanel';
import { MemoPanel } from './MemoPanel';
import { PolicyPanel } from './PolicyPanel';
import { CloudPanel } from './CloudPanel';
import { useCloud } from '../state/CloudContext';

export type LedgerTab = 'today' | 'manage' | 'policy' | 'shop' | 'reviews' | 'memo' | 'guide' | 'system';

const TABS: { id: LedgerTab; label: string }[] = [
  { id: 'today', label: '予約' },
  { id: 'manage', label: '経営' },
  { id: 'policy', label: '方針' },
  { id: 'shop', label: '院づくり' },
  { id: 'reviews', label: '記録' },
  { id: 'memo', label: 'メモ' },
  { id: 'guide', label: '手引き' },
  { id: 'system', label: 'その他' },
];

/** 院内から開く「帳簿」。予約・経営・設備・口コミをタブで切り替える。 */
export function LedgerMenu({ onClose, initialTab = 'today' }: { onClose: () => void; initialTab?: LedgerTab }) {
  const { state, dispatch } = useGame();
  const cloud = useCloud();
  const [tab, setTab] = useState<LedgerTab>(initialTab);
  const { clinic } = state;
  const appointments = todaysAppointments(state);
  const rank = getRank(clinic.rankLevel);
  const req = getNextRank(clinic.rankLevel)?.requirement;
  const remaining = appointments.filter((a) => a.status !== 'treated').length;
  const treated = appointments.filter((a) => state.treatments[a.id]).map((a) => state.treatments[a.id]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);

  const choose = (id: LedgerTab) => {
    if (id !== tab) sfx.select();
    setTab(id);
  };

  const reset = () => {
    if (window.confirm('保存データ（クラウドの記録もふくむ）を削除して、最初からやり直しますか？この操作は取り消せません。')) {
      void cloud.clearCloud();
      dispatch({ type: 'resetGame' });
    }
  };

  return (
    <div className="book" role="dialog" aria-modal="true" aria-labelledby="book-title" onClick={onClose}>
      <div className="book__card" onClick={(e) => e.stopPropagation()}>
        <div className="book__head">
          <h2 id="book-title" className="book__title">帳簿</h2>
          <button type="button" className="book__close" onClick={onClose} aria-label="帳簿を閉じる">×</button>
        </div>
        <div className="book__tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={`book__tab${tab === t.id ? ' is-active' : ''}`}
              onClick={() => choose(t.id)}
            >
              {t.label}
              {t.id === 'reviews' && skillPoints(state) > 0 && <i className="book__dot" aria-label="身につけられる力があります" />}
            </button>
          ))}
        </div>
        <div className="book__page" role="tabpanel">
          {tab === 'today' && (
            <>
              <p className="book__lead">
                {remaining > 0 ? `本日の予約は残り ${remaining} 名です。` : '本日の予約はすべて終了しました。おつかれさまでした。'}
              </p>
              <AppointmentList appointments={appointments} />
              {remaining === 0 && treated.length > 0 && <DaySummary treatments={treated} />}
            </>
          )}
          {tab === 'manage' && (
            <>
              <dl className="stats">
                <StatCard label="所持金" value={formatMoney(clinic.money)} />
                <StatCard label="来院患者数" value={<>{clinic.totalPatients}<small> 名</small></>} note="累計" />
                <StatCard
                  label="施設ランク"
                  value={<>Lv.{rank.level}</>}
                  note={
                    <>
                      {rank.label}
                      {req && <span className="stat-card__next">次：来院{req.patients}名・口コミ{req.review.toFixed(1)}以上</span>}
                    </>
                  }
                />
                <StatCard
                  label="口コミ評価"
                  value={<ReviewStars average={clinic.review.average} count={clinic.review.count} />}
                  note={clinic.review.count > 0 ? `${clinic.review.count} 件` : 'まだありません'}
                />
              </dl>
              <KpiPanel />
              <LedgerPanel />
            </>
          )}
          {tab === 'policy' && <PolicyPanel />}
          {tab === 'memo' && <MemoPanel />}
          {tab === 'shop' && (
            <>
              <ClinicPanel onMoved={onClose} />
              <BranchPanel />
              <UpgradeShop />
            </>
          )}
          {tab === 'reviews' && <RecordPanel />}
          {tab === 'guide' && <GuidePanel />}
          {tab === 'system' && (
            <div className="book__system">
              <Disclaimer />
              <CloudPanel />
              {state.chapterDone && (
                <div className="retire">
                  <p><b>院長を引退する</b></p>
                  <p className="muted">ここまでの歩みで、結末が決まります。経営メモ・実績・院長の経験の半分を引きついで、2周目を始められます。</p>
                  <button
                    type="button"
                    className="btn btn--small"
                    onClick={() => {
                      if (window.confirm('院長を引退して、結末を見ますか？（この院の営業は、ここで終わります）')) dispatch({ type: 'retire' });
                    }}
                  >
                    引退して、結末を見る
                  </button>
                </div>
              )}
              <button type="button" className="btn btn--ghost btn--small" onClick={reset}>
                データを削除して最初から
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
