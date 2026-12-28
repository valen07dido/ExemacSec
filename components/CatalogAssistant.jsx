'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Check, HardHat, MessageSquareText, Minus, Plus, RotateCcw, SendHorizontal, ShoppingCart, X } from 'lucide-react';
import { getCartQuantity, useCart } from '@/context/CartContext';
import { assistantItem, sameCode } from '@/lib/cart';
import ProductImage from './ProductImage';
import styles from './CatalogAssistant.module.css';

const endpoint = '/api/exemac-ia';
const suggestions = ['Trabajo en la calle bajo la lluvia', 'Busco botines en talle 42'];

function ProductOption({ product, close }) {
  const { cart, addToCart, isLoaded } = useCart();
  const [code, setCode] = useState(product.selectedCode);
  const [quantity, setQuantity] = useState('1');
  const item = assistantItem(product, code);
  const current = item && cart.find(entry => sameCode(entry, code));
  const count = current ? getCartQuantity(current) : 0;
  const amount = Number(quantity);
  const valid = /^\d+$/.test(quantity) && amount > 0 && Number.isSafeInteger(count + amount);
  const display = item || assistantItem(product, product.code);
  const name = display.Descripcion;

  function add(event) {
    event.preventDefault();
    if (!item || !valid || !isLoaded) return;
    addToCart(item, amount);
    setQuantity('1');
  }

  return (
    <article className={styles.option} aria-label={name}>
      <Link href={'/producto/' + encodeURIComponent(display.Codigo)} onClick={close} className={styles.card}>
        <span className={styles.thumb}>
          <ProductImage code={display.Codigo} remoteUrl={display.Url1} alt="" loading="eager" fallback={<HardHat size={22} />} />
        </span>
        <span>
          <small>{[product.brand, code].filter(Boolean).join(' · ')}</small>
          <strong>{name}</strong>
        </span>
        <ArrowUpRight size={16} aria-hidden />
      </Link>
      <form className={styles.order} onSubmit={add}>
        <label className={styles.size}>
          Talle
          {product.variants.length === 1 ? <strong>{item.size}</strong> : (
            <select value={code} required onChange={event => setCode(event.target.value)} aria-label={'Talle de ' + name}>
              <option disabled value="">Elegir</option>
              {product.variants.map(variant => (
                <option key={variant.code} value={variant.code}>
                  {variant.size}{product.variants.some(other => other.size === variant.size && other.code !== variant.code) && ' · ' + variant.code}
                </option>
              ))}
            </select>
          )}
        </label>
        <div className={styles.quantity}>
          Cantidad
          <div>
            <button type="button" aria-label="Restar una unidad" disabled={!valid || amount <= 1}
              onClick={() => setQuantity(String(amount - 1))}><Minus size={15} /></button>
            <input aria-label={'Cantidad de ' + name} type="text" inputMode="numeric" pattern="[0-9]+" required
              value={quantity} onChange={event => setQuantity(event.target.value)} />
            <button type="button" aria-label="Sumar una unidad" disabled={!valid || !Number.isSafeInteger(count + amount + 1)}
              onClick={() => setQuantity(String(amount + 1))}><Plus size={15} /></button>
          </div>
        </div>
        <button className={styles.add} disabled={!item || !valid || !isLoaded} aria-label={'Agregar al pedido ' + name}>
          <ShoppingCart size={16} aria-hidden /> Agregar
        </button>
      </form>
      {!valid && <small className={styles.invalid}>Ingresá una cantidad entera mayor que cero.</small>}
      <div role="status" className={styles.receipt}>
        {count > 0 && <>
          <Check size={15} aria-hidden /> {count} en tu pedido
          <Link href="/consulta" onClick={close}>Ver pedido <ArrowUpRight size={14} aria-hidden /></Link>
        </>}
      </div>
    </article>
  );
}

