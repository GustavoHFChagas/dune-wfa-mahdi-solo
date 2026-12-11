import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createGameController } from './controllers/game_controller';
import { createIndexedDbStorage } from './diplomat/storage_out';
import { App } from './diplomat/ui_in/App';
import './diplomat/ui_in/styles.css';

const storage = createIndexedDbStorage();
const controller = createGameController(storage);

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <App controller={controller} />
    </StrictMode>,
  );
}
