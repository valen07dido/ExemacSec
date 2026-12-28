'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, HardHat, MessageSquareText, RotateCcw, SendHorizontal, X } from 'lucide-react';
import ProductImage from './ProductImage';
import styles from './CatalogAssistant.module.css';

const endpoint = '/api/exemac-ia';
const suggestions = ['Trabajo en la calle bajo la lluvia', 'Busco botines en talle 42'];

function ProductOption({ product, close }) {
  return (
    <Link href={'/producto/' + encodeURIComponent(product.code)} onClick={close} className={styles.card}>
      <span className={styles.thumb}>
        <ProductImage code={product.code} remoteUrl={product.image} alt="" loading="eager" fallback={<HardHat size={22} />} />
      </span>
      <span>
        <small>{[product.brand, product.code].filter(Boolean).join(' · ')}</small>
        <strong>{product.name}</strong>
        {product.sizes.length > 0 && <small>Talles en catálogo · {product.sizes.join(' / ')}</small>}
      </span>
      <ArrowUpRight size={16} aria-hidden />
    </Link>
  );
}

function Chat() {
  const [configured, setConfigured] = useState(null);
  const dialog = useRef(null);
  const input = useRef(null);
  const last = useRef(null);
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    last.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [turns, error]);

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
    const history = turns.filter(turn => turn.mode === 'gemini').slice(-4).map(turn => ({
      message: turn.message, answer: turn.answer, codes: turn.products.map(product => product.code),
    }));
    setTurns([...turns, { message }]);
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
      setTurns([...turns.slice(-19), { message, ...data }]);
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
      <button className={styles.launcher} onClick={open} aria-haspopup="dialog">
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
              <small>{configured === null ? 'Conectando…' : configured ? 'Catálogo completo · Gemini' : 'Búsqueda en el catálogo · Sin IA'}</small>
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
                  ? 'Contame dónde trabajás y qué herramientas usás. Puedo buscar productos, comparar modelos y revisar talles.'
                  : 'Podés buscar por producto, material, talle o código. Gemini no está disponible en este momento.'}</p>
                <div className={styles.prompts}>
                  {[...suggestions, configured ? 'Comparar guantes de nitrilo' : 'Guantes anticorte'].map(label => (
                    <button key={label} onClick={() => send(label)}>{label}<ArrowUpRight size={16} aria-hidden /></button>
                  ))}
                </div>
              </div>
            )}
            <div role="log" aria-label="Conversación" aria-live="polite">
              {turns.map((turn, index) => (
                <div className={styles.turn} key={index} ref={index === turns.length - 1 && !error ? last : null}>
                  <p className={styles.question}>{turn.message}</p>
                  {turn.answer ? (
                    <>
                      <p className={styles.answer}>{turn.answer}</p>
                      {turn.products.map(product => <ProductOption key={product.code} product={product} close={close} />)}
                      {turn.mode === 'quote' && (
                        <Link href="/consulta" className={styles.contact} onClick={close}>Ir a Mi pedido <ArrowUpRight size={16} /></Link>
                      )}
                      {turn.mode === 'specialist' && (
                        <Link href="/#contacto" className={styles.contact} onClick={close}>Contactar a EXEMAC <ArrowUpRight size={16} /></Link>
                      )}
                    </>
                  ) : <p role="status">{configured ? 'Consultando a Gemini…' : 'Buscando en el catálogo…'}</p>}
                </div>
              ))}
            </div>
            {error && <p className={styles.error} ref={last} role="alert">{error}</p>}
          </div>
          <footer className={styles.footer}>
            <Link href="/productos" onClick={close}>Ver catálogo completo <ArrowUpRight size={15} /></Link>
            <form onSubmit={event => { event.preventDefault(); send(draft); }}>
              <input ref={input} value={draft} maxLength={500} readOnly={busy} autoComplete="off"
                aria-label="Consulta sobre productos" placeholder={configured ? 'Escribí tu consulta…' : 'Material, talle o código…'}
                onChange={event => setDraft(event.target.value)} />
              <button disabled={busy || configured === null || !draft.trim()} aria-label="Enviar consulta"><SendHorizontal size={20} /></button>
            </form>
            {configured !== null && <small>{configured
              ? 'Gemini recibe tu consulta y el contexto reciente. Google puede usarlos para mejorar sus modelos. Omití datos personales o confidenciales. Validá la protección con un técnico.'
              : 'Esta búsqueda no envía consultas a Google. Validá la protección con un técnico.'}</small>}
          </footer>
        </div>
      </dialog>
    </>
  );
}

export default function CatalogAssistant() {
  const pathname = usePathname();
  if (pathname.startsWith('/admin') || pathname === '/consulta') return null;
  return <Chat />;
}
