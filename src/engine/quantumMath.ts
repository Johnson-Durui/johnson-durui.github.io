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
