import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { SEED_PROJECTS } from '../data/siteData';
import { useReducedMotion } from '../engine/useReducedMotion';
import type { Locale, LocalizedText, VerificationStatus } from '../types/site';
import { SegmentedTabs } from './SegmentedTabs';

export type KernelLayerId =
  | 'quantum-simd'
  | 'pqc-envelope'
  | 'sandbox-bus'
  | 'ast-whiteboard'
  | 'offline-atlas';

export interface OpticalXRayStageProps {
  locale: Locale;
  className?: string;
}

interface KernelLayerSpec {
  id: KernelLayerId;
  status: VerificationStatus;
  shortLabel: LocalizedText;
  title: LocalizedText;
  telemetryBadge: string;
  specNote: LocalizedText;
  description: LocalizedText;
  repoUrl?: string;
  liveUrl?: string;
  /** Normalized anchor (ax, ay) in [0, 1]^2 on knowledge-holo-stage.jpg (1376x768) */
  anchorX: number;
  anchorY: number;
  /** Normalized rest label center/anchor in stage container [0, 1]^2 for >=768px */
  restBoxX: number;
  restBoxY: number;
  align: 'left' | 'right';
  /** Depth weight in [0.55, 1.0] for M09 counter-cursor inertia */
  depth: number;
}

interface TrailBlobNode {
  x: number;
  y: number;
  r: number;
  alpha: number;
  seed: number;
}

const STAGE_INTRINSIC_W = 1376;
const STAGE_INTRINSIC_H = 768;

const TRAIL_MAX = 42;
const HEAD_R_CSS = 132;
const SAMPLE_DIST_CSS = 8;
const DECAY_BASE = 0.915;
const HARMONIC_POINTS = 24;

const APEX_PROJECT = SEED_PROJECTS.find((item) => item.id === 'apex-cluster');
const COMPANION_PROJECT = SEED_PROJECTS.find((item) => item.id === 'companion-space');
const LAW_ATLAS_PROJECT = SEED_PROJECTS.find((item) => item.id === 'law-exam-atlas');

const APEX_STARS = (APEX_PROJECT?.stars ?? 0).toLocaleString('en-US');
const COMPANION_STARS = (COMPANION_PROJECT?.stars ?? 0).toLocaleString('en-US');
const LAW_STARS = (LAW_ATLAS_PROJECT?.stars ?? 0).toLocaleString('en-US');

const KERNEL_LAYERS: readonly KernelLayerSpec[] = [
  {
    id: 'quantum-simd',
    status: 'in-rd',
    shortLabel: { zh: '量子态矢核', en: 'SIMD Quantum' },
    title: { zh: 'AVX2 / FMA 量子态矢核', en: 'AVX2 / FMA Statevector Core' },
    telemetryBadge: 'QuantumVista · 25 C++20 Kernels',
    specNote: {
      zh: 'In R&D · 24Q SoA 态矢 · 2,048Q POPCNT 稳定子 · 96Q MPS',
      en: 'In R&D · 24Q SoA Statevector · 2,048Q POPCNT Stabilizer · 96Q MPS',
    },
    description: {
      zh: '底层分离实虚部（SoA）AVX2+FMA 与 OpenMP 并行算子织物，支撑理想纯态、Kraus 退相干与 1x/3x/5x 酉门折叠零噪声外推毫秒级同屏解算。',
      en: 'Bottom-layer Structure-of-Arrays AVX2+FMA and OpenMP kernel fabric powering millisecond Ideal, Kraus noisy, and 1x/3x/5x ZNE state evolution.',
    },
    anchorX: 0.575,
    anchorY: 0.8,
    restBoxX: 0.912,
    restBoxY: 0.81,
    align: 'right',
    depth: 0.92,
  },
  {
    id: 'pqc-envelope',
    status: 'in-rd',
    shortLabel: { zh: '抗量子信封', en: 'PQC Envelope' },
    title: { zh: 'FIPS 203/204 抗量子信封', en: 'FIPS 203/204 PQC Envelope' },
    telemetryBadge: 'QShield PQC · Zero-OpenSSL',
    specNote: {
      zh: 'In R&D · X25519 + ML-KEM-768 · 48/48 KAT · 1-Bit 隐式拒绝',
      en: 'In R&D · X25519 + ML-KEM-768 · 48/48 KAT · 1-Bit Implicit Reject',
    },
    description: {
      zh: '零外部 OpenSSL 依赖实现 ML-KEM、ML-DSA、SLH-DSA 与 IETF 混合加密信封网关，以常量时间 FO 变换阻断选择密文时序侧信道。',
      en: 'Self-contained C++20 ML-KEM, ML-DSA, and SLH-DSA cryptographic kernels enforcing constant-time FO implicit rejection across hybrid envelopes.',
    },
    anchorX: 0.405,
    anchorY: 0.665,
    restBoxX: 0.025,
    restBoxY: 0.82,
    align: 'left',
    depth: 0.84,
  },
  {
    id: 'sandbox-bus',
    status: 'verified-public',
    shortLabel: { zh: '三权沙箱总线', en: 'Sandbox Bus' },
    title: { zh: '跨六厂三权分立沙箱总线', en: '6-Lab Sandbox Governance Bus' },
    telemetryBadge: `ApexCluster · ${APEX_STARS} ★`,
    specNote: {
      zh: 'MIT 公开仓库 · W4→W1 加权路由 · sha256 非 root Docker 门禁',
      en: 'MIT Public Repo · W4->W1 Routing · sha256 Non-Root Docker Gate',
    },
    description: {
      zh: '子进程剥离继承密钥以纯净复用本地 CLI 订阅，编排六大模型家族异厂编码、交叉评审与不可变容器测试回执放行。',
      en: 'Isolates child-process env keys for local CLI reuse while enforcing cross-vendor coding, review, and sha256 Docker test receipts.',
    },
    repoUrl: APEX_PROJECT?.repoUrl,
    liveUrl: APEX_PROJECT?.liveUrl,
    anchorX: 0.505,
    anchorY: 0.5,
    restBoxX: 0.912,
    restBoxY: 0.49,
    align: 'right',
    depth: 0.76,
  },
  {
    id: 'ast-whiteboard',
    status: 'verified-public',
    shortLabel: { zh: 'AST 白板验算', en: 'AST & Verifier' },
    title: { zh: '零 eval AST 白板与双轮验算', en: 'Zero-eval AST & Dual Verifier' },
    telemetryBadge: `Companion-Space · ${COMPANION_STARS} ★`,
    specNote: {
      zh: 'Apache-2.0 公开仓库 · mathjs AST 白名单 · ItemVerifier 独立验算',
      en: 'Apache-2.0 Public Repo · mathjs AST Guard · Dual-Loop ItemVerifier',
    },
    description: {
      zh: '通过无 eval 抽象语法树解析语音同步参数化函数白板关键帧，联动 ItemVerifier 双循环数理逻辑验算与 FSRS 溯源记忆。',
      en: 'Evaluates speech-synced parametric whiteboard keyframes via a zero-eval AST whitelist paired with dual-loop ItemVerifier checking and FSRS memory.',
    },
    repoUrl: COMPANION_PROJECT?.repoUrl,
    liveUrl: COMPANION_PROJECT?.liveUrl,
    anchorX: 0.39,
    anchorY: 0.34,
    restBoxX: 0.025,
    restBoxY: 0.15,
    align: 'left',
    depth: 0.68,
  },
  {
    id: 'offline-atlas',
    status: 'verified-public',
    shortLabel: { zh: '离线图谱引擎', en: 'Offline Graph' },
    title: { zh: '1,579 题离线知识图谱引擎', en: '1,579-Item Offline Graph Engine' },
    telemetryBadge: `law-exam-atlas · ${LAW_STARS} ★ · 6,025 Edges`,
    specNote: {
      zh: '公开开源仓库 · 零运行时依赖 Canvas/SVG · 支持 file:// 直开',
      en: 'Public Repo · Zero-Dependency Canvas/SVG · Direct file:// Mode',
    },
    description: {
      zh: 'Python 语料校验流水线生成 JSON/JS 双静态载荷，自研 HTML5 Canvas 密集图与矢量 SVG 渲染器流畅驱动 6,025 条可追溯关系边。',
      en: 'Python integrity pipeline emitting dual JSON/JS static payloads for a custom HTML5 Canvas and vector SVG engine across 6,025 traceable edges.',
    },
    repoUrl: LAW_ATLAS_PROJECT?.repoUrl,
    liveUrl: LAW_ATLAS_PROJECT?.liveUrl,
    anchorX: 0.625,
    anchorY: 0.225,
    restBoxX: 0.912,
    restBoxY: 0.16,
    align: 'right',
    depth: 0.62,
  },
];

