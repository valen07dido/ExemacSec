import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Flame, HardHat, MapPin, MessageSquareText, RadioTower, ShieldCheck } from 'lucide-react';
import Navbar from '@/components/Navbar';
import BrandCarousel from '@/components/BrandCarousel';
import EquipmentViewer from '@/components/EquipmentViewer';
import { services } from '@/lib/services';
import { canonical, getSiteUrl } from '@/lib/site-url';
import { entries, categories as baseCategories, industries as baseIndustries } from '@/lib/collections';
import { readCatalog } from '@/lib/collection-data';
import styles from './page.module.css';

const icons = { shield: ShieldCheck, flame: Flame, height: HardHat, radio: RadioTower };
const origin = getSiteUrl();
export const metadata = canonical("/");

const exampleZones = ['Rosario y alrededores', 'Interior de Santa Fe', 'Otras provincias'];

export const revalidate = 3600;

export default async function Home() {
  const rows = await readCatalog().catch(() => {
    console.error('No se pudo cargar la selección del catálogo.');
    return [];
  });
  const categories = rows.length ? entries('categorias', rows) : baseCategories;
  const industries = rows.length ? entries('industrias', rows) : baseIndustries;
  const featuredBrands = entries('marcas', rows).filter(brand => brand.logo);

  return (
    <>
      <Navbar />
      <main>
        {origin && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org", "@type": "Organization", name: "Exemac Seguridad Industrial",
            url: origin, logo: new URL("/exemac-horizontal.png", origin).href,
          }).replace(/</g, "\\u003c") }} />
        )}
        <section className={styles.hero} aria-labelledby="hero-title">
          <Image
            className={styles.heroImage}
            src="/inspeccion-industrial.webp"
            alt="Dos trabajadores con equipos de protección personal inspeccionan maquinaria en una planta industrial"
            fill
            preload
            sizes="100vw"
          />
          <div className={"site-shell " + styles.heroGrid}>
            <div className={styles.heroCopy}>
              <h1 id="hero-title">Seguridad industrial <span>para tu empresa</span></h1>
              <p>Equipos de protección personal, calzado y ropa de trabajo. Asesoramiento técnico en planta para la industria.</p>
              <div className={styles.actions}>
                <Link className="btn-primary" href="/productos">Explorar catálogo <ArrowRight size={18} aria-hidden="true" /></Link>
                <a className="btn-secondary" href="#servicios">Asesoramiento en planta</a>
                <a href="#exemac-ia" className={styles.assistantLink} aria-haspopup="dialog">
                  <MessageSquareText size={17} aria-hidden /> Consultar a EXEMAC IA
                </a>
              </div>
            </div>
          </div>
        </section>

        <section id="categorias" className={styles.section}>
          <div className="site-shell">
            <div className={styles.headingRow}>
              <h2>Productos por categoría</h2>
              <Link className={styles.textLink} href="/productos">Ver catálogo completo <ArrowUpRight size={17} aria-hidden="true" /></Link>
            </div>
            {categories.length > 0 && (
              <div className={styles.categoryGrid}>
                {categories.map(category => (
                  <Link key={category.slug} prefetch={false} href={"/categorias/" + category.slug}>
                    {category.name} <ArrowUpRight size={18} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        <section id="industrias" className={styles.section}>
          <div className="site-shell">
            <div className={styles.headingRow}>
              <h2>Soluciones por industria</h2>
              <Link className={styles.textLink} href="/industrias">Ver industrias <ArrowUpRight size={17} aria-hidden /></Link>
            </div>
            <div className={styles.categoryGrid}>
              {industries.map(item => (
                <Link key={item.slug} href={'/industrias/' + item.slug} prefetch={false}>
                  {item.name} <ArrowUpRight size={18} aria-hidden />
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section id="servicios" className={styles.section}>
          <div className={"site-shell " + styles.serviceLayout}>
            <div className={styles.serviceIntro}>
              <h2>Asesoramiento en planta</h2>
              <a href="#contacto" className={styles.textLink}>Consultar por un servicio <ArrowUpRight size={17} aria-hidden="true" /></a>
            </div>
            <div className={styles.serviceVisual}><EquipmentViewer /></div>
            <div className={styles.serviceGrid}>
              {services.map(({ slug, shortTitle, description, Icon }) => {
                const Symbol = icons[Icon];
                return (
                  <article key={slug} className={styles.service}>
                    <Symbol size={27} aria-hidden="true" />
                    <h3>{shortTitle}</h3>
                    <p>{description}</p>
                    <Link className={styles.textLink} href={"/servicios/" + slug}>Ver servicio <ArrowUpRight size={16} aria-hidden="true" /></Link>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="quienes-somos" className={styles.section}>
          <div className={"site-shell " + styles.about}>
            <div>
              <h2>Quiénes somos</h2>
              <p>En Exemac trabajamos con equipos de protección personal y soluciones de seguridad industrial. Acompañamos a empresas y equipos de trabajo en la elección de equipamiento para sus tareas en planta.</p>
            </div>
            <div>
              <h3>Nuestra historia</h3>
              <p>La historia de Exemac se cuenta desde el trabajo con talleres y plantas industriales, con foco en la protección de quienes hacen posible cada operación.</p>
              <p className={styles.note}>Reseña preliminar, pendiente de validar con el equipo.</p>
            </div>
          </div>
        </section>

        <section id="marcas" className={styles.section}>
          <div className="site-shell">
            <div className={styles.headingRow}>
              <h2>Marcas con las que trabajamos</h2>
              <Link className={styles.textLink} href="/marcas">Ver todas las marcas <ArrowUpRight size={17} aria-hidden /></Link>
            </div>
            {featuredBrands.length > 0 && <BrandCarousel brands={featuredBrands} />}
          </div>
        </section>

        <section id="contacto" className={styles.section}>
          <div className="site-shell">
            <div className={styles.headingRow}><h2>Contacto por zona</h2></div>
            <p className={styles.note}>Zonas de ejemplo. Por ahora todas las consultas llegan al correo general.</p>
            <div className={styles.contactGrid}>
              {exampleZones.map(zone => (
                <article key={zone} className={styles.contact}>
                  <MapPin size={20} aria-hidden="true" />
                  <h3>{zone}</h3>
                  <a href={"mailto:info@exemac.com.ar?subject=" + encodeURIComponent("Consulta comercial · " + zone)}>
                    Consultar por esta zona <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="como-pedir" className={styles.section}>
          <div className={"site-shell " + styles.about}>
            <div>
              <h2>Cómo hacer un pedido</h2>
              <p>Agregá productos desde EXEMAC IA o desde la ficha de cada artículo. Revisá los talles y las cantidades en Mi pedido y pedí tu cotización por WhatsApp.</p>
            </div>
            <div className={styles.actions}>
              <Link href="/productos" className="btn-primary">Ver productos <ArrowRight size={18} aria-hidden="true" /></Link>
              <Link href="/consulta" className="btn-secondary">Mi pedido</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={"site-shell " + styles.footerContent}>
          <Image src="/exemac-vertical.png" width={100} height={100} alt="Exemac Seguridad Industrial" />
          <div>
            <a href="mailto:info@exemac.com.ar">info@exemac.com.ar</a>
            <span>Villa Gobernador Gálvez, Santa Fe</span>
          </div>
        </div>
      </footer>
    </>
  );
}
