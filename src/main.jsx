import { StrictMode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import App, { loadOpened } from './App.jsx';
import { ErrorBoundary } from './components/ui.jsx';
import './style.css';

const recover = () => {
  try { localStorage.removeItem('feed'); } catch {}
  location.assign('/');
};

const root = document.getElementById('root');
const app = (
  <StrictMode>
    <ErrorBoundary label="Reset and reload" onReset={recover}>
      <App />
    </ErrorBoundary>
  </StrictMode>
);

// Teardowns, Rewind and About arrive with their text already on screen (worker/index.js). It stays until the app can
// draw the same page in one go, and a reader who has started scrolling stays where they are.
if (root.dataset.pre) {
  Promise.resolve(loadOpened()).then(() => {
    const y = window.scrollY;
    flushSync(() => createRoot(root).render(app));
    root.removeAttribute('data-pre');
    root.removeAttribute('class');
    window.scrollTo(0, y);
  });
} else createRoot(root).render(app);
