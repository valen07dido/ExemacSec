'use client';

import { useEffect, useRef } from 'react';
import { Hand } from 'lucide-react';
import styles from './ScrollGlove.module.css';

const restAngle = -0.46;

export default function ScrollGlove() {
  const stage = useRef(null);
  const canvas = useRef(null);

  useEffect(() => {
    const frame = stage.current;
    const surface = canvas.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let view;
    let loading = false;
    let stopped = false;
    let animation = 0;

    function update() {
      animation = 0;
      if (!view) return;
      const rect = frame.getBoundingClientRect();
      const height = window.innerHeight;
      if (rect.bottom <= -20 || rect.top >= height + 20) return;

      const distance = height * 0.74 + rect.height * 0.28;
      const progress = Math.min(1, Math.max(0, (height * 0.88 - rect.top) / distance));
      const angle = motion.matches ? restAngle : restAngle + Math.PI * 2 * progress;
      view.draw(angle);
      frame.dataset.rendered = 'true';
    }

    function schedule() {
      if (view && !animation) animation = requestAnimationFrame(update);
    }

    function resize() {
      if (!view || !frame.clientWidth || !frame.clientHeight) return;
      view.resize(frame.clientWidth, frame.clientHeight);
      schedule();
    }

    const observer = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting || loading) return;
      loading = true;
      observer.disconnect();
      try {
        const { mountGlove } = await import('@/lib/glove-scene');
        if (stopped) return;
        view = mountGlove(surface);
        resize();
      } catch {
        delete frame.dataset.rendered;
      }
    }, { rootMargin: '250px 0px' });
    observer.observe(frame);

    function resetContext() {
      view?.dispose();
      view = null;
      delete frame.dataset.rendered;
    }

    const frameResize = new ResizeObserver(resize);
    frameResize.observe(frame);
    surface.addEventListener('webglcontextlost', resetContext);
    window.addEventListener('scroll', schedule, { passive: true });
    motion.addEventListener('change', schedule);

    return () => {
      stopped = true;
      observer.disconnect();
      frameResize.disconnect();
      surface.removeEventListener('webglcontextlost', resetContext);
      window.removeEventListener('scroll', schedule);
      motion.removeEventListener('change', schedule);
      cancelAnimationFrame(animation);
      view?.dispose();
    };
  }, []);

  return (
    <div ref={stage} className={styles.stage} aria-hidden="true">
      <div className={styles.rings} />
      <Hand className={styles.fallback} size={92} strokeWidth={1.2} />
      <canvas ref={canvas} className={styles.canvas} />
    </div>
  );
}
