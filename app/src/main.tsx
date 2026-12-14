import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/marcellus/latin-400.css';
import '@fontsource/marcellus/latin-ext-400.css';
import '@fontsource/rajdhani/latin-500.css';
import '@fontsource/rajdhani/latin-600.css';
import '@fontsource/rajdhani/latin-700.css';
import '@fontsource/rajdhani/latin-ext-500.css';
import '@fontsource/rajdhani/latin-ext-600.css';
import '@fontsource/rajdhani/latin-ext-700.css';
import { createGameController } from './controllers/game_controller';
import { createBrowserRng } from './diplomat/rng_out';
import { createBrowserSoundPort } from './diplomat/sound_out';
import { createIndexedDbStorage } from './diplomat/storage_out';
import { createBrowserWakeLock } from './diplomat/wake_lock_out';
import { App } from './diplomat/ui_in/App';
import './diplomat/ui_in/styles.css';

const VisionStudioModal = lazy(() =>
  import('./diplomat/vision_in/VisionStudioModal').then((m) => ({
    default: m.VisionStudioModal,
  })),
);

const storage = createIndexedDbStorage();
const rng = createBrowserRng();
const wakeLock = createBrowserWakeLock();
const sound = createBrowserSoundPort();
const controller = createGameController(storage, rng, wakeLock, sound);

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <App
        controller={controller}
        renderVisionModal={(visionProps) =>
          visionProps.open ? (
            <Suspense fallback={null}>
              <VisionStudioModal {...visionProps} controller={controller} />
            </Suspense>
          ) : null
        }
      />
    </StrictMode>,
  );
}
