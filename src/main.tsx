import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { GameProvider } from './state/GameContext';
import { CloudProvider } from './state/CloudContext';
import './styles/global.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GameProvider>
      <CloudProvider>
        <App />
      </CloudProvider>
    </GameProvider>
  </StrictMode>,
);
