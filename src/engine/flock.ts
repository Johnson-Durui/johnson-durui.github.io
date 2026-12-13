/**
 * A flock after Craig Reynolds's Boids (1987). Every bird follows three local
 * rules: keep a little room, turn with the birds nearby, and stay with them.
 * Like starlings, a bird tracks a handful of neighbors instead of everyone in range.
 */

export interface FlockRules {
  /** Weight of steering away from birds inside `space`. */
  separation: number;
  /** Weight of matching the heading of nearby birds. */
  alignment: number;
  /** Weight of steering toward the middle of nearby birds. */
  cohesion: number;
  /** How far a bird can see. */
  radius: number;
  /** The room a bird keeps around itself. */
  space: number;
  minSpeed: number;
  maxSpeed: number;
  /** Largest steering acceleration from one rule. */
  maxForce: number;
  /** Most neighbors a bird follows at once. */
  neighbors: number;
}

export interface FlockBounds {
  minX: number; maxX: number;
  minY: number; maxY: number;
  minZ: number; maxZ: number;
}

/** A point that pulls birds onto an orbit of `radius` around it, or scares them away. */
export interface Influence {
  x: number; y: number; z: number;
  radius: number;
  strength: number;
}

export interface Inspection {
  neighbors: number[];
  separation: [number, number, number];
  alignment: [number, number, number];
  cohesion: [number, number, number];
}

export interface Flock {
  readonly count: number;
  /** x, y, z, vx, vy, vz for every bird. */
  readonly state: Float32Array;
  rules: FlockRules;
  bounds: FlockBounds;
  /** Birds settle on a ring of `radius` around this point. */
  home: Influence | null;
  /** Tangential push around `home`, counterclockwise when positive. */
  swirl: number;
  /** Birds within `radius` flee from this point. */
  predator: Influence | null;
  step(seconds: number): void;
  inspect(index: number): Inspection;
  /** Mean heading length, from 0 (disordered) to 1 (every bird flies the same way). */
  polarization(): number;
}

export const defaultRules: FlockRules = {
  separation: 1.5,
  alignment: 1,
  cohesion: 1,
  radius: .075,
  space: .024,
  minSpeed: .16,
  maxSpeed: .34,
  maxForce: .55,
  neighbors: 7,
};

