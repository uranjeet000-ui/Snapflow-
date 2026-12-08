import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Auto cache refresh on app boot
if ('caches' in window) {
  caches.keys().then((names) => {
    names.forEach((name) => {
      caches.delete(name);
    });
  }).catch(() => {});
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    registrations.forEach((registration) => {
      registration.unregister();
    });
  }).catch(() => {});
}

createRoot(document.getElementById('root')!).render(<App />);
