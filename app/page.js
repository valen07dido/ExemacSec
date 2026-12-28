import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Flame, HardHat, MapPin, MessageSquareText, RadioTower, ShieldCheck } from 'lucide-react';
import Navbar from '@/components/Navbar';
import BrandCarousel from '@/components/BrandCarousel';
import ScrollGlove from '@/components/ScrollGlove';
import { services } from '@/lib/services';
import { canonical, getSiteUrl } from '@/lib/site-url';
import { getDbConnection } from '@/lib/db';
import styles from './page.module.css';

const icons = { shield: ShieldCheck, flame: Flame, height: HardHat, radio: RadioTower };
const logoBrands = [
  { name: "De Pascale", value: "De Pascale", logo: "/marcas/de-pascale.png" },
  { name: "Libus", value: "Libus", logo: "/marcas/libus.png", dark: true },
  { name: "Ombú", value: "Ombú", logo: "/marcas/ombu.png", dark: true },
  { name: "Gamisol", value: "Gamisol", logo: "/marcas/gamisol.png", dark: true },
  { name: "Bracol", value: "Bracol", logo: "/marcas/bracol.png" },
  { name: "Worksafe", value: "worksafe", logo: "/marcas/worksafe.png", dark: true },
];

const origin = getSiteUrl();
export const metadata = {
  ...canonical("/"),
  ...(origin ? { openGraph: { type: "website", url: origin, siteName: "Exemac", images: ["/inspeccion-industrial.webp"] } } : {}),
};

const exampleZones = ['Rosario y alrededores', 'Interior de Santa Fe', 'Otras provincias'];

async function getCatalogHighlights() {
  try {
    const pool = await getDbConnection();
    const [categories, brands] = await Promise.all([
      pool.request().query("SELECT TOP (12) Rubro AS Nombre, COUNT(*) AS Cantidad FROM Productos WHERE Discontinuado = 0 AND Rubro IS NOT NULL AND LTRIM(RTRIM(Rubro)) <> '' GROUP BY Rubro ORDER BY Cantidad DESC, Rubro"),
      pool.request().query("SELECT Marca AS Nombre, COUNT(*) AS Cantidad FROM Productos WHERE Discontinuado = 0 AND Marca IS NOT NULL AND LTRIM(RTRIM(Marca)) <> '' GROUP BY Marca ORDER BY Cantidad DESC, Marca"),
    ]);
    return {
      categories: categories.recordset.map(row => row.Nombre),
      brands: brands.recordset.map(row => row.Nombre),
    };
  } catch (error) {
    console.error('No se pudo cargar la selección del catálogo:', error);
    return { categories: [], brands: [] };
  }
}

export default async function Home() {
  const { categories, brands } = await getCatalogHighlights();
  const featuredBrands = logoBrands.filter(brand => brands.includes(brand.value));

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
                {process.env.NODE_ENV === 'development' && (
                  <a href="#exemac-ia" className={styles.assistantLink} aria-haspopup="dialog">
                    <MessageSquareText size={17} aria-hidden /> Consultar a EXEMAC IA
                  </a>
                )}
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
                  <Link key={category} href={"/productos?category=" + encodeURIComponent(category)}>
                    {category} <ArrowUpRight size={18} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        <section id="servicios" className={styles.section}>
          <div className={"site-shell " + styles.serviceLayout}>
            <div className={styles.serviceIntro}>
              <h2>Asesoramiento en planta</h2>
              <a href="#contacto" className={styles.textLink}>Consultar por un servicio <ArrowUpRight size={17} aria-hidden="true" /></a>
            </div>
            <div className={styles.serviceVisual}><ScrollGlove /></div>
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
            </div>
            <BrandCarousel brands={featuredBrands} />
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
              <p>Entrá a la ficha del producto, elegí el talle y agregalo al pedido. Después ajustá cantidades y enviá la solicitud de cotización por WhatsApp.</p>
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