function Chat({ pathname }) {
  const { cart } = useCart();
  const launcher = useRef(null);
  const [configured, setConfigured] = useState(null);
  const dialog = useRef(null);
  const input = useRef(null);
  const nextId = useRef(0);
  const last = useRef(null);
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    last.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [turns, error]);

  // Keep both arrows usable when the viewer passes behind the fixed chat button.
  useEffect(() => {
    if (pathname !== '/') return;
    const button = launcher.current;
    const controls = document.querySelector('[data-equipment-controls]');
    if (!controls) return;
    function makeRoom() {
      const bar = controls.getBoundingClientRect();
      const height = window.innerHeight;
      const overlap = bar.bottom > height - 92 && bar.top < height;
      button.style.setProperty('--clearance', overlap ? Math.ceil(height - bar.top + 8) + 'px' : '0px');
    }
    makeRoom();
    window.addEventListener('scroll', makeRoom, { passive: true });
    window.addEventListener('resize', makeRoom);
    return () => {
      button.style.removeProperty('--clearance');
      window.removeEventListener('scroll', makeRoom);
      window.removeEventListener('resize', makeRoom);
    };
  }, [pathname]);

  const open = useCallback(async () => {
    dialog.current.showModal();
    try {
      const response = await fetch(endpoint, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
      setConfigured(response.ok && (await response.json()).configured === true);
    } catch {
      setConfigured(false);
    }
  }, []);

  useEffect(() => {
    function openFromLink() {
      if (window.location.hash === '#exemac-ia' && !dialog.current.open) {
        open();
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    }
    openFromLink();
    window.addEventListener('hashchange', openFromLink);
    return () => window.removeEventListener('hashchange', openFromLink);
  }, [open]);

  const close = () => dialog.current?.close();

  async function send(value) {
    const message = value.trim();
    if (!message || busy || configured === null) return;
    setBusy(true);
    setError('');
    setDraft('');
    const history = turns.filter(turn => turn.mode === 'gemini' || turn.mode === 'welding').slice(-4).map(turn => ({
      message: turn.message, answer: turn.answer, codes: turn.products.map(product => product.code),
    }));
    const id = nextId.current++;
    setTurns([...turns, { id, message }]);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, history, useGemini: configured }),
        signal: AbortSignal.timeout(30000),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error);
        setDraft(message);
        setTurns(turns);
        return;
      }
      setTurns([...turns.slice(-19), { id, message, ...data }]);
    } catch {
      setError('No pude conectar con el asistente. Volvé a intentar.');
      setDraft(message);
      setTurns(turns);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button ref={launcher} className={styles.launcher} onClick={open} aria-haspopup="dialog">
        <MessageSquareText size={20} aria-hidden /> EXEMAC IA
      </button>
      <dialog
        ref={dialog} className={styles.panel} aria-labelledby="assistant-name"
        onClick={event => { if (event.target === dialog.current) close(); }}
      >
        <div className={styles.inner}>
          <header className={styles.heading}>
            <MessageSquareText size={26} aria-hidden />
            <div>
              <h2 id="assistant-name">EXEMAC <span>IA</span></h2>
              <small>{configured === null ? 'Conectando…' : configured ? 'Asistente de productos' : 'Búsqueda en el catálogo'}</small>
            </div>
            <button type="button" aria-label="Nueva conversación" disabled={busy}
              onClick={() => { setTurns([]); setError(''); setDraft(''); input.current.focus(); }}>
              <RotateCcw size={18} />
            </button>
            <button type="button" aria-label="Cerrar asistente" onClick={close}><X size={22} /></button>
          </header>
          <div className={styles.body}>
            {turns.length === 0 && configured !== null && (
              <div className={styles.intro}>
                <HardHat size={34} aria-hidden />
                <h3>{configured ? '¿Qué trabajo vas a hacer?' : 'Buscá en el catálogo'}</h3>
                <p>{configured
                  ? 'Contame dónde trabajás y qué herramientas usás. Podés comparar modelos, elegir talles y agregar productos a tu pedido.'
                  : 'Podés buscar por producto, material, talle o código y agregarlo a tu pedido.'}</p>
                <div className={styles.prompts}>
                  {[...suggestions, configured ? 'Comparar guantes de nitrilo' : 'Guantes anticorte'].map(label => (
                    <button key={label} onClick={() => send(label)}>{label}<ArrowUpRight size={16} aria-hidden /></button>
                  ))}
                </div>
              </div>
            )}
            <div role="log" aria-label="Conversación" aria-live="polite">
              {turns.map((turn, index) => (
                <div className={styles.turn} key={turn.id} ref={index === turns.length - 1 && !error ? last : null}>
                  <p className={styles.question}>{turn.message}</p>
                  {turn.answer ? (
                    <>
                      <p className={styles.answer}>{turn.answer}</p>
                      {turn.products.map(product => <ProductOption key={product.code} product={product} close={close} />)}
                      {turn.mode === 'quote' && (
                        <Link href="/consulta" className={styles.contact} onClick={close}>Ir a Mi pedido <ArrowUpRight size={16} /></Link>
                      )}
                      {(turn.mode === 'specialist' || turn.mode === 'welding') && (
                        <Link href="/#contacto" className={styles.contact} onClick={close}>Contactar a EXEMAC <ArrowUpRight size={16} /></Link>
                      )}
                    </>
                  ) : <p role="status">Buscando en el catálogo…</p>}
                </div>
              ))}
            </div>
            {error && <p className={styles.error} ref={last} role="alert">{error}</p>}
          </div>
          <footer className={styles.footer}>
            <div className={styles.links}>
              <Link href="/productos" onClick={close}>Ver catálogo <ArrowUpRight size={15} /></Link>
              {cart.length > 0 && <Link href="/consulta" onClick={close}><ShoppingCart size={15} /> Mi pedido ({cart.length})</Link>}
            </div>
            <form onSubmit={event => { event.preventDefault(); send(draft); }}>
              <input ref={input} value={draft} maxLength={500} readOnly={busy} autoComplete="off"
                aria-label="Consulta sobre productos" placeholder={configured ? 'Escribí tu consulta…' : 'Material, talle o código…'}
                onChange={event => setDraft(event.target.value)} />
              <button disabled={busy || configured === null || !draft.trim()} aria-label="Enviar consulta"><SendHorizontal size={20} /></button>
            </form>
            <small>Omití datos personales o confidenciales. Validá la protección con un técnico.</small>
            {configured && (
              <details className={styles.privacy}>
                <summary>Privacidad y uso de IA</summary>
                <small>Para interpretar tu consulta podemos enviar el mensaje y hasta cuatro intercambios recientes a Gemini de Google. Google puede usarlos para mejorar sus modelos.</small>
              </details>
            )}
          </footer>
        </div>
      </dialog>
    </>
  );
}

export default function CatalogAssistant() {
  const pathname = usePathname();
  if (pathname.startsWith('/admin') || pathname === '/consulta') return null;
  return <Chat pathname={pathname} />;
}
