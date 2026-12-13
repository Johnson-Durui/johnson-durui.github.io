/** Ripples that can cross the sea at once. Older rings make way for new ones. */
export const DROPS = 24;

export const plateVertex = `#version 300 es
const vec2 corners[3] = vec2[3](vec2(-1., -1.), vec2(3., -1.), vec2(-1., 3.));
void main() { gl_Position = vec4(corners[gl_VertexID], 0., 1.); }`;

/**
 * The closing plate of the film, kept alive. Above the horizon the pupil
 * answers the visitor. Below it, each ring is a wave on a plane seen in
 * perspective, which bends the painted reflection and catches the sky.
 */
export const plateFragment = `#version 300 es
precision highp float;
uniform sampler2D uPlate;
uniform vec2 uView;      // drawing buffer, pixels
uniform vec4 uCover;     // plate uv = screen uv * xy + zw
uniform float uAspect;   // plate width / height
uniform float uTime;
uniform vec2 uIris;      // plate uv
uniform vec2 uRadii;     // pupil and iris edge, in plate heights
uniform float uHorizon;  // plate v
uniform float uPupil;    // 1 at rest
uniform vec2 uGaze;      // plate heights
uniform float uFocal;
uniform float uCalm;     // 0 still water, 1 gentle swell
uniform vec4 uDrops[${DROPS}]; // plane x, plane z, birth, strength
out vec4 outColor;

const float SPEED = .78;
const float WAVE = 12.5;
const float LIFE = 5.2;

vec3 plate(vec2 p) { return texture(uPlate, vec2(p.x / uAspect, p.y)).rgb; }

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}

// The light a ring carries: cool toward the blue of the sky, warm toward the gold.
vec3 beam(float side) {
  float t = clamp(side * .5 + .5, 0., 1.);
  vec3 cool = mix(vec3(.26, .61, .91), vec3(.61, .91, 1.), smoothstep(0., .24, t));
  vec3 warm = mix(vec3(1., .78, .52), vec3(1., .56, .22), smoothstep(.78, 1., t));
  return mix(mix(cool, vec3(1., .95, .87), smoothstep(.22, .5, t)), warm, smoothstep(.5, .8, t));
}

// xy is the slope of the surface on the plane, z its height. glow is the light on its crests.
vec3 rings(vec2 at, out vec3 glow) {
  vec3 sum = vec3(0.);
  glow = vec3(0.);
  for (int i = 0; i < ${DROPS}; i++) {
    vec4 drop = uDrops[i];
    float age = uTime - drop.z;
    if (drop.w <= 0. || age <= 0. || age > LIFE) continue;
    vec2 to = at - drop.xy;
    float reach = length(to);
    float front = SPEED * age + .05;
    float x = reach - front;
    if (x > .22) continue;
    float lead = 1. - smoothstep(0., .22, x);
    float tail = exp(min(x, 0.) * .85);
    float size = drop.w * exp(-age * .46) / (.6 + front * .5);
    float crest = lead * tail * size;
    float wave = x * WAVE;
    sum.xy += to / max(reach, 1e-4) * (-crest * WAVE * sin(wave));
    sum.z += crest * cos(wave);
    // A drop lights its crests. The wake of a fingertip barely does.
    float power = drop.w * 20.;
    float ridge = pow(max(cos(wave), 0.), 3.);
    glow += beam(to.x / (front + .18)) * (ridge * lead * tail * power * power * exp(-age * .52));
  }
  return sum;
}

void main() {
  vec2 screen = gl_FragCoord.xy / uView;
  screen.y = 1. - screen.y;
  vec2 uv = screen * uCover.xy + uCover.zw;
  vec2 p = vec2(uv.x * uAspect, uv.y);
  vec3 color;

  if (uv.y < uHorizon) {
    vec2 center = vec2(uIris.x * uAspect, uIris.y);
    vec2 from = p - center;
    float r = length(from);
    vec2 q = p;
    if (r < uRadii.y) {
      // The iris stretches between a moving pupil and a fixed outer edge.
      float pupil = uRadii.x * uPupil;
      float source = r < pupil ? r / uPupil
        : uRadii.x + (r - pupil) * (uRadii.y - uRadii.x) / (uRadii.y - pupil);
      q = center + from / max(r, 1e-5) * source;
      q -= uGaze * (1. - smoothstep(uRadii.x * .5, uRadii.y, r));
    }
    color = plate(q);
  } else {
    float below = uv.y - uHorizon;
    float depth = clamp(below / (1. - uHorizon), 0., 1.);
    float d = max(below, .004);
    vec2 plane = vec2((p.x - .5 * uAspect) / d, uFocal / d);
    // Far rings narrow to less than a pixel. Let them fade before they shimmer.
    float band = d * d / uFocal * (6.2832 / WAVE) * uView.y / uCover.y;
    float near = smoothstep(0., .04, below) * smoothstep(1.2, 4.5, band);
    vec3 glow;
    vec3 ring = rings(plane, glow) * near;

    float t = uTime;
    vec2 swell = vec2(
      sin(plane.x * 1.3 + plane.y * 1.9 + t * .8) + .6 * sin(plane.x * -2.3 + plane.y * 3.1 - t * 1.1),
      sin(plane.y * 6.5 - t * 1.7 + plane.x * .7) + .5 * sin(plane.y * 11. + t * 2.3 - plane.x * 1.9));
    vec2 shift = swell * .0011 * uCalm * (.2 + depth) * near;
    shift += vec2(ring.x, ring.y * .55) * .011 * (.25 + depth * 1.6);
    vec2 q = p + shift;

    // Two copies of the painted water drift toward the viewer and trade places.
    float phase = t * .085 * uCalm + noise(plane * .8) * .45;
    float a = fract(phase), b = fract(phase + .5);
    float drift = .017 * depth * (.4 + depth) * uCalm;
    float low = uHorizon + .0015;
    vec3 first = plate(vec2(q.x, max(q.y - drift * (a - .5), low)));
    vec3 second = plate(vec2(q.x, max(q.y - drift * (b - .5), low)));
    color = mix(first, second, abs(a * 2. - 1.));

    // A slope that faces the viewer, or the light of the iris, mirrors the sky
    // from higher up. The far side falls into shade.
    float toward = -ring.x * sign(uIris.x * uAspect - p.x);
    float tilt = ring.y + .45 * toward;
    float lift = clamp(tilt, 0., 1.);
    vec3 sky = plate(vec2(p.x + shift.x * 2.5, max(uHorizon - below * .86 - .012 - lift * .6, .002)));
    color = mix(color, sky * 1.25 + vec3(.05, .07, .1), clamp(lift * 2.2, 0., .9));
    color *= 1. - clamp(-tilt * 1.3, 0., .66);
    color += vec3(.82, .9, 1.) * smoothstep(.04, .55, tilt) * .16;
    // The crests break into glints as they cross the painted sea.
    float glint = .5 + noise(vec2(plane.x * 9., plane.y * 9. - t * 1.3));
    color += glow * near * glint * 1.7;
  }
  outColor = vec4(color, 1.);
}`;

