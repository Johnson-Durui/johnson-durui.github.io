import { useEffect, useRef } from 'react';
import { relativeIntensity } from '../engine/quantumMath';

const { PI, sin, cos } = Math;
const tau = PI * 2;
const R = 173;
type Context = CanvasRenderingContext2D;
type Ink = CanvasGradient | string;
type Coordinates = [number, number];
type Scene = { light: boolean; phase: number; theta: number; phi: number; reduced: boolean };

function ring(g: Context, r: number, ink: Ink, size = 1) {
  g.beginPath();
  g.arc(0, 0, r, 0, tau);
  g.lineWidth = size;
  g.strokeStyle = ink;
  g.stroke();
}

export function aura(g: Context, x: number, y: number, r: number, colors: string[]) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  colors.forEach((ink, i) => grad.addColorStop(i / colors.length, ink));
  grad.addColorStop(1, '#0000');
  g.fillStyle = grad;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

function spectrum(g: Context) {
  const ink = g.createLinearGradient(-174, -62, 174, 62);
  ['#46ebff', '#559aff', '#cfbaff', '#ff8c99', '#ffc679'].forEach((color, i) => ink.addColorStop(i / 4, color));
  return ink;
}

function dust(g: Context) {
  let seed = 7305;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  g.save();
  g.globalCompositeOperation = 'lighter';
  aura(g, -104, -39, 232, ['#07477868', '#09336e47', '#08154516']);
  aura(g, 109, 38, 222, ['#891e2766', '#6c103233', '#46123413']);
  for (let i = 0; i < 2300; i++) {
    const u = (rand() - .5) * 725, v = (rand() - .5) * 506, b = rand() ** 3;
    if (u * u + v * v < 98 * 98) continue;
    g.fillStyle = u > 0 ? '#ffdbb9' : '#adf2ff';
    g.globalAlpha = b * .53;
    const r = .4 + rand() ** 8 * 1.25;
    g.fillRect(u, v, r, r);
    if (b > .62 && r > 1.3) aura(g, u, v, 3.9, ['#fff9', u > 0 ? '#ff862563' : '#429ffd59']);
  }
  g.restore();
}

// Equal-amplitude beams with a quadratic path difference away from the central detector.
function interferometer(g: Context, phase: number) {
  const intensity = relativeIntensity(phase);
  const ink = spectrum(g);
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let n = 0; n < 336; n++) {
    const r = 1 + n * .525;
    const q = r / R;
    const l = relativeIntensity(phase + q * q * 7.1 * tau);
    g.globalAlpha = (.03 + .145 * l + .37 * l ** 9) * (1 - .54 * q);
    ring(g, r, ink, .82);
    if (n % 4 === 0) {
      g.globalAlpha = .046 * l;
      ring(g, r + 3, ink, 10);
    }
  }
  g.globalAlpha = intensity;
  aura(g, 0, 0, 112, ['#ffd7dbca', '#d393ed70', '#a674f238', '#7070fa11']);
  aura(g, 0, 0, 37, ['#ffffffe6', '#fff6c6b5', '#ffbc6439']);
  g.globalAlpha = 1;
  ring(g, R, ink, .86);
  ring(g, R + 2.2, '#dbeaff4d', .6);
  g.restore();
  g.save();
  g.strokeStyle = '#c2d8ff70';
  for (let i = 0; i < 180; i++) {
    g.rotate(tau / 180);
    g.lineWidth = i % 5 === 0 ? 1.1 : .6;
    g.beginPath();
    g.moveTo(0, 183);
    g.lineTo(0, i % 5 === 0 ? 189.5 : 185.75);
    g.stroke();
  }
  g.rotate(phase);
  g.fillStyle = '#ffd4b2';
  g.beginPath();
  g.arc(0, -187, 3.45, 0, tau);
  g.fill();
  g.restore();
}

// The colored filaments trace the two incident waves. Their hue distinguishes the inputs.
function ribbons(g: Context, phase: number, seconds: number) {
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.rotate(-.23);
  for (let i = 0; i < 2; i++) {
    const shift = i === 1 ? phase : 0;
    const hue = i === 0 ? '#5cd8ff' : '#ffab71';
    const ink = g.createLinearGradient(-385, 0, 385, 0);
    for (const k of [0, .22, .37, .5, .63, .78, 1]) {
      const distance = Math.abs(k - .5);
      ink.addColorStop(k, distance < .01 || k === 0 || k === 1 ? hue + '00' : distance < .2 ? hue + '65' : hue);
    }
    g.strokeStyle = ink;
    for (let j = 0; j < 36; j++) {
      const spread = (j - 18) / 18;
      const bias = .67 * sin(seconds * .57 + i + spread * .85);
      g.beginPath();
      for (let u = -380; u < 381; u += 3) {
        const a = Math.min(1, Math.abs(u) / 104);
        const bend = u * .024 - seconds * .64 + shift;
        const peak = 65 * sin(bend + spread * .8) + 24 * sin(u * .014 + bias + .7 * spread);
        const y = (peak + spread * 22 * cos(u * .028 + seconds * .23)) * a;
        g.lineTo(u, y);
      }
      g.globalAlpha = j === 18 ? .93 : .21 - .105 * Math.abs(spread);
      g.lineWidth = j === 18 ? 1.45 : .6;
      g.stroke();
    }
  }
  g.restore();
}

