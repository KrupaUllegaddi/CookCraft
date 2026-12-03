import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Installable, offline-capable web app. Skipped inside the Capacitor shell,
// which already ships the assets locally.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const isNative = Boolean(window.Capacitor?.isNativePlatform?.());
  if (!isNative) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
        .catch(() => {});
    });
  }
}
