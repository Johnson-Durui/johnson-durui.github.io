import { StrictMode, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './portfolio/site.css';

/** Two sections of the first version of this site are gone. Old links lead to what replaced them. */
const moved = new Map([['#agents', '#projects'], ['#architecture', '#method']]);
const place = moved.get(location.hash);
if (place) history.replaceState(history.state, '', place);

function RestoreFragment() {
  useLayoutEffect(() => {
    if (!location.hash || location.hash === '#quantum-stage') return;
    const id = location.hash.slice(1);
    document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
  }, []);
  return null;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <RestoreFragment />
  </StrictMode>,
);