/** Small seeded generator, so a flock can be replayed exactly. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A bird looks at about this many others for each neighbor it follows.
const ATTENTION = 10;

// The home cell first, then faces, edges and corners.
const offsets: number[][] = [];
for (let z = -1; z <= 1; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) offsets.push([x, y, z]);
offsets.sort((a, b) => (a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) - (b[0] * b[0] + b[1] * b[1] + b[2] * b[2]));

export function createFlock(
  count: number,
  bounds: FlockBounds,
  options: { seed?: number; flat?: boolean; rules?: Partial<FlockRules> } = {},
): Flock {
  const flat = options.flat ?? false;
  const random = seeded(options.seed ?? 2048);
  const state = new Float32Array(count * 6);
  const force = new Float32Array(count * 3);
  // A startled bird may fly faster for a moment.
  const fearOf = new Float32Array(count);
  const cellOf = new Int32Array(count);
  const order = new Int32Array(count);
  let cellStart = new Int32Array(2);
  let cursor = new Int32Array(1);
  let gx = 1, gy = 1, gz = 1, cell = 1;

  const rules = { ...defaultRules, ...options.rules };
  for (let i = 0; i < count; i++) {
    const o = i * 6;
    state[o] = bounds.minX + (bounds.maxX - bounds.minX) * random();
    state[o + 1] = bounds.minY + (bounds.maxY - bounds.minY) * random();
    state[o + 2] = flat ? 0 : bounds.minZ + (bounds.maxZ - bounds.minZ) * random();
    const heading = random() * Math.PI * 2;
    const climb = flat ? 0 : (random() - .5) * .6;
    const speed = rules.minSpeed + (rules.maxSpeed - rules.minSpeed) * random();
    state[o + 3] = Math.cos(heading) * Math.cos(climb) * speed;
    state[o + 4] = Math.sin(heading) * Math.cos(climb) * speed;
    state[o + 5] = flat ? 0 : Math.sin(climb) * speed;
  }

  // Some birds turn early at a wall and some late. Were they all alike, a startled
  // flock would turn back along one straight line.
  const caution = new Float32Array(count);
  for (let i = 0; i < count; i++) caution[i] = .55 + .9 * random();

  function sort(flock: Flock) {
    const { minX, maxX, minY, maxY, minZ, maxZ } = flock.bounds;
    cell = Math.max(flock.rules.radius, 1e-4);
    // Birds may overshoot the walls for a moment. Two spare cells on each side hold them.
    gx = Math.min(96, Math.ceil((maxX - minX) / cell) + 4);
    gy = Math.min(96, Math.ceil((maxY - minY) / cell) + 4);
    gz = flat ? 1 : Math.min(48, Math.ceil((maxZ - minZ) / cell) + 4);
    const cells = gx * gy * gz;
    if (cellStart.length !== cells + 1) {
      cellStart = new Int32Array(cells + 1);
      cursor = new Int32Array(cells);
    } else cellStart.fill(0);
    for (let i = 0; i < count; i++) {
      const o = i * 6;
      const x = Math.min(gx - 1, Math.max(0, Math.floor((state[o] - minX) / cell) + 2));
      const y = Math.min(gy - 1, Math.max(0, Math.floor((state[o + 1] - minY) / cell) + 2));
      const z = flat ? 0 : Math.min(gz - 1, Math.max(0, Math.floor((state[o + 2] - minZ) / cell) + 2));
      const c = (z * gy + y) * gx + x;
      cellOf[i] = c;
      cellStart[c + 1]++;
    }
    for (let c = 0; c < cells; c++) cellStart[c + 1] += cellStart[c];
    cursor.set(cellStart.subarray(0, cells));
    for (let i = 0; i < count; i++) order[cursor[cellOf[i]]++] = i;
  }

  // Scratch values for one bird, shared by step() and inspect().
  const found: number[] = [];
  const steer = { sx: 0, sy: 0, sz: 0, ax: 0, ay: 0, az: 0, cx: 0, cy: 0, cz: 0 };
  // The nearest birds seen so far, closest first.
  const nearD = new Float32Array(16);
  const nearJ = new Int32Array(16);
  // Where each surrounding cell starts and ends in `order`.
  const from = new Int32Array(27);
  const to = new Int32Array(27);
  let tick = 0;

  function limit(x: number, y: number, z: number, max: number, out: 'sx' | 'ax' | 'cx') {
    const length = Math.hypot(x, y, z);
    const k = length > max ? max / length : 1;
    steer[out] = x * k;
    if (out === 'sx') { steer.sy = y * k; steer.sz = z * k; }
    else if (out === 'ax') { steer.ay = y * k; steer.az = z * k; }
    else { steer.cy = y * k; steer.cz = z * k; }
  }

  function look(flock: Flock, i: number, list: number[] | null) {
    const { radius, space, maxSpeed, maxForce } = flock.rules;
    const neighbors = Math.min(nearJ.length, Math.max(0, Math.floor(flock.rules.neighbors)));
    const o = i * 6;
    const px = state[o], py = state[o + 1], pz = state[o + 2];
    const vx = state[o + 3], vy = state[o + 4], vz = state[o + 5];
    const c = cellOf[i];
    const cx = c % gx, cy = Math.floor(c / gx) % gy, cz = Math.floor(c / (gx * gy));
    const r2 = radius * radius, s2 = space * space;
    let n = 0, awayX = 0, awayY = 0, awayZ = 0, crowd = 0;
    let headX = 0, headY = 0, headZ = 0, midX = 0, midY = 0, midZ = 0;

    // In a crowd a bird cannot attend to everyone. It samples the cells around it
    // evenly, a different share each step, so the order of the search favors no direction.
    let cells = 0, around = 0;
    for (let k = 0; k < offsets.length; k++) {
      const offset = offsets[k];
      if (flat && offset[2] !== 0) continue;
      const x = cx + offset[0], y = cy + offset[1], z = cz + offset[2];
      if (x < 0 || y < 0 || z < 0 || x >= gx || y >= gy || z >= gz) continue;
      const at = (z * gy + y) * gx + x;
      if (cellStart[at + 1] === cellStart[at]) continue;
      from[cells] = cellStart[at];
      to[cells++] = cellStart[at + 1];
      around += cellStart[at + 1] - cellStart[at];
    }
    const stride = Math.max(1, Math.ceil(around / (neighbors * ATTENTION || 1)));
    let skip = (i * 7 + tick) % stride;
    for (let k = 0; k < cells; k++) {
      const end = to[k];
      let m = from[k] + skip;
      for (; m < end; m += stride) {
        const j = order[m];
        if (j === i) continue;
        const q = j * 6;
        const dx = state[q] - px, dy = state[q + 1] - py, dz = state[q + 2] - pz;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= r2) continue;
        if (d2 < s2 && d2 > 1e-12) {
          const d = Math.sqrt(d2);
          const push = (1 - d / space) / d;
          awayX -= dx * push; awayY -= dy * push; awayZ -= dz * push;
          crowd++;
        }
        // Each bird follows its nearest few neighbors, however many are in range.
        if (n < neighbors || d2 < nearD[n - 1]) {
          let slot = n < neighbors ? n++ : n - 1;
          for (; slot > 0 && nearD[slot - 1] > d2; slot--) {
            nearD[slot] = nearD[slot - 1];
            nearJ[slot] = nearJ[slot - 1];
          }
          nearD[slot] = d2;
          nearJ[slot] = j;
        }
      }
      skip = m - end;
    }
    for (let k = 0; k < n; k++) {
      const q = nearJ[k] * 6;
      headX += state[q + 3]; headY += state[q + 4]; headZ += state[q + 5];
      midX += state[q] - px; midY += state[q + 1] - py; midZ += state[q + 2] - pz;
      list?.push(nearJ[k]);
    }
    steer.sx = steer.sy = steer.sz = steer.ax = steer.ay = steer.az = steer.cx = steer.cy = steer.cz = 0;
    if (crowd) {
      const length = Math.hypot(awayX, awayY, awayZ) || 1;
      const want = maxSpeed / length;
      limit(awayX * want - vx, awayY * want - vy, awayZ * want - vz, maxForce, 'sx');
    }
    if (n) {
      const heading = Math.hypot(headX, headY, headZ);
      if (heading > 1e-9) {
        const want = maxSpeed / heading;
        limit(headX * want - vx, headY * want - vy, headZ * want - vz, maxForce, 'ax');
      }
      const distance = Math.hypot(midX, midY, midZ);
      if (distance > 1e-9) {
        const want = maxSpeed / distance;
        limit(midX * want - vx, midY * want - vy, midZ * want - vz, maxForce, 'cx');
      }
    }
  }

  const flock: Flock = {
    count,
    state,
    rules,
    bounds: { ...bounds },
    home: null,
    swirl: 0,
    predator: null,

    step(seconds) {
      const dt = Math.min(Math.max(seconds, 0), 1 / 24);
      if (!dt) return;
      tick++;
      sort(flock);
      const { separation, alignment, cohesion, minSpeed, maxSpeed, maxForce, radius } = flock.rules;
      const { minX, maxX, minY, maxY, minZ, maxZ } = flock.bounds;
      // Birds start to turn this far from a wall, or sooner where the walls are close together.
      const reach = radius * 1.6;
      const marginX = Math.min(reach, (maxX - minX) / 4);
      const marginY = Math.min(reach, (maxY - minY) / 4);
      const marginZ = Math.min(reach, (maxZ - minZ) / 4);
      const wall = maxForce * 2.4;
      const { home, predator, swirl } = flock;
      for (let i = 0; i < count; i++) {
        look(flock, i, null);
        const o = i * 6;
        const px = state[o], py = state[o + 1], pz = state[o + 2];
        let fx = steer.sx * separation + steer.ax * alignment + steer.cx * cohesion;
        let fy = steer.sy * separation + steer.ay * alignment + steer.cy * cohesion;
        let fz = steer.sz * separation + steer.az * alignment + steer.cz * cohesion;

        const wary = caution[i];
        const mx = marginX * wary, my = marginY * wary, mz = marginZ * wary;
        if (px < minX + mx) fx += wall * Math.min(2, (minX + mx - px) / mx);
        else if (px > maxX - mx) fx -= wall * Math.min(2, (px - maxX + mx) / mx);
        if (py < minY + my) fy += wall * Math.min(2, (minY + my - py) / my);
        else if (py > maxY - my) fy -= wall * Math.min(2, (py - maxY + my) / my);
        if (!flat) {
          if (pz < minZ + mz) fz += wall * Math.min(2, (minZ + mz - pz) / mz);
          else if (pz > maxZ - mz) fz -= wall * Math.min(2, (pz - maxZ + mz) / mz);
        }

        if (home) {
          const dx = px - home.x, dy = py - home.y;
          const d = Math.hypot(dx, dy) || 1e-6;
          const pull = (home.radius - d) * home.strength;
          fx += dx / d * pull - dy / d * swirl;
          fy += dy / d * pull + dx / d * swirl;
          fz += (home.z - pz) * home.strength * .5;
        }

        let fear = 0;
        if (predator) {
          const dx = px - predator.x, dy = py - predator.y, dz = pz - predator.z;
          const d = Math.hypot(dx, dy, dz);
          // Wary birds take fright from further away, which keeps the fleeing edge ragged.
          const range = predator.radius * (.45 + .55 * wary);
          if (d < range) {
            fear = 1 - d / range;
            const push = predator.strength * fear * fear / (d || 1e-6);
            fx += dx * push; fy += dy * push; fz += dz * push;
          }
        }
        force[i * 3] = fx;
        force[i * 3 + 1] = fy;
        force[i * 3 + 2] = flat ? 0 : fz;
        fearOf[i] = fear;
      }
      for (let i = 0; i < count; i++) {
        const o = i * 6;
        const fear = fearOf[i];
        let vx = state[o + 3] + force[i * 3] * dt;
        let vy = state[o + 4] + force[i * 3 + 1] * dt;
        let vz = state[o + 5] + force[i * 3 + 2] * dt;
        const speed = Math.hypot(vx, vy, vz) || 1e-9;
        const top = maxSpeed * (1 + .8 * fear);
        const k = speed > top ? top / speed : speed < minSpeed ? minSpeed / speed : 1;
        vx *= k; vy *= k; vz *= k;
        state[o] += vx * dt;
        state[o + 1] += vy * dt;
        state[o + 2] = flat ? 0 : state[o + 2] + vz * dt;
        state[o + 3] = vx;
        state[o + 4] = vy;
        state[o + 5] = flat ? 0 : vz;
      }
    },

    inspect(index) {
      sort(flock);
      found.length = 0;
      look(flock, index, found);
      return {
        neighbors: [...found],
        separation: [steer.sx, steer.sy, steer.sz],
        alignment: [steer.ax, steer.ay, steer.az],
        cohesion: [steer.cx, steer.cy, steer.cz],
      };
    },

    polarization() {
      let x = 0, y = 0, z = 0;
      for (let i = 0; i < count; i++) {
        const o = i * 6;
        const speed = Math.hypot(state[o + 3], state[o + 4], state[o + 5]) || 1;
        x += state[o + 3] / speed; y += state[o + 4] / speed; z += state[o + 5] / speed;
      }
      return Math.hypot(x, y, z) / count;
    },
  };
  return flock;
}
