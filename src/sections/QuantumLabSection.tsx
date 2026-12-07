import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AtelierBackdrop } from '../components/AtelierBackdrop';
import { FlowMediaStage } from '../components/FlowMediaStage';
import { SegmentedTabs, type SegmentedTabOption } from '../components/SegmentedTabs';
import { QUANTUM_RD_SUITES } from '../data/siteData';
import { useReducedMotion } from '../engine';
import type { Locale } from '../types/site';

export interface QuantumLabSectionProps {
  locale: Locale;
  thetaRad?: number;
  phiRad?: number;
  onAnglesChange?: (theta: number, phi: number) => void;
}

type QuantumSuiteTab = 'vista' | 'qshield';
type GatePresetId = 'bell' | 'ramsey' | 'zxsabre' | 'zne';
type TamperTargetId = 'intact' | 'mlkem_ct' | 'x25519_epk' | 'gcm_tag';
type AvalancheCellState = 'intact' | 'avalanche' | 'fallback';

interface EnvelopeMatrixCell {
  index: number;
  hex: string;
  state: AvalancheCellState;
  isInjectedByte: boolean;
}

interface GatePresetSpec {
  id: GatePresetId;
  label: string;
  thetaDeg: number;
  phiDeg: number;
  noiseEps: number;
  effectiveDepth: number;
  circuitNotation: string;
  noteZh: string;
  noteEn: string;
}

const TWO_PI = Math.PI * 2;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

const GATE_PRESETS: readonly GatePresetSpec[] = [
  {
    id: 'bell',
    label: 'Bell Φ+',
    thetaDeg: 90,
    phiDeg: 0,
    noiseEps: 0.055,
    effectiveDepth: 4,
    circuitNotation: 'H(q0) · CX(q0, q1) · Rz(φ)',
    noteZh: '最大纠缠对基态制备，用于检验退极化信道下的奇偶关联保真度。',
    noteEn: 'Maximally entangled Bell pair benchmark testing parity coherence under depolarizing noise.',
  },
  {
    id: 'ramsey',
    label: 'Ramsey Fringe',
    thetaDeg: 90,
    phiDeg: 64,
    noiseEps: 0.075,
    effectiveDepth: 5,
    circuitNotation: 'H · Idle(T1/T2) · Rz(φ) · H',
    noteZh: '赤道态自由进动干涉条纹，对横向退相干与方位角相位漂移高度敏感。',
    noteEn: 'Equatorial precession interferometry with maximum sensitivity to azimuthal phase drift and T2 dephasing.',
  },
  {
    id: 'zxsabre',
    label: 'ZX-SABRE',
    thetaDeg: 62,
    phiDeg: 135,
    noiseEps: 0.07,
    effectiveDepth: 2,
    circuitNotation: 'ZX-Spider Fusion (-71.03% gates) + 7-Pass SABRE',
    noteZh: '经 ZX-Calculus 图重写与 7-Pass SABRE 路由压缩等效门深后，显著降低累积 Kraus 失真。',
    noteEn: 'Compresses routed circuit depth via ZX-Calculus spider fusion and 7-pass SABRE, cutting accumulated Kraus decay.',
  },
  {
    id: 'zne',
    label: 'ZNE Extrapolation',
    thetaDeg: 108,
    phiDeg: 45,
    noiseEps: 0.115,
    effectiveDepth: 4,
    circuitNotation: 'Unitary Folding (1x · 3x · 5x) -> Richardson',
    noteZh: '在中等噪声区间通过 1x/3x/5x 酉门折叠采样与三点 Richardson 外推逼近无噪期望曲线。',
    noteEn: 'Samples 1x, 3x, and 5x unitary-folded noisy executions to reconstruct the zero-noise expectation curve.',
  },
];

const BASE_ENVELOPE_BYTES: Record<Exclude<TamperTargetId, 'intact'>, readonly number[]> = {
  mlkem_ct: [0x9a, 0x4c, 0xe7, 0x1b, 0x83, 0xd2, 0x50, 0xf6, 0x2c, 0x79, 0xa8, 0x31, 0x6e, 0xb5, 0x0d, 0xc4],
  x25519_epk: [0x5f, 0x18, 0xc3, 0xa7, 0x44, 0x90, 0x2e, 0xd9, 0x71, 0xb6, 0x05, 0x8a, 0xe1, 0x3c, 0x67, 0xf2],
  gcm_tag: [0xd4, 0x7b, 0x29, 0x8e, 0xf1, 0x06, 0x5c, 0xa3, 0x19, 0x68, 0xcf, 0x42, 0x97, 0xeb, 0x30, 0x85],
};

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function normalizePhiRad(rad: number): number {
  const wrapped = rad % TWO_PI;
  return wrapped < 0 ? wrapped + TWO_PI : wrapped;
}

function toHexByte(n: number): string {
  return (n & 0xff).toString(16).toUpperCase().padStart(2, '0');
}

function idealInterferenceProb(delta: number, theta: number, phi: number): number {
  /* Projection onto tilted Mach-Zehnder / Ramsey reference axis (theta_ref = 60 deg) */
  const zBias = -0.5 * Math.cos(theta);
  const fringe = 0.8660254 * Math.sin(theta) * Math.cos(delta - phi);
  return clamp(0.5 + 0.5 * (zBias + fringe), 0.02, 0.98);
}

