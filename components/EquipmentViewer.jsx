'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Glasses, Hand, HardHat, Shirt } from 'lucide-react';
import styles from './EquipmentViewer.module.css';

const gear = [
  { kind: 'glove', label: 'Guante de trabajo', Icon: Hand },
  { kind: 'helmet', label: 'Casco industrial', Icon: HardHat },
  { kind: 'glasses', label: 'Lentes de seguridad', Icon: Glasses },
  { kind: 'apron', label: 'Delantal de cuero', Icon: Shirt },
];
const saved = 'exemac-preview';

function remember(index) {
  try {
    sessionStorage.setItem(saved, gear[index].kind);
  } catch { /* Manual switching also works when browser storage is disabled. */ }
}

function Model({ kind, Icon }) {
  const stage = useRef(null);
  const canvas = useRef(null);

  useEffect(() => {
    const frame = stage.current;
    const surface = canvas.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let view;
    let stopped = false;
    let animation = 0;

    function update() {
      animation = 0;
      if (!view) return;
      const rect = frame.getBoundingClientRect();
      const height = window.innerHeight;
      if (rect.bottom < 0 || rect.top > height) return;
      const distance = (height + rect.height) * 0.42;
      const position = (height - rect.height) / 2 - rect.top;
      const progress = Math.max(-1, Math.min(1, position / distance));
      view.draw(motion.matches ? 0 : progress * Math.PI);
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
      if (!entry.isIntersecting) return;
      observer.disconnect();
      try {
        const { mountEquipment } = await import('@/lib/equipment-scene');
        if (stopped) return;
        view = mountEquipment(surface, kind);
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
  }, [kind]);

  return (
    <div ref={stage} className={styles.stage} aria-hidden="true">
      <div className={styles.rings} />
      <Icon className={styles.fallback} size={92} strokeWidth={1.2} />
      <canvas ref={canvas} className={styles.canvas} />
    </div>
  );
}

export default function EquipmentViewer() {
  const [index, setIndex] = useState(null);

  useEffect(() => {
    // Keep server markup deterministic and advance once per visit, even under Strict Mode.
    const frame = requestAnimationFrame(() => {
      let next;
      try {
        const last = sessionStorage.getItem(saved);
        next = (gear.findIndex(item => item.kind === last) + 1) % gear.length;
      } catch {
        next = Math.floor(Math.random() * gear.length);
      }
      remember(next);
      setIndex(next);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  function change(step) {
    const next = (index + step + gear.length) % gear.length;
    remember(next);
    setIndex(next);
  }

  const active = gear[index ?? 0];
  return (
    <section className={styles.viewer} aria-label="Visor de equipamiento">
      {index === null ? <div className={styles.stage} /> : <Model key={active.kind} {...active} />}
      <div className={styles.toolbar} data-equipment-controls>
        <button onClick={() => change(-1)} aria-label="Modelo anterior" disabled={index === null}><ChevronLeft size={21} /></button>
        <div aria-live="polite" aria-atomic="true">
          <strong>{active.label}</strong>
          <div className={styles.ticks} aria-hidden>
            {gear.map(item => <span key={item.kind} data-active={item === active} />)}
          </div>
        </div>
        <button onClick={() => change(1)} aria-label="Modelo siguiente" disabled={index === null}><ChevronRight size={21} /></button>
      </div>
    </section>
  );
}
