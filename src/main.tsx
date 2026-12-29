import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {initLocalDb} from './lib/localDb';
import './index.css';

async function bootstrap() {
  await initLocalDb();
  const {default: App} = await import('./App.tsx');
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void bootstrap();
