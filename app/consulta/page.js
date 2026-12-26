'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import ProductImage from '@/components/ProductImage';
import { getCatalogName } from '@/lib/catalog-names';
import { getCartQuantity, useCart } from '@/context/CartContext';
import { Trash2, Send, MessageSquare, ShieldAlert, ArrowRight, ShoppingCart } from 'lucide-react';
import styles from './page.module.css';

// Default recipient WhatsApp number (Argentina format)
const WHATSAPP_RECIPIENT_NUMBER = '5493413978080';

function readSavedContact(key) {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

function getWhatsAppUrl({ cart, clientName, companyName, clientPhone, notes }) {
  const company = companyName.trim() ? ` de la empresa *${companyName.trim()}*` : '';
  const contact = `Hola, soy *${clientName.trim()}*${company} (tel. ${clientPhone.trim()}).`;
  const products = cart.map((item, index) => {
    const size = item.size && item.size !== 'Único' ? ` | Talle: ${item.size}` : '';
    return `${index + 1}. *${getCatalogName(item.Codigo, item.Descripcion)}* | Cód. ${item.Codigo}${size} | Cantidad: ${getCartQuantity(item)}`;
  });
  const lines = [contact, '', 'Quisiera cotizar este pedido de la web de EXEMAC.', ...products];
  if (notes.trim()) lines.push('', `Nota: ${notes.trim()}`);
  const url = new URL('https://api.whatsapp.com/send');
  url.searchParams.set('phone', WHATSAPP_RECIPIENT_NUMBER);
  url.searchParams.set('text', lines.join('\n'));
  return url.toString();
}

export default function ConsultaPage() {
  const { isLoaded } = useCart();

  if (!isLoaded) {
    return (
      <>
        <Navbar />
        <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>
          <p>Cargando tu pedido…</p>
        </div>
      </>
    );
  }

  return <LoadedConsulta />;
}

function LoadedConsulta() {
  const { cart, removeFromCart, setCartQuantity, clearCart } = useCart();
  const [clientName, setClientName] = useState(() => readSavedContact('gns_client_name'));
  const [companyName, setCompanyName] = useState(() => readSavedContact('gns_company_name'));
  const [clientPhone, setClientPhone] = useState(() => readSavedContact('gns_client_phone'));
  const [notes, setNotes] = useState('');
  const [preparedUrl, setPreparedUrl] = useState('');
  const whatsappUrl = getWhatsAppUrl({ cart, clientName, companyName, clientPhone, notes });

  const handleSubmit = (event) => {
    event.preventDefault();
    if (cart.length === 0) return;

    try {
      localStorage.setItem('gns_client_name', clientName);
      localStorage.setItem('gns_company_name', companyName);
      localStorage.setItem('gns_client_phone', clientPhone);
    } catch {
      // The order can still be opened in WhatsApp when browser storage is unavailable.
    }

    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    setPreparedUrl(whatsappUrl);
  };

  const handleClearAll = () => {
    if (window.confirm('¿Querés vaciar tu pedido?')) {
      clearCart();
    }
  };

  return (
    <>
      <Navbar />

      <main className={"site-shell " + styles.page}>
        <header className={"site-band " + styles.heading}>
          <h1 className={styles.title}>Mi pedido</h1>
          <p className={styles.subtitle}>Revisá los productos y completá tus datos para pedir una cotización por WhatsApp.</p>
        </header>

        {cart.length > 0 && preparedUrl === whatsappUrl && (
          <div className={`glass-panel ${styles.successBox}`}>
            <MessageSquare className={styles.successIcon} size={32} aria-hidden="true" />
            <div>
              <h3>Pedido preparado</h3>
              <p>Revisá el mensaje en WhatsApp y envialo desde el chat.</p>
              <a href={preparedUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                Abrir WhatsApp de nuevo
              </a>
            </div>
          </div>
        )}

        {cart.length > 0 ? (
          <div className={styles.layout}>
            {/* Products List Column */}
            <div className={styles.listColumn}>
              <div className={styles.listHeader}>
                <h2>Productos en el pedido ({cart.length})</h2>
                <button onClick={handleClearAll} className={styles.clearAllBtn}>
                  Vaciar pedido
                </button>
              </div>

              <div className={styles.productsList}>
                {cart.map((item) => (
                  <div key={item.Codigo} className={`glass-panel ${styles.productRow}`}>
                    <div className={styles.imgWrapper}>
                      <ProductImage
                        code={item.Codigo}
                        remoteUrl={item.Url1}
                        alt={getCatalogName(item.Codigo, item.Descripcion)}
                        fallback={<span className={styles.imgPlaceholder} aria-hidden="true">{item.Familia?.[0] || 'G'}</span>}
                      />
                    </div>

                    <div className={styles.rowDetails}>
                      <span className={styles.rowCategory}>{item.Familia}</span>
                      <h3 className={styles.rowTitle}>
                        <Link href={`/producto/${item.Codigo}`}>{getCatalogName(item.Codigo, item.Descripcion)}</Link>
                      </h3>
                      <span className={styles.rowCode}>Cód: {item.Codigo} | Marca: {item.Marca || 'Genérica'}
                        {item.size && item.size !== 'Único' && ` | Talle: ${item.size}`}
                      </span>
                    </div>

                    <div className={styles.rowActions}>
                      <label className={styles.quantityField}>
                        Cantidad
                        <input
                          type="number"
                          min="1"
                          step="1"
                          inputMode="numeric"
                          aria-label={`Cantidad de ${getCatalogName(item.Codigo, item.Descripcion)}`}
                          value={getCartQuantity(item)}
                          onChange={(event) => setCartQuantity(item.Codigo, event.target.valueAsNumber)}
                        />
                      </label>
                      <button
                        onClick={() => removeFromCart(item.Codigo)}
                        className={styles.removeBtn}
                        title="Quitar"
                        aria-label={`Quitar ${getCatalogName(item.Codigo, item.Descripcion)} del pedido`}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Contact Form Column */}
            <div className={styles.formColumn}>
              <div className={`glass-panel ${styles.formCard}`}>
                <h2>Datos de contacto</h2>
                <p>Dejá tus datos para que puedan responderte sobre el pedido.</p>
                
                <form onSubmit={handleSubmit} className={styles.form}>
                  <div className={styles.formField}>
                    <label htmlFor="clientName">Nombre Completo *</label>
                    <input 
                      type="text" 
                      id="clientName" 
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Ej: Juan Pérez"
                      required
                    />
                  </div>

                  <div className={styles.formField}>
                    <label htmlFor="companyName">Empresa / Organización (Opcional)</label>
                    <input 
                      type="text" 
                      id="companyName" 
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Ej: Constructora S.A."
                    />
                  </div>

                  <div className={styles.formField}>
                    <label htmlFor="clientPhone">Teléfono de Contacto *</label>
                    <input 
                      type="tel" 
                      id="clientPhone" 
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      placeholder="Ej: 11 3456 7890"
                      required
                    />
                  </div>

                  <div className={styles.formField}>
                    <label htmlFor="notes">Notas / Mensaje Adicional (Opcional)</label>
                    <textarea 
                      id="notes" 
                      rows="4"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Ej. fecha en que necesitás el pedido o lugar de entrega"
                    ></textarea>
                  </div>

                  <button type="submit" className={`btn-primary ${styles.submitBtn}`}>
                    <Send size={18} />
                    <span>Abrir pedido en WhatsApp</span>
                  </button>
                </form>

                <div className={styles.formNotice}>
                  <ShieldAlert size={16} />
                  <span>Tu pedido queda guardado en este navegador. Los datos del formulario se incluyen en el mensaje de WhatsApp.</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className={`glass-panel ${styles.emptyCart}`}>
            <ShoppingCart size={48} className={styles.emptyIcon} />
            <h2>Tu pedido está vacío</h2>
            <p>Elegí los productos que necesitás en el catálogo para empezar tu pedido.</p>
            <Link href="/productos" className="btn-primary">
              Ver catálogo <ArrowRight size={16} />
            </Link>
          </div>
        )}
      </main>
    </>
  );
}
