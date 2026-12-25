import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {LanguageProvider} from './context/LanguageContext.tsx';
import './index.css';

if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const msg = String((event.reason as Error)?.message || event.reason || '');
    if (msg.includes('WebSocket closed without opened') || msg.includes('failed to connect to websocket')) {
      event.preventDefault();
    }
  });
}

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    // Dedicated PWA worker (/pwa-sw.js); Monetag's /sw.js remains preserved in /public/sw.js
    navigator.serviceWorker
      .register('/pwa-sw.js', { scope: '/' })
      .then((reg) => reg.update().catch(() => undefined))
      .catch(() => {
        // Ignore service worker registration errors in restricted sandboxes
      });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </StrictMode>,
);
