/** Intensity at the detector for two equally bright coherent beams, divided by the maximum. */
export function relativeIntensity(phaseRad: number) {
  return Math.cos(phaseRad / 2) ** 2;
}

export type QuantumGateOperator = 'reset' | 'H' | 'X' | 'Z' | 'S' | 'T';

export interface QuantumReadout {
  probZero: number;
  probOne: number;
  coherence: number;
  blochX: number;
  blochY: number;
  blochZ: number;
}

/**
 * Pure single-qubit Bloch coordinates & measurement probabilities
 * |psi> = cos(theta/2)|0> + exp(i*phi)*sin(theta/2)|1>
 */
export function computeQuantumReadout(thetaRad: number, phiRad: number): QuantumReadout {
  const half = thetaRad * 0.5;
  const cosHalf = Math.cos(half);
  const sinHalf = Math.sin(half);
  const sinTheta = Math.sin(thetaRad);
  return {
    probZero: cosHalf * cosHalf,
    probOne: sinHalf * sinHalf,
    coherence: 0.5 * Math.abs(sinTheta),
    blochX: sinTheta * Math.cos(phiRad),
    blochY: Math.cos(thetaRad),
    blochZ: sinTheta * Math.sin(phiRad),
  };
}

/**
 * Unitary gate operator transitions on (thetaRad, phiRad)
 */
export function applyQuantumGate(
  gate: QuantumGateOperator,
  thetaRad: number,
  phiRad: number,
): { thetaRad: number; phiRad: number } {
  const twoPi = Math.PI * 2;
  const normPhi = ((phiRad % twoPi) + twoPi) % twoPi;

  switch (gate) {
    case 'reset':
      return { thetaRad: 0, phiRad: 0 };
    case 'H': {
      // Hadamard: reflect Bloch vector across axis (x_bloch + z_bloch)/sqrt(2)
      const bx = Math.sin(thetaRad) * Math.cos(normPhi);
      const byPhase = Math.sin(thetaRad) * Math.sin(normPhi);
      const bzPole = Math.cos(thetaRad);
      const nextBx = bzPole;
      const nextByPhase = -byPhase;
      const nextBzPole = Math.min(1, Math.max(-1, bx));
      const nextTheta = Math.acos(nextBzPole);
      const nextPhi =
        Math.hypot(nextBx, nextByPhase) < 1e-12
          ? 0
          : ((Math.atan2(nextByPhase, nextBx) % twoPi) + twoPi) % twoPi;
      return { thetaRad: nextTheta, phiRad: nextPhi };
    }
    case 'X': {
      const nextTheta = Math.PI - thetaRad;
      const nextPhi = ((-normPhi % twoPi) + twoPi) % twoPi;
      return { thetaRad: nextTheta, phiRad: nextPhi };
    }
    case 'Z':
      return {
        thetaRad: thetaRad,
        phiRad: (normPhi + Math.PI) % twoPi,
      };
    case 'S':
    case 'T':
      return {
        thetaRad: thetaRad,
        phiRad: (normPhi + Math.PI * (gate === 'S' ? 0.5 : 0.25)) % twoPi,
      };
  }
}

/** Results of measuring `shots` identically prepared qubits in the computational basis. */
export function measureQubit(probOne: number, shots: number, random: () => number = Math.random) {
  let one = 0;
  for (let i = 0; i < shots; i++) if (random() < probOne) one++;
  return { zero: shots - one, one };
}

// Each gate turns the Bloch sphere about an axis: x, y, z of the axis, then the angle.
const turns: Record<Exclude<QuantumGateOperator, 'reset'>, readonly [number, number, number, number]> = {
  H: [Math.SQRT1_2, 0, Math.SQRT1_2, Math.PI],
  X: [1, 0, 0, Math.PI],
  Z: [0, 0, 1, Math.PI],
  S: [0, 0, 1, Math.PI / 2],
  T: [0, 0, 1, Math.PI / 4],
};

/**
 * The state part of the way through a gate, for drawing its path on the Bloch sphere.
 * `progress` runs from 0 (before the gate) to 1 (after it). A reset is not a
 * rotation, so the state glides along its meridian to |0>.
 */
export function gatePath(
  gate: QuantumGateOperator,
  thetaRad: number,
  phiRad: number,
  progress: number,
): { thetaRad: number; phiRad: number } {
  if (gate === 'reset') return { thetaRad: thetaRad * (1 - progress), phiRad };
  const [ax, ay, az, angle] = turns[gate];
  const turn = angle * progress, c = Math.cos(turn), s = Math.sin(turn);
  const x = Math.sin(thetaRad) * Math.cos(phiRad);
  const y = Math.sin(thetaRad) * Math.sin(phiRad);
  const z = Math.cos(thetaRad);
  // Rodrigues' rotation formula.
  const along = (ax * x + ay * y + az * z) * (1 - c);
  const rx = x * c + (ay * z - az * y) * s + ax * along;
  const ry = y * c + (az * x - ax * z) * s + ay * along;
  const rz = z * c + (ax * y - ay * x) * s + az * along;
  const twoPi = Math.PI * 2;
  return {
    thetaRad: Math.acos(Math.min(1, Math.max(-1, rz))),
    phiRad: Math.hypot(rx, ry) < 1e-12 ? phiRad : ((Math.atan2(ry, rx) % twoPi) + twoPi) % twoPi,
  };
}
