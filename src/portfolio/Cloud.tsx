import { useEffect, useRef } from 'react';
import { seeded } from '../engine/flock';
import { sampleOrbital, type Cloud as Samples } from '../engine/orbitals';
import { aura } from './Optics';

interface Props { n: number; l: number; m: number; reduced: boolean }

const REACH = 196;
const cool = '#8fdcff';
const warm = '#ffb27c';

/**
 * An electron cloud drawn the way an experiment would find it: every dot is one
 * position sampled from |ψ|². Blue and orange mark the sign of the wave function.
 */
export default function Cloud(props: Props) {
  const surface = useRef<HTMLCanvasElement>(null);
  const scene = useRef(props);
  const refresh = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = surface.current!;
    const g = canvas.getContext('2d');
    if (!g) return;
    let raf = 0;
    let previous = 0;
    let visible = false;
    let yaw = 0.62;
    let pitch = 0.36;
    let velYaw = 0;
    let velPitch = 0;
    let restUntil = 0;
    let samples: Samples | null = null;
    let drawn = '';
    let held = false;
    let lastX = 0;
    let lastY = 0;
    let lastDragAt = 0;

    function paint(now: number) {
      raf = 0;
      if (!visible || document.hidden) return;
      // Support native 120Hz / 144Hz / 240Hz monitors with exact delta-time physics.
      if (now - previous < 3.5) {
        raf = requestAnimationFrame(paint);
        return;
      }
      const { n, l, m, reduced } = scene.current;
      const elapsed = Math.min(50, Math.max(0, now - previous)) / 1000;
      previous = now;
      if (!held && !reduced) {
        if (Math.abs(velYaw) > 0.02 || Math.abs(velPitch) > 0.02) {
          yaw += velYaw * elapsed;
          pitch = Math.min(1.35, Math.max(-1.35, pitch + velPitch * elapsed));
          const damp = Math.exp(-elapsed * 5.2);
          velYaw *= damp;
          velPitch *= damp;
        } else if (now > restUntil) {
          yaw += elapsed * 0.22;
        }
      }

      const name = n + ',' + l + ',' + m;
      if (name !== drawn) {
        drawn = name;
        samples = sampleOrbital(n, l, m, canvas.clientWidth < 520 ? 9000 : 16000, seeded(n * 100 + l * 10 + m + 7));
      }
      const ratio = Math.min(3, Math.max(1, (canvas.clientWidth * (window.devicePixelRatio || 1)) / 720));
      const w = Math.round(720 * ratio);
      const h = Math.round(500 * ratio);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      g!.setTransform(1, 0, 0, 1, 0, 0);
      g!.clearRect(0, 0, w, h);
      g!.setTransform(ratio, 0, 0, ratio, w / 2, h / 2);
      draw(g!, samples!, yaw, pitch);
      if (!reduced || held) raf = requestAnimationFrame(paint);
    }

    function wake() {
      if (!raf && visible && !document.hidden) {
        previous = performance.now() - 16;
        raf = requestAnimationFrame(paint);
      }
    }
    refresh.current = wake;

    function press(event: PointerEvent) {
      held = true;
      velYaw = 0;
      velPitch = 0;
      lastX = event.clientX;
      lastY = event.clientY;
      lastDragAt = performance.now();
      canvas.setPointerCapture(event.pointerId);
      wake();
    }
    function drag(event: PointerEvent) {
      if (!held) return;
      const now = performance.now();
      const dragDt = Math.max(0.008, (now - lastDragAt) / 1000);
      const dyaw = (event.clientX - lastX) * 0.0085;
      const dpitch = (event.clientY - lastY) * 0.0065;
      yaw += dyaw;
      pitch = Math.min(1.35, Math.max(-1.35, pitch + dpitch));
      velYaw = Math.max(-8, Math.min(8, (dyaw / dragDt) * 0.55));
      velPitch = Math.max(-6, Math.min(6, (dpitch / dragDt) * 0.55));
      lastX = event.clientX;
      lastY = event.clientY;
      lastDragAt = now;
    }
    function release() {
      held = false;
      restUntil = performance.now() + 2200;
    }

    const resize = new ResizeObserver(wake);
    resize.observe(canvas);
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    watch.observe(canvas);
    document.addEventListener('visibilitychange', wake);
    canvas.addEventListener('pointerdown', press);
    canvas.addEventListener('pointermove', drag);
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      watch.disconnect();
      document.removeEventListener('visibilitychange', wake);
      canvas.removeEventListener('pointerdown', press);
      canvas.removeEventListener('pointermove', drag);
      canvas.removeEventListener('pointerup', release);
      canvas.removeEventListener('pointercancel', release);
    };
  }, []);

  useEffect(() => { scene.current = props; });
  useEffect(() => refresh.current(), [props.n, props.l, props.m, props.reduced]);

  return <canvas ref={surface} width="720" height="500" data-hand="turn" aria-hidden="true" />;
}

function draw(g: CanvasRenderingContext2D, samples: Samples, yaw: number, pitch: number) {
  const { points, radius } = samples;
  const scale = REACH / radius;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const place = (x: number, y: number, z: number): [number, number, number] => {
    const across = x * cy - y * sy;
    const away = x * sy + y * cy;
    return [across * scale, -(z * cp - away * sp) * scale, (-away * cp - z * sp) / radius];
  };

  g.save();
  g.globalCompositeOperation = 'lighter';
  aura(g, -96, -30, 250, ['#07477850', '#09336e33', '#08154512']);
  aura(g, 104, 34, 236, ['#891e274d', '#6c103226', '#46123410']);

  g.font = '500 15px Manrope, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 1;
  for (const [label, x, y, z] of [['x', 1, 0, 0], ['y', 0, 1, 0], ['z', 0, 0, 1]] as const) {
    const reach = radius * 1.13;
    const [ax, ay] = place(x * reach, y * reach, z * reach);
    g.strokeStyle = '#c7d5f54d';
    g.beginPath();
    g.moveTo(-ax, -ay);
    g.lineTo(ax, ay);
    g.stroke();
    g.fillStyle = '#e2edffcc';
    g.fillText(label, ax * 1.08, ay * 1.08);
  }

  const count = points.length / 4;
  for (const sign of [1, -1]) {
    g.fillStyle = sign > 0 ? cool : warm;
    for (let i = 0; i < count; i++) {
      const o = i * 4;
      if (points[o + 3] !== sign) continue;
      const [x, y, depth] = place(points[o], points[o + 1], points[o + 2]);
      const near = Math.min(1, Math.max(0, depth * 0.5 + 0.5));
      const size = 1.05 + near * 1.15;
      g.globalAlpha = 0.2 + near * 0.52;
      g.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }
  g.globalAlpha = 1;
  aura(g, 0, 0, 8, ['#ffffffd9', '#fff1d266']);
  g.restore();
}
