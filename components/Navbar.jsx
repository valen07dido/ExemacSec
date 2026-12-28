'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { ShoppingCart, Menu, X, MessageSquareText } from 'lucide-react';
import styles from './Navbar.module.css';

const navigation = [
  { href: '/', label: 'Inicio' },
  { href: '/#quienes-somos', label: 'Quiénes somos' },
  { href: '/#servicios', label: 'Servicios' },
  { href: '/productos', label: 'Catálogo' },
  { href: '/#marcas', label: 'Marcas' },
  { href: '/#contacto', label: 'Contacto' },
];

export default function Navbar() {
  const { cart } = useCart();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const toggleMenu = () => setIsOpen(!isOpen);

  return (
    <header className={styles.header} data-storefront-header>
      <div className={`container ${styles.navbar}`}>
        <Link href="/" className={styles.logo}>
          <Image src="/exemac-horizontal.png" width={192} height={93} alt="Exemac Seguridad Industrial" />
        </Link>

        {/* Desktop Nav */}
        <nav className={styles.desktopNav}>
          {navigation.map(({ href, label }) => (
            href.startsWith('/#') ? (
              <a key={href} href={href} className={styles.link}>{label}</a>
            ) : (
              <Link key={href} href={href} className={pathname === href ? styles.activeLink : styles.link}>
                {label}
              </Link>
            )
          ))}
          <Link href="/consulta" className={`${styles.cartBtn} ${pathname === '/consulta' ? styles.activeCart : ''}`}>
            <ShoppingCart size={20} />
            <span>Mi pedido</span>
            {cart.length > 0 && <span className={styles.badge}>{cart.length}</span>}
          </Link>
        </nav>

        {pathname !== '/consulta' && !pathname.startsWith('/admin') && (
          <a href="#exemac-ia" className={styles.mobileAssistant} aria-haspopup="dialog"
            aria-label="Consultar a EXEMAC IA" onClick={() => setIsOpen(false)}>
            <MessageSquareText size={19} aria-hidden="true" />
            <span>IA</span>
          </a>
        )}
        <button className={styles.mobileToggle} onClick={toggleMenu} aria-label="Menú" aria-expanded={isOpen}>
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className={styles.mobileDrawer}>
          <nav className={styles.mobileNav}>
            {navigation.map(({ href, label }) => (
              href.startsWith('/#') ? (
                <a key={href} href={href} className={styles.mobileLink} onClick={toggleMenu}>{label}</a>
              ) : (
                <Link key={href} href={href} className={pathname === href ? styles.mobileActiveLink : styles.mobileLink} onClick={toggleMenu}>
                  {label}
                </Link>
              )
            ))}
            <Link href="/consulta" className={styles.mobileCartBtn} onClick={toggleMenu}>
              <ShoppingCart size={22} />
              <span>Mi pedido</span>
              {cart.length > 0 && <span className={styles.mobileBadge}>{cart.length}</span>}
            </Link>
          </nav>
        </div>
      )}

      {/* Hidden Admin Link */}
      <Link 
        href="/admin/login" 
        style={{ position: 'fixed', bottom: 0, right: 0, width: '40px', height: '40px', opacity: 0, zIndex: 9999 }}
        aria-label="Admin Login"
        title="Admin"
      />
    </header>
  );
}
