import { StrictMode, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { Rescue } from './portfolio/Rescue';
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
    <Rescue fallback={<p className="page-message" role="alert">
      页面没能完整打开，刷新一次通常就好。<br />Something did not load. Refreshing usually fixes it.<br />
      <a href="./">刷新 / Refresh</a> · <a href="https://github.com/Johnson-Durui">GitHub</a>
    </p>}>
      <App />
      <RestoreFragment />
    </Rescue>
  </StrictMode>,
);
