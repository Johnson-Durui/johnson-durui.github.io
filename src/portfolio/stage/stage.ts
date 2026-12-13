import { createFlock, seeded, type Flock } from '../../engine/flock';
import { DROPS, birdFragment, birdVertex, plateFragment, plateVertex, sparkFragment, sparkVertex } from './shaders';

/** Where the iris and the sea sit on a closing plate, measured on the picture itself. */
export interface Plate {
  file: string;
  /** Width divided by height. */
  aspect: number;
  /** Center of the pupil, as a fraction of the plate. */
  iris: readonly [number, number];
  /** Radius of the pupil and of the iris, in plate heights. */
  pupil: number;
  edge: number;
  /** The horizon, as a fraction of the plate height. */
  horizon: number;
}

export const plates = {
  wide: { file: 'return.webp', aspect: 16 / 9, iris: [.7124, .3643], pupil: .1262, edge: .243, horizon: .6694 },
  tall: { file: 'return-tall.webp', aspect: 9 / 16, iris: [.5086, .2702], pupil: .0953, edge: .181, horizon: .5448 },
} as const satisfies Record<string, Plate>;

export interface Stage {
  /** Lay the plate out like `object-fit: cover` with the given `object-position`. */
  frame(width: number, height: number, positionX: number, positionY: number): void;
  /** The pointer, in CSS pixels from the top left of the stage. */
  pointer(x: number, y: number): void;
  leave(): void;
  /** Let a drop fall at this point. Over the sky it falls to the sea first. */
  drop(x: number, y: number): void;
  play(on: boolean): void;
  destroy(): void;
}

interface Options {
  birds: number;
  /** Called once the first frame is on screen. */
  ready(): void;
  /** Called if the graphics context is lost. */
  lost(): void;
}

interface Spark {
  x: number; y: number; vx: number; vy: number;
  size: number; age: number; life: number;
  r: number; g: number; b: number;
  /** A falling bead lands at `floor` and becomes a ring. */
  floor: number; u: number; v: number;
}

