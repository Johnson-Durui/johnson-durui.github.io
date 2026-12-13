/**
 * Hydrogen orbitals in atomic units, with lengths in Bohr radii.
 * ψ(r, θ, φ) = R(r) · Y(θ, φ). The harmonics are the real ones chemists draw,
 * so a cloud has lobes of positive and negative sign instead of a phase.
 */

function factorial(n: number) {
  let product = 1;
  for (let i = 2; i <= n; i++) product *= i;
  return product;
}

/** Generalized Laguerre polynomial of degree `k`, from its three-term recurrence. */
export function laguerre(k: number, a: number, x: number) {
  if (k <= 0) return 1;
  let previous = 1, current = 1 + a - x;
  for (let i = 1; i < k; i++) {
    const next = ((2 * i + 1 + a - x) * current - (i + a) * previous) / (i + 1);
    previous = current;
    current = next;
  }
  return current;
}

/** Radial wave function R(r) for quantum numbers n and l. The integral of R² r² over r is 1. */
export function radial(n: number, l: number, r: number) {
  const rho = 2 * r / n;
  const norm = Math.sqrt((2 / n) ** 3 * factorial(n - l - 1) / (2 * n * factorial(n + l)));
  return norm * Math.exp(-rho / 2) * rho ** l * laguerre(n - l - 1, 2 * l + 1, rho);
}

// Associated Legendre function for m >= 0, without the Condon-Shortley sign.
function legendre(l: number, m: number, x: number) {
  let start = 1;
  if (m > 0) {
    const sine = Math.sqrt(Math.max(0, 1 - x * x));
    for (let i = 1; i <= m; i++) start *= (2 * i - 1) * sine;
  }
  if (l === m) return start;
  let previous = start, current = x * (2 * m + 1) * start;
  for (let k = m + 2; k <= l; k++) {
    const next = ((2 * k - 1) * x * current - (k + m - 1) * previous) / (k - m);
    previous = current;
    current = next;
  }
  return current;
}

/**
 * Real spherical harmonic. θ is measured from the z axis, φ around it.
 * A positive m takes the cosine partner and a negative m the sine partner.
 */
export function harmonic(l: number, m: number, theta: number, phi: number) {
  const k = Math.abs(m);
  const norm = Math.sqrt((2 * l + 1) / (4 * Math.PI) * factorial(l - k) / factorial(l + k));
  const polar = norm * legendre(l, k, Math.cos(theta));
  if (m === 0) return polar;
  return Math.SQRT2 * polar * (m > 0 ? Math.cos(k * phi) : Math.sin(k * phi));
}

/** The wave function at a point. Its square is the chance of finding the electron there. */
export function orbital(n: number, l: number, m: number, x: number, y: number, z: number) {
  const r = Math.hypot(x, y, z);
  if (r < 1e-12) return l === 0 ? radial(n, 0, 0) * harmonic(0, 0, 0, 0) : 0;
  return radial(n, l, r) * harmonic(l, m, Math.acos(z / r), Math.atan2(y, x));
}

/** Mean distance of the electron from the nucleus. */
export function meanRadius(n: number, l: number) {
  return (3 * n * n - l * (l + 1)) / 2;
}

/** Energy of level n in electronvolts. */
export function levelEnergy(n: number) {
  return -13.605693 / (n * n);
}

const letters = 'spdfgh';
const shapes: Record<string, string> = {
  '1,0': 'z', '1,1': 'x', '1,-1': 'y',
  '2,0': 'z²', '2,1': 'xz', '2,-1': 'yz', '2,2': 'x²−y²', '2,-2': 'xy',
  '3,0': 'z³', '3,1': 'xz²', '3,-1': 'yz²', '3,2': 'z(x²−y²)', '3,-2': 'xyz', '3,3': 'x(x²−3y²)', '3,-3': 'y(3x²−y²)',
};

/** The chemist's name of an orbital: its shell and letter, and the subscript of its shape. */
export function orbitalName(n: number, l: number, m: number) {
  return { shell: n + (letters[l] ?? '?'), shape: shapes[l + ',' + m] ?? '' };
}

export interface Cloud {
  /** x, y, z and the sign of ψ for every sample. */
  points: Float32Array;
  /** The sphere that holds 98.5% of the samples. */
  radius: number;
}

/**
 * Draw positions from |ψ|², as repeated measurements of the electron would.
 * The radius comes from the cumulative radial distribution, the direction from
 * rejection sampling of the angular part.
 */
export function sampleOrbital(n: number, l: number, m: number, count: number, random: () => number): Cloud {
  const far = 3 * n * n + 12 * n;
  const steps = 1024;
  const cumulative = new Float64Array(steps + 1);
  for (let i = 1; i <= steps; i++) {
    const r = (i - .5) / steps * far;
    const value = radial(n, l, r);
    cumulative[i] = cumulative[i - 1] + value * value * r * r;
  }
  const total = cumulative[steps];

  let peak = 0;
  for (let i = 0; i <= 48; i++) {
    for (let j = 0; j < 48; j++) {
      const value = harmonic(l, m, i / 48 * Math.PI, j / 48 * Math.PI * 2);
      peak = Math.max(peak, value * value);
    }
  }
  peak *= 1.04;

  const points = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const target = random() * total;
    let low = 0, high = steps;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (cumulative[middle] < target) low = middle;
      else high = middle;
    }
    const span = cumulative[high] - cumulative[low];
    const r = (low + (span > 0 ? (target - cumulative[low]) / span : .5)) / steps * far;

    let theta = 0, phi = 0, value = 0;
    for (let tries = 0; tries < 400; tries++) {
      theta = Math.acos(1 - 2 * random());
      phi = random() * Math.PI * 2;
      value = harmonic(l, m, theta, phi);
      if (random() * peak <= value * value) break;
    }
    const sine = Math.sin(theta);
    const o = i * 4;
    points[o] = r * sine * Math.cos(phi);
    points[o + 1] = r * sine * Math.sin(phi);
    points[o + 2] = r * Math.cos(theta);
    points[o + 3] = radial(n, l, r) * value < 0 ? -1 : 1;
  }

  let edge = steps;
  while (edge > 1 && cumulative[edge - 1] > total * .985) edge--;
  return { points, radius: edge / steps * far };
}
