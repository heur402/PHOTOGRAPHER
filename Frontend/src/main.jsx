import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Apply saved theme before first render to avoid flash
;(() => {
  const t = localStorage.getItem('app_theme') || 'light';
  const resolved = t === 'system'
    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : t;
  if (resolved === 'dark') document.documentElement.classList.add('dark');
  const accent = localStorage.getItem('app_accent');
  if (accent) document.documentElement.style.setProperty('--color-brand', accent);
})();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
