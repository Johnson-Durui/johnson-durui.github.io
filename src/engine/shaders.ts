import * as THREE from 'three';

/**
 * M02 + M03 + M04: Procedural Quantum Interferometry Cloud Shaders & Geometry
 * - 6,000 procedural points on >= 768px; 3,600 on < 768px (zero PNG textures)
 * - 3 optical bokeh classes: 70% Coherent Core, 25% Harmonic Mid-Shell, 5% Optical Bokeh Glow
 * - M03 Clip-space CALM rounded-box SDF typography clearing (measured outside rAF)
 * - M04 uWaveMix vertex morph between Bloch spherical harmonic shell and Mach-Zehnder fringes
 */

export const DESKTOP_PARTICLE_COUNT = 6000;
export const MOBILE_PARTICLE_COUNT = 3600;
export const PARKED_CALM_RECT = new THREE.Vector4(99.0, 99.0, 0.01, 0.01);

export const QUANTUM_CLOUD_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uScale;
  uniform float uMinPx;
  uniform float uSizeMul;
  uniform float uMotionScale;
  uniform float uWaveMix;
  uniform float uThetaRad;
  uniform float uPhiRad;
  uniform vec4 uCalmRectA;
  uniform vec4 uCalmRectB;
  uniform float uCalmStrength;

  attribute vec3 aPosFringe;
  attribute vec3 aOffset;
  attribute float aSize;
  attribute float aSoft;
  attribute vec3 aColor;
  attribute vec3 aDrift;

  varying float vSoft;
  varying float vAlpha;
  varying vec3 vCol;

  float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  float calmAttenuation(vec4 clipPos) {
    vec2 ndc = clipPos.xy / max(0.0001, clipPos.w);
    float dA = sdRoundBox(ndc - uCalmRectA.xy, uCalmRectA.zw, 0.06);
    float dB = sdRoundBox(ndc - uCalmRectB.xy, uCalmRectB.zw, 0.06);
    float d = min(dA, dB);
    float dim = mix(0.14, 1.0, smoothstep(-0.02, 0.13, d));
    return mix(1.0, dim, uCalmStrength);
  }

  void main() {
    // Subtle spherical harmonic response on Bloch shell driven by qubit (theta, phi)
    float harmonic = 1.0 + 0.075 * sin(uThetaRad + aDrift.x * 6.2831853) * cos(uPhiRad + aDrift.y * 6.2831853);
    vec3 blochPos = position * harmonic;

    // Mach-Zehnder / Young double-slit phase interference modulation
    vec3 fringePos = aPosFringe;
    float visibility = 0.38 + 0.62 * abs(sin(uThetaRad));
    fringePos.y += sin(fringePos.x * 1.15 + uPhiRad) * 0.72 * visibility;
    fringePos.z += cos(fringePos.x * 0.85 - uPhiRad * 0.5) * 0.34 * visibility;

    vec3 morphedPos = mix(blochPos, fringePos, uWaveMix) + aOffset;

    vec3 drift = vec3(
      sin(uTime * 0.62 + aDrift.x * 6.2831853) * 0.08,
      cos(uTime * 0.51 + aDrift.y * 6.2831853) * 0.08,
      sin(uTime * 0.43 + aDrift.z * 6.2831853) * 0.06
    ) * uMotionScale;

    vec4 mvPos = modelViewMatrix * vec4(morphedPos + drift, 1.0);
    float depth = max(0.5, -mvPos.z);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = clamp(aSize * uSizeMul * uScale / depth, uMinPx, uScale * 0.055);

    vSoft = aSoft;
    float crestPhase = 0.5 + 0.5 * sin(fringePos.x * 1.15 + uPhiRad);
    vec3 wavePigment = mix(
      vec3(0.05, 0.55, 0.53),
      vec3(0.76, 0.43, 0.04),
      smoothstep(0.34, 0.88, crestPhase)
    );
    vCol = mix(aColor, wavePigment, uWaveMix * (0.28 + 0.24 * aSoft));
    vAlpha = clamp(1.48 / (0.62 + depth * 0.068), 0.24, 0.96) * calmAttenuation(gl_Position);
  }
