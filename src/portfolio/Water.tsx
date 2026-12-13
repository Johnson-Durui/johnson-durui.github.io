import { useEffect, useLayoutEffect, useRef } from 'react';
import type { MouseEvent, RefObject } from 'react';

interface Drop { x: number; y: number; start: number; size: number; from: number; fall: number }
const tau = Math.PI * 2;
const lifetime = 2.36;

function paint(ctx: CanvasRenderingContext2D, drop: Drop, seconds: number) {
  const { x, y, size } = drop;
  if (seconds < drop.fall) {
    const u = seconds / drop.fall;
    const center = drop.from + (y - drop.from) * u * u;
    const bead = ctx.createRadialGradient(x, center, 1, x, center, 8);
    bead.addColorStop(0, '#fff9df');
    bead.addColorStop(.28, '#9bdfffda');
    bead.addColorStop(1, '#78aff900');
    ctx.fillStyle = bead;
    ctx.fillRect(x - 8, center - 8, 16, 16);
    return;
  }
  seconds -= drop.fall;
  const fade = Math.max(0, 1 - seconds / lifetime);
  const r = size * (1 - Math.exp(-seconds * .91));
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'lighter';
  const beam = ctx.createLinearGradient(-r, 0, r, 0);
  beam.addColorStop(0, '#419be9');
  beam.addColorStop(.22, '#9ce8ff');
  beam.addColorStop(.51, '#fff3de');
  beam.addColorStop(.8, '#ffc684');
  beam.addColorStop(1, '#ff8e39');

  // Project concentric crests onto the plane of the sea.
  ctx.save();
  ctx.scale(1, .285);
  ctx.strokeStyle = beam;
  for (let i = 0; i < 6; i++) {
    const t = seconds - i * .078;
    if (t <= 0) break;
    const radius = size * (1 - Math.exp(-t * .91));
    ctx.beginPath();
    for (let n = 0; n <= 220; n++) {
      const a = n / 220 * tau;
      const d = radius + Math.sin(17 * a - seconds * 3) * Math.min(1, radius * .04);
      ctx.lineTo(d * Math.cos(a), d * Math.sin(a) + Math.sin(a * 4 + t * 5));
    }
    ctx.lineWidth = 2.1;
    ctx.globalAlpha = fade * fade / (1 + i * .46);
    ctx.stroke();
    if (i % 2 === 0) {
      ctx.lineWidth = 9;
      ctx.globalAlpha *= .25;
      ctx.stroke();
    }
  }
  ctx.restore();

  // Reflections break into small glints as the wave crosses the painted sea.
  ctx.fillStyle = beam;
  for (let i = 0; i < 345; i++) {
    const a = i * 2.399963;
    const d = r * (1 - .31 * (i * .75488 % 1));
    const light = Math.max(0, Math.cos(a * 22 + 5 * seconds));
    ctx.globalAlpha = fade * fade * light * Math.min(1, seconds * 6);
    ctx.fillRect(d * Math.cos(a), .285 * d * Math.sin(a), 1 + 2.4 * light, 1 + light);
  }

  // Individual droplets share the impact but follow different ballistic arcs.
  for (let i = 1; i <= 360; i++) {
    const angle = i * 2.399963;
    const speed = .18 + .53 * (i * .618034 % 1);
    const flight = .24 + .76 * (i * .414213 % 1);
    const t = seconds / flight;
    const d = size * speed * seconds;
    const height = size * .84 * flight * flight * t * (1 - t);
    if (height < 0) continue;
    const w = .9 + 1.7 * (i * .75488 % 1) ** 3;
    const u = Math.cos(angle) * d;
    const v = Math.sin(angle) * d * .285 - height;
    ctx.globalAlpha = (1 - t * t) * .93;
    ctx.fillRect(u, v, w, w);
    ctx.globalAlpha *= .13;
    ctx.fillRect(u - w, v - w, 3 * w, 3 * w);
  }
  ctx.restore();
}

