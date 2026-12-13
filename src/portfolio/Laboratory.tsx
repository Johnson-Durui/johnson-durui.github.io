import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, RotateCcw } from 'lucide-react';
import {
  applyQuantumGate, computeQuantumReadout, gatePath, measureQubit, relativeIntensity, type QuantumGateOperator,
} from '../engine/quantumMath';
import { levelEnergy, meanRadius, orbitalName } from '../engine/orbitals';
import type { Locale } from '../types/site';
import { profile } from './content';
import './laboratory.css';

import Optics from './Optics';

// The two newer experiments carry their own simulations. Fetch each when it is chosen.
const Cloud = lazy(() => import('./Cloud'));
const Murmuration = lazy(() => import('./Murmuration'));

const base = profile + '/QuantumVista-QShield/tree/main/';
const degree = Math.PI / 180;
const gates = ['H', 'X', 'Z', 'T'] as const;
const preset = [0, 90, 180] as const;
const experiments = [
  { id: 'light', zh: '光的干涉', en: 'Interference' },
  { id: 'qubit', zh: '单量子比特', en: 'Qubit' },
  { id: 'atom', zh: '电子云', en: 'Atom' },
  { id: 'flock', zh: '鸟群', en: 'Flock' },
] as const;
type Experiment = typeof experiments[number]['id'];

// The film shows the 3dxy cloud, so the lab opens on it.
const orbitals = [[1, 0, 0], [2, 1, 0], [3, 2, -2], [4, 3, 0]] as const;
const flocks = [
  { zh: '默认', en: 'Default', separation: 1.5, alignment: 1, cohesion: 1 },
  { zh: '不跟随', en: 'No turning', separation: 1.5, alignment: 0, cohesion: 1 },
  { zh: '不靠拢', en: 'No gathering', separation: 1.5, alignment: 1, cohesion: 0 },
] as const;
const signed = (value: number) => (value < 0 ? '−' : '') + Math.abs(value);

function Dial({ name, text, value, min = 0, max, step = 1, onChange }: {
  name: string; text: string; value: number; min?: number; max: number; step?: number; onChange: (value: number) => void;
}) {
  return (
    <label className="angle">
      <span>{name}</span><b>{text}</b>
      <input type="range" aria-label={name} min={min} max={max} step={step} value={value} disabled={max <= min}
        aria-valuetext={text} onChange={event => onChange(event.target.valueAsNumber)} />
    </label>
  );
}

function Angle({ name, value, max = 360, onChange }: {
  name: string; value: number; max?: number; onChange: (value: number) => void;
}) {
  const degrees = Math.round(value / degree);
  return <Dial name={name} text={degrees + '°'} value={degrees} max={max} onChange={next => onChange(next * degree)} />;
}

