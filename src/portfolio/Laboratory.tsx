import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, RotateCcw } from 'lucide-react';
import { applyQuantumGate, computeQuantumReadout, relativeIntensity } from '../engine/quantumMath';
import type { Locale } from '../types/site';
import { profile } from './content';
import './laboratory.css';

import Optics from './Optics';

const base = profile + '/QuantumVista-QShield/tree/main/';
const degree = Math.PI / 180;
const gates = ['H', 'X', 'Z', 'T'] as const;
const preset = [0, 90, 180] as const;

function Angle({ name, value, max = 360, onChange }: {
  name: string; value: number; max?: number; onChange: (value: number) => void;
}) {
  const degrees = Math.round(value / degree);
  return (
    <label className="angle">
      <span>{name}</span><b>{degrees}°</b>
      <input type="range" aria-label={name} min={0} max={max} step={1}
        value={degrees} aria-valuetext={degrees + '°'}
        onChange={event => onChange(event.target.valueAsNumber * degree)} />
    </label>
  );
}

export function Laboratory({ locale, reduced }: { locale: Locale; reduced: boolean }) {
  const zh = locale === 'zh';
  const [light, setLight] = useState(true);
  const [phase, setPhase] = useState(60 * degree);
  const [{ thetaRad, phiRad }, setAngles] = useState({ thetaRad: 60 * degree, phiRad: 30 * degree });
  const { probZero, probOne } = computeQuantumReadout(thetaRad, phiRad);
  const field = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNear(true);
        observer.disconnect();
      }
    }, { rootMargin: '450px' });
    observer.observe(field.current!);
    return () => observer.disconnect();
  }, []);

  const title = zh ? '互动实验室' : 'Interactive lab';
  const lightTitle = zh ? '光的干涉' : 'Interference';
  const atomTitle = zh ? '单量子比特' : 'One qubit';
  const brightness = relativeIntensity(phase);
  const phaseText = Math.abs(phase - Math.PI) < .0001
    ? zh ? '波峰恰好遇上波谷。两束等强相干光在中心完全抵消。' : 'A crest meets a trough. The two equal beams cancel out at the center.'
    : brightness > .99999
      ? zh ? '波峰和波峰重合。两束等强相干光叠加，中心亮度达到最大。' : 'Crest meets crest. The two equal beams make the center as bright as possible.'
      : zh ? '拖动滑块，改变两束等强相干光的相位差。试试 180°，看圆心会发生什么。' : 'Change the phase difference between two equally bright coherent beams. Try 180° and watch the center.';

  return (
    <section className="laboratory inset" id="quantum" aria-label={title} ref={field}>
      <div className="lab-bar">
        <h2>{zh ? '互动实验室' : <>Interactive <em>lab</em></>}</h2>
        <div className="experiments" role="group" aria-label={zh ? '选择实验' : 'Choose experiment'}>
          <button type="button" aria-pressed={light} onClick={() => setLight(true)}>{lightTitle}</button>
          <button type="button" aria-pressed={!light} onClick={() => setLight(false)}>{atomTitle}</button>
        </div>
      </div>
      <div className="experiment">
        <div className="hypothesis" key={String(light)}>
          {light ? <>
            <h3>{zh ? <>两束光相遇，<br />一定会更亮吗？</> : <>When light meets light,<br />is it always brighter?</>}</h3>
            <p>{phaseText}</p>
          </> : <>
            <h3>{zh ? <>测量一个量子比特，<br />会得到 0 还是 1？</> : <>Measure a qubit.<br />Will you get 0 or 1?</>}</h3>
            <p>{zh ? '在计算基下，极角 θ 决定测量结果的概率。改变相位 φ，再按 H 门，看看概率如何变化。' : 'The polar angle θ sets the probabilities in the computational basis. Change φ, then apply H to see the effect of phase.'}</p>
          </>}
        </div>
        <div className="parameters">
          {light ? <>
            <Angle name={zh ? '相位差 Δφ' : 'Phase difference Δφ'} value={phase} onChange={setPhase} />
            <div className="lab-buttons">
              {preset.map((n, i) => <button type="button" key={n} aria-pressed={Math.abs(phase % (Math.PI * 2) - n * degree) < .0001}
                onClick={() => setPhase(n * degree)}>
                {n}°<span>{(zh ? ['同相', '正交', '反相'] : ['In phase', 'Quarter', 'Opposite'])[i]}</span>
              </button>)}
            </div>
          </> : <>
            <Angle name={zh ? '极角 θ' : 'Polar angle θ'} value={thetaRad} max={180}
              onChange={theta => setAngles({ thetaRad: theta, phiRad })} />
            <Angle name={zh ? '相位 φ' : 'Phase φ'} value={phiRad}
              onChange={phi => setAngles({ thetaRad, phiRad: phi })} />
            <div className="lab-buttons gates">
              {gates.map(gate => <button type="button" key={gate} aria-label={gate + (zh ? ' 门' : ' gate')}
                onClick={() => setAngles(applyQuantumGate(gate, thetaRad, phiRad))}>{gate}</button>)}
              <button type="button" aria-label={zh ? '重置到零态' : 'Reset to zero'}
                onClick={() => setAngles(applyQuantumGate('reset', thetaRad, phiRad))}><RotateCcw size={16} /></button>
            </div>
          </>}
        </div>
        <figure className="field">
          <div className="instrument">
            {near && <Optics light={light} phase={phase} theta={thetaRad} phi={phiRad} reduced={reduced} />}
          </div>
          <figcaption>
            <output aria-live="polite">
              {light ? <>{zh ? '中心相对光强' : 'Intensity at center'} <strong>{Number((brightness * 100).toFixed(1))}%</strong></>
                : <>P(0) <strong>{Number((probZero * 100).toFixed(1))}%</strong> P(1) <strong>{Number((probOne * 100).toFixed(1))}%</strong></>}
            </output>
            <span>{light ? 'cos²(Δφ / 2)' : (zh ? '布洛赫球' : 'Bloch sphere')}</span>
          </figcaption>
        </figure>
      </div>
      <div className="lab-notes">
        <span>{zh ? '相关开源项目' : 'Related code'}</span>
        <a href={base + '01-quantum-cloud-platform'} target="_blank" rel="noreferrer">QuantumVista <ArrowUpRight size={16} /></a>
        <a href={base + '02-pqc-security-platform'} target="_blank" rel="noreferrer">QShield <ArrowUpRight size={16} /></a>
      </div>
    </section>
  );
}
