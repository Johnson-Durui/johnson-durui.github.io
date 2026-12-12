import './styles/tokens.css';
import { useCallback, useState } from 'react';
import { AtelierPaperGrain, FlowStudioDrawer, OpticalXRayStage, TopNav } from './components';
import { FlowPreviewProvider } from './context/FlowPreviewContext';
import {
  AgentSystemsSection,
  FlagshipSpotlightSection,
  HeroStageSection,
  ProjectsPreviewSection,
  QuantumLabSection,
  RoboticsChamberSection,
  SiteFooter,
} from './sections';
import type { Locale, StageMode } from './types/site';

/** Superposition default (theta = 90 deg, phi = 45 deg) so the Bloch vector reads as live on first paint. */
const DEFAULT_THETA_RAD = Math.PI / 2;
const DEFAULT_PHI_RAD = Math.PI / 4;

export function App() {
  const [locale, setLocale] = useState<Locale>('zh');
  const [stageMode, setStageMode] = useState<StageMode>('bloch');
  const [thetaRad, setThetaRad] = useState<number>(DEFAULT_THETA_RAD);
  const [phiRad, setPhiRad] = useState<number>(DEFAULT_PHI_RAD);

  // Single shared quantum state: Hero gates and Quantum Lab sliders both drive the 3D Bloch stage.
  const handleQuantumAnglesChange = useCallback((nextTheta: number, nextPhi: number) => {
    setThetaRad(nextTheta);
    setPhiRad(nextPhi);
  }, []);

  return (
    <FlowPreviewProvider>
      <div
        className="min-h-dvh w-full"
        lang={locale === 'zh' ? 'zh-CN' : 'en'}
        style={{ backgroundColor: 'var(--bg-vacuum)', color: 'var(--text-primary)' }}
      >
        <TopNav locale={locale} onLocaleChange={setLocale} />
        <AtelierPaperGrain />
        <main>
          <HeroStageSection
            locale={locale}
            stageMode={stageMode}
            onStageModeChange={setStageMode}
            thetaRad={thetaRad}
            phiRad={phiRad}
            onQuantumAnglesChange={handleQuantumAnglesChange}
          />
          <FlagshipSpotlightSection locale={locale} />
          <ProjectsPreviewSection locale={locale} />
          <QuantumLabSection
            locale={locale}
            thetaRad={thetaRad}
            phiRad={phiRad}
            onAnglesChange={handleQuantumAnglesChange}
          />
          <AgentSystemsSection locale={locale} />
          <RoboticsChamberSection
            locale={locale}
            xrayStage={<OpticalXRayStage locale={locale} />}
          />
        </main>
        <SiteFooter locale={locale} />
        <FlowStudioDrawer locale={locale} />
      </div>
    </FlowPreviewProvider>
  );
}

export default App;
