import React from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import ProductCard from '@/components/ProductCard';
import { getDbConnection } from '@/lib/db';
import { Search, ArrowRight, ShieldCheck, MessageCircle, ClipboardList } from 'lucide-react';
import styles from './page.module.css';

// Server Component fetching data directly
async function getHomeData() {
  try {
    const pool = await getDbConnection();
    
    // 1. Get active web families
    const familiesResult = await pool.request().query(
      'SELECT Descripcion FROM FamiliasWeb WHERE Mostrar = 1 ORDER BY Descripcion'
    );
    const families = familiesResult.recordset.map(row => row.Descripcion);
    
    // 2. Get featured products from WebHome
    const featuredResult = await pool.request().query(
      `SELECT p.Codigo, p.Familia, p.Rubro, p.Marca, p.Descripcion, p.Detalles, p.Url1, p.Url2 
       FROM WebHome w 
       INNER JOIN Productos p ON w.Codigo = p.Codigo 
       WHERE p.Discontinuado = 0 
       ORDER BY w.Orden ASC`
    );
    const featuredProducts = featuredResult.recordset;

    // 3. Get SlideShow slides
    const slideshowResult = await pool.request().query(
      'SELECT Familia, Orden, Titulo, Texto, Url FROM SlideShow ORDER BY Orden ASC'
    );
    const slides = slideshowResult.recordset;

    return { families, featuredProducts, slides };
  } catch (error) {
    console.error('Error fetching home data directly from DB:', error);
    return { families: [], featuredProducts: [], slides: [] };
  }
}

