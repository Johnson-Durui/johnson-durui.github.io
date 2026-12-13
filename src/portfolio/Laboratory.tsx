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

const repoRoot = profile + '/QuantumVista-QShield';
const base = repoRoot + '/tree/main/';
const degree = Math.PI / 180;
const gates = ['H', 'X', 'Z', 'S', 'T'] as const;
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
      <span>{name}</span>
      <b>{text}</b>
      <input
        type="range"
        aria-label={name}
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={max <= min}
        aria-valuetext={text}
        onChange={event => onChange(event.target.valueAsNumber)}
      />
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
  const [trail, setTrail] = useState<readonly { thetaRad: number; phiRad: number }[]>([]);
  const [tally, setTally] = useState({ zero: 0, one: 0 });
  const [{ n, l, m }, setOrbital] = useState({ n: 3, l: 2, m: -2 });
  const [rules, setRules] = useState<{ separation: number; alignment: number; cohesion: number }>(flocks[0]);
  const [order, setOrder] = useState(0);
  const { probZero, probOne } = computeQuantumReadout(thetaRad, phiRad);
  const field = useRef<HTMLElement>(null);
  // A gate sweeps the state along its geodesic. `prepared` is where the sweep ends.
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

  function prepare(next: { thetaRad: number; phiRad: number }, clearTrail = true) {
    cancelAnimationFrame(sweep.current);
    prepared.current = next;
    setAngles(next);
    if (clearTrail) setTrail([]);
    setTally({ zero: 0, one: 0 });
  }

  function operate(gate: QuantumGateOperator) {
    const from = prepared.current;
    const to = applyQuantumGate(gate, from.thetaRad, from.phiRad);
    const arc = Array.from({ length: 29 }, (_, idx) => gatePath(gate, from.thetaRad, from.phiRad, idx / 28));
    prepare(to, false);
    setTrail(arc);
    if (reduced) return;
    const started = performance.now();
    const length = gate === 'T' || gate === 'S' ? 320 : 500;
    const step = (now: number) => {
      const t = Math.min(1, (now - started) / length);
      setAngles(t < 1 ? gatePath(gate, from.thetaRad, from.phiRad, t * t * (3 - 2 * t)) : to);
      if (t < 1) sweep.current = requestAnimationFrame(step);
    };
    step(started);
  }

  function measure() {
    const { thetaRad: t, phiRad: p } = prepared.current;
    const next = measureQubit(computeQuantumReadout(t, p).probOne, 100);
    setTally(now => ({ zero: now.zero + next.zero, one: now.one + next.one }));
  }

  function orbit(next: { n?: number; l?: number; m?: number }) {
    const shell = next.n ?? n;
    const shape = Math.min(next.l ?? l, shell - 1);
    setOrbital({ n: shell, l: shape, m: Math.max(-shape, Math.min(shape, next.m ?? m)) });
  }

  const title = zh ? '互动实验室' : 'Interactive lab';
  const brightness = relativeIntensity(phase);
  const phaseText = Math.abs(phase - Math.PI) < 0.0001
    ? (zh ? '波峰恰好遇上波谷。两束等强相干光在中心完全抵消。' : 'A crest meets a trough. The two equal beams cancel out completely at the center.')
    : brightness > 0.99999
      ? (zh ? '波峰与波峰重合。两束等强相干光叠加，中心光强达到最大。' : 'Crest meets crest. The two coherent beams reinforce each other to peak brightness.')
      : (zh ? '拖动滑块或直接在右侧干涉盘上横向拖拽，改变两束相干光的相位差。试试 180°。' : 'Drag the slider or sweep directly across the interferometer canvas to shift the phase difference. Try 180°.');
  const shots = tally.zero + tally.one;
  const name = orbitalName(n, l, m);
  const percent = (value: number) => Number((value * 100).toFixed(1)) + '%';

  return (
    <section className="laboratory inset" id="quantum" aria-label={title} ref={field}>
      <div className="lab-bar">
        <h2>{title}</h2>
        <div className="segmented-track experiments" role="tablist" aria-label={zh ? '选择实验' : 'Choose experiment'}>
          {experiments.map(item => (
            <button
              type="button"
              role="tab"
              key={item.id}
              aria-selected={view === item.id}
              onClick={() => setView(item.id)}
            >
              {item[locale]}
            </button>
          ))}
        </div>
      </div>

      <div className="experiment" role="tabpanel" aria-label={experiments.find(e => e.id === view)?.[locale]}>
        <div className="hypothesis" key={view}>
          {view === 'light' ? (
            <>
              <h3>{zh ? '两束光相遇，一定会更亮吗？' : 'When light meets light, is it always brighter?'}</h3>
              <p>{phaseText}</p>
            </>
          ) : view === 'qubit' ? (
            <>
              <h3>{zh ? '测量一个量子比特，会得到 0 还是 1？' : 'Measure a qubit: will you observe 0 or 1?'}</h3>
              <p>
                {zh
                  ? '极角 θ 决定测得 0 或 1 的概率。按一个门观察量子态沿球面轨迹旋转，也可直接拖拽布洛赫球，再测量 100 次核对玻恩概率。'
                  : 'Polar angle θ sets the odds of 0 and 1. Apply a gate to trace its geodesic arc, drag the Bloch sphere directly, then sample 100 shots.'}
              </p>
            </>
          ) : view === 'atom' ? (
            <>
              <h3>{zh ? '电子没有固定轨道，那它在哪里？' : 'An electron has no fixed orbit. Where is it?'}</h3>
              <p>
                {zh
                  ? '每个光点都是一次从 |ψ|² 抽样测得的位置，青色与琥珀色区分波函数的正负。调节量子数重塑电子云，拖动画面可自由旋转。'
                  : 'Each point is sampled from |ψ|²; cyan and amber mark the wave function sign. Tune quantum numbers to reshape the cloud, or drag to spin.'}
              </p>
            </>
          ) : (
            <>
              <h3>{zh ? '没有领队，鸟群怎么一起转弯？' : 'Without a leader, how does a flock turn as one?'}</h3>
              <p>
                {zh
                  ? '每只鸟只观察最近的 7 个同伴：保持距离、同步转向、向心靠拢。把任一规则降到 0 看看队列变化；将指针移入画布化身掠过的鹰。'
                  : 'Every bird watches only its 7 nearest neighbors: keep room, align headings, stay close. Zero out any rule to watch emergence break; move your pointer as a hawk.'}
              </p>
            </>
          )}
        </div>

        <div className="parameters">
          {view === 'light' ? (
            <>
              <Angle name={zh ? '相位差 Δφ' : 'Phase difference Δφ'} value={phase} onChange={setPhase} />
              <div className="segmented-track preset-track" role="group" aria-label={zh ? '相位预设' : 'Phase presets'}>
                {preset.map((angle, i) => (
                  <button
                    type="button"
                    key={angle}
                    aria-pressed={Math.abs((phase % (Math.PI * 2)) - angle * degree) < 0.0001}
                    onClick={() => setPhase(angle * degree)}
                  >
                    {angle}° {(zh ? ['同相', '正交', '反相'] : ['In phase', 'Quarter', 'Opposite'])[i]}
                  </button>
                ))}
              </div>
            </>
          ) : view === 'qubit' ? (
            <>
              <Angle
                name={zh ? '极角 θ' : 'Polar angle θ'}
                value={thetaRad}
                max={180}
                onChange={theta => prepare({ thetaRad: theta, phiRad: prepared.current.phiRad })}
              />
              <Angle
                name={zh ? '相位 φ' : 'Phase φ'}
                value={phiRad}
                onChange={phi => prepare({ thetaRad: prepared.current.thetaRad, phiRad: phi })}
              />
              <div className="segmented-track preset-track gates-track" role="group" aria-label={zh ? '量子门操作' : 'Quantum gates'}>
                {gates.map(gate => (
                  <button
                    type="button"
                    key={gate}
                    aria-label={gate + (zh ? ' 门' : ' gate')}
                    onClick={() => operate(gate)}
                  >
                    {gate}
                  </button>
                ))}
                <button
                  type="button"
                  aria-label={zh ? '重置到零态' : 'Reset to zero'}
                  onClick={() => operate('reset')}
                >
                  <RotateCcw size={15} />
                </button>
              </div>
              <div className="measure-row">
                <button type="button" className="measure-cta" onClick={measure}>
                  {zh ? '测量 100 次' : 'Measure × 100'}
                </button>
                <p className="tally" role="status">
                  <span aria-hidden="true">
                    <i style={{ flexGrow: shots ? tally.zero : Math.max(0.01, probZero) }} />
                    <i style={{ flexGrow: shots ? tally.one : Math.max(0.01, probOne) }} />
                  </span>
                  {shots
                    ? (zh ? `共 ${shots} 次：0 占 ${tally.zero}，1 占 ${tally.one}` : `${shots} shots: ${tally.zero} zero, ${tally.one} one`)
                    : (zh ? '每次测量坍缩为 0 或 1' : 'Each shot collapses to 0 or 1')}
                </p>
              </div>
            </>
          ) : view === 'atom' ? (
            <>
              <Dial name={zh ? '主量子数 n' : 'Principal n'} text={String(n)} value={n} min={1} max={4} onChange={value => orbit({ n: value })} />
              <Dial name={zh ? '角量子数 l' : 'Angular l'} text={l + ' · ' + name.shell.slice(1)} value={l} max={n - 1} onChange={value => orbit({ l: value })} />
              <Dial name={zh ? '磁量子数 m' : 'Magnetic m'} text={signed(m)} value={m} min={-l} max={l} onChange={value => orbit({ m: value })} />
              <div className="segmented-track preset-track" role="group" aria-label={zh ? '典型轨道' : 'Orbital presets'}>
                {orbitals.map(([pn, pl, pm]) => (
                  <button
                    type="button"
                    key={pn}
                    aria-pressed={pn === n && pl === l && pm === m}
                    onClick={() => setOrbital({ n: pn, l: pl, m: pm })}
                  >
                    {orbitalName(pn, pl, pm).shell}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <Dial
                name={zh ? '保持距离' : 'Keep room'}
                text={'×' + rules.separation.toFixed(1)}
                value={rules.separation}
                max={3}
                step={0.1}
                onChange={separation => setRules({ ...rules, separation })}
              />
              <Dial
                name={zh ? '同步转向' : 'Turn together'}
                text={'×' + rules.alignment.toFixed(1)}
                value={rules.alignment}
                max={3}
                step={0.1}
                onChange={alignment => setRules({ ...rules, alignment })}
              />
              <Dial
                name={zh ? '向心靠拢' : 'Stay close'}
                text={'×' + rules.cohesion.toFixed(1)}
                value={rules.cohesion}
                max={3}
                step={0.1}
                onChange={cohesion => setRules({ ...rules, cohesion })}
              />
              <div className="segmented-track preset-track" role="group" aria-label={zh ? '鸟群规则预设' : 'Flock rule presets'}>
                {flocks.map(item => (
                  <button
                    type="button"
                    key={item.en}
                    onClick={() => setRules(item)}
                    aria-pressed={item.separation === rules.separation && item.alignment === rules.alignment && item.cohesion === rules.cohesion}
                  >
                    {item[locale]}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <figure className="field">
          <div className="instrument">
            {near && (
              <Suspense fallback={null}>
                {view === 'atom' ? (
                  <Cloud n={n} l={l} m={m} reduced={reduced} />
                ) : view === 'flock' ? (
                  <Murmuration {...rules} reduced={reduced} report={setOrder} />
                ) : (
                  <Optics
                    light={view === 'light'}
                    phase={phase}
                    theta={thetaRad}
                    phi={phiRad}
                    trail={trail}
                    reduced={reduced}
                    onPhaseChange={setPhase}
                    onQubitChange={prepare}
                  />
                )}
              </Suspense>
            )}
          </div>
          <figcaption>
            <output aria-live={view === 'flock' ? 'off' : 'polite'}>
              {view === 'light' ? (
                <>{zh ? '中心相对光强' : 'Center intensity'} <strong>{percent(brightness)}</strong></>
              ) : view === 'qubit' ? (
                <>P(0) <strong>{percent(probZero)}</strong> · P(1) <strong>{percent(probOne)}</strong></>
              ) : view === 'atom' ? (
                <>
                  <strong>{name.shell}{name.shape ? `(${name.shape})` : ''}</strong> · {zh ? '节面' : 'Nodes'} <strong>{n - 1}</strong> · {zh ? '平均半径' : 'Mean r'} <strong>{meanRadius(n, l)} a₀</strong>
                </>
              ) : (
                <>{zh ? '群集同向度' : 'Shared heading'} <strong>{Math.round(order * 100)}%</strong></>
              )}
            </output>
            <span>
              {view === 'light'
                ? 'cos²(Δφ / 2)'
                : view === 'qubit'
                  ? (zh ? '拖拽球面可旋转' : 'Drag sphere to tilt')
                  : view === 'atom'
                    ? 'E = ' + signed(Number(levelEnergy(n).toFixed(2))) + ' eV'
                    : 'Boids · 1987'}
            </span>
          </figcaption>
        </figure>
      </div>

      {/* Elevated Pure-Software Quantum & PQC Engineering Bridge */}
      <div className="quantum-bridge" aria-labelledby="quantum-rd-title">
        <div className="bridge-head">
          <h3 id="quantum-rd-title">QuantumVista + QShield</h3>
          <p>
            {zh
              ? '浏览器实验室背后的 33 引擎纯软件 C++20 双旗舰：包含 26 个量子仿真引擎与 7 个零 OpenSSL 抗量子密码引擎。'
              : 'The 33-engine pure-software C++20 research suite behind these browser models: 26 quantum simulation engines and 7 zero-OpenSSL post-quantum cryptography engines.'}
          </p>
        </div>
        <div className="bridge-grid">
          <div className="bridge-col">
            <h4>{zh ? 'QuantumVista · 26 引擎纯软件量子仿真' : 'QuantumVista · 26 pure-software simulation engines'}</h4>
            <p>
              {zh
                ? '基于 C++20 AVX2 与 OpenMP 打造 26 个零告警量子仿真引擎，涵盖态矢、密度矩阵、张量网络与比特币 Shor ECDLP 容错资源估算。'
                : '26 zero-warning C++20 AVX2/OpenMP simulation engines spanning statevector, density matrix, tensor networks, and Shor ECDLP fault-tolerant resource estimation.'}
            </p>
            <div className="bridge-links">
              <a href={base + '01-quantum-cloud-platform'} target="_blank" rel="noreferrer">
                {zh ? 'QuantumVista 模块' : 'QuantumVista suite'} <ArrowUpRight size={15} />
              </a>
              <a href={repoRoot + '/blob/main/docs/BENCHMARK_REPORT.md'} target="_blank" rel="noreferrer">
                {zh ? '33 引擎基准报告' : '33-engine benchmarks'} <ArrowUpRight size={15} />
              </a>
            </div>
          </div>
          <div className="bridge-col">
            <h4>{zh ? 'QShield · 7 引擎零依赖抗量子密码' : 'QShield · 7 zero-OpenSSL PQC engines'}</h4>
            <p>
              {zh
                ? '7 个零 OpenSSL 依赖 C++20 密码引擎，完整实现 NIST FIPS 203/204/205 格基与哈希签名原语及 BIP-360 抗量子迁移方案。'
                : '7 zero-OpenSSL C++20 cryptography engines implementing NIST FIPS 203/204/205 primitives and BIP-360 quantum-resistant migration architecture.'}
            </p>
            <div className="bridge-links">
              <a href={base + '02-pqc-security-platform'} target="_blank" rel="noreferrer">
                {zh ? 'QShield 模块' : 'QShield suite'} <ArrowUpRight size={15} />
              </a>
              <a href={repoRoot} target="_blank" rel="noreferrer">
                {zh ? '完整仓库与白皮书' : 'Repository & whitepaper'} <ArrowUpRight size={15} />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
