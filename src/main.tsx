import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register offline-first PWA Service Worker for Windows Desktop & serverless execution
try {
  registerSW({
    immediate: true,
    onOfflineReady() {
      window.dispatchEvent(new CustomEvent('auresta-offline-ready'));
    },
  });
} catch {
  // Ignore in non-SW environments
}

// Tier-1 Google Maps Platform quota & auth failure detection
(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  const isMapsQuota =
    msg.includes('OverQuotaMapError') ||
    (msg.includes('QuotaExceededError') && /maps|google|gmp/i.test(msg));
  if (isMapsQuota) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

createRoot(document.getElementById('root')!).render(<App />);