// How steeply the sea is seen: a ring at mid-depth is about five times wider than tall.
const FOCAL = .5;
/** Steps of rendering resolution to fall back through on a slow display. */
const LEVELS = [1, .85, .7, .55];
const SLOW = .0235;
const tau = Math.PI * 2;

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const build = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || 'Shader failed');
    return shader;
  };
  const result = gl.createProgram()!;
  gl.attachShader(result, build(gl.VERTEX_SHADER, vertex));
  gl.attachShader(result, build(gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(result);
  if (!gl.getProgramParameter(result, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(result) || 'Program failed');
  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  const total = gl.getProgramParameter(result, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < total; i++) {
    const name = gl.getActiveUniform(result, i)!.name.replace(/\[0\]$/, '');
    uniforms[name] = gl.getUniformLocation(result, name);
  }
  return { program: result, uniforms };
}

export function createStage(canvas: HTMLCanvasElement, picture: TexImageSource, plate: Plate, options: Options): Stage | null {
  const context = canvas.getContext('webgl2', { alpha: false, antialias: true, depth: false, stencil: false });
  if (!context || context.isContextLost()) return null;
  const gl: WebGL2RenderingContext = context;
  let sea: ReturnType<typeof program>, sky: ReturnType<typeof program>, light: ReturnType<typeof program>;
  try {
    sea = program(gl, plateVertex, plateFragment);
    sky = program(gl, birdVertex, birdFragment);
    light = program(gl, sparkVertex, sparkFragment);
  } catch (error) {
    console.warn(error);
    return null;
  }

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const blank = gl.createVertexArray();
  const birds = gl.createVertexArray();
  gl.bindVertexArray(birds);
  // A chevron: wing tip, beak, notch of the tail, wing tip.
  const chevron = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, chevron);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.55, 1, 1, 0, -.12, 0, -.55, -1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const places = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, places);
  gl.bufferData(gl.ARRAY_BUFFER, options.birds * 24, gl.DYNAMIC_DRAW);
  for (const [location, offset] of [[1, 0], [2, 12]]) {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 24, offset);
    gl.vertexAttribDivisor(location, 1);
  }

  const MAX_SPARKS = 420;
  const sparkData = new Float32Array(MAX_SPARKS * 7);
  const sparkArray = gl.createVertexArray();
  gl.bindVertexArray(sparkArray);
  const sparkBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, sparkBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, sparkData.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
  gl.bindVertexArray(null);

  const random = seeded(7305);
  const drops = new Float32Array(DROPS * 4);
  let nextDrop = 0;
  const sparks: Spark[] = [];

  // Layout. The plate covers the stage, so one of its sides is cropped.
  let width = 1, height = 1, view = 1, level = 0;
  const cover = [1, 1, 0, 0];
  const toView = (u: number, v: number): [number, number] =>
    [((u - cover[2]) / cover[0] - .5) * view, .5 - (v - cover[3]) / cover[1]];
  const toPlate = (x: number, y: number): [number, number] =>
    [x / width * cover[0] + cover[2], y / height * cover[1] + cover[3]];

  // The flock flies in a space of its own, centered on the iris and measured in
  // view heights. A narrow screen watches it from further away.
  const DEPTH = .08;
  const flock: Flock = createFlock(options.birds, { minX: -1, maxX: 1, minY: -.3, maxY: .4, minZ: -DEPTH, maxZ: DEPTH }, {
    seed: 2048,
    rules: { separation: 1.9, alignment: 1.3, cohesion: .3, radius: .09, space: .055, minSpeed: .12, maxSpeed: .26, maxForce: .44 },
  });
  // The iris on screen, in view heights from the middle: center and outer edge.
  const eye = { x: 0, y: 0, r: .25 };
  let zoom = 1, settled = false;

  /** The flock trails a point that wanders around the iris and never quite repeats. */
  function roost(seconds: number): [number, number] {
    const { minX, maxX, minY, maxY } = flock.bounds;
    const iris = eye.r / zoom;
    // On a wide screen the path leans toward the open sky beside the iris.
    const reach = Math.min(iris * 2.2, (maxX - minX) / 2 - .25);
    const x = (minX + maxX) * .28 + reach * (.8 * Math.sin(seconds * .27 + 3.5) + .2 * Math.sin(seconds * .624 + 1.7));
    const y = iris * (.6 * Math.sin(seconds * .386 + .9) + .2 * Math.sin(seconds * .783 + 2.6));
    return [Math.min(maxX - .22, Math.max(minX + .2, x)), Math.min(maxY - .1, Math.max(minY + .06, y))];
  }

  function settle() {
    // Begin as one flock on the wing, heading where its roost is going, so the
    // first frame already reads as a murmuration.
    const [x, y] = roost(0);
    const [aheadX, aheadY] = roost(.5);
    const heading = Math.atan2(aheadY - y, aheadX - x);
    const { state, rules, bounds } = flock;
    const wide = Math.min(.3, (bounds.maxX - bounds.minX) * .25) * Math.sqrt(flock.count / 2048);
    const cruise = (rules.minSpeed + rules.maxSpeed) / 2;
    for (let i = 0; i < flock.count; i++) {
      const o = i * 6;
      const angle = random() * tau;
      // Denser toward the middle.
      const far = random() ** .7;
      const turn = heading + (random() - .5) * .3;
      const speed = cruise * (.9 + .2 * random());
      state[o] = x + Math.cos(angle) * far * wide;
      state[o + 1] = Math.max(bounds.minY + .02, y + Math.sin(angle) * far * wide * .6);
      state[o + 2] = (random() - .5) * DEPTH * 1.6;
      state[o + 3] = Math.cos(turn) * speed;
      state[o + 4] = Math.sin(turn) * speed;
      state[o + 5] = (random() - .5) * .02;
    }
    settled = true;
  }

  function size() {
    const scale = Math.min(window.devicePixelRatio || 1, 3);
    // Support true native 4K UHD (3840x2160 = 8.29 MP); adaptive LEVELS protects slower GPUs.
    const budget = Math.min(1, Math.sqrt(8.35e6 / (width * height * scale * scale)));
    canvas.width = Math.max(1, Math.round(width * scale * budget * LEVELS[level]));
    canvas.height = Math.max(1, Math.round(height * scale * budget * LEVELS[level]));
  }

  // Pointer and eye.
  let pointerX = 0, pointerY = 0, pointerAt = -1e9, inside = false;
  let wakeX = 0, wakeY = 0, wakeAt = 0;
  let pupil = 1, flinch = 0, gazeX = 0, gazeY = 0, wanderX = 0, wanderY = 0, wanderAt = 0;

  function ring(u: number, v: number, strength: number, now: number) {
    const below = Math.max(v - plate.horizon, .004);
    const o = nextDrop * 4;
    drops[o] = (u - .5) * plate.aspect / below;
    drops[o + 1] = FOCAL / below;
    drops[o + 2] = now;
    drops[o + 3] = strength;
    nextDrop = (nextDrop + 1) % DROPS;
  }

  function splash(u: number, v: number) {
    const [x, y] = toView(u, v);
    const depth = Math.min(1, Math.max(.06, (v - plate.horizon) / (1 - plate.horizon)));
    const scale = (.3 + 1.5 * depth) / cover[1];
    // Cool light falls from the blue side of the iris, warm light from the gold.
    const warm = Math.min(1, Math.max(0, (u - plate.iris[0]) * 3.2 + .5));
    for (let i = 0; i < 84 && sparks.length < MAX_SPARKS; i++) {
      const angle = random() * tau;
      const speed = (.05 + .16 * random()) * scale;
      const tone = Math.min(1, Math.max(0, warm + (random() - .5) * .5));
      sparks.push({
        x, y, vx: Math.cos(angle) * speed, vy: (.1 + .34 * random()) * scale,
        size: (.0016 + .0042 * random() ** 3) * (.6 + depth), age: 0, life: .38 + .62 * random(),
        r: .62 + .38 * tone, g: .86 + .06 * tone, b: 1 - .42 * tone, floor: y, u: -1, v,
      });
    }
  }

  let time = 0, previous = 0, frame = 0, running = false, drawn = false;
  let frames = -30, spent = 0, counted = 0, before = 0, paced = false;

  function draw(now: number) {
    frame = requestAnimationFrame(draw);
    const gap = now - previous;
    // Allow native 120Hz / 144Hz / 240Hz displays with exact delta-time physics.
    if (gap < 3.5) return;
    const dt = Math.min(.05, Math.max(0, gap / 1000));
    previous = now;
    time += dt;

    // Ease off the resolution while that buys smoother motion. A display or a
    // background tab that sets its own pace gains nothing, so undo the step.
    if (!paced) {
      if (frames >= 0 && gap > 0 && gap < 100) { spent += gap / 1000; counted++; }
      if (++frames >= 80) {
        const average = counted > 40 ? spent / counted : 0;
        if (average) {
          if (before && average > before * .86) { level--; paced = true; size(); }
          else if (average > SLOW && level < LEVELS.length - 1) { before = average; level++; size(); }
          else if (before || average <= SLOW) paced = true;
        }
        frames = spent = counted = 0;
      }
    }

    const recent = inside && now - pointerAt < 4200;
    const [pu, pv] = toPlate(pointerX, pointerY);
    const px = (pu - plate.iris[0]) * plate.aspect, py = pv - plate.iris[1];
    const reach = Math.hypot(px, py);

    // The pupil narrows as the pointer comes near, and the gaze follows it.
    const breath = .028 * Math.sin(time * .62) + .012 * Math.sin(time * 1.7);
    const target = 1 + breath - (recent ? .15 * (1 - Math.min(1, Math.max(0, (reach - .05) / .7))) : 0) - flinch;
    pupil += (target - pupil) * (1 - Math.exp(-dt * 5.5));
    flinch *= Math.exp(-dt * 2.6);
    if (time > wanderAt) {
      const angle = random() * tau, far = random() * .0052;
      wanderX = Math.cos(angle) * far; wanderY = Math.sin(angle) * far;
      wanderAt = time + 1.6 + random() * 3.4;
    }
    const look = recent ? Math.min(.0135, reach * .05) / (reach || 1) : 0;
    const aimX = recent ? px * look : wanderX, aimY = recent ? py * look : wanderY;
    const quick = 1 - Math.exp(-dt * (recent ? 7 : 16));
    gazeX += (aimX - gazeX) * quick; gazeY += (aimY - gazeY) * quick;

    // The pointer is a hawk in the sky and a fingertip on the water.
    if (recent && pv < plate.horizon) {
      flock.predator = {
        x: ((pointerX / width - .5) * view - eye.x) / zoom, y: (.5 - pointerY / height - eye.y) / zoom,
        z: 0, radius: .22, strength: 4.6,
      };
    } else flock.predator = null;
    const [homeX, homeY] = roost(time);
    flock.home = { x: homeX, y: homeY, z: 0, radius: .12, strength: .45 };
    flock.step(dt);

    for (let i = sparks.length - 1; i >= 0; i--) {
      const spark = sparks[i];
      spark.age += dt;
      if (spark.u >= 0) {
        // A bead falls under gravity until it meets the sea.
        spark.vy -= 2.9 * dt;
        spark.y += spark.vy * dt;
        if (spark.y <= spark.floor) {
          ring(spark.u, spark.v, .05, time);
          splash(spark.u, spark.v);
          sparks.splice(i, 1);
        }
        continue;
      }
      spark.vy -= 1.5 * dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      if (spark.age > spark.life || spark.y < spark.floor - .004) sparks.splice(i, 1);
    }

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);

    gl.disable(gl.BLEND);
    gl.useProgram(sea.program);
    gl.bindVertexArray(blank);
    gl.uniform1i(sea.uniforms.uPlate, 0);
    gl.uniform2f(sea.uniforms.uView, canvas.width, canvas.height);
    gl.uniform4f(sea.uniforms.uCover, cover[0], cover[1], cover[2], cover[3]);
    gl.uniform1f(sea.uniforms.uAspect, plate.aspect);
    gl.uniform1f(sea.uniforms.uTime, time);
    gl.uniform2f(sea.uniforms.uIris, plate.iris[0], plate.iris[1]);
    gl.uniform2f(sea.uniforms.uRadii, plate.pupil, plate.edge);
    gl.uniform1f(sea.uniforms.uHorizon, plate.horizon);
    gl.uniform1f(sea.uniforms.uPupil, pupil);
    gl.uniform2f(sea.uniforms.uGaze, gazeX, gazeY);
    gl.uniform1f(sea.uniforms.uFocal, FOCAL);
    gl.uniform1f(sea.uniforms.uCalm, 1);
    gl.uniform4fv(sea.uniforms.uDrops, drops);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(sky.program);
    gl.bindVertexArray(birds);
    gl.bindBuffer(gl.ARRAY_BUFFER, places);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, flock.state);
    gl.uniform1i(sky.uniforms.uPlate, 0);
    gl.uniform2f(sky.uniforms.uHalf, view / 2, .5);
    gl.uniform4f(sky.uniforms.uCover, cover[0], cover[1], cover[2], cover[3]);
    gl.uniform3f(sky.uniforms.uWorld, eye.x, eye.y, zoom);
    // A bird is a few pixels long on any screen.
    gl.uniform1f(sky.uniforms.uSize, Math.min(4, Math.max(2.5, height * .0036)) / height / zoom);
    gl.uniform1f(sky.uniforms.uTime, time);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, flock.count);

    if (sparks.length) {
      for (let i = 0; i < sparks.length; i++) {
        const spark = sparks[i], o = i * 7;
        const fade = spark.u >= 0 ? 1 : Math.max(0, 1 - spark.age / spark.life);
        sparkData[o] = spark.x; sparkData[o + 1] = spark.y; sparkData[o + 2] = spark.size;
        sparkData[o + 3] = spark.r * fade; sparkData[o + 4] = spark.g * fade; sparkData[o + 5] = spark.b * fade;
        sparkData[o + 6] = fade;
      }
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(light.program);
      gl.bindVertexArray(sparkArray);
      gl.bindBuffer(gl.ARRAY_BUFFER, sparkBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, sparkData.subarray(0, sparks.length * 7));
      gl.uniform2f(light.uniforms.uHalf, view / 2, .5);
      gl.uniform1f(light.uniforms.uPixels, canvas.height);
      gl.drawArrays(gl.POINTS, 0, sparks.length);
    }
    gl.bindVertexArray(null);

    if (!drawn) {
      drawn = true;
      options.ready();
    }
  }

  function lost(event: Event) {
    event.preventDefault();
    cancelAnimationFrame(frame);
    running = false;
    options.lost();
  }
  canvas.addEventListener('webglcontextlost', lost);

  return {
    frame(w, h, positionX, positionY) {
      width = Math.max(1, w);
      height = Math.max(1, h);
      view = width / height;
      if (view > plate.aspect) {
        cover[0] = 1; cover[1] = plate.aspect / view;
        cover[2] = 0; cover[3] = (1 - cover[1]) * positionY;
      } else {
        cover[0] = view / plate.aspect; cover[1] = 1;
        cover[2] = (1 - cover[0]) * positionX; cover[3] = 0;
      }
      size();
      [eye.x, eye.y] = toView(plate.iris[0], plate.iris[1]);
      eye.r = plate.edge / cover[1];
      zoom = Math.min(1, Math.max(.62, view / 1.25));
      const floor = toView(0, plate.horizon)[1];
      flock.bounds = {
        minX: (-view / 2 - eye.x) / zoom - .05, maxX: (view / 2 - eye.x) / zoom + .05,
        minY: (floor - eye.y) / zoom + .03, maxY: (.5 - eye.y) / zoom + .07, minZ: -DEPTH, maxZ: DEPTH,
      };
      if (!settled) settle();
    },
    pointer(x, y) {
      const now = performance.now();
      pointerX = x; pointerY = y; pointerAt = now; inside = true;
      const [u, v] = toPlate(x, y);
      if (v < plate.horizon + .008) { wakeAt = 0; return; }
      // A fingertip drawn across the water leaves a trail of small rings.
      const far = Math.hypot((u - wakeX) * plate.aspect, (v - wakeY) * 3);
      if (!wakeAt) { wakeX = u; wakeY = v; wakeAt = now; return; }
      if (far > .05 || (far > .012 && now - wakeAt > 130)) {
        ring(u, v, Math.min(.021, .007 + far * .16), time);
        wakeX = u; wakeY = v; wakeAt = now;
      }
    },
    leave() { inside = false; wakeAt = 0; },
    drop(x, y) {
      const [u, v] = toPlate(x, y);
      flinch = Math.min(.2, flinch + .11);
      if (v > plate.horizon + .012) {
        // Rings too near the horizon are thinner than a pixel. Land a little closer.
        const near = Math.max(v, plate.horizon + .05);
        ring(u, near, .05, time);
        splash(u, near);
        return;
      }
      const land = plate.horizon + (1 - plate.horizon) * (.16 + .2 * random());
      const [sx, sy] = toView(u, v);
      const floor = toView(u, land)[1];
      if (sparks.length < MAX_SPARKS) {
        sparks.push({ x: sx, y: sy, vx: 0, vy: 0, size: .0105, age: 0, life: 9, r: 1, g: .97, b: .9, floor, u, v: land });
      }
    },
    play(on) {
      if (on === running) return;
      running = on;
      cancelAnimationFrame(frame);
      if (on) {
        previous = performance.now();
        frame = requestAnimationFrame(draw);
      }
    },
    destroy() {
      cancelAnimationFrame(frame);
      running = false;
      canvas.removeEventListener('webglcontextlost', lost);
      // Release what this stage made. The canvas may host another stage later.
      for (const made of [sea, sky, light]) gl.deleteProgram(made.program);
      for (const buffer of [chevron, places, sparkBuffer]) gl.deleteBuffer(buffer);
      for (const array of [blank, birds, sparkArray]) gl.deleteVertexArray(array);
      gl.deleteTexture(texture);
    },
  };
}
