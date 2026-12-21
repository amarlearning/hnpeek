import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { ErrorBoundary } from './components/ui.jsx';
import './style.css';

const recover = () => {
  try { localStorage.removeItem('feed'); } catch {}
  location.assign('/');
};

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary label="Reset and reload" onReset={recover}>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