function computeContainBox(cw: number, ch: number) {
  const safeW = Math.max(1, cw);
  const safeH = Math.max(1, ch);
  const scale = Math.min(safeW / STAGE_INTRINSIC_W, safeH / STAGE_INTRINSIC_H) * 0.92;
  const drawW = STAGE_INTRINSIC_W * scale;
  const drawH = STAGE_INTRINSIC_H * scale;
  const offsetX = (safeW - drawW) * 0.5;
  const offsetY = (safeH - drawH) * 0.5;
  return { scale, drawW, drawH, offsetX, offsetY };
}

function traceHarmonicBlob(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  timeSec: number,
  seed: number,
  wobbleAmpScale: number,
) {
  if (radius <= 0.5) {
    return;
  }

  const ptsX = new Float32Array(HARMONIC_POINTS);
  const ptsY = new Float32Array(HARMONIC_POINTS);
  const baseAmp = 34 * (radius / 128) * wobbleAmpScale;

  for (let k = 0; k < HARMONIC_POINTS; k += 1) {
    const theta = (Math.PI * 2 * k) / HARMONIC_POINTS;
    const harmonic =
      0.45 * Math.sin(3 * theta + 1.4 * timeSec + seed) +
      0.3 * Math.sin(5 * theta - 0.9 * timeSec + 2.3 * seed) +
      0.25 * Math.cos(2 * theta + 1.8 * timeSec + 0.7 * seed);
    const rk = Math.max(1, radius + harmonic * baseAmp);
    ptsX[k] = cx + rk * Math.cos(theta);
    ptsY[k] = cy + rk * Math.sin(theta);
  }

  ctx.beginPath();
  const startMidX = 0.5 * (ptsX[HARMONIC_POINTS - 1] + ptsX[0]);
  const startMidY = 0.5 * (ptsY[HARMONIC_POINTS - 1] + ptsY[0]);
  ctx.moveTo(startMidX, startMidY);

  for (let k = 0; k < HARMONIC_POINTS; k += 1) {
    const next = (k + 1) % HARMONIC_POINTS;
    const midX = 0.5 * (ptsX[k] + ptsX[next]);
    const midY = 0.5 * (ptsY[k] + ptsY[next]);
    ctx.quadraticCurveTo(ptsX[k], ptsY[k], midX, midY);
  }
  ctx.closePath();
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawKernelBlueprintBuffer(
  bufferCanvas: HTMLCanvasElement,
  cw: number,
  ch: number,
  dpr: number,
  activeId: KernelLayerId,
  stageImg: HTMLImageElement | null,
) {
  if (bufferCanvas.width !== cw || bufferCanvas.height !== ch) {
    bufferCanvas.width = cw;
    bufferCanvas.height = ch;
  }
  const ctx = bufferCanvas.getContext('2d');
  if (!ctx) {
    return;
  }

  ctx.clearRect(0, 0, cw, ch);

  const cssW = cw / dpr;
  const cssH = ch / dpr;
  const { drawW, drawH, offsetX, offsetY } = computeContainBox(cssW, cssH);

  const px = (nx: number) => (offsetX + nx * drawW) * dpr;
  const py = (ny: number) => (offsetY + ny * drawH) * dpr;

  // 1. Sunlit Photonic Sapphire & Optical Quartz blueprint lens plate (#EAF2FD -> #E4EEFB)
  const bgGrad = ctx.createRadialGradient(
    px(0.5),
    py(0.5),
    drawW * 0.05 * dpr,
    px(0.5),
    py(0.5),
    Math.max(cw, ch) * 0.66,
  );
  bgGrad.addColorStop(0, 'rgba(234, 242, 253, 0.99)');
  bgGrad.addColorStop(0.62, 'rgba(228, 238, 251, 0.99)');
  bgGrad.addColorStop(1, 'rgba(218, 231, 248, 0.99)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, cw, ch);

  // 2. Precision architectural coordinate grid (#0058A3 sapphire drafting rulings)
  const gridStep = Math.max(18, Math.round(24 * dpr));
  ctx.strokeStyle = 'rgba(0, 88, 163, 0.11)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = (cw * 0.5) % gridStep; gx < cw; gx += gridStep) {
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, ch);
  }
  for (let gy = (ch * 0.5) % gridStep; gy < ch; gy += gridStep) {
    ctx.moveTo(0, gy);
    ctx.lineTo(cw, gy);
  }
  ctx.stroke();

  // 3. Subtle daylight-inverted frosted quartz silhouette under the 5-layer software schematic
  if (stageImg && stageImg.complete && stageImg.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.filter = 'invert(1) hue-rotate(180deg) saturate(0.75) brightness(1.06)';
    ctx.drawImage(
      stageImg,
      offsetX * dpr,
      offsetY * dpr,
      drawW * dpr,
      drawH * dpr,
    );
    ctx.restore();
  }

  // Vertical spine buses connecting L1 (SIMD) -> L2 (PQC) -> L3 (Sandbox) -> L4 (AST) -> L5 (Graph)
  ctx.save();
  ctx.setLineDash([4 * dpr, 4 * dpr]);
  ctx.strokeStyle = 'rgba(0, 88, 163, 0.36)';
  ctx.lineWidth = 1.2 * dpr;
  ctx.beginPath();
  ctx.moveTo(px(0.5), py(0.14));
  ctx.lineTo(px(0.5), py(0.88));
  ctx.moveTo(px(0.39), py(0.28));
  ctx.lineTo(px(0.405), py(0.72));
  ctx.moveTo(px(0.625), py(0.2));
  ctx.lineTo(px(0.575), py(0.84));
  ctx.stroke();
  ctx.restore();

  const styleFor = (id: KernelLayerId) => {
    const isSelected = id === activeId;
    return {
      isSelected,
      stroke: isSelected ? '#A85D00' : 'rgba(0, 88, 163, 0.78)',
      accent: isSelected ? '#0058A3' : 'rgba(168, 93, 0, 0.64)',
      fill: isSelected ? 'rgba(255, 255, 255, 0.84)' : 'rgba(255, 255, 255, 0.58)',
      width: (isSelected ? 2.0 : 1.25) * dpr,
    };
  };

  // Layer 5 (Top-Right): 1,579-Item Offline Knowledge Graph Constellation ('offline-atlas')
  {
    const st = styleFor('offline-atlas');
    const nodes: Array<[number, number]> = [
      [0.625, 0.225],
      [0.545, 0.165],
      [0.575, 0.275],
      [0.675, 0.155],
      [0.705, 0.245],
      [0.648, 0.305],
      [0.515, 0.225],
      [0.735, 0.185],
    ];
    const edges: Array<[number, number]> = [
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
      [0, 5],
      [1, 6],
      [2, 6],
      [3, 7],
      [4, 7],
      [2, 5],
      [3, 4],
      [1, 3],
    ];

    // 1-Hop radial adjacency lens arc
    ctx.strokeStyle = st.accent;
    ctx.lineWidth = 1.05 * dpr;
    ctx.beginPath();
    ctx.ellipse(
      px(0.625),
      py(0.225),
      drawW * 0.125 * dpr,
      drawH * 0.11 * dpr,
      -0.12,
      0,
      Math.PI * 2,
    );
    ctx.stroke();

    ctx.strokeStyle = st.stroke;
    ctx.lineWidth = st.width;
    ctx.beginPath();
    edges.forEach(([a, b]) => {
      const [ax, ay] = nodes[a];
      const [bx, by] = nodes[b];
      ctx.moveTo(px(ax), py(ay));
      ctx.lineTo(px(bx), py(by));
    });
    ctx.stroke();

    nodes.forEach(([nx, ny], idx) => {
      ctx.beginPath();
      ctx.arc(px(nx), py(ny), (idx === 0 ? 5.2 : 3.4) * dpr, 0, Math.PI * 2);
      ctx.fillStyle = idx === 0 ? '#A85D00' : '#0058A3';
      ctx.fill();
      ctx.lineWidth = 1.2 * dpr;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
    });
  }

  // Layer 4 (Upper-Left): Zero-eval AST Tree & Dual-Loop ItemVerifier ('ast-whiteboard')
  {
    const st = styleFor('ast-whiteboard');
    const bx = px(0.27);
    const by = py(0.255);
    const bw = drawW * 0.24 * dpr;
    const bh = drawH * 0.165 * dpr;

    drawRoundedRectPath(ctx, bx, by, bw, bh, 8 * dpr);
    ctx.fillStyle = st.fill;
    ctx.fill();
    ctx.strokeStyle = st.stroke;
    ctx.lineWidth = st.width;
    ctx.stroke();

    // AST binary tree inside left half
    const astRoot: [number, number] = [0.335, 0.29];
    const astL: [number, number] = [0.3, 0.355];
    const astR: [number, number] = [0.37, 0.355];
    const astRL: [number, number] = [0.35, 0.398];
    const astRR: [number, number] = [0.39, 0.398];
    ctx.beginPath();
    ctx.moveTo(px(astRoot[0]), py(astRoot[1]));
    ctx.lineTo(px(astL[0]), py(astL[1]));
    ctx.moveTo(px(astRoot[0]), py(astRoot[1]));
    ctx.lineTo(px(astR[0]), py(astR[1]));
    ctx.moveTo(px(astR[0]), py(astR[1]));
    ctx.lineTo(px(astRL[0]), py(astRL[1]));
    ctx.moveTo(px(astR[0]), py(astR[1]));
    ctx.lineTo(px(astRR[0]), py(astRR[1]));
    ctx.strokeStyle = st.stroke;
    ctx.stroke();

    [astRoot, astL, astR, astRL, astRR].forEach(([nx, ny], i) => {
      ctx.beginPath();
      ctx.arc(px(nx), py(ny), (i === 0 ? 4.2 : 3.0) * dpr, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? '#A85D00' : '#0058A3';
      ctx.fill();
      ctx.lineWidth = 1.1 * dpr;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
    });

    // Parametric damped waveform + dual ItemVerifier rings on right half
    ctx.beginPath();
    for (let s = 0; s <= 28; s += 1) {
      const t = s / 28;
      const wx = px(0.405 + t * 0.088);
      const wy = py(0.34 - Math.exp(-2.1 * t) * Math.cos(t * Math.PI * 3.5) * 0.048);
      if (s === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.strokeStyle = st.accent;
    ctx.lineWidth = 1.45 * dpr;
    ctx.stroke();
  }

  // Layer 3 (Center): 6-Lab Separation-of-Powers Sandbox Governance Bus ('sandbox-bus')
  {
    const st = styleFor('sandbox-bus');
    const busX = px(0.285);
    const busY = py(0.452);
    const busW = drawW * 0.43 * dpr;
    const busH = drawH * 0.096 * dpr;

    drawRoundedRectPath(ctx, busX, busY, busW, busH, 10 * dpr);
    ctx.fillStyle = st.fill;
    ctx.fill();
    ctx.strokeStyle = st.stroke;
    ctx.lineWidth = st.width;
    ctx.stroke();

    // Central hexagonal 6-provider router + Gate-A / Gate-B sandbox checkpoints
    const cx = px(0.505);
    const cy = py(0.5);
    const hexR = drawH * 0.068 * dpr;
    ctx.beginPath();
    for (let v = 0; v < 6; v += 1) {
      const ang = (Math.PI / 3) * v - Math.PI / 6;
      const vx = cx + Math.cos(ang) * hexR;
      const vy = cy + Math.sin(ang) * hexR * 0.88;
      if (v === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = st.stroke;
    ctx.stroke();

    // 6 Lab satellite ports + Gate-A (left) & Gate-B sha256 Docker lock (right)
    const ports = [0.325, 0.375, 0.425, 0.585, 0.635, 0.685];
    ports.forEach((nx, i) => {
      const portX = px(nx);
      ctx.beginPath();
      ctx.moveTo(portX, py(0.468));
      ctx.lineTo(portX, py(0.532));
      ctx.strokeStyle = i % 2 === 0 ? st.stroke : st.accent;
      ctx.lineWidth = 1.3 * dpr;
      ctx.stroke();
    });
  }

  // Layer 2 (Lower-Left): FIPS 203/204 Module-LWE Envelope Shield ('pqc-envelope')
  {
    const st = styleFor('pqc-envelope');
    const ex = px(0.285);
    const ey = py(0.595);
    const ew = drawW * 0.245 * dpr;
    const eh = drawH * 0.145 * dpr;

    drawRoundedRectPath(ctx, ex, ey, ew, eh, 8 * dpr);
    ctx.fillStyle = st.fill;
    ctx.fill();
    ctx.strokeStyle = st.stroke;
    ctx.lineWidth = st.width;
    ctx.stroke();

    // Skewed 2D projection of Module-LWE lattice basis inside envelope
    const ox = px(0.325);
    const oy = py(0.695);
    const b1x = drawW * 0.036 * dpr;
    const b1y = -drawH * 0.012 * dpr;
    const b2x = drawW * 0.014 * dpr;
    const b2y = -drawH * 0.034 * dpr;

    ctx.strokeStyle = st.accent;
    ctx.lineWidth = 1.05 * dpr;
    ctx.beginPath();
    for (let i = 0; i <= 3; i += 1) {
      ctx.moveTo(ox + i * b1x, oy + i * b1y);
      ctx.lineTo(ox + i * b1x + 2.4 * b2x, oy + i * b1y + 2.4 * b2y);
    }
    for (let j = 0; j <= 2; j += 1) {
      ctx.moveTo(ox + j * b2x, oy + j * b2y);
      ctx.lineTo(ox + j * b2x + 3 * b1x, oy + j * b2y + 3 * b1y);
    }
    ctx.stroke();

    // Constant-time FO / AES-256-GCM authentication seal on right side of envelope
    ctx.strokeStyle = st.stroke;
    ctx.lineWidth = st.width;
    ctx.beginPath();
    ctx.arc(px(0.472), py(0.665), drawH * 0.036 * dpr, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Layer 1 (Bottom-Right): AVX2 / FMA 256-Bit SoA Quantum Kernel Lanes ('quantum-simd')
  {
    const st = styleFor('quantum-simd');
    const sx = px(0.445);
    const sy = py(0.742);
    const sw = drawW * 0.275 * dpr;
    const sh = drawH * 0.125 * dpr;

    drawRoundedRectPath(ctx, sx, sy, sw, sh, 8 * dpr);
    ctx.fillStyle = st.fill;
    ctx.fill();
    ctx.strokeStyle = st.stroke;
    ctx.lineWidth = st.width;
    ctx.stroke();

    // 8 SIMD AVX2/FMA SoA vector lanes + butterfly Radix-2 quantum gate cross-links
    const laneCount = 8;
    const pad = drawW * 0.018 * dpr;
    const laneGap = (sw - pad * 2) / laneCount;
    ctx.lineWidth = 1.15 * dpr;
    for (let l = 0; l < laneCount; l += 1) {
      const lx = sx + pad + l * laneGap;
      const lw = laneGap * 0.72;
      const lh = sh * 0.56;
      const ly = sy + sh * 0.22;
      ctx.strokeStyle = l < 4 ? st.stroke : st.accent;
      ctx.strokeRect(lx, ly, lw, lh);

      if (l % 2 === 0 && l + 1 < laneCount) {
        const nx = sx + pad + (l + 1) * laneGap + lw * 0.5;
        const cxMid = lx + lw * 0.5;
        ctx.beginPath();
        ctx.moveTo(cxMid, ly);
        ctx.lineTo(nx, ly + lh);
        ctx.moveTo(nx, ly);
        ctx.lineTo(cxMid, ly + lh);
        ctx.strokeStyle = st.accent;
        ctx.stroke();
      }
    }
  }

  // Layer tags drawn directly into the blueprint schematic (spaced clear of floating callouts)
  ctx.save();
  ctx.font = `600 ${Math.max(11, Math.round(11.5 * dpr))}px "Space Grotesk", "Noto Sans SC", sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3 * dpr;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  const tags: Array<{ id: KernelLayerId; x: number; y: number; text: string }> = [
    { id: 'offline-atlas', x: 0.505, y: 0.125, text: 'L5 · 6,025 GRAPH EDGES' },
    { id: 'ast-whiteboard', x: 0.285, y: 0.232, text: 'L4 · ZERO-EVAL AST & VERIFIER' },
    { id: 'sandbox-bus', x: 0.295, y: 0.428, text: 'L3 · 6-LAB DOCKER SANDBOX BUS' },
    { id: 'pqc-envelope', x: 0.295, y: 0.572, text: 'L2 · FIPS 203/204 ZERO-OPENSSL' },
    { id: 'quantum-simd', x: 0.445, y: 0.72, text: 'L1 · C++20 AVX2/FMA SOA KERNELS' },
  ];
  tags.forEach((tag) => {
    ctx.strokeText(tag.text, px(tag.x), py(tag.y));
    ctx.fillStyle =
      tag.id === activeId ? '#0B1324' : 'rgba(11, 19, 36, 0.78)';
    ctx.fillText(tag.text, px(tag.x), py(tag.y));
  });
  ctx.restore();

  // 5. Pinned target reticles on all 5 anchors inside X-ray layer
  KERNEL_LAYERS.forEach((layer) => {
    const ax = px(layer.anchorX);
    const ay = py(layer.anchorY);
    const isSel = layer.id === activeId;
    ctx.strokeStyle = isSel ? '#A85D00' : 'rgba(0, 88, 163, 0.72)';
    ctx.lineWidth = (isSel ? 1.8 : 1.15) * dpr;
    const rad = (isSel ? 9 : 5.5) * dpr;
    ctx.beginPath();
    ctx.arc(ax, ay, rad, 0, Math.PI * 2);
    ctx.stroke();
  });
}

export function OpticalXRayStage({
  locale,
  className = '',
}: OpticalXRayStageProps) {
  const prefersReducedMotion = useReducedMotion();

  const [activeLayer, setActiveLayer] = useState<KernelLayerId>('quantum-simd');
  const [scanPercent, setScanPercent] = useState<number>(42);
  const [stageCssSize, setStageCssSize] = useState<{ w: number; h: number }>({
    w: 960,
    h: 468,
  });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const xrayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const blueprintCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageImgRef = useRef<HTMLImageElement | null>(null);

  // Direct DOM refs for M09 zero-rerender 60fps leader lines & floating callouts
  const leaderLineRefs = useRef<Record<string, SVGLineElement | null>>({});
  const leaderEndDotRefs = useRef<Record<string, SVGCircleElement | null>>({});
  const calloutBoxRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Mutable animation state owned by a single on-demand rAF loop
  const animRef = useRef<{
    rafId: number;
    lastTs: number;
    isHovering: boolean;
    pointerBufX: number;
    pointerBufY: number;
    lastSampleX: number;
    lastSampleY: number;
    rHead: number;
    trail: TrailBlobNode[];
    scanTarget: number;
    scanCurrent: number;
    cursorTargetX: number;
    cursorTargetY: number;
    cursorCurrentX: number;
    cursorCurrentY: number;
    cw: number;
    ch: number;
    dpr: number;
    blueprintDirty: boolean;
  }>({
    rafId: 0,
    lastTs: 0,
    isHovering: false,
    pointerBufX: 0,
    pointerBufY: 0,
    lastSampleX: -9999,
    lastSampleY: -9999,
    rHead: 0,
    trail: [],
    scanTarget: 42,
    scanCurrent: 42,
    cursorTargetX: 0,
    cursorTargetY: 0,
    cursorCurrentX: 0,
    cursorCurrentY: 0,
    cw: 960,
    ch: 468,
    dpr: 1,
    blueprintDirty: true,
  });

  const layerOptions = useMemo(
    () =>
      KERNEL_LAYERS.map((item) => ({
        value: item.id,
        label: item.shortLabel[locale],
      })),
    [locale],
  );

  const selectedSpec = useMemo(
    () =>
      KERNEL_LAYERS.find((item) => item.id === activeLayer) ??
      KERNEL_LAYERS[0],
    [activeLayer],
  );

  const renderFrame = useCallback(
    (nowMs: number) => {
      const state = animRef.current;
      state.rafId = 0;

      const canvas = xrayCanvasRef.current;
      const stageEl = stageRef.current;
      if (!canvas || !stageEl) {
        return;
      }

      const dt =
        state.lastTs > 0 ? Math.min(0.05, (nowMs - state.lastTs) / 1000) : 1 / 60;
      state.lastTs = nowMs;
      const step60 = dt * 60;

      if (!blueprintCanvasRef.current) {
        blueprintCanvasRef.current = document.createElement('canvas');
      }

      if (state.blueprintDirty) {
        drawKernelBlueprintBuffer(
          blueprintCanvasRef.current,
          state.cw,
          state.ch,
          state.dpr,
          activeLayer,
          stageImgRef.current,
        );
        state.blueprintDirty = false;
      }

      // 1. Update M06 harmonic lens radius & trail decay
      const targetHead = state.isHovering ? HEAD_R_CSS * state.dpr : 0;
      if (prefersReducedMotion) {
        state.rHead = targetHead;
        state.scanCurrent = state.scanTarget;
        state.cursorCurrentX = 0;
        state.cursorCurrentY = 0;
        if (!state.isHovering) {
          state.trail.length = 0;
        }
      } else {
        const headRate = state.isHovering ? 0.16 : 0.05;
        state.rHead += (targetHead - state.rHead) * Math.min(1, headRate * step60);
        if (Math.abs(targetHead - state.rHead) < 0.35) {
          state.rHead = targetHead;
        }

        const decayFactor = Math.pow(DECAY_BASE, step60);
        for (let i = state.trail.length - 1; i >= 0; i -= 1) {
          const node = state.trail[i];
          node.alpha *= decayFactor;
          node.r *= 0.992;
          if (node.alpha < 0.018 || node.r < 2) {
            state.trail.splice(i, 1);
          }
        }

        // Smooth scanline scrubber approach
        state.scanCurrent +=
          (state.scanTarget - state.scanCurrent) * Math.min(1, 0.24 * step60);
        if (Math.abs(state.scanTarget - state.scanCurrent) < 0.05) {
          state.scanCurrent = state.scanTarget;
        }

        // Smooth M09 normalized cursor approach (lerped at 0.07)
        state.cursorCurrentX +=
          (state.cursorTargetX - state.cursorCurrentX) * Math.min(1, 0.07 * step60);
        state.cursorCurrentY +=
          (state.cursorTargetY - state.cursorCurrentY) * Math.min(1, 0.07 * step60);
        if (
          Math.abs(state.cursorTargetX - state.cursorCurrentX) < 0.001 &&
          Math.abs(state.cursorTargetY - state.cursorCurrentY) < 0.001
        ) {
          state.cursorCurrentX = state.cursorTargetX;
          state.cursorCurrentY = state.cursorTargetY;
        }
      }

      // 2. Update M09 gravity-tethered desktop callout offsets & SVG leader endpoints
      const cssW = state.cw / state.dpr;
      const cssH = state.ch / state.dpr;
      KERNEL_LAYERS.forEach((layer) => {
        const driftX = -18 * layer.depth * state.cursorCurrentX;
        const driftY = -18 * layer.depth * state.cursorCurrentY;
        const baseBx = layer.restBoxX * cssW;
        const baseBy = layer.restBoxY * cssH;
        const clampedBx = Math.max(20, Math.min(cssW - 26, baseBx + driftX));
        const clampedBy = Math.max(48, Math.min(Math.max(48, cssH - 54), baseBy + driftY));

        const lineEl = leaderLineRefs.current[layer.id];
        if (lineEl) {
          lineEl.setAttribute('x2', clampedBx.toFixed(1));
          lineEl.setAttribute('y2', clampedBy.toFixed(1));
        }
        const dotEl = leaderEndDotRefs.current[layer.id];
        if (dotEl) {
          dotEl.setAttribute('cx', clampedBx.toFixed(1));
          dotEl.setAttribute('cy', clampedBy.toFixed(1));
        }
        const boxEl = calloutBoxRefs.current[layer.id];
        if (boxEl) {
          const xTranslate = layer.align === 'right' ? '-100%' : '0%';
          boxEl.style.transform = `translate3d(${clampedBx.toFixed(1)}px, ${clampedBy.toFixed(1)}px, 0) translate(${xTranslate}, -50%)`;
        }
      });

      // 3. Composite X-Ray Canvas (Zero toDataURL allocations!)
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const { cw, ch, dpr } = state;
        ctx.clearRect(0, 0, cw, ch);

        const timeSec = prefersReducedMotion ? 0 : nowMs * 0.001;
        const wobbleScale = prefersReducedMotion ? 0 : 1;
        const scanX = (state.scanCurrent / 100) * cw;

        const hasMask =
          scanX > 0.5 || state.rHead > 0.5 || state.trail.length > 0;

        if (hasMask) {
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';

          // A. Optical scanline aperture (from range slider)
          if (scanX > 0.5) {
            const feather = Math.min(18 * dpr, scanX);
            const hardEnd = Math.max(0, scanX - feather);
            ctx.fillStyle = 'rgba(255, 255, 255, 1)';
            if (hardEnd > 0) {
              ctx.fillRect(0, 0, hardEnd, ch);
            }
            const edgeGrad = ctx.createLinearGradient(hardEnd, 0, scanX + 4 * dpr, 0);
            edgeGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
            edgeGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = edgeGrad;
            ctx.fillRect(hardEnd, 0, feather + 4 * dpr, ch);
          }

          // B. 24-Point Harmonic Organic Blob Trail (M06)
          for (let i = 0; i < state.trail.length; i += 1) {
            const node = state.trail[i];
            traceHarmonicBlob(
              ctx,
              node.x,
              node.y,
              node.r,
              timeSec,
              node.seed,
              wobbleScale,
            );
            ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, node.alpha).toFixed(3)})`;
            ctx.fill();
          }

          if (state.rHead > 0.5) {
            traceHarmonicBlob(
              ctx,
              state.pointerBufX,
              state.pointerBufY,
              state.rHead,
              timeSec,
              1.37,
              wobbleScale,
            );
            ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
            ctx.fill();
          }

          // C. Clip Blueprint Buffer into Mask
          ctx.globalCompositeOperation = 'source-in';
          ctx.drawImage(blueprintCanvasRef.current, 0, 0);

          // D. Photonic Sapphire & Optical Bronze Interferometry Rims
          ctx.globalCompositeOperation = 'source-over';

          if (state.scanCurrent > 0.5 && state.scanCurrent < 99.5) {
            const lineGrad = ctx.createLinearGradient(0, 0, 0, ch);
            lineGrad.addColorStop(0, 'rgba(0, 88, 163, 0)');
            lineGrad.addColorStop(0.2, 'rgba(168, 93, 0, 0.62)');
            lineGrad.addColorStop(0.5, 'rgba(0, 88, 163, 0.92)');
            lineGrad.addColorStop(0.8, 'rgba(168, 93, 0, 0.62)');
            lineGrad.addColorStop(1, 'rgba(0, 88, 163, 0)');
            ctx.strokeStyle = lineGrad;
            ctx.lineWidth = 1.5 * dpr;
            ctx.beginPath();
            ctx.moveTo(scanX, 0);
            ctx.lineTo(scanX, ch);
            ctx.stroke();
          }

          if (state.rHead > 2) {
            traceHarmonicBlob(
              ctx,
              state.pointerBufX,
              state.pointerBufY,
              state.rHead,
              timeSec,
              1.37,
              wobbleScale,
            );
            ctx.strokeStyle = 'rgba(0, 88, 163, 0.78)';
            ctx.lineWidth = 1.5 * dpr;
            ctx.stroke();

            traceHarmonicBlob(
              ctx,
              state.pointerBufX,
              state.pointerBufY,
              state.rHead * 0.93,
              timeSec + 0.4,
              2.61,
              wobbleScale,
            );
            ctx.strokeStyle = 'rgba(168, 93, 0, 0.46)';
            ctx.lineWidth = 1.05 * dpr;
            ctx.stroke();
          }

          ctx.restore();
        }
      }

      // 4. True Rest Shutdown Check (Zero Stop-State Jitter & Zero Idle CPU)
      const stillAnimating =
        !prefersReducedMotion &&
        (state.isHovering ||
          state.rHead > 0.4 ||
          state.trail.length > 0 ||
          Math.abs(state.scanTarget - state.scanCurrent) > 0.05 ||
          Math.abs(state.cursorTargetX - state.cursorCurrentX) > 0.001 ||
          Math.abs(state.cursorTargetY - state.cursorCurrentY) > 0.001);

      if (stillAnimating && document.visibilityState !== 'hidden') {
        state.rafId = window.requestAnimationFrame(renderFrame);
      } else {
        state.lastTs = 0;
      }
    },
    [activeLayer, prefersReducedMotion],
  );

  const scheduleTick = useCallback(() => {
    const state = animRef.current;
    if (state.rafId === 0 && typeof window !== 'undefined') {
      state.rafId = window.requestAnimationFrame(renderFrame);
    }
  }, [renderFrame]);

  // ResizeObserver for DPR-capped (<=2) buffer sizing
  useEffect(() => {
    const stageEl = stageRef.current;
    const canvas = xrayCanvasRef.current;
    if (!stageEl || !canvas) {
      return undefined;
    }

    const syncDimensions = () => {
      const cssW = Math.max(280, stageEl.clientWidth || 960);
      const cssH = Math.max(220, stageEl.clientHeight || 440);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.round(cssW * dpr);
      const ch = Math.round(cssH * dpr);

      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }

      const state = animRef.current;
      state.cw = cw;
      state.ch = ch;
      state.dpr = dpr;
      state.blueprintDirty = true;

      setStageCssSize((prev) =>
        Math.abs(prev.w - cssW) < 0.5 && Math.abs(prev.h - cssH) < 0.5
          ? prev
          : { w: cssW, h: cssH },
      );
      scheduleTick();
    };

    syncDimensions();

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(syncDimensions);
      observer.observe(stageEl);
    } else {
      window.addEventListener('resize', syncDimensions, { passive: true });
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden' && animRef.current.rafId !== 0) {
        window.cancelAnimationFrame(animRef.current.rafId);
        animRef.current.rafId = 0;
        animRef.current.lastTs = 0;
      } else if (document.visibilityState === 'visible') {
        scheduleTick();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', syncDimensions);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (animRef.current.rafId !== 0) {
        window.cancelAnimationFrame(animRef.current.rafId);
        animRef.current.rafId = 0;
      }
    };
  }, [scheduleTick]);

  // Redraw blueprint whenever activeLayer changes
  useEffect(() => {
    animRef.current.blueprintDirty = true;
    scheduleTick();
  }, [activeLayer, scheduleTick]);

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') {
      return;
    }
    const stageEl = stageRef.current;
    if (!stageEl) {
      return;
    }

    const rect = stageEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    const state = animRef.current;
    // M06 Unscaled Coordinate Inversion: sx = cw / rect.width, sy = ch / rect.height
    const sx = state.cw / rect.width;
    const sy = state.ch / rect.height;
    const bufX = (event.clientX - rect.left) * sx;
    const bufY = (event.clientY - rect.top) * sy;

    state.isHovering = true;
    state.pointerBufX = bufX;
    state.pointerBufY = bufY;

    // Normalized [-1, 1] cursor for M09 gravity counter-drift
    state.cursorTargetX = Math.max(
      -1,
      Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1),
    );
    state.cursorTargetY = Math.max(
      -1,
      Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1),
    );

    const dist = Math.hypot(bufX - state.lastSampleX, bufY - state.lastSampleY);
    if (dist >= SAMPLE_DIST_CSS * state.dpr && !prefersReducedMotion) {
      state.lastSampleX = bufX;
      state.lastSampleY = bufY;
      state.trail.push({
        x: bufX,
        y: bufY,
        r: HEAD_R_CSS * 0.86 * state.dpr,
        alpha: 0.9,
        seed: (state.trail.length * 1.618 + bufX * 0.013) % (Math.PI * 2),
      });
      if (state.trail.length > TRAIL_MAX) {
        state.trail.shift();
      }
    }

    scheduleTick();
  };

  const handlePointerLeave = () => {
    const state = animRef.current;
    state.isHovering = false;
    state.cursorTargetX = 0;
    state.cursorTargetY = 0;
    scheduleTick();
  };

  const containMetrics = useMemo(
    () => computeContainBox(stageCssSize.w, stageCssSize.h),
    [stageCssSize.h, stageCssSize.w],
  );

  return (
    <div className={`w-full ${className}`.trim()}>
      {/* .xray-stack wrapper: STRICT M06 Filter Isolation Rule, ZERO filter on wrapper! */}
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerEnter={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="xray-stack relative w-full select-none overflow-hidden rounded-2xl aspect-[16/10] sm:aspect-[16/8.6]"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, #FFFFFF 0%, #F4F7FC 58%, #EEF3FA 100%)',
          border: '1px solid var(--border-hairline)',
          boxShadow: 'inset 0 1px 0 #FFFFFF, 0 14px 36px rgba(15, 28, 58, 0.06)',
          touchAction: 'pan-y',
        }}
      >
        {/* Exterior brushed quartz architectural stack horizon plates */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            backgroundImage:
              'linear-gradient(180deg, rgba(11, 19, 36, 0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(11, 19, 36, 0.03) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        {/* Front frosted-quartz optical surface: daylight prism filter strictly isolated on .xray-front */}
        <div
          className="pointer-events-none absolute z-10"
          style={{
            left: `${containMetrics.offsetX}px`,
            top: `${containMetrics.offsetY}px`,
            width: `${containMetrics.drawW}px`,
            height: `${containMetrics.drawH}px`,
            WebkitMaskImage:
              'radial-gradient(ellipse 88% 84% at 50% 50%, #000 56%, transparent 100%)',
            maskImage:
              'radial-gradient(ellipse 88% 84% at 50% 50%, #000 56%, transparent 100%)',
          }}
        >
          <img
            ref={stageImgRef}
            src="./media/knowledge-holo-stage.jpg"
            alt={
              locale === 'zh'
                ? '悬浮琥珀铜节点与蓝宝石光丝星座的磨砂石英光学工作台'
                : 'Frosted-quartz daylight optical workbench floating bronze nodes and sapphire filaments'
            }
            width={STAGE_INTRINSIC_W}
            height={STAGE_INTRINSIC_H}
            decoding="async"
            draggable={false}
            onLoad={() => {
              animRef.current.blueprintDirty = true;
              scheduleTick();
            }}
            className="xray-front block h-full w-full rounded-xl object-contain opacity-85"
            style={{
              filter:
                'invert(1) hue-rotate(180deg) saturate(0.78) brightness(1.04) contrast(0.90) drop-shadow(0 18px 36px rgba(15, 28, 58, 0.10))',
            }}
          />
        </div>

        {/* M06 DPR-capped (<=2) Harmonic X-Ray & 5-Layer Kernel Blueprint Canvas */}
        <canvas
          ref={xrayCanvasRef}
          aria-hidden="true"
          className="xray-canvas pointer-events-none absolute inset-0 z-20 h-full w-full"
        />

        {/* M09 Coordinate-Pinned SVG Anchor Dots & Desktop Gravity-Tethered Leader Lines */}
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${stageCssSize.w} ${stageCssSize.h}`}
          className="pointer-events-none absolute inset-0 z-30 h-full w-full"
        >
          {KERNEL_LAYERS.map((layer) => {
            const ax = containMetrics.offsetX + layer.anchorX * containMetrics.drawW;
            const ay = containMetrics.offsetY + layer.anchorY * containMetrics.drawH;
            const initBx = Math.max(
              20,
              Math.min(stageCssSize.w - 26, layer.restBoxX * stageCssSize.w),
            );
            const initBy = Math.max(
              48,
              Math.min(Math.max(48, stageCssSize.h - 54), layer.restBoxY * stageCssSize.h),
            );
            const active = layer.id === activeLayer;

            return (
              <g key={layer.id}>
                <line
                  ref={(node) => {
                    leaderLineRefs.current[layer.id] = node;
                  }}
                  x1={ax}
                  y1={ay}
                  x2={initBx}
                  y2={initBy}
                  className="hidden md:block"
                  stroke={
                    active
                      ? 'rgba(0, 102, 184, 0.72)'
                      : 'rgba(71, 88, 114, 0.34)'
                  }
                  strokeWidth={active ? 1.45 : 1}
                />
                <circle
                  ref={(node) => {
                    leaderEndDotRefs.current[layer.id] = node;
                  }}
                  cx={initBx}
                  cy={initBy}
                  r={active ? 2.8 : 2}
                  className="hidden md:block"
                  fill={active ? '#9E5800' : 'rgba(71, 88, 114, 0.65)'}
                />
                {active && (
                  <circle
                    cx={ax}
                    cy={ay}
                    r={9}
                    fill="none"
                    stroke="rgba(0, 102, 184, 0.55)"
                    strokeWidth={1.3}
                  />
                )}
                <circle
                  cx={ax}
                  cy={ay}
                  r={active ? 4.4 : 3.4}
                  fill={active ? '#0066B8' : '#0B1324'}
                  stroke="#FFFFFF"
                  strokeWidth={1.5}
                />
              </g>
            );
          })}
        </svg>

        {/* Pinned Interactive Touch/Click Anchor Hit Targets (>=44x44px on mobile & desktop) */}
        {KERNEL_LAYERS.map((layer) => {
          const ax = containMetrics.offsetX + layer.anchorX * containMetrics.drawW;
          const ay = containMetrics.offsetY + layer.anchorY * containMetrics.drawH;
          const active = layer.id === activeLayer;

          return (
            <div
              key={`anchor-hit-${layer.id}`}
              role="button"
              tabIndex={0}
              aria-label={layer.title[locale]}
              aria-pressed={active}
              onClick={() => setActiveLayer(layer.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  setActiveLayer(layer.id);
                }
              }}
              className="absolute z-40 h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full"
              style={{
                left: `${ax}px`,
                top: `${ay}px`,
              }}
            />
          );
        })}

        {/* Desktop (>=768px) Gravity-Tethered Software Stack Callout Readouts */}
        <div className="pointer-events-none absolute inset-0 z-40 hidden md:block">
          {KERNEL_LAYERS.map((layer) => {
            const active = layer.id === activeLayer;
            const initBx = Math.max(
              20,
              Math.min(stageCssSize.w - 26, layer.restBoxX * stageCssSize.w),
            );
            const initBy = Math.max(
              48,
              Math.min(Math.max(48, stageCssSize.h - 54), layer.restBoxY * stageCssSize.h),
            );
            const xTranslate = layer.align === 'right' ? '-100%' : '0%';
            const hasPublicLinks =
              layer.status === 'verified-public' && Boolean(layer.repoUrl || layer.liveUrl);

            return (
              <div
                key={`callout-${layer.id}`}
                ref={(node) => {
                  calloutBoxRefs.current[layer.id] = node;
                }}
                role="button"
                tabIndex={0}
                aria-pressed={active}
                onClick={() => setActiveLayer(layer.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    setActiveLayer(layer.id);
                  }
                }}
                className={`pointer-events-auto absolute left-0 top-0 max-w-[208px] cursor-pointer rounded-lg px-2.5 py-1.5 lg:max-w-[228px] lg:px-3 ${
                  layer.align === 'right' ? 'text-right' : 'text-left'
                }`}
                style={{
                  transform: `translate3d(${initBx.toFixed(1)}px, ${initBy.toFixed(1)}px, 0) translate(${xTranslate}, -50%)`,
                  backgroundColor: active
                    ? '#FFFFFF'
                    : 'rgba(255, 255, 255, 0.90)',
                  border: active
                    ? '1px solid rgba(0, 102, 184, 0.42)'
                    : '1px solid rgba(11, 19, 36, 0.12)',
                  boxShadow: active
                    ? '0 10px 26px rgba(15, 28, 58, 0.10)'
                    : '0 4px 14px rgba(15, 28, 58, 0.05)',
                  transitionProperty: 'background-color, border-color, color, box-shadow',
                  transitionDuration: 'var(--duration-fast)',
                  transitionTimingFunction: 'var(--ease-out-quart)',
                }}
              >
                <div
                  className="type-sm leading-snug"
                  style={{
                    color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  {layer.title[locale]}
                </div>
                <div
                  className="type-sm tabular-nums leading-snug"
                  style={{
                    color: active ? 'var(--accent-gold)' : 'var(--text-muted)',
                    opacity: active ? 0.96 : 0.84,
                  }}
                >
                  {layer.telemetryBadge}
                </div>
                {hasPublicLinks ? (
                  <div
                    className={`mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 type-sm ${
                      layer.align === 'right' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {layer.liveUrl ? (
                      <a
                        href={layer.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(event) => event.stopPropagation()}
                        className="interactive-transition inline-flex items-center gap-0.5 no-underline hover:!text-[var(--text-primary)]"
                        style={{ color: 'var(--accent-cyan)', fontWeight: 500 }}
                      >
                        <span>{locale === 'zh' ? '演示' : 'Demo'}</span>
                        <ArrowUpRight size={13} strokeWidth={2} aria-hidden="true" />
                      </a>
                    ) : null}
                    {layer.repoUrl ? (
                      <a
                        href={layer.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(event) => event.stopPropagation()}
                        className="interactive-transition inline-flex items-center gap-0.5 no-underline hover:!text-[var(--text-primary)]"
                        style={{ color: 'var(--text-muted)', fontWeight: 500 }}
                      >
                        <span>GitHub</span>
                        <ArrowUpRight size={13} strokeWidth={2} aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>
                ) : (
                  <div
                    className="mt-0.5 type-sm"
                    style={{ color: 'var(--accent-gold)', opacity: 0.82 }}
                  >
                    {locale === 'zh' ? 'In R&D · 正在研发' : 'In R&D · Local Suite'}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Connected Optical Scanline Scrubber (Touch + Keyboard + Desktop X-Ray Split) */}
      <div
        className="mt-4 flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
        style={{
          borderBottom: '1px solid var(--border-hairline)',
        }}
      >
        <label
          htmlFor="kernel-optical-scanline-range"
          className="flex items-center justify-between gap-3 type-sm sm:shrink-0"
          style={{ color: 'var(--text-muted)' }}
        >
          <span>
            {locale === 'zh'
              ? '光学透视扫描线（支持悬停透镜或拖动滑杆）'
              : 'Optical X-ray scanline (hover lens or scrub range)'}
          </span>
          <span
            className="tabular-nums sm:hidden"
            style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}
          >
            {scanPercent}%
          </span>
        </label>

        <div className="flex min-h-[44px] flex-1 items-center gap-4">
          <input
            id="kernel-optical-scanline-range"
            type="range"
            min={0}
            max={100}
            step={1}
            value={scanPercent}
            aria-label={
              locale === 'zh'
                ? '纯软件五层内核蓝图透视扫描位置'
                : 'Pure-software kernel X-ray scan position'
            }
            onChange={(event) => {
              const nextVal = Number(event.target.value);
              setScanPercent(nextVal);
              animRef.current.scanTarget = nextVal;
              scheduleTick();
            }}
            className="cryo-range"
          />
          <span
            className="hidden w-12 text-right type-sm tabular-nums sm:inline-block"
            style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}
          >
            {scanPercent}%
          </span>
        </div>
      </div>

      {/* Docked Segmented Layer Selector & Architectural Readout (Mobile primary, Desktop synced) */}
      <div className="mt-4 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedTabs
            role="tablist"
            ariaLabel={
              locale === 'zh' ? '纯软件内核架构层选择' : 'Software stack layer selector'
            }
            options={layerOptions}
            value={activeLayer}
            onChange={setActiveLayer}
            className="w-full md:w-auto"
          />

          <span
            className="type-sm tabular-nums"
            style={{ color: 'var(--accent-gold)', fontWeight: 500 }}
          >
            {selectedSpec.telemetryBadge}
          </span>
        </div>

        <div className="flex flex-col justify-between gap-4 pt-1 lg:flex-row lg:items-end">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 className="type-subhead m-0">{selectedSpec.title[locale]}</h3>
              <span className="type-sm" style={{ color: 'var(--text-muted)' }}>
                {selectedSpec.specNote[locale]}
              </span>
            </div>
            <p
              className="type-body mt-2 mb-0"
              style={{ color: 'var(--text-muted)' }}
            >
              {selectedSpec.description[locale]}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            {selectedSpec.status === 'verified-public' ? (
              <>
                {selectedSpec.liveUrl ? (
                  <a
                    href={selectedSpec.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="interactive-transition inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 py-2 type-sm no-underline"
                    style={{
                      backgroundColor: 'var(--accent-cyan)',
                      color: '#FFFFFF',
                      fontWeight: 600,
                    }}
                  >
                    <span>{locale === 'zh' ? '打开在线演示' : 'Live Demo'}</span>
                    <ArrowUpRight size={15} strokeWidth={2} aria-hidden="true" />
                  </a>
                ) : null}
                {selectedSpec.repoUrl ? (
                  <a
                    href={selectedSpec.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="interactive-transition inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-4 py-2 type-sm no-underline hover:border-[var(--border-coherent)]"
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                      fontWeight: 500,
                      boxShadow: '0 2px 8px rgba(15, 28, 58, 0.04)',
                    }}
                  >
                    <span>{locale === 'zh' ? '访问 GitHub 仓库' : 'GitHub Repo'}</span>
                    <ArrowUpRight size={15} strokeWidth={2} aria-hidden="true" />
                  </a>
                ) : null}
              </>
            ) : (
              <span
                className="inline-flex min-h-[44px] items-center rounded-lg border px-4 py-2 type-sm tabular-nums"
                style={{
                  backgroundColor: 'rgba(158, 88, 0, 0.08)',
                  borderColor: 'rgba(158, 88, 0, 0.28)',
                  color: 'var(--accent-gold)',
                  fontWeight: 500,
                }}
              >
                {locale === 'zh'
                  ? 'In R&D · 正在本地推进（纯软件未公开仓库）'
                  : 'In R&D · Active Local Pure-Software Suite'}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
