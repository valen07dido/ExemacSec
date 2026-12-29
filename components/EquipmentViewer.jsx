'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Move3d, Pause, Play, RotateCcw } from 'lucide-react';
import { categories } from '@/lib/collections';
import styles from './EquipmentViewer.module.css';

const models = {
  'guantes-de-seguridad': ['glove', 'Guante de trabajo'],
  'calzado-de-seguridad': ['boot', 'Botín de seguridad'],
  'ropa-de-trabajo': ['apron', 'Delantal de cuero'],
  'proteccion-ocular-y-facial': ['glasses', 'Lentes de seguridad'],
  'proteccion-respiratoria': ['respirator', 'Semimáscara'],
  'proteccion-auditiva': ['earmuffs', 'Protector de copa'],
  'cascos-y-accesorios': ['helmet', 'Casco industrial'],
  'trabajo-en-altura': ['carabiner', 'Mosquetón'],
  'izaje-y-sujecion': ['shackle', 'Grillete'],
  'senalizacion-vial': ['cone', 'Cono vial'],
  'proteccion-contra-incendios': ['extinguisher', 'Extintor'],
  'control-de-derrames': ['spillPallet', 'Pallet de contención'],
};
const gear = categories.filter(c => models[c.slug]).map(({ name, slug }) => {
  const [kind, label] = models[slug];
  return { name, slug, kind, label };
});
const saved = 'exemac-preview';

function remember(index) {
  try { sessionStorage.setItem(saved, gear[index].kind); } catch { /* Storage is optional. */ }
}

function Model({ kind, label, href }) {
  const stage = useRef(null);
  const canvas = useRef(null);
  const controls = useRef(null);
  const dragged = useRef(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const frame = stage.current;
    const surface = canvas.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let view, pointer, loading = false, stopped = false, visible = false;
    let yaw = 0, pitch = 0, lastTime = 0, animation = 0, holdUntil = 0;
    let lastScroll = window.scrollY;
    let auto = !motion.matches;

    function schedule() {
      if (!animation && view && visible && !document.hidden) animation = requestAnimationFrame(draw);
    }
    function draw(time) {
      animation = 0;
      if (!visible || stopped || !view) return;
      const elapsed = Math.min(60, time - lastTime);
      if (auto && !pointer && time > holdUntil && lastTime) yaw += elapsed * .00038;
      lastTime = time;
      view.draw(yaw, pitch);
      frame.dataset.rendered = 'true';
      if (auto && !pointer) schedule();
    }
    function resize() {
      if (!view || !frame.clientWidth || !frame.clientHeight) return;
      view.resize(frame.clientWidth, frame.clientHeight);
      schedule();
    }
    function scroll() {
      const delta = window.scrollY - lastScroll;
      lastScroll = window.scrollY;
      if (visible && auto && !pointer && !motion.matches && performance.now() > holdUntil) {
        yaw += delta * 2.2 / window.innerHeight;
        schedule();
      }
    }
    function setAuto(value) {
      auto = value;
      setPaused(!auto);
      holdUntil = 0;
      schedule();
    }
    function preference() { setAuto(!motion.matches); }
    function manual(dx, dy) {
      yaw += dx;
      pitch += dy;
      holdUntil = performance.now() + 3400;
      schedule();
    }
    // Some touch browsers suppress the next click immediately after a drag.
    // Own the tap on the canvas only, leaving keyboard and mouse clicks native.
    let tap;
    function touchStart(e) {
      tap = e.touches.length === 1 ? e.touches[0] : null;
    }
    function touchEnd(e) {
      const start = tap;
      tap = null;
      if (!e.cancelable) return;
      e.preventDefault();
      const end = e.changedTouches[0];
      if (!start || !end || start.identifier !== end.identifier || dragged.current) return;
      if (Math.hypot(end.clientX - start.clientX, end.clientY - start.clientY) < 6) {
        surface.closest('a')?.click();
      }
    }
    function down(e) {
      if (!e.isPrimary || e.button !== 0) return;
      dragged.current = false;
      pointer = { id:e.pointerId, x:e.clientX, y:e.clientY };
      surface.setPointerCapture(e.pointerId);
    }
    function move(e) {
      if (pointer?.id !== e.pointerId) return;
      const dx = e.clientX - pointer.x, dy = e.clientY - pointer.y;
      if (!dragged.current && Math.hypot(dx,dy) < 6) return;
      dragged.current = true;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      manual(dx * .014, dy * .014);
    }
    function up(e) {
      if (pointer?.id !== e.pointerId) return;
      pointer = null;
      schedule();
    }
    async function load() {
      if (loading || stopped || view) return;
      loading = true;
      try {
        const { mountEquipment } = await import('@/lib/equipment-scene');
        if (stopped) return;
        view = mountEquipment(surface, kind);
        resize();
      } catch {
        frame.dataset.failed = 'true';
      } finally { loading = false; }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      lastScroll = window.scrollY;
      if (visible) { load(); schedule(); }
    });
    const frameResize = new ResizeObserver(resize);
    controls.current = {
      toggle: () => setAuto(!auto),
      reset: () => { yaw = pitch = 0; manual(0,0); },
      manual,
    };
    function lost(event) {
      event.preventDefault();
      view?.dispose();
      view = null;
      delete frame.dataset.rendered;
      frame.dataset.failed = 'true';
    }
    const events = [
      [surface,'touchstart',touchStart], [surface,'touchend',touchEnd],
      [surface,'pointerdown',down], [surface,'pointermove',move], [surface,'lostpointercapture',up],
      [surface,'webglcontextlost',lost], [surface,'webglcontextrestored',load],
      [window,'scroll',scroll], [document,'visibilitychange',schedule], [motion,'change',preference],
    ];
    events.forEach(([target,event,fn]) => target.addEventListener(event,fn,{ passive:event==='scroll' }));
    observer.observe(frame);
    frameResize.observe(frame);
    const initial = requestAnimationFrame(preference);
    return () => {
      stopped = true;
      controls.current = null;
      observer.disconnect();
      frameResize.disconnect();
      events.forEach(([target,event,fn]) => target.removeEventListener(event,fn));
      cancelAnimationFrame(initial);
      cancelAnimationFrame(animation);
      view?.dispose();
    };
  }, [kind]);

  function keydown(event) {
    const step = { ArrowLeft:[-.24,0], ArrowRight:[.24,0], ArrowUp:[0,-.24], ArrowDown:[0,.24] }[event.key];
    if (!step) return;
    event.preventDefault();
    controls.current?.manual(...step);
  }
  return <div ref={stage} className={styles.stage}>
    <div className={styles.rings} />
    <Link href={href} draggable={false} prefetch={false} className={styles.model}
      aria-label={label + '. Girá con las flechas o presioná Enter para ir al catálogo.'}
      onKeyDown={keydown} onClick={event => {
        if (event.detail && dragged.current) event.preventDefault();
        dragged.current = false;
      }}>
      <Move3d className={styles.fallback} size={70} strokeWidth={1.2} />
      <canvas ref={canvas} className={styles.canvas} />
    </Link>
    <div className={styles.tools}>
      <button aria-label="Restablecer vista" onClick={() => controls.current?.reset()}><RotateCcw size={17} /></button>
      <button aria-label={paused ? 'Reanudar giro' : 'Pausar giro'} onClick={() => controls.current?.toggle()}>
        {paused ? <Play size={17} /> : <Pause size={17} />}
      </button>
    </div>
    <span className={styles.hint}>Arrastrá para girar</span>
  </div>;
}