export const birdVertex = `#version 300 es
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec3 aPlace;
layout(location = 2) in vec3 aVelocity;
uniform sampler2D uPlate;
uniform vec2 uHalf;    // half the view, in view heights
uniform vec3 uWorld;   // the flock's origin on screen, and its scale
uniform vec4 uCover;   // plate uv = screen uv * xy + zw
uniform float uSize;
uniform float uTime;
out vec4 vColor;

void main() {
  float id = float(gl_InstanceID);
  float seed = fract(sin(id * 12.9898) * 43758.5453);
  vec2 heading = normalize(aVelocity.xy + vec2(1e-5, 0.));
  float beat = abs(sin(uTime * (15. + 7. * seed) + seed * 40.));
  float close = 1. + aPlace.z * 3.2;
  vec2 wing = vec2(aCorner.x, aCorner.y * (.3 + .7 * beat));
  vec2 offset = (heading * wing.x + vec2(-heading.y, heading.x) * wing.y) * uSize * close;
  vec2 at = uWorld.xy + (aPlace.xy + offset) * uWorld.z;
  gl_Position = vec4(at / uHalf, 0., 1.);

  // Birds are pale against the night and dark where they cross the light.
  vec2 screen = (uWorld.xy + aPlace.xy * uWorld.z) / uHalf * vec2(.5, -.5) + .5;
  vec3 back = textureLod(uPlate, screen * uCover.xy + uCover.zw, 3.5).rgb;
  float light = smoothstep(.2, .47, dot(back, vec3(.2126, .7152, .0722)));
  vec3 pale = mix(vec3(.8, .88, 1.), back * 1.4 + .32, .4);
  float alpha = mix(.74, .9, light) * clamp(.55 + close * .45, .5, 1.);
  vColor = vec4(mix(pale, vec3(.012, .018, .045), light), 1.) * alpha;
}`;

export const birdFragment = `#version 300 es
precision mediump float;
in vec4 vColor;
out vec4 outColor;
void main() { outColor = vColor; }`;

export const sparkVertex = `#version 300 es
layout(location = 0) in vec3 aSpark;   // x, y in flock units, size in view heights
layout(location = 1) in vec4 aColor;
uniform vec2 uHalf;
uniform float uPixels;                 // drawing buffer height
out vec4 vColor;
void main() {
  gl_Position = vec4(aSpark.xy / uHalf, 0., 1.);
  gl_PointSize = max(1.5, aSpark.z * uPixels);
  vColor = aColor;
}`;

export const sparkFragment = `#version 300 es
precision mediump float;
in vec4 vColor;
out vec4 outColor;
void main() {
  float glow = 1. - smoothstep(0., 1., length(gl_PointCoord * 2. - 1.));
  outColor = vColor * glow * glow;
}`;
