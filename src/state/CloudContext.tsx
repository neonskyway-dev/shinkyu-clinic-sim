import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { artifactBackend, type CloudBackend, type CloudMeta } from './cloud';
import { useGame } from './GameContext';
import { localSavedAt, markLocalSavedAt, localSaveStorage } from './storage';
import { CloudPrompt } from '../components/CloudPrompt';

export type CloudStatus = 'off' | 'checking' | 'ready' | 'saving' | 'saved' | 'error';

interface CloudValue {
  status: CloudStatus;
  /** クラウドにある記録の要約（なければ null） */
  meta: CloudMeta | null;
  /** 最後にクラウドへ保存した時刻 */
  lastSavedAt: number | null;
  /** いまの記録をクラウドへ保存する */
  saveNow(): Promise<void>;
  /** クラウドの記録に置き換える。読めたら true */
  loadFromCloud(): Promise<boolean>;
  /** クラウドの記録を消す（最初からやり直すとき） */
  clearCloud(): Promise<void>;
}

const CloudContext = createContext<CloudValue | null>(null);

/** 変更のあと、まとめて保存するまでの待ち時間 */
const SAVE_DELAY = 3000;
/** この差までは「同じ時刻」とみなす */
const SAME = 1000;

export function CloudProvider({
  children,
  backendFactory = artifactBackend,
}: {
  children: ReactNode;
  backendFactory?: () => Promise<CloudBackend | null>;
}) {
  const { state, dispatch } = useGame();
  const [status, setStatus] = useState<CloudStatus>('checking');
  const [meta, setMeta] = useState<CloudMeta | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  /** 起動時に、クラウドのほうが新しいと分かったときの確認 */
  const [prompt, setPrompt] = useState<CloudMeta | null>(null);
  const [syncOn, setSyncOn] = useState(false);
  const [loading, setLoading] = useState(false);

  /** 起動した時点の、このブラウザの保存時刻（起動直後の自動保存で上書きされる前に控えておく） */
  const startSavedAt = useRef(localSavedAt());
  const backend = useRef<CloudBackend | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  /** クラウドと同じ内容だと分かっている状態（同じものは保存し直さない） */
  const synced = useRef<unknown>(null);
  const adopt = useRef(false);
  const busy = useRef<Promise<void> | null>(null);

  const flush = useCallback(async () => {
    const b = backend.current;
    if (!b) return;
    while (busy.current) await busy.current; // 一度に書くのは1つだけ
    const s = stateRef.current;
    if (!s.initialized || s === synced.current) return;
    const run = (async () => {
      setStatus('saving');
      try {
        const at = localSavedAt() || Date.now();
        const m = await b.write(s, at);
        synced.current = s;
        setMeta(m);
        setLastSavedAt(Date.now());
        setStatus('saved');
      } catch {
        setStatus('error');
      }
    })();
    busy.current = run;
    await run;
    busy.current = null;
  }, []);

  const loadMeta = useCallback(async (m: CloudMeta): Promise<boolean> => {
    const b = backend.current;
    if (!b) return false;
    setLoading(true);
    try {
      const loaded = await b.readState(m);
      if (!loaded) {
        setStatus('error');
        return false;
      }
      adopt.current = true;
      markLocalSavedAt(m.savedAt);
      dispatch({ type: 'loadSave', state: loaded });
      return true;
    } catch {
      setStatus('error');
      return false;
    } finally {
      setLoading(false);
    }
  }, [dispatch]);

  // 起動時：クラウドの記録を確かめる
  useEffect(() => {
    let dead = false;
    void navigator.storage?.persist?.().catch(() => undefined); // ブラウザに、記録を消さないよう頼む
    (async () => {
      const b = await backendFactory();
      if (dead) return;
      if (!b) {
        setStatus('off');
        return;
      }
      backend.current = b;
      try {
        const m = await b.readMeta();
        if (dead) return;
        setMeta(m);
        const s = stateRef.current;
        if (m && m.savedAt > startSavedAt.current + SAME) {
          if (!s.initialized) {
            // まだ始めていないなら、そのまま続きから
            if (await loadMeta(m)) setStatus('saved');
            setSyncOn(true);
          } else {
            setPrompt(m); // どちらを使うか、選んでもらう（それまで自動の保存は止めておく）
            setStatus('ready');
          }
          return;
        }
        if (m) synced.current = s; // このブラウザと同じ記録なので、保存し直さない
        setStatus(m ? 'saved' : 'ready');
        setSyncOn(true);
      } catch {
        if (!dead) setStatus('error');
      }
    })();
    return () => {
      dead = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 記録が変わったら、少し待ってクラウドへ保存する
  useEffect(() => {
    if (adopt.current) {
      adopt.current = false;
      synced.current = state;
      return;
    }
    if (!syncOn || !state.initialized || state === synced.current) return;
    const t = window.setTimeout(() => void flush(), SAVE_DELAY);
    return () => window.clearTimeout(t);
  }, [state, syncOn, flush]);

  // ウインドウを閉じる・隠すときは、待たずに保存する
  useEffect(() => {
    if (!syncOn) return;
    const onHide = () => {
      if (document.visibilityState === 'hidden') void flush();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onHide as () => void);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onHide as () => void);
    };
  }, [syncOn, flush]);

  const value = useMemo<CloudValue>(
    () => ({
      status,
      meta,
      lastSavedAt,
      async saveNow() {
        if (!backend.current) return;
        localSaveStorage.save(stateRef.current); // このブラウザの保存時刻を、いまにそろえる
        synced.current = null;
        setSyncOn(true);
        await flush();
      },
      async loadFromCloud() {
        const m = meta ?? (await backend.current?.readMeta()) ?? null;
        if (!m) return false;
        const ok = await loadMeta(m);
        if (ok) {
          setSyncOn(true);
          setStatus('saved');
        }
        return ok;
      },
      async clearCloud() {
        try {
          await backend.current?.clear();
          setMeta(null);
          synced.current = null;
        } catch {
          setStatus('error');
        }
      },
    }),
    [status, meta, lastSavedAt, flush, loadMeta],
  );

  return (
    <CloudContext.Provider value={value}>
      {children}
      {prompt && (
        <CloudPrompt
          meta={prompt}
          local={state}
          loading={loading}
          onLoad={async () => {
            if (await loadMeta(prompt)) {
              setPrompt(null);
              setSyncOn(true);
              setStatus('saved');
            }
          }}
          onKeepLocal={() => {
            setPrompt(null);
            synced.current = null;
            setSyncOn(true);
          }}
        />
      )}
    </CloudContext.Provider>
  );
}

export function useCloud(): CloudValue {
  const ctx = useContext(CloudContext);
  if (!ctx) throw new Error('useCloud は CloudProvider の内側で使用してください');
  return ctx;
}