export default function EquipmentViewer({ category }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (category) return;
    const frame = requestAnimationFrame(() => {
      let next = 0;
      try {
        const last = sessionStorage.getItem(saved);
        next = (gear.findIndex(item => item.kind === last) + 1) % gear.length;
      } catch { /* Use the first model. */ }
      remember(next);
      setIndex(next);
    });
    return () => cancelAnimationFrame(frame);
  }, [category]);

  function change(next) {
    const i = (next + gear.length) % gear.length;
    remember(i);
    setIndex(i);
  }
  const active = category ? gear.find(item => item.slug === category) : gear[index];
  if (!active) return null;
  const href = '/productos?category=' + active.slug;
  return (
    <section className={styles.viewer} data-fixed={category ? 'true' : undefined} aria-label="Visor de equipamiento">
      <Model key={active.kind} {...active} href={href} />
      {!category && <div className={styles.toolbar}>
        <button onClick={() => change(index-1)} aria-label="Modelo anterior"><ChevronLeft size={21} /></button>
        <select aria-label="Elegir modelo 3D" value={index} onChange={e=>change(Number(e.target.value))}>
          {gear.map((item,i)=><option key={item.kind} value={i}>{item.label}</option>)}
        </select>
        <button onClick={() => change(index+1)} aria-label="Modelo siguiente"><ChevronRight size={21} /></button>
      </div>}
      <Link className={styles.catalog} href={href} prefetch={false}>
        {category ? 'Ver en el catálogo' : active.name} <ArrowUpRight size={17} />
      </Link>
    </section>
  );
}