export default async function Home() {
  const { families, featuredProducts, slides } = await getHomeData();

  // Curated fallback slides if titles/texts are empty in database
  const getSlideContent = (slide, index) => {
    const fallbacks = [
      {
        title: "Protección a tu Medida",
        text: "Elementos de protección personal certificados para todo tipo de industrias.",
      },
      {
        title: "Calzado de Seguridad Premium",
        text: "Durabilidad, tracción y confort para jornadas de trabajo exigentes.",
      },
      {
        title: "Indumentaria Técnica Profesional",
        text: "Ropa de trabajo diseñada para resistir el desgaste y proteger al operario.",
      }
    ];

    const fallback = fallbacks[index % fallbacks.length];
    return {
      title: slide.Titulo || fallback.title,
      text: slide.Texto || fallback.text,
      familia: slide.Familia || "EPP"
    };
  };

  return (
    <>
      <Navbar />
      
      {/* Hero / Presentation */}
      <section className={styles.heroSection}>
        <div className={`site-shell ${styles.heroContainer}`}>
          <div className={"site-band " + styles.heroText}>
            <h1 className={styles.heroTitle}>
              Equipamiento para trabajar con seguridad
            </h1>
            <p className={styles.heroSubtitle}>
              Encontrá protección personal, calzado de seguridad y ropa de trabajo. Armá tu pedido online y pedí una cotización por WhatsApp.
            </p>

            <div className={styles.heroActions}>
              <Link href="/productos" className="btn-primary">Ver catálogo <ArrowRight size={16} /></Link>
              <a href="#como-pedir" className="btn-secondary">Cómo hacer un pedido</a>
            </div>

            {/* Quick Search Form */}
            <form action="/productos" method="GET" className={styles.searchForm}>
              <div className={styles.searchInputWrapper}>
                <Search className={styles.searchIcon} size={20} />
                <input 
                  type="text" 
                  name="search" 
                  aria-label="Buscar productos en el catálogo"
                  placeholder="Buscar guantes, calzado, arneses…"
                  className={styles.searchInput}
                  required
                />
              </div>
              <button type="submit" className="btn-primary">
                Buscar
              </button>
            </form>
          </div>

          <section id="quienes-somos" aria-labelledby="quienes-somos-titulo" className={`${styles.heroStats} ${styles.anchorSection}`}>
            <div className="glass-panel">
              <h2 id="quienes-somos-titulo">Quiénes somos</h2>
              <p>Somos un emprendimiento familiar dedicado a equipar a quienes trabajan en talleres, obras e industrias.</p>
              <h3>Nuestra historia</h3>
              <p>Empezamos atendiendo a talleres de la zona con una pequeña selección de guantes y calzado. Los pedidos de los primeros clientes nos llevaron a sumar ropa de trabajo y equipos de protección para distintos oficios.</p>
              <p className={styles.exampleNote}>Presentación de ejemplo para revisar antes de publicar.</p>
            </div>
          </section>

        </div>
      </section>

      <section id="servicios" aria-labelledby="servicios-titulo" className={`${styles.servicesSection} ${styles.anchorSection}`}>
        <div className="site-shell">
          <h2 id="servicios-titulo" className={styles.sectionTitle}>Servicios</h2>
          <p className={styles.sectionSubtitle}>Propuesta de servicios de ejemplo, pendiente de confirmar.</p>
          <div className={styles.servicesGrid}>
            <article className={`glass-panel ${styles.stepCard}`}>
              <ShieldCheck className={styles.statIcon} size={28} aria-hidden="true" />
              <h3>Equipamiento para equipos de trabajo</h3>
              <p>Elementos de protección personal, ropa de trabajo y calzado para distintos puestos y tareas.</p>
            </article>
            <article className={`glass-panel ${styles.stepCard}`}>
              <MessageCircle className={styles.statIcon} size={28} aria-hidden="true" />
              <h3>Orientación para elegir productos</h3>
              <p>Consultas sobre modelos, talles y opciones según el tipo de trabajo.</p>
            </article>
            <article className={`glass-panel ${styles.stepCard}`}>
              <ClipboardList className={styles.statIcon} size={28} aria-hidden="true" />
              <h3>Cotizaciones de pedidos</h3>
              <p>Armá la lista con lo que necesita tu equipo y enviala por WhatsApp para consultar precio y disponibilidad.</p>
            </article>
          </div>
        </div>
      </section>

      {/* Featured Categories (FamiliasWeb) */}
      {families.length > 0 && (
        <section className={styles.categoriesSection}>
          <div className="site-shell">
            <h2 className={styles.sectionTitle}>Categorías Principales</h2>
            <p className={styles.sectionSubtitle}>
              Explorá el catálogo por tipo de protección.
            </p>
            
            <div className={styles.categoriesGrid}>
              {families.map((family) => (
                <Link 
                  key={family} 
                  href={`/productos?family=${encodeURIComponent(family)}`}
                  className={`glass-panel glass-panel-hover ${styles.categoryCard}`}
                >
                  <div className={styles.categoryInfo}>
                    <h3>{family}</h3>
                    <span className={styles.exploreLink}>
                      Ver productos <ArrowRight size={16} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Interactive Slideshow / Banner */}
      {slides.length > 0 && (
        <section className={styles.sliderSection}>
          <div className="site-shell">
            <h2 className={styles.sectionTitle}>Nuestras Líneas Destacadas</h2>
            <div className={styles.sliderContainer}>
              {slides.slice(0, 3).map((slide, idx) => {
                const content = getSlideContent(slide, idx);
                return (
                  <div 
                    key={idx} 
                    className={`glass-panel ${styles.slide}`}
                  >
                    <div className={styles.slideContent}>
                      <span className={styles.slideLabel}>{content.familia}</span>
                      <h3>{content.title}</h3>
                      <p>{content.text}</p>
                      <Link 
                        href={`/productos?family=${encodeURIComponent(content.familia)}`} 
                        className="btn-secondary"
                        style={{ alignSelf: 'flex-start', marginTop: '16px' }}
                      >
                        Ver esta Línea
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Featured Products (WebHome) */}
      {featuredProducts.length > 0 && (
        <section className={styles.featuredSection}>
          <div className="site-shell">
            <div className={styles.featuredHeader}>
              <div>
                <h2 className={styles.sectionTitle}>Productos Destacados</h2>
                <p className={styles.sectionSubtitle}>
                  Selección de equipos recomendados para alta seguridad laboral.
                </p>
              </div>
              <Link href="/productos" className={styles.viewAllBtn}>
                Ver Todo el Catálogo <ArrowRight size={16} />
              </Link>
            </div>
            
            <div className="product-grid">
              {featuredProducts.map((product) => (
                <ProductCard key={product.Codigo} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section id="como-pedir" aria-labelledby="como-pedir-titulo" className={`${styles.howItWorksSection} ${styles.anchorSection}`}>
        <div className="site-shell">
          <h2 id="como-pedir-titulo" className={styles.sectionTitle}>Cómo hacer un pedido</h2>
          <ol className={styles.stepsGrid}>
            <li className={styles.stepCard}>
              <h3>Elegí los productos</h3>
              <p>Buscá por nombre o código, elegí el talle si corresponde y agregá los productos al pedido.</p>
            </li>
            <li className={styles.stepCard}>
              <h3>Revisá las cantidades</h3>
              <p>Ajustá las unidades, completá tus datos y sumá una nota si necesitás aclarar algo.</p>
            </li>
            <li className={styles.stepCard}>
              <h3>Envialo por WhatsApp</h3>
              <p>Abrí el mensaje con tu lista y envialo en el chat para consultar precio y disponibilidad.</p>
            </li>
          </ol>
          <div className={styles.orderActions}>
            <Link href="/productos" className="btn-primary">Empezar un pedido <ArrowRight size={16} /></Link>
            <Link href="/consulta" className="btn-secondary">Ver mi pedido</Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={`site-shell ${styles.footerContainer}`}>
          <div className={styles.footerBrand}>
            <h2>EXEMAC</h2>
            <p>Soluciones integrales de protección laboral y seguridad industrial.</p>
          </div>
          <div className={styles.footerContact}>
            <h3>Contacto Directo</h3>
            <p><a href="mailto:info@exemac.com.ar">info@exemac.com.ar</a></p>
            <p>Web: exemac.com.ar</p>
          </div>
        </div>
        <div className={styles.footerBottom}>
          <div className="site-shell">
            <p>&copy; {new Date().getFullYear()} EXEMAC Seguridad. Todos los derechos reservados.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