export function Laboratory({ locale, reduced }: { locale: Locale; reduced: boolean }) {
  const zh = locale === 'zh';
  const [view, setView] = useState<Experiment>('light');
  const [phase, setPhase] = useState(60 * degree);
  const [{ thetaRad, phiRad }, setAngles] = useState({ thetaRad: 60 * degree, phiRad: 30 * degree });
  const [tally, setTally] = useState({ zero: 0, one: 0 });
  const [{ n, l, m }, setOrbital] = useState({ n: 3, l: 2, m: -2 });
  const [rules, setRules] = useState<{ separation: number; alignment: number; cohesion: number }>(flocks[0]);
  const [order, setOrder] = useState(0);
  const { probZero, probOne } = computeQuantumReadout(thetaRad, phiRad);
  const field = useRef<HTMLElement>(null);
  // A gate sweeps the state along its path. `prepared` is where the sweep ends.
  const prepared = useRef({ thetaRad, phiRad });
  const sweep = useRef(0);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNear(true);
        observer.disconnect();
      }
    }, { rootMargin: '450px' });
    observer.observe(field.current!);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(sweep.current);
    };
  }, []);

  function prepare(next: { thetaRad: number; phiRad: number }) {
    cancelAnimationFrame(sweep.current);
    prepared.current = next;
    setAngles(next);
    setTally({ zero: 0, one: 0 });
  }
  function operate(gate: QuantumGateOperator) {
    const from = prepared.current;
    const to = applyQuantumGate(gate, from.thetaRad, from.phiRad);
    prepare(to);
    if (reduced) return;
    const started = performance.now();
    const length = gate === 'T' ? 300 : 520;
    const step = (now: number) => {
      const t = Math.min(1, (now - started) / length);
      setAngles(t < 1 ? gatePath(gate, from.thetaRad, from.phiRad, t * t * (3 - 2 * t)) : to);
      if (t < 1) sweep.current = requestAnimationFrame(step);
    };
    step(started);
  }
  function measure() {
    const { thetaRad, phiRad } = prepared.current;
    const next = measureQubit(computeQuantumReadout(thetaRad, phiRad).probOne, 100);
    setTally(now => ({ zero: now.zero + next.zero, one: now.one + next.one }));
  }
  function orbit(next: { n?: number; l?: number; m?: number }) {
    const shell = next.n ?? n;
    const shape = Math.min(next.l ?? l, shell - 1);
    setOrbital({ n: shell, l: shape, m: Math.max(-shape, Math.min(shape, next.m ?? m)) });
  }

  const title = zh ? '互动实验室' : 'Interactive lab';
  const brightness = relativeIntensity(phase);
  const phaseText = Math.abs(phase - Math.PI) < .0001
    ? zh ? '波峰恰好遇上波谷。两束等强相干光在中心完全抵消。' : 'A crest meets a trough. The two equal beams cancel out at the center.'
    : brightness > .99999
      ? zh ? '波峰和波峰重合。两束等强相干光叠加，中心亮度达到最大。' : 'Crest meets crest. The two equal beams make the center as bright as possible.'
      : zh ? '拖动滑块，改变两束等强相干光的相位差。试试 180°，看圆心会发生什么。' : 'Change the phase difference between two equally bright coherent beams. Try 180° and watch the center.';
  const shots = tally.zero + tally.one;
  const name = orbitalName(n, l, m);
  const percent = (value: number) => Number((value * 100).toFixed(1)) + '%';

  return (
    <section className="laboratory inset" id="quantum" aria-label={title} ref={field}>
      <div className="lab-bar">
        <h2>{zh ? '互动实验室' : <>Interactive <em>lab</em></>}</h2>
        <div className="experiments" role="group" aria-label={zh ? '选择实验' : 'Choose experiment'}>
          {experiments.map(item => <button type="button" key={item.id} aria-pressed={view === item.id}
            onClick={() => setView(item.id)}>{item[locale]}</button>)}
        </div>
      </div>
      <div className="experiment">
        <div className="hypothesis" key={view}>
          {view === 'light' ? <>
            <h3>{zh ? <>两束光相遇，<br />一定会更亮吗？</> : <>When light meets light,<br />is it always brighter?</>}</h3>
            <p>{phaseText}</p>
          </> : view === 'qubit' ? <>
            <h3>{zh ? <>测量一个量子比特，<br />会得到 0 还是 1？</> : <>Measure a qubit.<br />Will you get 0 or 1?</>}</h3>
            <p>{zh ? '极角 θ 决定得到 0 或 1 的概率。按一个门，看量子态在球面上转过去，再测量 100 次，和概率对一对。'
              : 'The polar angle θ sets the odds of 0 and 1. Press a gate to watch the state turn on the sphere, then measure 100 times and compare.'}</p>
          </> : view === 'atom' ? <>
            <h3>{zh ? <>电子没有轨道，<br />那它在哪里？</> : <>An electron has no orbit.<br />So where is it?</>}</h3>
            <p>{zh ? '每个点是一次可能测到电子的位置，蓝色和橙色区分波函数的正负。换一组量子数，云的形状就变了。拖动可以旋转。'
              : 'Each dot is one place the electron could be found. Blue and orange mark the sign of the wave function. Change the quantum numbers to reshape the cloud. Drag to turn it.'}</p>
          </> : <>
            <h3>{zh ? <>没有领队，<br />鸟群怎么一起转弯？</> : <>No bird leads.<br />How does a flock turn as one?</>}</h3>
            <p>{zh ? '每只鸟只看最近的 7 个同伴：让开一点，跟着转向，别掉队。把一条规则调到 0，看鸟群会怎样。指针是一只鹰。'
              : 'Each bird watches its 7 nearest neighbors: keep some room, turn with them, stay close. Set one rule to zero and see what happens. Your pointer is a hawk.'}</p>
          </>}
        </div>
        <div className="parameters">
          {view === 'light' ? <>
            <Angle name={zh ? '相位差 Δφ' : 'Phase difference Δφ'} value={phase} onChange={setPhase} />
            <div className="lab-buttons">
              {preset.map((angle, i) => <button type="button" key={angle} aria-pressed={Math.abs(phase % (Math.PI * 2) - angle * degree) < .0001}
                onClick={() => setPhase(angle * degree)}>
                {angle}°<span>{(zh ? ['同相', '正交', '反相'] : ['In phase', 'Quarter', 'Opposite'])[i]}</span>
              </button>)}
            </div>
          </> : view === 'qubit' ? <>
            <Angle name={zh ? '极角 θ' : 'Polar angle θ'} value={thetaRad} max={180}
              onChange={theta => prepare({ thetaRad: theta, phiRad: prepared.current.phiRad })} />
            <Angle name={zh ? '相位 φ' : 'Phase φ'} value={phiRad}
              onChange={phi => prepare({ thetaRad: prepared.current.thetaRad, phiRad: phi })} />
            <div className="lab-buttons gates">
              {gates.map(gate => <button type="button" key={gate} aria-label={gate + (zh ? ' 门' : ' gate')}
                onClick={() => operate(gate)}>{gate}</button>)}
              <button type="button" aria-label={zh ? '重置到零态' : 'Reset to zero'}
                onClick={() => operate('reset')}><RotateCcw size={16} /></button>
            </div>
            <div className="lab-buttons measure">
              <button type="button" onClick={measure}>{zh ? '测量 100 次' : 'Measure × 100'}</button>
              <p className="tally" role="status">
                <span aria-hidden="true"><i style={{ flexGrow: shots ? tally.zero : 1 }} /><i style={{ flexGrow: tally.one }} /></span>
                {shots
                  ? zh ? `共 ${shots} 次：0 出现 ${tally.zero} 次，1 出现 ${tally.one} 次`
                    : `${shots} shots: ${tally.zero} gave 0, ${tally.one} gave 1`
                  : zh ? '每次测量只会得到 0 或 1' : 'Each shot gives either 0 or 1'}
              </p>
            </div>
          </> : view === 'atom' ? <>
            <Dial name={zh ? '主量子数 n' : 'Principal n'} text={String(n)} value={n} min={1} max={4} onChange={value => orbit({ n: value })} />
            <Dial name={zh ? '角量子数 l' : 'Angular l'} text={l + ' · ' + name.shell.slice(1)} value={l} max={n - 1} onChange={value => orbit({ l: value })} />
            <Dial name={zh ? '磁量子数 m' : 'Magnetic m'} text={signed(m)} value={m} min={-l} max={l} onChange={value => orbit({ m: value })} />
            <div className="lab-buttons">
              {orbitals.map(([pn, pl, pm]) => <button type="button" key={pn} aria-pressed={pn === n && pl === l && pm === m}
                onClick={() => setOrbital({ n: pn, l: pl, m: pm })}>{orbitalName(pn, pl, pm).shell}</button>)}
            </div>
          </> : <>
            <Dial name={zh ? '让开' : 'Keep room'} text={'×' + rules.separation.toFixed(1)} value={rules.separation} max={3} step={.1}
              onChange={separation => setRules({ ...rules, separation })} />
            <Dial name={zh ? '跟着转向' : 'Turn together'} text={'×' + rules.alignment.toFixed(1)} value={rules.alignment} max={3} step={.1}
              onChange={alignment => setRules({ ...rules, alignment })} />
            <Dial name={zh ? '靠拢' : 'Stay close'} text={'×' + rules.cohesion.toFixed(1)} value={rules.cohesion} max={3} step={.1}
              onChange={cohesion => setRules({ ...rules, cohesion })} />
            <div className="lab-buttons">
              {flocks.map(item => <button type="button" key={item.en} onClick={() => setRules(item)}
                aria-pressed={item.separation === rules.separation && item.alignment === rules.alignment && item.cohesion === rules.cohesion}>
                {item[locale]}
              </button>)}
            </div>
          </>}
        </div>
        <figure className="field">
          <div className="instrument">
            {near && <Suspense fallback={null}>
              {view === 'atom' ? <Cloud n={n} l={l} m={m} reduced={reduced} />
                : view === 'flock' ? <Murmuration {...rules} reduced={reduced} report={setOrder} />
                  : <Optics light={view === 'light'} phase={phase} theta={thetaRad} phi={phiRad} reduced={reduced} />}
            </Suspense>}
          </div>
          <figcaption>
            <output aria-live={view === 'flock' ? 'off' : 'polite'}>
              {view === 'light' ? <>{zh ? '中心相对光强' : 'Intensity at center'} <strong>{percent(brightness)}</strong></>
                : view === 'qubit' ? <>P(0) <strong>{percent(probZero)}</strong> P(1) <strong>{percent(probOne)}</strong></>
                  : view === 'atom' ? <>{name.shell}<sub>{name.shape}</sub> {zh ? '节面' : 'Nodes'} <strong>{n - 1}</strong> {zh ? '平均半径' : 'Mean radius'} <strong>{meanRadius(n, l)} a₀</strong></>
                    : <>{zh ? '同向程度' : 'Shared heading'} <strong>{Math.round(order * 100)}%</strong></>}
            </output>
            <span>{view === 'light' ? 'cos²(Δφ / 2)' : view === 'qubit' ? (zh ? '布洛赫球' : 'Bloch sphere')
              : view === 'atom' ? 'E = ' + signed(Number(levelEnergy(n).toFixed(2))) + ' eV' : 'Boids · 1987'}</span>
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
