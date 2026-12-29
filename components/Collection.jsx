import EquipmentViewer from './EquipmentViewer';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, ChevronRight, ArrowRight, ArrowLeft } from 'lucide-react';
import DirectoryNav from './DirectoryNav';
import Navbar from '@/components/Navbar';
import ProductCard from '@/components/ProductCard';
import { sections } from '@/lib/collections';
import { services } from '@/lib/services';
import { getSiteUrl } from '@/lib/site-url';
import { routeData } from '@/lib/collection-data';
import styles from './Collection.module.css';

function Logo({ item }) {
  return <span className={item.dark ? styles.dark : styles.light}>
    <Image src={item.logo} alt="" width={180} height={74} />
  </span>;
}

function Pager({ page, pages, path }) {
  const href = n => path + (n === 1 ? '' : '?page=' + n);
  return pages > 1 && <nav aria-label="Páginas de productos" className={styles.pager}>
    {page > 1 && <Link href={href(page - 1)}><ArrowLeft size={16} /> Anterior</Link>}
    <span>{page} / {pages}</span>
    {page < pages && <Link href={href(page + 1)}>Siguiente <ArrowRight size={16} /></Link>}
  </nav>;
}

export default async function Collection(props) {
  const data = await routeData(props);
  const { section, name, intro, links, products, related, slug } = data;
  const industry = section === 'industrias';
  const service = services.find(item => item.slug === (data.service || 'higiene-y-seguridad'));
  const crumbs = [['Inicio','/'],[sections[section].name,'/' + section]];
  if (slug) crumbs.push([name, data.path]);
  const origin = getSiteUrl();
  const schema = origin && { '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: crumbs.map(([label, path], i) => ({
      '@type': 'ListItem', position: i+1, name: label, item: origin + path,
    })) };
  return <>
    <Navbar />
    <main className={'site-shell ' + styles.main}>
      {schema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />}
      <nav aria-label="Ruta de navegación" className={styles.crumbs}>
        {crumbs.map(([text, url], i) => i === crumbs.length - 1
          ? <span key={url} aria-current="page">{text}</span>
          : <Link key={url} href={url}>{text} <ChevronRight size={14} /></Link>)}
      </nav>
      <header className={styles.hero}>
        <Image src={['soldadura','metalurgia','guantes-de-seguridad','proteccion-ocular-y-facial'].includes(slug) ? '/soldadura-industrial.webp' : '/inspeccion-industrial.webp'} alt="" fill preload sizes="(max-width: 1280px) 100vw, 1224px" />
        <div className={styles.copy}>
          <span>{slug ? sections[section].name : 'Exemac · Seguridad industrial'}</span>
          <h1>{name}</h1>
          <p>{intro}</p>
        </div>
        {section === 'categorias' && slug && <EquipmentViewer category={slug} />}
        {data.logo && <Logo item={data} />}
      </header>
      {links ? <div className={styles.directory}>{links.map(item =>
        <Link key={item.slug} href={'/' + section + '/' + item.slug} prefetch={false}>
          {item.logo && <Logo item={item} />}
          {item.name}<ArrowUpRight size={20} />
        </Link>)}</div> : <>
        <div className={styles.heading}>
          <h2>{industry ? 'Productos para consultar' : 'Productos'} <span>({data.total})</span></h2>
          <Link href="/productos">Catálogo completo <ArrowUpRight size={16} /></Link>
        </div>
        {industry && <p className={styles.note}>La selección es orientativa. Confirmá con el equipo técnico los requisitos de cada puesto antes de elegir el equipo.</p>}
        <div className={styles.products}>{products.map(product => <ProductCard key={product.id} product={product} />)}</div>
        <Pager {...data} />
        {related.length > 0 && <section className={styles.related}>
          <h2>{section === 'categorias' ? 'Marcas de la categoría' : 'Categorías relacionadas'}</h2>
          <div className={styles.nav}>{related.map(item =>
            <Link key={item.slug} prefetch={false} href={(section === 'categorias' ? '/marcas/' : '/categorias/') + item.slug}>{item.name} <ArrowUpRight size={16} /></Link>)}</div>
        </section>}
      </>}
      <aside className={styles.help}>
        <div><h2>Asesoramiento en planta</h2><Link href={'/servicios/' + service.slug}>{service.shortTitle} <ArrowUpRight size={16} /></Link></div>
        <Link className="btn-primary" href="/#contacto">Contactar a Exemac <ArrowRight size={17} /></Link>
      </aside>
      <DirectoryNav />
    </main>
  </>;
}
