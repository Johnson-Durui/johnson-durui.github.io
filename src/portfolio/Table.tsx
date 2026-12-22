import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, CodeXml } from 'lucide-react';
import type { Locale } from '../types/site';
import { createLamps, type Lamps } from './lamps';
import { layers, scales, sourceOf, things, written } from './things';
import './table.css';

type Shape = keyof typeof scales;
const folder = './media/table/';

/** Night, then the six lamps in the order of `things`. */
const dark = [.3, .04, .04, .06, .04, .04, .04];
const resting = [.45, 1, .58, 1.1, .6, .58, .58];
const low = [.24, .12, .11, .25, .13, .12, .12];
const high = [0, 2.5, 1.3, 2.3, 1.35, 1.35, 1.35];
const only = (index: number) => low.map((level, i) => i === index + 1 ? high[i] : level);

/** The receipt and the label of the flower are written in the language of the page. */
async function load(shape: Shape, locale: Locale) {
  return Promise.all(layers.map(async layer => {
    const place = locale === 'en' && written.has(layer) ? shape + '-en' : shape;
    const response = await fetch(folder + place + '/' + layer + '.webp');
    if (!response.ok) throw new Error('Missing light layer ' + layer);
    return createImageBitmap(await response.blob(), { colorSpaceConversion: 'none' });
  }));
}

export function Table({ locale, still }: { locale: Locale; still: boolean }) {
  const zh = locale === 'zh';
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const lamps = useRef<Lamps | null>(null);
  const arrived = useRef(still);
  const [lit, setLit] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [shape, setShape] = useState<Shape>(() => matchMedia('(max-width: 740px)').matches ? 'tall' : 'wide');

  useEffect(() => {
    const phone = matchMedia('(max-width: 740px)');
    const change = () => setShape(phone.matches ? 'tall' : 'wide');
    phone.addEventListener('change', change);
    return () => phone.removeEventListener('change', change);
  }, []);

  useEffect(() => {
    let gone = false;
    let timers: number[] = [];
    setReady(false);

    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      load(shape, locale).then(pictures => {
        if (gone) return;
        lamps.current = createLamps(canvas.current!, pictures, scales[shape], arrived.current ? resting : dark, () => setReady(false));
        if (!lamps.current) return;
        setReady(true);
        seen.observe(canvas.current!);
      }).catch(() => { /* The still picture stays, and every link works. */ });
    }, { rootMargin: '900px 0px' });

    // The first time the table comes into view, the lamps go on one after another.
    const seen = new IntersectionObserver(([entry]) => {
      lamps.current?.play(entry.isIntersecting);
      if (arrived.current || entry.intersectionRatio < .45) return;
      arrived.current = true;
      timers = things.map((_, i) => window.setTimeout(() => {
        lamps.current?.aim(dark.map((level, k) => k === 0 ? resting[0] : k <= i + 1 ? resting[k] : level));
      }, 220 + i * 190));
    }, { threshold: [0, .45] });

    near.observe(root.current!);
    return () => {
      gone = true;
      near.disconnect();
      seen.disconnect();
      timers.forEach(clearTimeout);
      lamps.current?.destroy();
      lamps.current = null;
    };
  }, [shape, locale]);

  useEffect(() => {
    if (!ready) return;
    if (lit !== null) {
      lamps.current?.aim(only(lit));
      return;
    }
    // Moving from one object to the next must not light the whole table in between.
    const timer = window.setTimeout(() => lamps.current?.aim(resting), 260);
    return () => clearTimeout(timer);
  }, [lit, ready]);

  const point = (index: number) => ({
    onPointerEnter: () => setLit(index),
    onPointerLeave: () => setLit(null),
    onFocus: () => setLit(index),
    onBlur: () => setLit(null),
  });

  return (
    <div className="table" ref={root} data-ready={ready}>
      <div className="table-stage" data-shape={shape}>
        <div className="table-picture">
          <img
            src={folder + shape + (zh ? '' : '-en') + '.webp'}
            width={shape === 'wide' ? 2000 : 1000}
            height={shape === 'wide' ? 1000 : 1500}
            loading="lazy"
            decoding="async"
            alt={(zh ? '月光下的桌面，放着六件东西：' : 'Six things on a moonlit table: ')
              + things.map(item => item.thing[locale]).join(zh ? '；' : '; ')}
          />
          <canvas ref={canvas} aria-hidden="true" />
        </div>
        {things.map((item, i) => (
          <a
            key={item.slug}
            href={item.href}
            target="_blank"
            rel="noreferrer"
            className="table-spot"
            data-lit={lit === i}
            tabIndex={-1}
            aria-hidden="true"
            {...point(i)}
          >
            <span>{item.name[locale]}</span>
          </a>
        ))}
      </div>
      <ul className="table-list">
        {things.map((item, i) => (
          <li key={item.slug} data-lit={lit === i} {...point(i)}>
            <a className="table-open" href={item.href} target="_blank" rel="noreferrer">
              <strong>{item.name[locale]} <ArrowUpRight size={17} strokeWidth={1.7} /></strong>
              <span>{item.line[locale]}</span>
            </a>
            <a className="source" href={sourceOf(item)} target="_blank" rel="noreferrer"
              aria-label={(zh ? '源码：' : 'Source code: ') + item.name[locale]}>
              <CodeXml size={16} />
              <span>{zh ? '源码' : 'Source'}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
