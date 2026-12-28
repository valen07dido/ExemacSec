'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import styles from './BrandCarousel.module.css';

const motionQuery = '(prefers-reduced-motion: reduce)';
const intervalMs = 3200;

function subscribeToMotion(callback) {
  const preference = window.matchMedia(motionQuery);
  preference.addEventListener('change', callback);
  return () => preference.removeEventListener('change', callback);
}

function goToBrand(list, direction) {
  const [first, second] = list.children;
  if (!second) return;
  const stride = second.offsetLeft - first.offsetLeft;
  if (stride <= 0) return;
  const target = (Math.round(list.scrollLeft / stride) + direction) * stride;
  list.scrollTo({ left: target });
}

export default function BrandCarousel({ brands }) {
  const rail = useRef(null);
  const inView = useRef(false);
  const [enabled, setEnabled] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const reducedMotion = useSyncExternalStore(
    subscribeToMotion,
    () => window.matchMedia(motionQuery).matches,
    () => false,
  );
  const canLoop = brands.length > 1;
  const autoPlay = canLoop && enabled && !reducedMotion;

  useEffect(() => {
    const list = rail.current;
    if (!canLoop || !list) return;

    let settle;
    let originalWidth = 0;

    function measure() {
      const width = list.children[brands.length].offsetLeft - list.firstElementChild.offsetLeft;
      if (!width || width === originalWidth) return;
      originalWidth = width;
      list.scrollTo({ left: width, behavior: 'instant' });
    }

    function keepInLoop() {
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        const position = list.scrollLeft;
        if (position < originalWidth - 1) {
          list.scrollTo({ left: position + originalWidth, behavior: 'instant' });
        } else if (position >= originalWidth * 2 - 1) {
          list.scrollTo({ left: position - originalWidth, behavior: 'instant' });
        }
      }, 160);
    }

    const resize = new ResizeObserver(measure);
    const intersection = new IntersectionObserver(([entry]) => { inView.current = entry.isIntersecting; });
    measure();
    resize.observe(list);
    intersection.observe(list);
    list.addEventListener('scroll', keepInLoop, { passive: true });

    return () => {
      resize.disconnect();
      intersection.disconnect();
      list.removeEventListener('scroll', keepInLoop);
      window.clearTimeout(settle);
    };
  }, [brands.length, canLoop]);

  useEffect(() => {
    if (!autoPlay || hovered || focused) return;
    const timer = window.setInterval(() => {
      if (inView.current && !document.hidden && rail.current) goToBrand(rail.current, 1);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [autoPlay, focused, hovered]);

  const copies = canLoop ? ['before', 'original', 'after'] : ['original'];

  return (
    <section
      aria-label="Marcas del catálogo"
      className={styles.carousel}
      onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onTouchStart={() => setHovered(true)}
      onTouchEnd={() => setHovered(false)}
      onTouchCancel={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
    >
      {canLoop && (
        <div className={styles.controls}>
          {!reducedMotion && (
            <button
              type="button"
              onClick={() => setEnabled(current => !current)}
              aria-label={enabled ? 'Pausar carrusel' : 'Reanudar carrusel'}
              aria-controls="marcas-carrusel"
            >
              {enabled ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
            </button>
          )}
          <button type="button" onClick={() => goToBrand(rail.current, -1)} aria-label="Marcas anteriores" aria-controls="marcas-carrusel">
            <ArrowLeft size={19} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => goToBrand(rail.current, 1)} aria-label="Marcas siguientes" aria-controls="marcas-carrusel">
            <ArrowRight size={19} aria-hidden="true" />
          </button>
        </div>
      )}
      <ul ref={rail} id="marcas-carrusel" className={styles.rail}>
        {copies.flatMap(copy => brands.map(({ name, value, logo, dark }) => {
          const isCopy = copy !== 'original';
          return (
            <li key={copy + '-' + name} aria-hidden={isCopy || undefined}>
              <Link href={"/productos?brand=" + encodeURIComponent(value)} tabIndex={isCopy ? -1 : undefined} prefetch={false}>
                <span className={dark ? styles.logoDark : styles.logo}>
                  <Image src={logo} width={200} height={86} alt="" sizes="180px" />
                </span>
                <span>{name}</span>
              </Link>
            </li>
          );
        }))}
      </ul>
    </section>
  );
}
