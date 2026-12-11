import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createGameController } from './controllers/game_controller';
import { createBrowserRng } from './diplomat/rng_out';
import { createIndexedDbStorage } from './diplomat/storage_out';
import { App } from './diplomat/ui_in/App';
import './diplomat/ui_in/styles.css';

const storage = createIndexedDbStorage();
const rng = createBrowserRng();
const controller = createGameController(storage, rng);

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <App controller={controller} />
    </StrictMode>,
  );
}