/** On a tall screen the invitation sits just above the name, wherever the name lands. */
export function useHintPlacement(hint: RefObject<HTMLSpanElement | null>) {
  useLayoutEffect(() => {
    const label = hint.current!;
    const title = label.closest('.opening')!.querySelector<HTMLElement>('.hero-content')!;
    function fit() {
      label.style.setProperty('--above-title', Math.max(110, title.offsetTop - 36) + 'px');
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(title);
    observer.observe(label.parentElement!);
    return () => observer.disconnect();
  }, [hint]);
}

export function Water({ zh, reduced }: { zh: boolean; reduced: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const hint = useRef<HTMLSpanElement>(null);
  const drops = useRef<Drop[]>([]);
  const frame = useRef(0);
  const timer = useRef(0);
  useHintPlacement(hint);

  useEffect(() => {
    const surface = canvas.current!;
    function stop() {
      cancelAnimationFrame(frame.current);
      clearTimeout(timer.current);
      drops.current = [];
      surface.width = 1;
      surface.height = 1;
      surface.parentElement?.removeAttribute('data-active');
    }
    window.addEventListener('resize', stop);
    return () => {
      window.removeEventListener('resize', stop);
      stop();
    };
  }, [reduced]);

  function ripple(event: MouseEvent<HTMLButtonElement>) {
    const button = event.currentTarget;
    const surface = canvas.current!;
    const context = surface.getContext('2d');
    if (!context) return;
    const ctx = context;
    const { x, y, width, height } = button.getBoundingClientRect();
    const anchor = hint.current!.getBoundingClientRect();
    const px = Math.min(window.devicePixelRatio || 1, 3, 3840 / Math.max(width, height));
    if (surface.width !== Math.round(width * px) || surface.height !== Math.round(height * px)) {
      surface.width = Math.round(width * px);
      surface.height = Math.round(height * px);
      ctx.setTransform(px, 0, 0, px, 0, 0);
    }
    const start = performance.now();
    const from = (event.detail ? event.clientY : anchor.top + anchor.height / 2) - y;
    const portrait = width < height;
    const heightOfImage = Math.max(height, width * (portrait ? 16 / 9 : 9 / 16));
    const position = width / height >= 2 ? .44 : .5;
    const horizon = position * height + ((portrait ? .545 : .667) - position) * heightOfImage;
    const surfaceY = Math.min(.9 * height, Math.max(horizon + 24, from));
    const fall = reduced ? 0 : Math.min(.46, Math.sqrt(Math.max(0, surfaceY - from)) * .021);
    const drop = {
      x: (event.detail ? event.clientX : anchor.left + anchor.width / 2) - x,
      y: surfaceY, from, fall,
      start, size: Math.min(340, width * .53, height * .44),
    };
    button.dataset.active = 'true';
    clearTimeout(timer.current);
    cancelAnimationFrame(frame.current);
    drops.current = [...drops.current.slice(-3), drop];
    function draw(now: number) {
      ctx.clearRect(0, 0, width + 1, height + 1);
      drops.current = drops.current.filter(d => now - d.start < (lifetime + d.fall) * 1000);
      for (const d of drops.current) paint(ctx, d, Math.max(.001, (now - d.start) / 1000));
      if (drops.current.length) frame.current = requestAnimationFrame(draw);
      else button.removeAttribute('data-active');
    }
    if (reduced) {
      ctx.clearRect(0, 0, width + 1, height + 1);
      paint(ctx, drop, .42);
      timer.current = window.setTimeout(() => {
        ctx.clearRect(0, 0, width + 1, height + 1);
        button.removeAttribute('data-active');
      }, 950);
    } else draw(start);
  }

  return (
    <button type="button" className="water" onClick={ripple} aria-label={zh ? '在海面落下一滴水' : 'Make a ripple on the sea'}>
      <canvas ref={canvas} width={1} height={1} aria-hidden="true" />
      <span ref={hint}>
        <svg width="26" height="18" viewBox="0 0 29 20" fill="none" aria-hidden="true">
          <ellipse cx="14.5" cy="14" rx="13" ry="4" stroke="currentColor" opacity=".66" />
          <ellipse cx="14.5" cy="13" rx="7" ry="2.2" stroke="currentColor" />
          <circle cx="14.5" cy="5" r="1.8" fill="currentColor" />
        </svg>
        {zh ? '点击海面，落一滴水' : 'Click the sea for a ripple'}
      </span>
    </button>
  );
}
