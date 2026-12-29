import { brandsFor, categories } from '@/lib/collections';
import { cache } from 'react';
import Link from 'next/link';
import PrintSheet from '@/components/PrintSheet';
import { sheetLines } from '@/lib/product-sheet';
import Navbar from '@/components/Navbar';
import ProductImage from '@/components/ProductImage';
import DetailActions from '@/components/DetailActions';
import { getDbConnection, sql } from '@/lib/db';
import { getCatalogName } from '@/lib/catalog-names';
import { canonical, getSiteUrl } from '@/lib/site-url';
import { getProductNameAndSize, orderVariants, productIdentity } from '@/lib/product-variants';
import { Tag, Shield, Compass, ImageOff } from 'lucide-react';
import styles from './page.module.css';

// Server Component data fetching
const getProductDetails = cache(async (codigo) => {
  try {
    const pool = await getDbConnection();
    const result = await pool.request()
      .input('codigo', sql.VarChar, codigo)
      .query('SELECT Codigo, Familia, Rubro, Marca, Linea, Descripcion, Detalles, Url1, Url2 FROM Productos WHERE Codigo = @codigo AND Discontinuado = 0');
    
    const product = result.recordset[0];
    if (!product) return null;
    const { baseName, size } = getProductNameAndSize(product);
    const identity = productIdentity(product, baseName);
    const selected = { Codigo: product.Codigo, size };
    let variants = [selected];
    let canonicalCode = product.Codigo;
    if (size !== 'Único' || getSiteUrl()) {
      const siblings = await pool.request()
        .input('family', sql.VarChar, product.Familia)
        .input('category', sql.VarChar, product.Rubro)
        .input('brand', sql.VarChar, product.Marca)
        .input('line', sql.VarChar, product.Linea)
        .query("SELECT Codigo, Familia, Rubro, Marca, Linea, Descripcion FROM Productos WHERE Discontinuado = 0 AND COALESCE(Familia, '') = COALESCE(@family, '') AND COALESCE(Rubro, '') = COALESCE(@category, '') AND COALESCE(Marca, '') = COALESCE(@brand, '') AND COALESCE(Linea, '') = COALESCE(@line, '') ORDER BY Codigo");
      // Match the sitemap's ORDER BY Codigo even for duplicate one-size records.
      const matching = siblings.recordset.filter(row => productIdentity(row) === identity);
      canonicalCode = matching[0]?.Codigo ?? product.Codigo;
      if (size !== 'Único') {
        variants = orderVariants(matching.map(row => ({ Codigo: row.Codigo, size: getProductNameAndSize(row).size })));
        if (!variants.some(variant => variant.Codigo === product.Codigo)) variants = [selected, ...variants];
      }
    }
    return {
      ...product,
      canonicalCode,
      Descripcion: getCatalogName(product.Codigo, product.Descripcion),
      displayName: getCatalogName(product.Codigo, baseName),
      size,
      variants,
    };
  } catch (error) {
    console.error(`Error fetching product details for ${codigo}:`, error);
    return null;
  }
});

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const codigo = resolvedParams.codigo;
  const product = await getProductDetails(codigo);
  
  if (!product) {
    return {
      title: "Producto no encontrado",
      robots: { index: false, follow: true },
    };
  }

  return {
    ...canonical("/producto/" + encodeURIComponent(product.canonicalCode)),
    title: `${product.displayName}`,
    description: `Detalles técnicos del producto ${product.Descripcion} (${product.Marca}). Solicite cotización rápida de este artículo por WhatsApp.`,
  };
}