function bloch(g: Context, theta: number, phi: number) {
  // Orthographic view with the computational basis on the vertical z-axis.
  const tilt = .28;
  function project(polar: number, azimuth: number, r = R): Coordinates {
    const a = azimuth - .91;
    return [r * sin(polar) * cos(a), -r * (cos(polar) * cos(tilt) + sin(polar) * sin(a) * sin(tilt))];
  }
  const ink = spectrum(g);
  const [x, y] = project(theta, phi);
  g.save();
  g.globalCompositeOperation = 'lighter';
  aura(g, 0, 0, R * 1.3, ['#103b7170', '#263d7f44', '#8050b62b']);
  const curve = (sample: (u: number) => Coordinates, color: Ink, weight: number) => {
    g.beginPath();
    for (let i = 0; i <= 128; i++) g.lineTo(...sample(i / 128));
    g.lineWidth = weight;
    g.strokeStyle = color;
    g.stroke();
  };
  for (let i = 1; i <= 14; i++) {
    const a = i / 15 * PI;
    curve(u => project(a, u * tau), '#b8dcff31', .68);
  }
  for (let i = 0; i < 24; i++) curve(u => project(u * PI, i * tau / 24), '#b6e0ff31', .65);
  curve(u => project(PI / 2, u * tau), ink, 1.15);
  ring(g, R, ink, 1.4);
  ring(g, R + 4, '#c9daff3d', .76);
  const axis = (direction: Coordinates, plus: string, minus: string) => {
    const [ax, ay] = direction;
    g.strokeStyle = '#c7d5f583';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(-ax, -ay);
    g.lineTo(ax, ay);
    g.stroke();
    g.font = '500 16px Manrope, sans-serif';
    g.fillStyle = '#e2edff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(plus, ax * 1.09, ay * 1.09);
    g.fillText(minus, -ax * 1.09, -ay * 1.09);
  };
  axis(project(PI / 2, 0, 209), 'x', '');
  axis(project(PI / 2, PI / 2, 209), 'y', '');
  axis([0, -197], '|0⟩', '|1⟩');
  g.setLineDash([3, 5]);
  curve(u => project(theta, u * tau), '#ffd1b2be', 1.2);
  g.setLineDash([]);
  g.strokeStyle = '#ffdaab';
  g.shadowBlur = 9;
  g.shadowColor = '#ff8f4e';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(x, y);
  g.stroke();
  g.fillStyle = '#fff9ef';
  g.beginPath(); g.arc(0, 0, 3, 0, tau); g.fill();
  g.beginPath(); g.arc(x, y, 5.5, 0, tau); g.fill();
  g.shadowBlur = 0;
  aura(g, x, y, 45, ['#fff5dc', '#ffab63a1', '#ff88883e', '#f055751f']);
  g.restore();
}

export default function Optics(scene: Scene) {
  const surface = useRef<HTMLCanvasElement>(null);
  const active = useRef(scene);
  const render = useRef<() => void>(() => {});
  useEffect(() => {
    const canvas = surface.current!;
    const g = canvas.getContext('2d');
    const still = document.createElement('canvas');
    const layer = still.getContext('2d');
    if (!g || !layer) return;
    let raf = 0, time = 0, previous = 0, until = 0;
    let visible = false, dirty = true;

    const paint = (now: number) => {
      if (!visible || document.hidden) return;
      const { light, phase, theta, phi, reduced } = active.current;
      const running = light && !reduced && now < until;
      if (running) raf = requestAnimationFrame(paint);
      if (running && !dirty && now - previous < 1000 / 30) return;
      time += reduced ? 0 : Math.min(64, now - previous) / 1000;
      previous = now;
      if (dirty) {
        const ratio = Math.min(2, Math.max(1, canvas.clientWidth * devicePixelRatio / 720));
        const w = Math.round(720 * ratio), h = Math.round(500 * ratio);
        if (still.width !== w || still.height !== h) {
          canvas.width = still.width = w;
          canvas.height = still.height = h;
        }
        layer.setTransform(1, 0, 0, 1, 0, 0);
        layer.clearRect(0, 0, w, h);
        layer.setTransform(ratio, 0, 0, ratio, w / 2, h / 2);
        dust(layer);
        if (light) interferometer(layer, phase);
        else bloch(layer, theta, phi);
        dirty = false;
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.drawImage(still, 0, 0);
      g.setTransform(canvas.width / 720, 0, 0, canvas.height / 500, canvas.width / 2, canvas.height / 2);
      if (light) ribbons(g, phase, time);
    };

    function refresh() {
      dirty = true;
      until = performance.now() + 4200;
      cancelAnimationFrame(raf);
      if (visible && !document.hidden) raf = requestAnimationFrame(paint);
    }
    render.current = refresh;
    const resize = new ResizeObserver(refresh);
    resize.observe(canvas);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      refresh();
    });
    observer.observe(canvas);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', refresh);
      resize.disconnect();
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    active.current = scene;
    render.current();
  }, [scene]);

  return <canvas ref={surface} width="720" height="500" aria-hidden="true" />;
}
