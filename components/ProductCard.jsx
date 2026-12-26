'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { Check, ImageOff, ShoppingCart } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { getCatalogName } from '@/lib/catalog-names';
import ProductImage from './ProductImage';
import styles from './ProductCard.module.css';

export default function ProductCard({ product }) {
  const { cart, addToCart, removeFromCart } = useCart();
  const sizeId = useId();
  const variants = product.variants || [];
  const initialVariant = variants.find((variant) => variant.Codigo === product.defaultVariantCode) ||
    variants[0] || { Codigo: product.Codigo, Descripcion: product.Descripcion, Url1: product.Url1, size: 'Único' };
  const [selectedVariant, setSelectedVariant] = useState(initialVariant);
  const { Codigo: code, Url1: imageUrl, size } = selectedVariant;
  const displayName = getCatalogName(code, product.baseName || product.Descripcion);
  const isAdded = cart.some((item) => item.Codigo === code);

  function toggleOrderItem() {
    if (isAdded) {
      removeFromCart(code);
    } else {
      addToCart({
        ...product,
        Codigo: code,
        Descripcion: getCatalogName(code, selectedVariant.Descripcion),
        Url1: imageUrl,
        size,
      });
    }
  }

  return (
    <article className={'glass-panel ' + styles.card}>
      <div className={styles.imageContainer}>
        <ProductImage
          code={code}
          remoteUrl={imageUrl}
          alt={displayName}
          className={styles.image}
          fallback={
            <div className={styles.placeholder}>
              <ImageOff aria-hidden="true" size={20} />
              <span>Sin foto</span>
            </div>
          }
        />
      </div>

      <div className={styles.info}>
        <div className={styles.meta}>
          <span className={styles.category}>{product.Rubro || product.Familia}</span>
          {product.Marca && <span className={styles.brand}>{product.Marca}</span>}
        </div>
        <h3 className={styles.title}>
          <Link className={styles.detailLink} href={'/producto/' + encodeURIComponent(code)} title={displayName}>
            {displayName}
          </Link>
        </h3>
        <span className={styles.code}>
          Cód. {code}
          {variants.length <= 1 && size !== 'Único' && ' · Talle: ' + size}
        </span>

        {variants.length > 1 && (
          <div className={styles.variantSelector}>
            <label htmlFor={sizeId}>Talle / medida</label>
            <select
              id={sizeId}
              value={code}
              onChange={(event) => setSelectedVariant(variants.find((variant) => variant.Codigo === event.target.value))}
              className={styles.select}
            >
              {variants.map((variant) => (
                <option key={variant.Codigo} value={variant.Codigo}>{variant.size}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className={styles.actionContainer}>
        <button
          className={styles.actionBtn + (isAdded ? ' ' + styles.addedBtn : '')}
          onClick={toggleOrderItem}
          aria-pressed={isAdded}
        >
          {isAdded ? <Check size={17} aria-hidden="true" /> : <ShoppingCart size={17} aria-hidden="true" />}
          {isAdded ? 'Quitar del pedido' : 'Agregar al pedido'}
        </button>
      </div>
    </article>
  );
}
