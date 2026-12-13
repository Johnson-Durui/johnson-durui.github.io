import { useEffect, useRef } from 'react';
import { createFlock } from '../engine/flock';
import { aura } from './Optics';

interface Props {
  separation: number;
  alignment: number;
  cohesion: number;
  reduced: boolean;
  /** How far the flock shares one heading, from 0 to 1. Called a few times a second. */
  report: (order: number) => void;
}

const UNIT = 500;
const tau = Math.PI * 2;

/**
 * The flock from the film on a flat sheet, small enough to read. One bird is
 * marked, with lines to the neighbors it follows. The pointer is a hawk.
 */
export default function Murmuration(props: Props) {
  const surface = useRef<HTMLCanvasElement>(null);
  const scene = useRef(props);
  const refresh = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = surface.current!;
    const g = canvas.getContext('2d');
    if (!g) return;
    const flock = createFlock(canvas.clientWidth < 520 ? 260 : 440, { minX: -0.6, maxX: 0.6, minY: -0.47, maxY: 0.47, minZ: 0, maxZ: 0 }, {
      seed: 1987,
      flat: true,
      rules: { radius: 0.12, space: 0.045, minSpeed: 0.11, maxSpeed: 0.24, maxForce: 0.42 },
    });
    const history: [number, number][] = [];
    let raf = 0;
    let previous = 0;
    let told = 0;
    let lastTrail = 0;
    let visible = false;
    let hawk: [number, number] | null = null;

    function paint(now: number) {
      raf = 0;
      if (!visible || document.hidden) return;
      // Support native 120Hz / 144Hz / 240Hz displays without dropping every second frame.
      if (now - previous < 3.5) {
        raf = requestAnimationFrame(paint);
        return;
      }
      const { separation, alignment, cohesion, reduced, report } = scene.current;
      Object.assign(flock.rules, { separation, alignment, cohesion });
      flock.predator = hawk && { x: hawk[0], y: hawk[1], z: 0, radius: 0.25, strength: 3.6 };
      if (reduced) {
        for (let i = 0; i < 150; i++) flock.step(1 / 30);
      } else {
        flock.step(Math.min(0.05, Math.max(0, (now - previous) / 1000)));
        if (now - lastTrail >= 16) {
          lastTrail = now;
          history.push([flock.state[0] * UNIT, -flock.state[1] * UNIT]);
          if (history.length > 26) history.shift();
        }
      }
      previous = now;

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
      draw(g!);
      if (reduced || now - told > 240) {
        told = now;
        report(flock.polarization());
      }
      if (!reduced) raf = requestAnimationFrame(paint);
    }

    function dart(g: CanvasRenderingContext2D, i: number, size: number) {
      const o = i * 6;
      const x = flock.state[o] * UNIT;
      const y = -flock.state[o + 1] * UNIT;
      const speed = Math.hypot(flock.state[o + 3], flock.state[o + 4]) || 1;
      const ux = (flock.state[o + 3] / speed) * size;
      const uy = (-flock.state[o + 4] / speed) * size;
      g.moveTo(x + ux * 1.5, y + uy * 1.5);
      g.lineTo(x - ux + uy * 0.62, y - uy - ux * 0.62);
      g.lineTo(x - ux * 0.45, y - uy * 0.45);
      g.lineTo(x - ux - uy * 0.62, y - uy + ux * 0.62);
      g.closePath();
    }

    function draw(g: CanvasRenderingContext2D) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      aura(g, -96, -30, 250, ['#07477850', '#09336e33', '#08154512']);
      aura(g, 104, 34, 236, ['#891e2740', '#6c103221', '#4612340e']);

      if (hawk) {
        const hx = hawk[0] * UNIT;
        const hy = -hawk[1] * UNIT;
        aura(g, hx, hy, 0.25 * UNIT, ['#ff725242', '#ff5a5a18']);
        g.strokeStyle = 'rgba(255, 160, 120, 0.34)';
        g.lineWidth = 1;
        g.setLineDash([4, 6]);
        g.beginPath();
        g.arc(hx, hy, 0.22 * UNIT, 0, tau);
        g.stroke();
        g.setLineDash([]);
      }

      // Luminous wake ribbon behind the tracked bird
      if (history.length > 2) {
        for (let i = 1; i < history.length; i++) {
          const alpha = (i / history.length) * 0.45;
          g.strokeStyle = `rgba(255, 200, 154, ${alpha.toFixed(3)})`;
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(history[i - 1][0], history[i - 1][1]);
          g.lineTo(history[i][0], history[i][1]);
          g.stroke();
        }
      }

      // The marked bird, as far as it can see, and the 7 neighbors it follows.
      const x = flock.state[0] * UNIT;
      const y = -flock.state[1] * UNIT;
      const { neighbors } = flock.inspect(0);
      g.setLineDash([3, 5]);
      g.strokeStyle = '#ffd9b85c';
      g.lineWidth = 1;
      g.beginPath();
      g.arc(x, y, flock.rules.radius * UNIT, 0, tau);
      g.stroke();
      g.setLineDash([]);
      g.strokeStyle = '#ffc89ab8';
      g.beginPath();
      for (const j of neighbors) {
        g.moveTo(x, y);
        g.lineTo(flock.state[j * 6] * UNIT, -flock.state[j * 6 + 1] * UNIT);
      }
      g.stroke();

      g.fillStyle = '#d9ecffd9';
      g.beginPath();
      for (let i = 1; i < flock.count; i++) if (!neighbors.includes(i)) dart(g, i, 4.4);
      g.fill();
      g.fillStyle = '#ffd2a8';
      g.beginPath();
      for (const j of neighbors) dart(g, j, 4.8);
      g.fill();
      g.fillStyle = '#fff6ea';
      g.shadowColor = '#ff9a57';
      g.shadowBlur = 12;
      g.beginPath();
      dart(g, 0, 6.6);
      g.fill();
      g.restore();
    }

    function wake() {
      if (!raf && visible && !document.hidden) {
        previous = performance.now() - 16;
        raf = requestAnimationFrame(paint);
      }
    }
    refresh.current = wake;

    function hunt(event: PointerEvent) {
      const box = canvas.getBoundingClientRect();
      hawk = [((event.clientX - box.left) / box.width - 0.5) * 1.44, 0.5 - (event.clientY - box.top) / box.height];
      if (scene.current.reduced) wake();
    }
    function leave() { hawk = null; }

    const resize = new ResizeObserver(wake);
    resize.observe(canvas);
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    watch.observe(canvas);
    document.addEventListener('visibilitychange', wake);
    canvas.addEventListener('pointerdown', hunt);
    canvas.addEventListener('pointermove', hunt);
    canvas.addEventListener('pointerleave', leave);
    canvas.addEventListener('pointercancel', leave);
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      watch.disconnect();
      document.removeEventListener('visibilitychange', wake);
      canvas.removeEventListener('pointerdown', hunt);
      canvas.removeEventListener('pointermove', hunt);
      canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('pointercancel', leave);
    };
  }, []);

  useEffect(() => { scene.current = props; });
  useEffect(() => refresh.current(), [props.separation, props.alignment, props.cohesion, props.reduced]);

  return <canvas ref={surface} width="720" height="500" data-hand="hawk" aria-hidden="true" />;
}