export default async function ProductDetailPage({ params }) {
  const resolvedParams = await params;
  const codigo = resolvedParams.codigo;
  const product = await getProductDetails(codigo);
  const lines = sheetLines(product?.Detalles);

  if (!product) {
    return (
      <>
        <Navbar />
        <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>
          <h2>Producto No Encontrado</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>
            El producto con código <strong>{codigo}</strong> no existe o ha sido discontinuado.
          </p>
        </div>
      </>
    );
  }

  const [brand] = brandsFor([product]);
  const category = categories.find(item => item.match(product));

  return (
    <>
      <Navbar />

      <main className={"site-shell " + styles.page}>
        <div className={styles.layout}>
          {/* Visual Column */}
          <div className={styles.imageColumn}>
            <div className={`glass-panel ${styles.imageCard}`}>
              <ProductImage
                code={product.Codigo}
                remoteUrl={product.Url1}
                alt={product.Descripcion}
                className={styles.image}
                loading="eager"
                fallback={
                  <div className={styles.placeholder}>
                    <ImageOff size={24} aria-hidden="true" />
                    <span>Sin foto</span>
                  </div>
                }
              />
            </div>
          </div>

          {/* Info Column */}
          <div className={styles.infoColumn}>
            <div className={styles.header}>
              <div className={styles.categoryRow}>
                <span className={styles.categoryBadge}>{product.Familia}</span>
                {category ? <Link className={styles.categoryBadge} href={'/categorias/' + category.slug}>{category.name}</Link>
                  : <span className={styles.categoryBadge}>{product.Rubro}</span>}
              </div>
              <h1 className={styles.title}>{product.displayName}</h1>
              <span className={styles.code}>Código de Artículo: <strong>{product.Codigo}</strong></span>
            </div>

            {/* Technical Specifications list */}
            <div className={`glass-panel ${styles.specsCard}`}>
              <div className={styles.specItem}>
                <Tag size={18} className={styles.specIcon} />
                <div className={styles.specText}>
                  <span>Marca:</span>
                  <strong>{brand ? <Link href={'/marcas/' + brand.slug}>{brand.name}</Link> : product.Marca || 'No Especificada'}</strong>
                </div>
              </div>
              <div className={styles.specItem}>
                <Compass size={18} className={styles.specIcon} />
                <div className={styles.specText}>
                  <span>Línea:</span>
                  <strong>{product.Linea || 'General'}</strong>
                </div>
              </div>
              <div className={styles.specItem}>
                <Shield size={18} className={styles.specIcon} />
                <div className={styles.specText}>
                  <span>Estado:</span>
                  <strong style={{ color: 'var(--accent-success)' }}>Disponible para Cotización</strong>
                </div>
              </div>
            </div>

            {product.size !== 'Único' && (
              <div className={styles.sizes}>
                <h2>Talles disponibles</h2>
                <div className={styles.sizeList}>
                  {product.variants.map(variant => (
                    <Link
                      key={variant.Codigo}
                      scroll={false}
                      href={"/producto/" + encodeURIComponent(variant.Codigo)}
                      aria-current={variant.Codigo === product.Codigo ? "page" : undefined}
                      aria-label={"Talle " + variant.size}
                    >
                      {variant.size}
                    </Link>
                  ))}
                </div>
              </div>
            )}
            <DetailActions product={product} />

            <a href="#ficha-tecnica" className={styles.sheetLink}>Ver ficha técnica ↓</a>
          </div>
        </div>

        <section id="ficha-tecnica" aria-labelledby="sheet-title" className={styles.sheet}>
          <div className={styles.sheetHead}>
            <div>
              <span>EXEMAC · SEGURIDAD INDUSTRIAL</span>
              <h2 id="sheet-title">Ficha técnica del catálogo</h2>
              <h3>{product.displayName}</h3>
            </div>
            <PrintSheet />
          </div>
          <dl className={styles.fields}>
            {[
              ['Código', product.Codigo], ['Marca', product.Marca], ['Línea', product.Linea],
              ['Familia', product.Familia], ['Rubro', product.Rubro],
              ['Talle seleccionado', product.size === 'Único' ? null : product.size],
            ].filter(([, value]) => String(value ?? '').trim()).map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
          <h3>Características y especificaciones</h3>
          {lines.length ? (
            <div className={styles.detailsText}>{lines.join('\n')}</div>
          ) : (
            <p className={styles.noDetails}>El catálogo todavía no incluye especificaciones adicionales para este código.</p>
          )}
          <p className={styles.note}>Datos del catálogo para el código seleccionado. Para confirmar usos, límites y certificaciones, solicitá la documentación del fabricante.</p>
          <a className={styles.sheetLink} href={'mailto:info@exemac.com.ar?subject=' + encodeURIComponent('Solicito ficha técnica del fabricante · ' + product.Codigo)}>Solicitar ficha del fabricante ↗</a>
        </section>
      </main>
    </>
  );
}