export function QuantumLabSection({
  locale,
  thetaRad,
  phiRad,
  onAnglesChange,
}: QuantumLabSectionProps) {
  const reducedMotion = useReducedMotion();

  const [activeSuite, setActiveSuite] = useState<QuantumSuiteTab>('vista');
  const [activePreset, setActivePreset] = useState<GatePresetId>('bell');
  const [internalAngles, setInternalAngles] = useState<{ theta: number; phi: number }>({
    theta: 90 * DEG_TO_RAD,
    phi: 0,
  });
  const [noiseEps, setNoiseEps] = useState<number>(0.055);

  /* Tab 2: QShield PQC Mosca X + Y > Z & 1-Bit Hybrid Envelope Tamper State */
  const [shelfLifeX, setShelfLifeX] = useState<number>(10);
  const [migrationY, setMigrationY] = useState<number>(4);
  const [crqcHorizonZ, setCrqcHorizonZ] = useState<number>(11);
  const [tamperTarget, setTamperTarget] = useState<TamperTargetId>('intact');
  const [bitOffset, setBitOffset] = useState<number>(59);

  const sectionRef = useRef<HTMLElement | null>(null);
  const scopeWrapRef = useRef<HTMLDivElement | null>(null);
  const scopeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [glassRevealed, setGlassRevealed] = useState<boolean>(false);

  const currentTheta = clamp(thetaRad ?? internalAngles.theta, 0, Math.PI);
  const currentPhi = normalizePhiRad(phiRad ?? internalAngles.phi);

  const thetaDeg = Math.round(currentTheta * RAD_TO_DEG);
  const phiDeg = Math.round(currentPhi * RAD_TO_DEG) % 360;

  const vistaSuite = useMemo(
    () =>
      QUANTUM_RD_SUITES.find((suite) => suite.id === 'quantumvista-studio') ??
      QUANTUM_RD_SUITES[0],
    [],
  );
  const qshieldSuite = useMemo(
    () =>
      QUANTUM_RD_SUITES.find((suite) => suite.id === 'qshield-pqc') ??
      QUANTUM_RD_SUITES[1] ??
      QUANTUM_RD_SUITES[0],
    [],
  );
  const activeSuiteSpec = activeSuite === 'vista' ? vistaSuite : qshieldSuite;

  const presetSpec = useMemo(
    () => GATE_PRESETS.find((item) => item.id === activePreset) ?? GATE_PRESETS[0],
    [activePreset],
  );

  const updateAngles = useCallback(
    (nextTheta: number, nextPhi: number) => {
      const clampedTheta = clamp(nextTheta, 0, Math.PI);
      const wrappedPhi = normalizePhiRad(nextPhi);
      if (thetaRad === undefined || phiRad === undefined) {
        setInternalAngles({ theta: clampedTheta, phi: wrappedPhi });
      }
      onAnglesChange?.(clampedTheta, wrappedPhi);
    },
    [onAnglesChange, phiRad, thetaRad],
  );

  const handlePresetChange = useCallback(
    (nextPresetId: GatePresetId) => {
      setActivePreset(nextPresetId);
      const found = GATE_PRESETS.find((p) => p.id === nextPresetId);
      if (!found) {
        return;
      }
      setNoiseEps(found.noiseEps);
      updateAngles(found.thetaDeg * DEG_TO_RAD, found.phiDeg * DEG_TO_RAD);
    },
    [updateAngles],
  );

  /* M07 Two-Primitive Glass Reveal on Viewport Entry */
  useEffect(() => {
    if (reducedMotion) {
      setGlassRevealed(true);
      return undefined;
    }

    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setGlassRevealed(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setGlassRevealed(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.12 },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
    };
  }, [reducedMotion]);

  /* Exact 3-Way Ideal vs Kraus vs Richardson (1x/3x/5x) ZNE Telemetry */
  const quantumMetrics = useMemo(() => {
    const depth = presetSpec.effectiveDepth;
    const eta1 = Math.exp(-noiseEps * depth);
    const eta3 = Math.exp(-3 * noiseEps * depth);
    const eta5 = Math.exp(-5 * noiseEps * depth);
    const etaZne = clamp((15 * eta1 - 10 * eta3 + 3 * eta5) / 8, 0, 1);

    const fidelityKraus = 0.5 * (1 + eta1);
    const fidelityZne = 0.5 * (1 + etaZne);

    /* Sample Total Variation Distance across 64 phase points */
    let tvdKrausSum = 0;
    let tvdZneSum = 0;
    const sampleCount = 64;
    for (let i = 0; i < sampleCount; i += 1) {
      const delta = (i / sampleCount) * TWO_PI;
      const pIdeal = idealInterferenceProb(delta, currentTheta, currentPhi);
      const pKraus = 0.5 + eta1 * (pIdeal - 0.5);
      const pZne = 0.5 + etaZne * (pIdeal - 0.5);
      tvdKrausSum += Math.abs(pIdeal - pKraus);
      tvdZneSum += Math.abs(pIdeal - pZne);
    }

    const tvdKraus = tvdKrausSum / sampleCount;
    const tvdZne = tvdZneSum / sampleCount;
    const tvdGain =
      noiseEps < 0.001 ? 1.0 : clamp(tvdKraus / Math.max(0.0004, tvdZne), 1.0, 99.9);

    const blochX = Math.sin(currentTheta) * Math.cos(currentPhi);
    const blochY = Math.cos(currentTheta);
    const blochZ = Math.sin(currentTheta) * Math.sin(currentPhi);

    return {
      etaKraus: eta1,
      etaZne,
      fidelityKraus,
      fidelityZne,
      tvdKraus,
      tvdZne,
      tvdGain,
      blochX,
      blochY,
      blochZ,
      depth,
    };
  }, [currentPhi, currentTheta, noiseEps, presetSpec.effectiveDepth]);

  /* DPR-Capped Canvas 2D 3-Way Interference & Fidelity Oscilloscope (Zero Idle rAF) */
  const drawOscilloscope = useCallback(() => {
    const canvas = scopeCanvasRef.current;
    const wrap = scopeWrapRef.current;
    if (!canvas || !wrap || activeSuite !== 'vista') {
      return;
    }

    const cssWidth = Math.max(260, Math.floor(wrap.clientWidth));
    const cssHeight = 232;
    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);

    const targetW = Math.round(cssWidth * dpr);
    const targetH = Math.round(cssHeight * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssWidth, cssHeight);

    const padLeft = 42;
    const padRight = 16;
    const padTop = 18;
    const padBottom = 30;
    const plotW = Math.max(80, cssWidth - padLeft - padRight);
    const plotH = cssHeight - padTop - padBottom;

    const xAt = (norm: number) => padLeft + norm * plotW;
    const yAt = (prob: number) => padTop + (1 - prob) * plotH;

    /* Crisp Photonic Daylight plate & scientific graph well */
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    ctx.fillStyle = '#F8FAFE';
    ctx.fillRect(padLeft, padTop, plotW, plotH);

    /* Horizontal probability grid lines (1.0, 0.5, 0.0) */
    ctx.lineWidth = 1;
    const yLevels = [1, 0.5, 0];
    ctx.font = '500 13px "Space Grotesk", "Noto Sans SC", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';

    for (const level of yLevels) {
      const py = Math.round(yAt(level)) + 0.5;
      ctx.strokeStyle =
        level === 0.5 ? 'rgba(11, 19, 36, 0.14)' : 'rgba(11, 19, 36, 0.09)';
      ctx.beginPath();
      ctx.moveTo(padLeft, py);
      ctx.lineTo(padLeft + plotW, py);
      ctx.stroke();

      ctx.fillStyle = '#475872';
      ctx.fillText(level.toFixed(1), padLeft - 8, py);
    }

    /* Vertical phase grid lines (0, pi/2, pi, 3pi/2, 2pi) */
    const phaseTicks: Array<{ norm: number; label: string }> = [
      { norm: 0, label: '0' },
      { norm: 0.25, label: 'π/2' },
      { norm: 0.5, label: 'π' },
      { norm: 0.75, label: '3π/2' },
      { norm: 1, label: '2π' },
    ];
    ctx.textBaseline = 'top';
    for (const tick of phaseTicks) {
      const px = Math.round(xAt(tick.norm)) + 0.5;
      ctx.strokeStyle = 'rgba(11, 19, 36, 0.09)';
      ctx.beginPath();
      ctx.moveTo(px, padTop);
      ctx.lineTo(px, padTop + plotH);
      ctx.stroke();

      ctx.fillStyle = '#475872';
      ctx.textAlign = tick.norm === 0 ? 'left' : tick.norm === 1 ? 'right' : 'center';
      ctx.fillText(tick.label, px, padTop + plotH + 8);
    }

    const steps = Math.min(180, Math.max(96, Math.floor(plotW * 0.65)));
    const idealPts: Array<{ x: number; y: number }> = [];
    const krausPts: Array<{ x: number; y: number }> = [];
    const znePts: Array<{ x: number; y: number }> = [];

    for (let i = 0; i <= steps; i += 1) {
      const norm = i / steps;
      const delta = norm * TWO_PI;
      const pIdeal = idealInterferenceProb(delta, currentTheta, currentPhi);
      const pKraus = 0.5 + quantumMetrics.etaKraus * (pIdeal - 0.5);
      const pZne = 0.5 + quantumMetrics.etaZne * (pIdeal - 0.5);

      const x = xAt(norm);
      idealPts.push({ x, y: yAt(pIdeal) });
      krausPts.push({ x, y: yAt(pKraus) });
      znePts.push({ x, y: yAt(pZne) });
    }

    /* Decoherence gap fill between Ideal and Kraus Noisy */
    ctx.fillStyle = 'rgba(200, 116, 10, 0.09)';
    ctx.beginPath();
    idealPts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    for (let idx = krausPts.length - 1; idx >= 0; idx -= 1) {
      const pt = krausPts[idx];
      if (pt) ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();
    ctx.fill();

    /* Curve 1: Ideal Pure Statevector (#0066B8 deep coherent sapphire reference) */
    ctx.save();
    ctx.strokeStyle = '#0066B8';
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    idealPts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();
    ctx.restore();

    /* Curve 2: Kraus Noisy Density Matrix (#C8740A optical bronze-amber dashed) */
    ctx.save();
    ctx.strokeStyle = '#C8740A';
    ctx.lineWidth = 1.95;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    krausPts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();
    ctx.restore();

    /* Curve 3: Richardson 1x/3x/5x ZNE Mitigated (#0D9488 vivid prism teal) */
    ctx.save();
    ctx.strokeStyle = '#0D9488';
    ctx.lineWidth = 2.45;
    ctx.shadowColor = 'rgba(13, 148, 136, 0.22)';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    znePts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();
    ctx.restore();

    /* Active azimuthal phase marker at delta = currentPhi */
    const markerNorm = currentPhi / TWO_PI;
    const markerX = xAt(markerNorm);
    const pIdealAtPhi = idealInterferenceProb(currentPhi, currentTheta, currentPhi);
    const pZneAtPhi = 0.5 + quantumMetrics.etaZne * (pIdealAtPhi - 0.5);
    const markerY = yAt(pZneAtPhi);

    ctx.save();
    ctx.strokeStyle = 'rgba(0, 102, 184, 0.28)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(markerX, padTop);
    ctx.lineTo(markerX, padTop + plotH);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#0D9488';
    ctx.beginPath();
    ctx.arc(markerX, markerY, 4.6, 0, TWO_PI);
    ctx.fill();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
  }, [activeSuite, currentPhi, currentTheta, quantumMetrics.etaKraus, quantumMetrics.etaZne]);

  useEffect(() => {
    drawOscilloscope();
  }, [drawOscilloscope]);

  useEffect(() => {
    const wrap = scopeWrapRef.current;
    if (!wrap || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(() => {
      drawOscilloscope();
    });
    observer.observe(wrap);
    return () => {
      observer.disconnect();
    };
  }, [drawOscilloscope, activeSuite]);

  const suiteTabs: readonly SegmentedTabOption<QuantumSuiteTab>[] = useMemo(
    () => [
      {
        value: 'vista',
        label:
          locale === 'zh'
            ? 'QuantumVista Studio · 量子态与噪声核'
            : 'QuantumVista Studio · State & noise kernels',
      },
      {
        value: 'qshield',
        label:
          locale === 'zh'
            ? 'QShield PQC (量盾) · 抗量子密码学'
            : 'QShield PQC (量盾) · Post-quantum security',
      },
    ],
    [locale],
  );

  const presetOptions: readonly SegmentedTabOption<GatePresetId>[] = useMemo(
    () =>
      GATE_PRESETS.map((preset) => ({
        value: preset.id,
        label: preset.label,
      })),
    [],
  );

  const tamperOptions: readonly SegmentedTabOption<TamperTargetId>[] = useMemo(
    () => [
      {
        value: 'intact',
        label: locale === 'zh' ? '完整信封 (0-bit)' : 'Intact (0-bit)',
      },
      {
        value: 'mlkem_ct',
        label: 'ML-KEM-768 ct (+1b)',
      },
      {
        value: 'x25519_epk',
        label: 'X25519 epk (+1b)',
      },
      {
        value: 'gcm_tag',
        label: 'AES-GCM tag (+1b)',
      },
    ],
    [locale],
  );

  /* Mosca's Theorem X + Y > Z Risk Computation */
  const moscaState = useMemo(() => {
    const totalNeeded = shelfLifeX + migrationY;
    const margin = totalNeeded - crqcHorizonZ;
    const exposed = margin > 0;
    const scaleMax = Math.max(30, totalNeeded + 3, crqcHorizonZ + 3);
    const migWidthPct = (migrationY / scaleMax) * 100;
    const shelfWidthPct = (shelfLifeX / scaleMax) * 100;
    const crqcPosPct = (crqcHorizonZ / scaleMax) * 100;

    return {
      totalNeeded,
      margin,
      exposed,
      scaleMax,
      migWidthPct,
      shelfWidthPct,
      crqcPosPct,
    };
  }, [crqcHorizonZ, migrationY, shelfLifeX]);

  /* Deterministic 1-Bit Hybrid Envelope Fault-Injection Trace & 16-Cell Avalanche Matrix */
  const envelopeTrace = useMemo(() => {
    const byteIndex = Math.floor(bitOffset / 8);
    const bitInByte = 7 - (bitOffset % 8);
    const mask = 1 << bitInByte;

    if (tamperTarget === 'intact') {
      const sample = BASE_ENVELOPE_BYTES.mlkem_ct;
      const cells: EnvelopeMatrixCell[] = sample.map((val, idx) => ({
        index: idx,
        hex: toHexByte(val),
        state: idx >= 12 ? 'fallback' : 'intact',
        isInjectedByte: false,
      }));
      return {
        tampered: false,
        byteIndex,
        origHex: toHexByte(sample[byteIndex] ?? 0x9a),
        mutatedHex: toHexByte(sample[byteIndex] ?? 0x9a),
        cells,
        stage1Status:
          locale === 'zh'
            ? 'FIPS 203 ML-KEM-768 解封装通过，输出真实共享密钥 ss_pq (32 B)'
            : 'FIPS 203 ML-KEM-768 decapsulation valid, authentic ss_pq (32 B) derived',
        stage2Status:
          locale === 'zh'
            ? 'RFC 7748 X25519 + HKDF-SHA3-256 派生一致混合会话密钥 KEK'
            : 'RFC 7748 X25519 + HKDF-SHA3-256 derives matching 256-bit hybrid KEK',
        stage3Status:
          locale === 'zh'
            ? 'SP 800-38D AES-256-GCM 128-bit 认证标签常量时间比对一致'
            : 'SP 800-38D AES-256-GCM 128-bit tag verified in constant time',
        stage4Status:
          locale === 'zh'
            ? '48/48 KAT 验证通过 · 允许释放受保护载荷'
            : '48/48 KAT verified · Authenticated payload released cleanly',
      };
    }

    const baseArr = BASE_ENVELOPE_BYTES[tamperTarget];
    const origByte = baseArr[byteIndex] ?? 0x9a;
    const mutatedByte = origByte ^ mask;

    /* Deterministic avalanche diffusion & FO constant-time fallback seal indices */
    const avalancheA = (byteIndex + 5) % 16;
    const avalancheB = (byteIndex + 11) % 16;
    const fallbackA = (byteIndex + 3) % 16;
    const fallbackB = (byteIndex + 8) % 16;
    const fallbackC = (byteIndex + 14) % 16;

    const cells: EnvelopeMatrixCell[] = baseArr.map((val, idx) => {
      if (idx === byteIndex) {
        return {
          index: idx,
          hex: toHexByte(mutatedByte),
          state: 'avalanche',
          isInjectedByte: true,
        };
      }
      if (idx === avalancheA || idx === avalancheB) {
        const diffused = (val ^ ((mask * 37 + idx * 19) & 0xff)) & 0xff;
        return {
          index: idx,
          hex: toHexByte(diffused === val ? val ^ 0x5a : diffused),
          state: 'avalanche',
          isInjectedByte: false,
        };
      }
      if (idx === fallbackA || idx === fallbackB || idx === fallbackC) {
        const guardHex = tamperTarget === 'mlkem_ct' ? toHexByte((val ^ 0xa3) & 0xff) : '00';
        return {
          index: idx,
          hex: guardHex,
          state: 'fallback',
          isInjectedByte: false,
        };
      }
      return {
        index: idx,
        hex: toHexByte(val),
        state: 'intact',
        isInjectedByte: false,
      };
    });

    const stage1Status =
      tamperTarget === 'mlkem_ct'
        ? locale === 'zh'
          ? 'FIPS 203 FO 隐式拒绝触发：SHAKE256(z || ct) 常量时间替换伪随机密钥 K_rej'
          : 'FIPS 203 FO implicit rejection: SHAKE256(z || ct) substitutes pseudorandom K_rej in constant time'
        : locale === 'zh'
          ? 'FIPS 203 ML-KEM-768 密文未改动，输出 ss_pq'
          : 'FIPS 203 ML-KEM-768 ciphertext intact, ss_pq output normally';

    const stage2Status =
      tamperTarget === 'mlkem_ct'
        ? locale === 'zh'
          ? 'HKDF-SHA3-256(ss_x25519 || K_rej) 派生出隔离会话密钥，阻断时序侧信道'
          : 'HKDF-SHA3-256(ss_x25519 || K_rej) diverges deterministically with zero timing leak'
        : tamperTarget === 'x25519_epk'
          ? locale === 'zh'
            ? 'RFC 7748 X25519 椭圆曲线标量乘共享密钥偏移，混合 KEK 随之改变'
            : 'RFC 7748 X25519 shared secret diverges on mutated epk, shifting hybrid KEK'
          : locale === 'zh'
            ? '混合 KEK 派生完成，进入 AEAD 完整性校验网关'
            : 'Hybrid KEK derived, entering AEAD tag authentication gate';

    return {
      tampered: true,
      byteIndex,
      origHex: toHexByte(origByte),
      mutatedHex: toHexByte(mutatedByte),
      cells,
      stage1Status,
      stage2Status,
      stage3Status:
        locale === 'zh'
          ? 'SP 800-38D AES-256-GCM 常量时间比对拦截 1-bit 篡改 (AuthValid = 0)'
          : 'SP 800-38D AES-256-GCM constant-time tag check rejects 1-bit fault (AuthValid = 0)',
      stage4Status:
        locale === 'zh'
          ? '确定性安全防御生效 · 明文缓冲区清零 (0x00...00) 且零错误分支泄露'
          : 'Deterministic defense active · Plaintext buffer zeroed (0x00...00) before return',
    };
  }, [bitOffset, locale, tamperTarget]);

  return (
    <section
      id="quantum"
      ref={sectionRef}
      data-verification-status="in-rd"
      className="relative w-full overflow-x-clip py-20 sm:py-28"
      style={{
        backgroundColor: 'var(--bg-vacuum)',
        borderTop: '1px solid var(--line-subtle)',
      }}
    >
      <AtelierBackdrop chapter="quantum" zIndexClass="z-0" />

      <div className="relative z-10 mx-auto flex w-full max-w-[1320px] flex-col gap-10 px-5 sm:px-8 lg:px-12">
        {/* Section Header: Starts Directly with <h2> */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex max-w-3xl flex-col gap-3">
            <h2 className="type-heading" style={{ color: 'var(--text-primary)' }}>
              {locale === 'zh'
                ? '可交互的量子态演化与后量子密码实验台'
                : 'Interactive quantum simulation and post-quantum security lab'}
            </h2>

            <p className="type-sm tabular-nums" style={{ color: 'var(--accent-gold)' }}>
              {locale === 'zh'
                ? 'In R&D · 正在研发（本地纯软件双栈预发布） · 本地 20 线程 x86-64 AVX2 实测内核，不涉及物理超导 QPU 硬件声明'
                : 'In R&D · 正在研发（本地纯软件双栈预发布） · Local 20-thread x86-64 AVX2 pure-software kernels, zero physical QPU hardware claims'}
            </p>

            <p className="type-body" style={{ color: 'var(--text-muted)' }}>
              {locale === 'zh'
                ? '围绕正在推进的本地量子双栈工程，左侧实验台提供实时量子态噪声外推与抗量子混合信封篡改推演，右侧披露经本地审计验证的 C++20 原生内核架构。'
                : 'Grounded in active local dual-stack R&D, this workbench pairs real-time Kraus/ZNE state simulation and post-quantum fault-injection physics with audited C++20 software architecture.'}
            </p>
          </div>

          <div className="w-full lg:w-auto">
            <SegmentedTabs
              ariaLabel={
                locale === 'zh'
                  ? '切换量子仿真与抗量子安全实验台'
                  : 'Switch between QuantumVista Studio and QShield PQC workbenches'
              }
              role="tablist"
              options={suiteTabs}
              value={activeSuite}
              onChange={setActiveSuite}
            />
          </div>
        </div>

        {/* TAB 1: QuantumVista Studio · Quantum State & Noise Kernels */}
        {activeSuite === 'vista' ? (
          <div
            role="tabpanel"
            aria-label={
              locale === 'zh'
                ? 'QuantumVista Studio 量子态与噪声核实验台'
                : 'QuantumVista Studio quantum state and noise workbench'
            }
            className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10"
          >
            {/* Left 7 Cols: Interactive 3-Way Ideal / Kraus / ZNE Workbench */}
            <div
              data-revealed={glassRevealed ? 'true' : 'false'}
              className="cryo-glass glass-clip-reveal p-5 sm:p-7 lg:col-span-7"
              style={{
                backgroundColor: '#FFFFFF',
                boxShadow: '0 18px 44px rgba(15, 28, 58, 0.07)',
              }}
            >
              <div
                data-revealed={glassRevealed ? 'true' : 'false'}
                className="glass-inner-reveal flex flex-col gap-6"
              >
                {/* Preset Selector Strip */}
                <div className="flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="type-subhead">
                      {locale === 'zh'
                        ? '三路理想态矢、Kraus 含噪与零噪声外推 (ZNE) 示波器'
                        : '3-way Ideal vs. Kraus noisy vs. ZNE interference oscilloscope'}
                    </span>
                    <span className="type-sm tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {presetSpec.circuitNotation}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <SegmentedTabs
                      ariaLabel={locale === 'zh' ? '选择量子线路预设' : 'Select quantum circuit preset'}
                      role="radiogroup"
                      options={presetOptions}
                      value={activePreset}
                      onChange={handlePresetChange}
                    />
                  </div>

                  <p className="type-sm" style={{ color: 'var(--text-muted)' }}>
                    {locale === 'zh' ? presetSpec.noteZh : presetSpec.noteEn}
                  </p>
                </div>

                {/* DPR-Capped Canvas 2D Oscilloscope */}
                <div
                  ref={scopeWrapRef}
                  className="w-full overflow-hidden rounded-lg"
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid var(--line-subtle)',
                  }}
                >
                  <canvas
                    ref={scopeCanvasRef}
                    className="block h-[232px] w-full"
                    aria-label={
                      locale === 'zh'
                        ? '理想纯态、Kraus 退相干与 Richardson 零噪声外推干涉曲线对比'
                        : 'Interference fringe comparison across Ideal statevector, Kraus noisy channel, and Richardson ZNE mitigation'
                    }
                  />

                  <div
                    className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5 px-4 py-2.5 type-sm tabular-nums"
                    style={{
                      backgroundColor: '#F6F9FE',
                      borderTop: '1px solid var(--line-subtle)',
                    }}
                  >
                    <span className="inline-flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                      <span
                        aria-hidden="true"
                        className="inline-block h-[2px] w-4"
                        style={{ backgroundColor: '#0066B8' }}
                      />
                      {locale === 'zh' ? 'Ideal 理想态矢' : 'Ideal statevector'}
                    </span>

                    <span className="inline-flex items-center gap-2" style={{ color: 'var(--accent-gold)' }}>
                      <span
                        aria-hidden="true"
                        className="inline-block h-[2px] w-4"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(90deg, #C8740A 0 5px, transparent 5px 8px)',
                        }}
                      />
                      {locale === 'zh' ? 'Kraus 含噪演化' : 'Kraus noisy DM'} (F{' '}
                      {quantumMetrics.fidelityKraus.toFixed(4)})
                    </span>

                    <span className="inline-flex items-center gap-2" style={{ color: '#0F766E' }}>
                      <span
                        aria-hidden="true"
                        className="inline-block h-[2.5px] w-4"
                        style={{ backgroundColor: '#0D9488' }}
                      />
                      {locale === 'zh' ? '1x/3x/5x ZNE 外推' : '1x/3x/5x ZNE'} (F{' '}
                      {quantumMetrics.fidelityZne.toFixed(4)})
                    </span>
                  </div>
                </div>

                {/* Continuous Phase & Noise Range Controls */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <label className="flex flex-col gap-1.5">
                    <span className="flex items-center justify-between type-sm tabular-nums">
                      <span style={{ color: 'var(--text-muted)' }}>
                        {locale === 'zh' ? '极角 θ' : 'Polar angle θ'}
                      </span>
                      <strong style={{ color: 'var(--text-primary)' }}>{thetaDeg}°</strong>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={180}
                      step={1}
                      value={thetaDeg}
                      onChange={(e) =>
                        updateAngles(Number(e.target.value) * DEG_TO_RAD, currentPhi)
                      }
                      className="cryo-range"
                      aria-label={locale === 'zh' ? '调节量子态极角 θ' : 'Adjust polar angle theta'}
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="flex items-center justify-between type-sm tabular-nums">
                      <span style={{ color: 'var(--text-muted)' }}>
                        {locale === 'zh' ? '方位相位 φ' : 'Azimuthal phase φ'}
                      </span>
                      <strong style={{ color: 'var(--text-primary)' }}>{phiDeg}°</strong>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      step={1}
                      value={phiDeg}
                      onChange={(e) =>
                        updateAngles(currentTheta, Number(e.target.value) * DEG_TO_RAD)
                      }
                      className="cryo-range"
                      aria-label={locale === 'zh' ? '调节量子态方位相位 φ' : 'Adjust azimuthal phase phi'}
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="flex items-center justify-between type-sm tabular-nums">
                      <span style={{ color: 'var(--text-muted)' }}>
                        {locale === 'zh' ? '退极化噪声 ε' : 'Depolarizing ε'}
                      </span>
                      <strong style={{ color: 'var(--accent-gold)' }}>{noiseEps.toFixed(3)}</strong>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={0.25}
                      step={0.005}
                      value={noiseEps}
                      onChange={(e) => setNoiseEps(Number(e.target.value))}
                      className="cryo-range"
                      aria-label={
                        locale === 'zh' ? '调节退极化信道噪声率 ε' : 'Adjust depolarizing noise epsilon'
                      }
                    />
                  </label>
                </div>

                {/* Live Tabular Readout Footer */}
                <div
                  className="flex flex-wrap items-center justify-between gap-4 border-t pt-4 type-sm tabular-nums"
                  style={{ borderColor: 'var(--line-subtle)' }}
                >
                  <span style={{ color: 'var(--text-muted)' }}>
                    Bloch (x, y, z):{' '}
                    <strong style={{ color: 'var(--text-primary)' }}>
                      ({quantumMetrics.blochX >= 0 ? '+' : ''}
                      {quantumMetrics.blochX.toFixed(2)},{' '}
                      {quantumMetrics.blochY >= 0 ? '+' : ''}
                      {quantumMetrics.blochY.toFixed(2)},{' '}
                      {quantumMetrics.blochZ >= 0 ? '+' : ''}
                      {quantumMetrics.blochZ.toFixed(2)})
                    </strong>
                  </span>

                  <span style={{ color: 'var(--text-muted)' }}>
                    {locale === 'zh' ? 'ZNE 变差距离压缩' : 'ZNE TVD reduction'}:{' '}
                    <strong style={{ color: 'var(--accent-cyan)' }}>
                      {quantumMetrics.tvdGain.toFixed(1)}×
                    </strong>
                  </span>

                  <span style={{ color: 'var(--text-muted)' }}>
                    {locale === 'zh' ? '等效路由门深' : 'Routed gate depth'}:{' '}
                    <strong style={{ color: 'var(--text-primary)' }}>d = {quantumMetrics.depth}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Right 5 Cols: Audited QuantumVista Studio Kernel Architecture Dossier */}
            <div className="flex flex-col gap-6 lg:col-span-5">
              <figure
                className="m-0 overflow-hidden rounded-xl"
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid var(--line-subtle)',
                  boxShadow: '0 18px 44px rgba(15, 28, 58, 0.07)',
                }}
              >
                <FlowMediaStage
                  key={activeSuiteSpec.flowSlotId}
                  slotId={activeSuiteSpec.flowSlotId}
                  variant="dossier-plate"
                  locale={locale}
                  active
                  className="!rounded-none"
                />
              </figure>

              <div className="flex flex-col gap-4">
                <h3 className="type-subhead">
                  {locale === 'zh'
                    ? 'QuantumVista Studio · 25 个 C++20 AVX2/OpenMP 原生内核架构'
                    : 'QuantumVista Studio · 25 native C++20 AVX2/OpenMP simulation & FTQC kernels'}
                </h3>

                <ul
                  className="m-0 flex list-none flex-col p-0 type-body"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <li
                    className="border-t py-3.5"
                    style={{ borderColor: 'var(--line-subtle)' }}
                  >
                    <strong style={{ color: 'var(--text-primary)' }}>
                      {locale === 'zh' ? '5 引擎异构仿真织物：' : '5-engine heterogeneous fabric: '}
                    </strong>
                    {locale === 'zh'
                      ? '按线路结构调度 24Q SoA AVX2+FMA 态矢（本地 20 线程实测 20Q 耗时 10.34 ms）、2,048Q 64-bit POPCNT 位压缩稳定子（512 shots 78.66 ms）、96Q 复数 Jacobi-SVD MPS（0.246 ms）与 10Q Kraus 密度矩阵。'
                      : 'Dispatches across 24Q Structure-of-Arrays AVX2+FMA statevector (20Q in 10.34 ms on local 20-thread CPU), 2,048Q POPCNT stabilizer (512 shots in 78.66 ms), 96Q Jacobi-SVD MPS (0.246 ms), and 10Q exact Kraus DM.'}
                  </li>

                  <li
                    className="border-t py-3.5"
                    style={{ borderColor: 'var(--line-subtle)' }}
                  >
                    <strong style={{ color: 'var(--text-primary)' }}>
                      {locale === 'zh' ? '跨框架无损转译与图重写：' : 'Lossless transpiler & ZX-SABRE: '}
                    </strong>
                    {locale === 'zh'
                      ? '支持 OpenQASM 3.0、Qiskit、Cirq 与 PennyLane 双向等价互转（态矢保真度验证 F = 1.0000），结合 ZX-Calculus 图形化约简（-71.03% 门数）与 7-Pass SABRE 拓扑路由。'
                      : 'Bidirectional conversion across OpenQASM 3.0, Qiskit, Cirq, and PennyLane verified at statevector fidelity F = 1.0000, paired with ZX-Calculus (-71.03% gate count) and 7-pass SABRE routing.'}
                  </li>

                  <li
                    className="border-t border-b py-3.5"
                    style={{ borderColor: 'var(--line-subtle)' }}
                  >
                    <strong style={{ color: 'var(--text-primary)' }}>
                      {locale === 'zh' ? '容错纠错 (FTQC) 与科学求解核：' : 'FTQC error correction & solvers: '}
                    </strong>
                    {locale === 'zh'
                      ? '内置二维旋转表面码（d = 3..9 MWPM 与 Union-Find 解码）、IBM [[144,12,12]] Gross qLDPC (BP+OSD-1)、15-to-1 魔态蒸馏及 16Q 无矩阵 Lanczos 求解器。'
                      : 'Includes 2D rotated surface code (d = 3..9 MWPM and Union-Find), IBM [[144,12,12]] Gross qLDPC BP+OSD-1, 15-to-1 magic-state distillation, and 16Q matrix-free Lanczos.'}
                  </li>
                </ul>

                <p className="type-sm tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  C++20 AVX2/FMA/OpenMP (MSVC /W4 /WX) · Python FastAPI · OpenQASM 3.0 · ZX-Calculus · 48,192 SLOC (Local R&D)
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* TAB 2: QShield PQC (量盾) · Post-Quantum Cryptography & HNDL Security */
          <div
            role="tabpanel"
            aria-label={
              locale === 'zh'
                ? 'QShield PQC 抗量子密码学与混合信封实验台'
                : 'QShield PQC post-quantum security and hybrid envelope workbench'
            }
            className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10"
          >
            {/* Left 7 Cols: Mosca X+Y>Z HNDL Analyzer + 1-Bit Hybrid Envelope Tamper Simulator */}
            <div
              data-revealed={glassRevealed ? 'true' : 'false'}
              className="cryo-glass glass-clip-reveal p-5 sm:p-7 lg:col-span-7"
              style={{
                backgroundColor: '#FFFFFF',
                boxShadow: '0 18px 44px rgba(15, 28, 58, 0.07)',
              }}
            >
              <div
                data-revealed={glassRevealed ? 'true' : 'false'}
                className="glass-inner-reveal flex flex-col gap-7"
              >
                {/* Instrument A: Mosca's Theorem X + Y > Z HNDL Horizon Analyzer */}
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="type-subhead">
                      {locale === 'zh'
                        ? 'Mosca 定理 (X + Y > Z) 量子窃密解密风险窗口推演'
                        : 'Mosca theorem (X + Y > Z) HNDL risk horizon analyzer'}
                    </h3>
                    <span
                      className="type-sm tabular-nums"
                      style={{
                        color: moscaState.exposed ? '#BE123C' : 'var(--accent-cyan)',
                        fontWeight: 600,
                      }}
                    >
                      {moscaState.exposed
                        ? locale === 'zh'
                          ? `HNDL 暴露超限 +${moscaState.margin} 年 (X + Y = ${moscaState.totalNeeded} > Z = ${crqcHorizonZ})`
                          : `HNDL exposure +${moscaState.margin} yrs (X + Y = ${moscaState.totalNeeded} > Z = ${crqcHorizonZ})`
                        : locale === 'zh'
                          ? `安全迁移裕度 ${Math.abs(moscaState.margin)} 年 (X + Y = ${moscaState.totalNeeded} <= Z = ${crqcHorizonZ})`
                          : `Safe migration margin ${Math.abs(moscaState.margin)} yrs (X + Y = ${moscaState.totalNeeded} <= Z = ${crqcHorizonZ})`}
                    </span>
                  </div>

                  {/* Proportional Timeline Bar */}
                  <div
                    className="relative flex flex-col gap-2.5 rounded-lg p-4"
                    style={{
                      backgroundColor: '#F6F9FE',
                      border: '1px solid var(--line-subtle)',
                    }}
                  >
                    <div
                      className="relative h-5 w-full overflow-hidden rounded-md"
                      style={{
                        backgroundColor: '#E6ECF6',
                        border: '1px solid rgba(11, 19, 36, 0.08)',
                      }}
                    >
                      <div
                        className="absolute inset-y-0 left-0"
                        style={{
                          width: `${moscaState.migWidthPct.toFixed(2)}%`,
                          backgroundColor: '#0284C7',
                          transitionProperty: 'width',
                          transitionDuration: '180ms',
                          transitionTimingFunction: 'var(--ease-out-quart)',
                        }}
                      />
                      <div
                        className="absolute inset-y-0"
                        style={{
                          left: `${moscaState.migWidthPct.toFixed(2)}%`,
                          width: `${moscaState.shelfWidthPct.toFixed(2)}%`,
                          backgroundColor: moscaState.exposed
                            ? 'rgba(225, 29, 72, 0.24)'
                            : 'rgba(2, 132, 199, 0.32)',
                          transitionProperty: 'left, width, background-color',
                          transitionDuration: '180ms',
                          transitionTimingFunction: 'var(--ease-out-quart)',
                        }}
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-y-0 w-[2.5px]"
                        style={{
                          left: `${moscaState.crqcPosPct.toFixed(2)}%`,
                          backgroundColor: '#0B1324',
                          boxShadow: '0 0 0 2px rgba(255, 255, 255, 0.92)',
                          transitionProperty: 'left',
                          transitionDuration: '180ms',
                          transitionTimingFunction: 'var(--ease-out-quart)',
                        }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 type-sm tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      <span>
                        <strong style={{ color: 'var(--accent-cyan)' }}>Y = {migrationY}y</strong>{' '}
                        {locale === 'zh' ? 'PQC 迁移工期' : 'PQC migration'}
                      </span>
                      <span>
                        <strong style={{ color: 'var(--accent-gold)' }}>X = {shelfLifeX}y</strong>{' '}
                        {locale === 'zh' ? '机密保质年限' : 'Secret shelf-life'}
                      </span>
                      <span>
                        <strong style={{ color: 'var(--text-primary)' }}>Z = {crqcHorizonZ}y</strong>{' '}
                        {locale === 'zh' ? 'CRQC 破译阈值' : 'CRQC horizon'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <label className="flex flex-col gap-1.5">
                      <span className="flex items-center justify-between type-sm tabular-nums">
                        <span style={{ color: 'var(--text-muted)' }}>
                          {locale === 'zh' ? '保密年限 X' : 'Shelf-life X'}
                        </span>
                        <strong style={{ color: 'var(--text-primary)' }}>{shelfLifeX} yrs</strong>
                      </span>
                      <input
                        type="range"
                        min={1}
                        max={25}
                        step={1}
                        value={shelfLifeX}
                        onChange={(e) => setShelfLifeX(Number(e.target.value))}
                        className="cryo-range"
                        aria-label={locale === 'zh' ? '调节数据保密年限 X' : 'Adjust secret shelf-life X'}
                      />
                    </label>

                    <label className="flex flex-col gap-1.5">
                      <span className="flex items-center justify-between type-sm tabular-nums">
                        <span style={{ color: 'var(--text-muted)' }}>
                          {locale === 'zh' ? '迁移周期 Y' : 'Migration Y'}
                        </span>
                        <strong style={{ color: 'var(--text-primary)' }}>{migrationY} yrs</strong>
                      </span>
                      <input
                        type="range"
                        min={1}
                        max={10}
                        step={1}
                        value={migrationY}
                        onChange={(e) => setMigrationY(Number(e.target.value))}
                        className="cryo-range"
                        aria-label={locale === 'zh' ? '调节抗量子迁移周期 Y' : 'Adjust PQC migration duration Y'}
                      />
                    </label>

                    <label className="flex flex-col gap-1.5">
                      <span className="flex items-center justify-between type-sm tabular-nums">
                        <span style={{ color: 'var(--text-muted)' }}>
                          {locale === 'zh' ? '量子窗口 Z' : 'CRQC horizon Z'}
                        </span>
                        <strong style={{ color: 'var(--text-primary)' }}>{crqcHorizonZ} yrs</strong>
                      </span>
                      <input
                        type="range"
                        min={5}
                        max={25}
                        step={1}
                        value={crqcHorizonZ}
                        onChange={(e) => setCrqcHorizonZ(Number(e.target.value))}
                        className="cryo-range"
                        aria-label={locale === 'zh' ? '调节密码学相关量子计算机阈值 Z' : 'Adjust CRQC horizon Z'}
                      />
                    </label>
                  </div>
                </div>

                {/* Instrument B: X25519 + ML-KEM-768 Hybrid Envelope 1-Bit Tamper Simulator */}
                <div
                  className="flex flex-col gap-4 border-t pt-6"
                  style={{ borderColor: 'var(--line-subtle)' }}
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="type-subhead">
                        {locale === 'zh'
                          ? 'X25519 + ML-KEM-768 混合加密信封 1-Bit 故障注入防御实验'
                          : 'X25519 + ML-KEM-768 hybrid envelope 1-bit tamper simulator'}
                      </h3>
                      <span
                        className="type-sm tabular-nums"
                        style={{
                          color: envelopeTrace.tampered ? '#BE123C' : 'var(--accent-cyan)',
                          fontWeight: 600,
                        }}
                      >
                        {envelopeTrace.tampered
                          ? locale === 'zh'
                            ? `拦截生效 · Byte [${envelopeTrace.byteIndex}] 0x${envelopeTrace.origHex} -> 0x${envelopeTrace.mutatedHex}`
                            : `Fault rejected · Byte [${envelopeTrace.byteIndex}] 0x${envelopeTrace.origHex} -> 0x${envelopeTrace.mutatedHex}`
                          : locale === 'zh'
                            ? '信封完整 · 48/48 KAT 向量一致'
                            : 'Envelope intact · 48/48 KAT verified'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <SegmentedTabs
                        ariaLabel={
                          locale === 'zh'
                            ? '切换混合信封单比特翻转字段'
                            : 'Select hybrid envelope 1-bit fault target'
                        }
                        role="radiogroup"
                        options={tamperOptions}
                        value={tamperTarget}
                        onChange={setTamperTarget}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-3">
                    <label className="flex flex-col gap-1">
                      <span className="flex items-center justify-between type-sm tabular-nums">
                        <span style={{ color: 'var(--text-muted)' }}>
                          {locale === 'zh'
                            ? '翻转比特索引（定位 16 字节雪崩矩阵）'
                            : 'Injected bit index (16-byte avalanche matrix)'}
                        </span>
                        <strong style={{ color: 'var(--text-primary)' }}>
                          Bit #{bitOffset} · Byte [{envelopeTrace.byteIndex}]
                        </strong>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={127}
                        step={1}
                        value={bitOffset}
                        onChange={(e) => setBitOffset(Number(e.target.value))}
                        className="cryo-range"
                        aria-label={
                          locale === 'zh'
                            ? '选择单比特翻转偏移位置'
                            : 'Select 1-bit fault injection offset'
                        }
                      />
                    </label>

                    {/* 16-Cell Daylight Hex Avalanche & Constant-Time Fallback Matrix */}
                    <div
                      className="flex flex-col gap-2.5 rounded-lg p-3.5"
                      style={{
                        backgroundColor: '#F6F9FE',
                        border: '1px solid var(--line-subtle)',
                      }}
                    >
                      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
                        {envelopeTrace.cells.map((cell) => {
                          const cellBg =
                            cell.state === 'avalanche'
                              ? 'rgba(225, 29, 72, 0.10)'
                              : cell.state === 'fallback'
                                ? 'rgba(0, 102, 184, 0.10)'
                                : '#F4F7FC';
                          const cellBorder =
                            cell.state === 'avalanche'
                              ? cell.isInjectedByte
                                ? '#BE123C'
                                : 'rgba(190, 18, 60, 0.34)'
                              : cell.state === 'fallback'
                                ? 'rgba(0, 102, 184, 0.30)'
                                : 'rgba(11, 19, 36, 0.10)';
                          const cellColor =
                            cell.state === 'avalanche'
                              ? '#BE123C'
                              : cell.state === 'fallback'
                                ? '#0066B8'
                                : '#0B1324';

                          return (
                            <div
                              key={cell.index}
                              className="flex items-center justify-center rounded-md border py-1.5 type-sm tabular-nums"
                              style={{
                                backgroundColor: cellBg,
                                borderColor: cellBorder,
                                color: cellColor,
                                fontWeight: cell.state === 'intact' ? 500 : 700,
                              }}
                            >
                              0x{cell.hex}
                            </div>
                          );
                        })}
                      </div>

                      <div
                        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 type-sm tabular-nums"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            aria-hidden="true"
                            className="inline-block h-2.5 w-2.5 rounded-xs border"
                            style={{
                              backgroundColor: '#F4F7FC',
                              borderColor: 'rgba(11, 19, 36, 0.18)',
                            }}
                          />
                          {locale === 'zh' ? '完整字节' : 'Intact hex'}
                        </span>

                        <span className="inline-flex items-center gap-1.5" style={{ color: '#BE123C' }}>
                          <span
                            aria-hidden="true"
                            className="inline-block h-2.5 w-2.5 rounded-xs border"
                            style={{
                              backgroundColor: 'rgba(225, 29, 72, 0.12)',
                              borderColor: '#BE123C',
                            }}
                          />
                          {locale === 'zh' ? '1-Bit 翻转与雪崩偏移' : '1-Bit fault / avalanche diff'}
                        </span>

                        <span className="inline-flex items-center gap-1.5" style={{ color: '#0066B8' }}>
                          <span
                            aria-hidden="true"
                            className="inline-block h-2.5 w-2.5 rounded-xs border"
                            style={{
                              backgroundColor: 'rgba(0, 102, 184, 0.12)',
                              borderColor: '#0066B8',
                            }}
                          />
                          {locale === 'zh' ? 'FO / 常量时间回退保护' : 'FO / CT fallback-protected'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Deterministic 4-Stage Constant-Time Defense Pipeline */}
                  <ol
                    className="m-0 flex list-none flex-col p-0 type-sm tabular-nums"
                    style={{ borderTop: '1px solid var(--line-subtle)' }}
                  >
                    <li
                      className="flex items-baseline justify-between gap-4 border-b py-2.5"
                      style={{ borderColor: 'var(--line-subtle)' }}
                    >
                      <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                        1. FIPS 203 FO Decaps
                      </span>
                      <span className="text-right" style={{ color: 'var(--text-muted)' }}>
                        {envelopeTrace.stage1Status}
                      </span>
                    </li>
                    <li
                      className="flex items-baseline justify-between gap-4 border-b py-2.5"
                      style={{ borderColor: 'var(--line-subtle)' }}
                    >
                      <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                        2. Hybrid HKDF-SHA3-256
                      </span>
                      <span className="text-right" style={{ color: 'var(--text-muted)' }}>
                        {envelopeTrace.stage2Status}
                      </span>
                    </li>
                    <li
                      className="flex items-baseline justify-between gap-4 border-b py-2.5"
                      style={{ borderColor: 'var(--line-subtle)' }}
                    >
                      <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                        3. AES-256-GCM Tag Eq
                      </span>
                      <span
                        className="text-right"
                        style={{
                          color: envelopeTrace.tampered ? '#BE123C' : 'var(--accent-cyan)',
                        }}
                      >
                        {envelopeTrace.stage3Status}
                      </span>
                    </li>
                    <li className="flex items-baseline justify-between gap-4 pt-2.5">
                      <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                        4. Plaintext Gate
                      </span>
                      <span
                        className="text-right"
                        style={{
                          color: 'var(--accent-cyan)',
                          fontWeight: 600,
                        }}
                      >
                        {envelopeTrace.stage4Status}
                      </span>
                    </li>
                  </ol>
                </div>
              </div>
            </div>

            {/* Right 5 Cols: Audited QShield PQC Architecture Dossier */}
            <div className="flex flex-col gap-6 lg:col-span-5">
              <figure
                className="m-0 overflow-hidden rounded-xl"
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid var(--line-subtle)',
                  boxShadow: '0 18px 44px rgba(15, 28, 58, 0.07)',
                }}
              >
                <FlowMediaStage
                  key={activeSuiteSpec.flowSlotId}
                  slotId={activeSuiteSpec.flowSlotId}
                  variant="dossier-plate"
                  locale={locale}
                  active
                  className="!rounded-none"
                />
              </figure>

              <div className="flex flex-col gap-4">
                <h3 className="type-subhead">
                  {locale === 'zh'
                    ? '量盾 QShield PQC · 6 个零 OpenSSL 依赖 C++20 密码内核'
                    : 'QShield PQC · 6 zero-OpenSSL native C++20 cryptographic kernels'}
                </h3>

                <ul
                  className="m-0 flex list-none flex-col p-0 type-body"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <li
                    className="border-t py-3.5"
                    style={{ borderColor: 'var(--line-subtle)' }}
                  >
                    <strong style={{ color: 'var(--text-primary)' }}>
                      {locale === 'zh' ? 'NIST FIPS 202/203/204/205 全栈自研：' : 'Full NIST PQC standard suite: '}
                    </strong>
                    {locale === 'zh'
                      ? '零外部密码库依赖实现 SHA-3/SHAKE256、ML-KEM-512/768/1024、ML-DSA-44/65/87 与纯哈希无状态签名 SLH-DSA，编译为 271 KB 原生动态库。'
                      : 'Zero-dependency C++20 implementations of SHA-3/SHAKE256, ML-KEM-512/768/1024, ML-DSA-44/65/87, and stateless hash-based SLH-DSA compiled into a 271 KB native library.'}
                  </li>

                  <li
                    className="border-t py-3.5"
                    style={{ borderColor: 'var(--line-subtle)' }}
                  >
                    <strong style={{ color: 'var(--text-primary)' }}>
                      {locale === 'zh' ? '48/48 KAT 与全字段 1-Bit 篡改验证：' : '48/48 KAT & 1-bit tamper defense: '}
                    </strong>
                    {locale === 'zh'
                      ? 'IETF X25519 + ML-KEM-768 混合信封网关通过全部 48 项官方已知答案测试与 6 字段单比特翻转隐式拒绝验证，阻断选择密文时序侧信道。'
                      : 'IETF X25519 + ML-KEM-768 hybrid gateway verified against 48/48 official NIST/RFC KAT vectors and 6-field 1-bit fault injection with constant-time FO implicit rejection.'}
                  </li>

                  <li
                    className="border-t border-b py-3.5"
                    style={{ borderColor: 'var(--line-subtle)' }}
                  >
                    <strong style={{ color: 'var(--text-primary)' }}>
                      {locale === 'zh' ? 'CBOM 密码资产审计与三级抗量子 PKI：' : 'CycloneDX 1.6 CBOM & 3-tier PQC PKI: '}
                    </strong>
                    {locale === 'zh'
                      ? '配备 AVX2+OpenMP 高速密码资产扫描器（本地实测 579 至 663 MB/s，导出 CycloneDX 1.6 清单）、SHA-256 哈希链 KMS 日志与 SLH-DSA 根证书三级信任链。'
                      : 'Pairs a 579 to 663 MB/s AVX2+OpenMP CBOM scanner (CycloneDX 1.6 export) with a SHA-256 hash-chained KMS audit log and SLH-DSA Root -> ML-DSA-65 3-tier PKI.'}
                  </li>
                </ul>

                <p className="type-sm tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  C++20 Zero-OpenSSL · FIPS 203 ML-KEM · FIPS 204 ML-DSA · FIPS 205 SLH-DSA · CycloneDX 1.6 · 15,625 SLOC (Local R&D)
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
