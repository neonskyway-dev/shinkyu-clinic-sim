import { createContext, useContext, useEffect, useReducer, type Dispatch, type ReactNode } from 'react';
import type { GameState } from '../types/game';
import { createInitialState, gameReducer, newSeed, withSchedule, type GameAction } from './reducer';
import { localSaveStorage, type SaveStorage } from './storage';

interface GameContextValue {
  state: GameState;
  dispatch: Dispatch<GameAction>;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({
  children,
  storage = localSaveStorage,
}: {
  children: ReactNode;
  storage?: SaveStorage;
}) {
  const [state, dispatch] = useReducer(gameReducer, undefined, () => {
    const saved = storage.load();
    return saved ? withSchedule(saved) : createInitialState('normal', newSeed());
  });

  useEffect(() => {
    storage.save(state);
  }, [state, storage]);

  return <GameContext.Provider value={{ state, dispatch }}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame は GameProvider の内側で使用してください');
  return ctx;
}
