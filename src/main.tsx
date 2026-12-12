import { StrictMode, lazy, Suspense, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './portfolio/site.css';

const query = new URLSearchParams(location.search);
const previous = query.get('archive') === '20261207' || query.get('flow-preview') === '1'
  || ['#agents', '#architecture'].includes(location.hash);
const Archive = lazy(() => import('./Archive').catch(() => ({
  default: () => <div role="alert" className="archive-message">
    <p>旧展厅暂时无法加载。请检查网络或刷新重试。</p>
    <p>The archive could not load. Check your connection and try again.</p>
    <a href="./">返回主页 / Home</a>
  </div>,
})));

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
    {previous ? (
      <Suspense fallback={<p className="archive-message" role="status">正在打开互动展厅…</p>}>
        <Archive />
        <RestoreFragment />
        <a className="archive-exit" href="./">← 返回新站 · 2026.12.07 历史展厅 / Archive</a>
      </Suspense>
    ) : <><App /><RestoreFragment /></>}
  </StrictMode>,
);