`;

export const QUANTUM_CLOUD_FRAGMENT_SHADER = /* glsl */ `
  varying float vSoft;
  varying float vAlpha;
  varying vec3 vCol;
  uniform float uOpacity;

  void main() {
    vec2 q = gl_PointCoord - 0.5;
    float d2 = dot(q, q) * 4.0;
    if (d2 >= 1.0) discard;
    float coreFalloff = pow(1.0 - d2, 1.15);
    float haloFalloff = (1.0 - d2) * (1.0 - d2);
    float a = mix(coreFalloff, haloFalloff * 0.46, vSoft) * vAlpha * uOpacity;
    if (a < 0.004) discard;
    // Deepen jewel core density slightly while keeping pure pigment at rim for zero gray halos
    vec3 jewelPigment = mix(vCol * 0.86, vCol, d2 * 0.72);
    gl_FragColor = vec4(jewelPigment, a);
  }
`;

export interface QuantumCloudBuffers {
  geometry: THREE.BufferGeometry;
  count: number;
  blochPositions: Float32Array;
  fringePositions: Float32Array;
  offsets: Float32Array;
  offsetAttribute: THREE.BufferAttribute;
  jitters: Float32Array;
  fallbackAngles: Float32Array;
}

function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates deterministic procedural buffers for the 3-class quantum bokeh cloud.
 */
export function createQuantumCloudBuffers(count: number): QuantumCloudBuffers {
  const rand = createMulberry32(20261207);

  const blochPositions = new Float32Array(count * 3);
  const fringePositions = new Float32Array(count * 3);
  const offsets = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const softness = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const drifts = new Float32Array(count * 3);
  const jitters = new Float32Array(count);
  const fallbackAngles = new Float32Array(count);

  // Photonic Daylight jewel-grade normal-blended pigments calibrated for #F4F7FC alabaster sky:
  // Deep Sapphire: (0.00, 0.36, 0.68)
  // Coherent Cerulean: (0.01, 0.50, 0.78)
  // Prism Teal: (0.05, 0.55, 0.53)
  // Warm Optical Amber-Bronze: (0.76, 0.43, 0.04)
  const deepSapphire = [0.0, 0.36, 0.68] as const;
  const cerulean = [0.01, 0.5, 0.78] as const;
  const prismTeal = [0.05, 0.55, 0.53] as const;
  const amberBronze = [0.76, 0.43, 0.04] as const;

  for (let i = 0; i < count; i += 1) {
    const idx3 = i * 3;

    // 1. Bloch Harmonic Shell + Deep Vacuum Field (position)
    const u = rand() * 2 - 1;
    const vartheta = Math.acos(Math.max(-1, Math.min(1, u)));
    const varphi = rand() * Math.PI * 2;
    const y20 = 0.5 * (3 * u * u - 1);

    const shellPick = rand();
    let baseRadius: number;
    if (shellPick < 0.56) {
      // Inner coherent Bloch orbital harmonic shell around R_Bloch = 4.6
      baseRadius = (4.85 + rand() * 5.6) * (1 + 0.28 * y20 * Math.cos(varphi));
    } else {
      // Wide cryogenic chamber depth field filling the full-bleed 42-unit frustum
      baseRadius = 10.5 + Math.pow(rand(), 0.78) * 16.5;
    }

    const sinTheta = Math.sin(vartheta);
    blochPositions[idx3] = baseRadius * sinTheta * Math.cos(varphi) * 1.18;
    blochPositions[idx3 + 1] = baseRadius * u * 0.92;
    blochPositions[idx3 + 2] = baseRadius * sinTheta * Math.sin(varphi);

    // 2. Mach-Zehnder / Double-Slit Interference Fringe Field (aPosFringe)
    // Sample x via rejection against I(x) ~ cos^2(k*x) * exp(-x^2 / (2*sigma^2))
    let fx = 0;
    const kWave = 1.45;
    const sigma = 6.8;
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const candidateX = (rand() * 2 - 1) * 13.5;
      const cosTerm = Math.cos(kWave * candidateX);
      const envelope = Math.exp(-(candidateX * candidateX) / (2 * sigma * sigma));
      const intensity = (0.12 + 0.88 * cosTerm * cosTerm) * envelope;
      fx = candidateX;
      if (rand() <= intensity) {
        break;
      }
    }
    const fy = (rand() - 0.5) * 6.4 * Math.exp(-(fx * fx) / 180);
    const fz = (rand() - 0.5) * 9.2;

    fringePositions[idx3] = fx;
    fringePositions[idx3 + 1] = fy;
    fringePositions[idx3 + 2] = fz;

    // 3. Optical Bokeh Classes (70% Sapphire/Cerulean Core, 24% Prism Mid-Shell, 6% Caustic Bokeh)
    const classRoll = rand();
    if (classRoll < 0.7) {
      sizes[i] = 0.082 + rand() * (0.142 - 0.082);
      softness[i] = 0.08;
      const ceruleanMix = 0.25 + 0.65 * (0.5 + 0.5 * u);
      colors[idx3] = deepSapphire[0] * (1 - ceruleanMix) + cerulean[0] * ceruleanMix;
      colors[idx3 + 1] = deepSapphire[1] * (1 - ceruleanMix) + cerulean[1] * ceruleanMix;
      colors[idx3 + 2] = deepSapphire[2] * (1 - ceruleanMix) + cerulean[2] * ceruleanMix;
    } else if (classRoll < 0.94) {
      sizes[i] = 0.155 + rand() * (0.255 - 0.155);
      softness[i] = 0.42;
      const warmNode = rand() < 0.34;
      if (warmNode) {
        colors[idx3] = amberBronze[0] * 0.84 + deepSapphire[0] * 0.16;
        colors[idx3 + 1] = amberBronze[1] * 0.84 + deepSapphire[1] * 0.16;
        colors[idx3 + 2] = amberBronze[2] * 0.84 + deepSapphire[2] * 0.16;
      } else {
        const tealMix = 0.38 + rand() * 0.48;
        colors[idx3] = cerulean[0] * (1 - tealMix) + prismTeal[0] * tealMix;
        colors[idx3 + 1] = cerulean[1] * (1 - tealMix) + prismTeal[1] * tealMix;
        colors[idx3 + 2] = cerulean[2] * (1 - tealMix) + prismTeal[2] * tealMix;
      }
    } else {
      sizes[i] = 0.31 + rand() * (0.54 - 0.31);
      softness[i] = 0.92;
      const pigmentPick = rand();
      const bokehColor =
        pigmentPick < 0.44 ? amberBronze : pigmentPick < 0.74 ? cerulean : prismTeal;
      colors[idx3] = bokehColor[0];
      colors[idx3 + 1] = bokehColor[1];
      colors[idx3 + 2] = bokehColor[2];
    }

    drifts[idx3] = rand();
    drifts[idx3 + 1] = rand();
    drifts[idx3 + 2] = rand();
    jitters[i] = (rand() * 2 - 1) * 0.08;
    fallbackAngles[i] = rand() * Math.PI * 2;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(blochPositions, 3));
  geometry.setAttribute('aPosFringe', new THREE.BufferAttribute(fringePositions, 3));

  const offsetAttribute = new THREE.BufferAttribute(offsets, 3);
  offsetAttribute.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('aOffset', offsetAttribute);

  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aSoft', new THREE.BufferAttribute(softness, 1));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aDrift', new THREE.BufferAttribute(drifts, 3));
  geometry.computeBoundingSphere();
  if (geometry.boundingSphere) {
    geometry.boundingSphere.radius = Math.max(geometry.boundingSphere.radius, 36);
  }

  return {
    geometry,
    count,
    blochPositions,
    fringePositions,
    offsets,
    offsetAttribute,
    jitters,
    fallbackAngles,
  };
}

export interface QuantumCloudUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTime: THREE.IUniform<number>;
  uScale: THREE.IUniform<number>;
  uMinPx: THREE.IUniform<number>;
  uSizeMul: THREE.IUniform<number>;
  uMotionScale: THREE.IUniform<number>;
  uWaveMix: THREE.IUniform<number>;
  uThetaRad: THREE.IUniform<number>;
  uPhiRad: THREE.IUniform<number>;
  uCalmRectA: THREE.IUniform<THREE.Vector4>;
  uCalmRectB: THREE.IUniform<THREE.Vector4>;
  uCalmStrength: THREE.IUniform<number>;
  uOpacity: THREE.IUniform<number>;
}

export function createQuantumCloudMaterial(dpr: number): {
  material: THREE.ShaderMaterial;
  uniforms: QuantumCloudUniforms;
} {
  const uniforms: QuantumCloudUniforms = {
    uTime: { value: 0 },
    uScale: { value: 450 },
    uMinPx: { value: 1.4 * Math.min(dpr, 2.0) },
    uSizeMul: { value: 2.9 },
    uMotionScale: { value: 1.0 },
    uWaveMix: { value: 0.0 },
    uThetaRad: { value: Math.PI * 0.35 },
    uPhiRad: { value: Math.PI * 0.25 },
    uCalmRectA: { value: PARKED_CALM_RECT.clone() },
    uCalmRectB: { value: PARKED_CALM_RECT.clone() },
    uCalmStrength: { value: 1.0 },
    uOpacity: { value: 0.92 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: QUANTUM_CLOUD_VERTEX_SHADER,
    fragmentShader: QUANTUM_CLOUD_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  return { material, uniforms };
}

interface CachedCalmBox {
  docLeft: number;
  docTop: number;
  width: number;
  height: number;
  fixed: boolean;
}

/**
 * M03 Zero-Layout-Thrash CALM Zone Tracker:
 * Measures `[data-calm-zone]` elements ONLY inside ResizeObserver / MutationObserver / resize
 * callbacks, caching document-space coordinates so rAF updates NDC rects via pure O(1) float math.
 */
export class CalmZoneTracker {
  private boxes: CachedCalmBox[] = [];
  private vpWidth = 1;
  private vpHeight = 1;
  private resizeObserver: ResizeObserver | null = null;
  private mutationObserver: MutationObserver | null = null;

  public connect(): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    this.vpWidth = Math.max(1, window.innerWidth);
    this.vpHeight = Math.max(1, window.innerHeight);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.measureOutsideRaf();
      });
    }

    this.observeTargets();

    if (typeof MutationObserver !== 'undefined' && document.body) {
      this.mutationObserver = new MutationObserver(() => {
        this.observeTargets();
      });
      this.mutationObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-calm-zone'],
      });
    }

    window.addEventListener('resize', this.handleWindowResize, { passive: true });
  }

  public disconnect(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.handleWindowResize);
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
      this.mutationObserver = null;
    }
    this.boxes = [];
  }

  /**
   * Pure arithmetic NDC projection for rAF (zero DOM reads!)
   */
  public writeNdcUniforms(
    scrollY: number,
    outRectA: THREE.Vector4,
    outRectB: THREE.Vector4,
  ): void {
    this.projectBoxToNdc(this.boxes[0], scrollY, outRectA);
    this.projectBoxToNdc(this.boxes[1], scrollY, outRectB);
  }

  private projectBoxToNdc(
    box: CachedCalmBox | undefined,
    scrollY: number,
    target: THREE.Vector4,
  ): void {
    if (!box || box.width <= 1 || box.height <= 1) {
      target.copy(PARKED_CALM_RECT);
      return;
    }

    const top = box.fixed ? box.docTop : box.docTop - scrollY;
    const left = box.docLeft;

    // If scrolled completely offscreen, park the rect
    if (top + box.height < -64 || top > this.vpHeight + 64) {
      target.copy(PARKED_CALM_RECT);
      return;
    }

    const cx = ((left + 0.5 * box.width) / this.vpWidth) * 2 - 1;
    const cy = 1 - ((top + 0.5 * box.height) / this.vpHeight) * 2;
    const hx = box.width / this.vpWidth + 0.035;
    const hy = box.height / this.vpHeight + 0.045;

    target.set(cx, cy, hx, hy);
  }

  private readonly handleWindowResize = (): void => {
    this.measureOutsideRaf();
  };

  private observeTargets(): void {
    if (typeof document === 'undefined') return;
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-calm-zone]')).slice(
      0,
      2,
    );
    if (this.resizeObserver) {
      for (const el of elements) {
        this.resizeObserver.observe(el);
      }
    }
    this.measureElements(elements);
  }

  public measureOutsideRaf(): void {
    if (typeof document === 'undefined') return;
    const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-calm-zone]')).slice(
      0,
      2,
    );
    this.measureElements(elements);
  }

  private measureElements(elements: HTMLElement[]): void {
    if (typeof window === 'undefined') return;
    this.vpWidth = Math.max(1, window.innerWidth);
    this.vpHeight = Math.max(1, window.innerHeight);
    const scrollX = window.scrollX || window.pageXOffset || 0;
    const scrollY = window.scrollY || window.pageYOffset || 0;

    this.boxes = elements.map((el) => {
      const rect = el.getBoundingClientRect();
      const computedPosition = window.getComputedStyle(el).position;
      const fixed = computedPosition === 'fixed';
      return {
        docLeft: fixed ? rect.left : rect.left + scrollX,
        docTop: fixed ? rect.top : rect.top + scrollY,
        width: rect.width,
        height: rect.height,
        fixed,
      };
    });
  }
}
