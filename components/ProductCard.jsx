import Link from 'next/link';
import { ArrowUpRight, ImageOff } from 'lucide-react';
import { getCatalogName } from '@/lib/catalog-names';
import ProductImage from './ProductImage';
import styles from './ProductCard.module.css';

export default function ProductCard({ product }) {
  const variants = product.variants || [];
  const representative = variants.find(variant => variant.Codigo === product.defaultVariantCode) || variants[0] || product;
  const { Codigo: code, Url1: imageUrl } = representative;
  const displayName = getCatalogName(code, product.baseName || product.Descripcion);
  const detailUrl = "/producto/" + encodeURIComponent(code);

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
          <Link className={styles.detailLink} href={detailUrl} title={displayName}>
            {displayName}
          </Link>
        </h3>
        <span className={styles.code}>
          {variants.length > 1 ? variants.length + " variantes de talle" : "Cód. " + code}
        </span>
        <div className={styles.actionBtn} aria-hidden="true">Ver ficha <ArrowUpRight size={17} /></div>
      </div>
    </article>
  );
}
