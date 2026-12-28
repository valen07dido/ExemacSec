'use client';

import { useEffect, useRef, useState } from 'react';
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

function Chat({ configured }) {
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

  useEffect(() => {
    function openFromLink() {
      if (window.location.hash === '#exemac-ia' && !dialog.current.open) {
        dialog.current.showModal();
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    }
    openFromLink();
    window.addEventListener('hashchange', openFromLink);
    return () => window.removeEventListener('hashchange', openFromLink);
  }, []);

  const close = () => dialog.current?.close();

  async function send(value) {
    const message = value.trim();
    if (!message || busy) return;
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
      <button className={styles.launcher} onClick={() => dialog.current.showModal()} aria-haspopup="dialog">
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
              <small>{configured ? 'Catálogo completo · Gemini' : 'Búsqueda local sin IA'}</small>
            </div>
            <button type="button" aria-label="Nueva conversación" disabled={busy}
              onClick={() => { setTurns([]); setError(''); setDraft(''); input.current.focus(); }}>
              <RotateCcw size={18} />
            </button>
            <button type="button" aria-label="Cerrar asistente" onClick={close}><X size={22} /></button>
          </header>
          <div className={styles.body}>
            {turns.length === 0 && (
              <div className={styles.intro}>
                <HardHat size={34} aria-hidden />
                <h3>{configured ? '¿Qué trabajo vas a hacer?' : 'Buscá en el catálogo'}</h3>
                <p>{configured
                  ? 'Contame dónde trabajás y qué herramientas usás. Puedo buscar productos, comparar modelos y revisar talles.'
                  : 'Podés buscar por material, talle o código. Para conversar con Gemini, configurá GEMINI_API_KEY en .env.local.'}</p>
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
              <button disabled={busy || !draft.trim()} aria-label="Enviar consulta"><SendHorizontal size={20} /></button>
            </form>
            <small>{configured
              ? 'Gemini recibe la consulta y el contexto reciente. Omití datos personales o confidenciales. Validá la protección con un técnico.'
              : 'Gemini está desactivado. Esta búsqueda no envía datos a Google.'}</small>
          </footer>
        </div>
      </dialog>
    </>
  );
}

export default function CatalogAssistant() {
  const pathname = usePathname();
  const [config, setConfig] = useState(null);
  const visible = !pathname.startsWith('/admin') && pathname !== '/consulta';
  useEffect(() => {
    if (!visible || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return;
    const controller = new AbortController();
    fetch(endpoint, { cache: 'no-store', signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(setConfig)
      .catch(() => {});
    return () => controller.abort();
  }, [visible]);
  return visible && config ? <Chat configured={config.configured} /> : null;
}
