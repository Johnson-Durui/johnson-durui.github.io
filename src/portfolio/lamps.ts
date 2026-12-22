// The table was rendered once, with every lamp in a layer of its own. Light adds up,
// so weighting the layers here gives the same picture as switching the real lamps.

export interface Lamps {
  /** Brightness to move to: the night first, then one lamp per object. */
  aim(levels: readonly number[]): void;
  play(on: boolean): void;
  destroy(): void;
}

const COUNT = 7;
/** Seconds after which a lamp has covered most of the way to its new brightness. */
const WARM_UP = .16;

const vertex = `#version 300 es
in vec2 corner; out vec2 at;
void main() { at = vec2(corner.x + 1., 1. - corner.y) * .5; gl_Position = vec4(corner, 0., 1.); }`;

const fragment = `#version 300 es
precision highp float;
in vec2 at; out vec4 color;
uniform sampler2D layers[${COUNT}];
uniform float levels[${COUNT}];
// Where a layer is nearly black, its few steps of brightness would show as rings. A smaller copy of the layer has none.
vec3 light(sampler2D layer) {
  vec3 fine = texture(layer, at).rgb, even = textureLod(layer, at, 4.).rgb;
  float peak = max(max(fine.r, even.r), max(max(fine.g, even.g), max(fine.b, even.b)));
  return pow(mix(even, fine, smoothstep(.10, .30, peak)), vec3(2.2));
}
// Khronos PBR Neutral, the tone curve the picture was rendered with.
vec3 neutral(vec3 c) {
  float low = min(c.r, min(c.g, c.b)), offset = low < .08 ? low - 6.25 * low * low : .04;
  c -= offset;
  float peak = max(c.r, max(c.g, c.b));
  if (peak < .76) return c;
  float next = 1. - .0576 / (peak - .52);
  return mix(c * next / peak, vec3(next), 1. - 1. / (.15 * (peak - next) + 1.));
}
float noise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main() {
  vec3 sum = ${Array.from({ length: COUNT }, (_, i) => `light(layers[${i}]) * levels[${i}]`).join(' + ')};
  vec3 c = clamp(neutral(sum), 0., 1.);
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
  color = vec4(c + (noise(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

export function createLamps(
  canvas: HTMLCanvasElement,
  pictures: readonly TexImageSource[],
  scales: readonly number[],
  start: readonly number[],
  lost: () => void,
): Lamps | null {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  const textures = pictures.map((picture, i) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  });
  gl.uniform1iv(gl.getUniformLocation(program, 'layers'), pictures.map((_, i) => i));
  const uniform = gl.getUniformLocation(program, 'levels');

  const now = [...start];
  let target = [...start];
  let request = 0;
  let before = 0;
  let on = true;

  function draw() {
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.uniform1fv(uniform, now.map((level, i) => level * scales[i]));
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }

  function tick(time: number) {
    const passed = Math.min(.05, (time - before) / 1000);
    before = time;
    let moving = false;
    target.forEach((level, i) => {
      const rest = level - now[i];
      if (Math.abs(rest) < .002) { now[i] = level; return; }
      now[i] += rest * (1 - Math.exp(-passed / WARM_UP));
      moving = true;
    });
    draw();
    request = moving && on ? requestAnimationFrame(tick) : 0;
  }

  function wake() {
    if (request || !on) return;
    before = performance.now();
    request = requestAnimationFrame(tick);
  }

  const resize = new ResizeObserver(([entry]) => {
    const ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(entry.contentRect.width * ratio));
    canvas.height = Math.max(1, Math.round(entry.contentRect.height * ratio));
    draw();
  });
  resize.observe(canvas);
  canvas.addEventListener('webglcontextlost', lost);

  return {
    aim(levels) { target = [...levels]; wake(); },
    play(next) { on = next; if (on) wake(); },
    destroy() {
      cancelAnimationFrame(request);
      resize.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      textures.forEach(texture => gl.deleteTexture(texture));
      gl.deleteProgram(program);
    },
  };
}
