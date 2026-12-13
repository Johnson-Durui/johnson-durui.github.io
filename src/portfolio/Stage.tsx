import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { filmAssets } from './content';
import { createStage, plates, type Stage as Live } from './stage/stage';
import { useHintPlacement } from './Water';

interface Props {
  zh: boolean;
  /** The browser cannot draw the live sea. The parent falls back to the painted one. */
  unavailable: () => void;
}

// The film's flock has 2,048 birds. A phone flies half of them, so they still have room.
const flockFor = (width: number) => (width < 640 ? 1024 : 2048);

/**
 * The film ends on a still. This keeps it running: the sea moves, the pupil
 * follows the pointer, and the flock from the film flies in real time.
 */
export default function Stage({ zh, unavailable }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const hint = useRef<HTMLSpanElement>(null);
  const live = useRef<Live | null>(null);
  const quiet = useRef(0);
  const welcomed = useRef(false);
  const [tall, setTall] = useState(() => matchMedia('(aspect-ratio < 1/1)').matches);
  const [ready, setReady] = useState(false);
  const [birds, setBirds] = useState(2048);
  const [touched, setTouched] = useState(false);
  useHintPlacement(hint);

  useEffect(() => {
    const portrait = matchMedia('(aspect-ratio < 1/1)');
    const turn = () => setTall(portrait.matches);
    portrait.addEventListener('change', turn);
    return () => portrait.removeEventListener('change', turn);
  }, []);

  useEffect(() => {
    const surface = canvas.current!;
    const section = surface.closest<HTMLElement>('.opening')!;
    const backplate = section.querySelector<HTMLImageElement>('.backplate img');
    const plate = tall ? plates.tall : plates.wide;
    const picture = new Image();
    let disposed = false;
    let stage: Live | null = null;
    let visible = false;
    let welcomeTimer = 0;
    setReady(false);

    function run() {
      stage?.play(visible && !document.hidden);
    }
    function frame() {
      if (!stage) return;
      // Follow the crop of the poster underneath, so the two line up exactly.
      const [x = '50%', y = '50%'] = (backplate ? getComputedStyle(backplate).objectPosition : '').split(' ');
      stage.frame(surface.clientWidth, surface.clientHeight, parseFloat(x) / 100 || 0, parseFloat(y) / 100 || 0);
    }
    function move(event: PointerEvent) {
      const box = surface.getBoundingClientRect();
      stage?.pointer(event.clientX - box.left, event.clientY - box.top);
    }
    function leave() {
      stage?.leave();
    }

    const resize = new ResizeObserver(frame);
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });

    picture.src = filmAssets + plate.file;
    picture.decode().then(() => {
      if (disposed) return;
      const count = flockFor(surface.clientWidth);
      setBirds(count);
      stage = createStage(surface, picture, plate, {
        birds: count,
        ready: () => {
          if (disposed) return;
          setReady(true);
          // Cast one gentle welcoming droplet onto the open twilight sea so visitors
          // immediately see the closing frame breathe and refract.
          if (!welcomed.current) {
            welcomed.current = true;
            welcomeTimer = window.setTimeout(() => {
              if (disposed || !live.current || document.hidden) return;
              const w = surface.clientWidth;
              const h = surface.clientHeight;
              live.current.drop(w * (tall ? 0.52 : 0.71), h * (tall ? 0.64 : 0.78));
            }, 1150);
          }
        },
        lost: unavailable,
      });
      if (!stage) return unavailable();
      live.current = stage;
      frame();
      resize.observe(surface);
      watch.observe(section);
      document.addEventListener('visibilitychange', run);
      section.addEventListener('pointermove', move, { passive: true });
      section.addEventListener('pointerdown', move, { passive: true });
      section.addEventListener('pointerleave', leave);
    }, () => {
      if (!disposed) unavailable();
    });

    return () => {
      disposed = true;
      clearTimeout(welcomeTimer);
      resize.disconnect();
      watch.disconnect();
      document.removeEventListener('visibilitychange', run);
      section.removeEventListener('pointermove', move);
      section.removeEventListener('pointerdown', move);
      section.removeEventListener('pointerleave', leave);
      stage?.destroy();
      live.current = null;
    };
  }, [tall, unavailable]);

  useEffect(() => () => clearTimeout(quiet.current), []);

  function drop(event: MouseEvent<HTMLButtonElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const label = hint.current!.getBoundingClientRect();
    // A key press has no position. Let the drop fall where the label sits.
    const x = event.detail ? event.clientX : label.left + label.width / 2;
    const y = event.detail ? event.clientY : label.top + label.height / 2;
    live.current?.drop(x - box.left, y - box.top);
    setTouched(true);
    clearTimeout(quiet.current);
    quiet.current = window.setTimeout(() => setTouched(false), 5200);
  }

  return (
    <>
      <canvas ref={canvas} className="live-plate" data-live={ready} aria-hidden="true" />
      {ready && (
        <small className="live-credit">
          {birds.toLocaleString('en-US')}
          {zh ? ' 只鸟 · 群集演算' : ' birds · Boids flocking'}
        </small>
      )}
      <button
        type="button"
        className="water"
        onClick={drop}
        data-active={touched || undefined}
        aria-label={zh ? '在海面落下一滴水' : 'Make a ripple on the sea'}
      >
        <span ref={hint}>
          <svg width="26" height="18" viewBox="0 0 29 20" fill="none" aria-hidden="true">
            <ellipse cx="14.5" cy="14" rx="13" ry="4" stroke="currentColor" opacity=".66" />
            <ellipse cx="14.5" cy="13" rx="7" ry="2.2" stroke="currentColor" />
            <circle cx="14.5" cy="5" r="1.8" fill="currentColor" />
          </svg>
          {zh ? '点击海面，落一滴水' : 'Click the sea for a ripple'}
        </span>
      </button>
    </>
  );
}
