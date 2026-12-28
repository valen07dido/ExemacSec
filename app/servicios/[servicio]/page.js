import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import Navbar from '@/components/Navbar';
import { services } from '@/lib/services';
import { canonical } from '@/lib/site-url';
import styles from './page.module.css';

export function generateStaticParams() {
  return services.map(({ slug }) => ({ servicio: slug }));
}

export async function generateMetadata({ params }) {
  const { servicio } = await params;
  const entry = services.find(item => item.slug === servicio);
  if (!entry) return {};
  return {
    title: entry.title,
    description: entry.description,
    ...canonical('/servicios/' + entry.slug),
  };
}

export default async function ServicePage({ params }) {
  const { servicio } = await params;
  const entry = services.find(item => item.slug === servicio);
  if (!entry) notFound();

  return (
    <>
      <Navbar />
      <main className={"site-shell " + styles.page}>
        <Link href="/#servicios" className={styles.back}><ArrowLeft size={17} aria-hidden="true" /> Todos los servicios</Link>
        <header className={styles.heading}>
          <h1>{entry.title}</h1>
          <p>{entry.description}</p>
        </header>
        <section className={styles.content}>
          <h2>Qué podemos revisar con tu equipo</h2>
          <ul>{entry.topics.map(topic => <li key={topic}>{topic}</li>)}</ul>
          <a className="btn-primary" href={"mailto:info@exemac.com.ar?subject=" + encodeURIComponent(entry.title)}>
            Consultar por este servicio <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        </section>
        <Link href="/productos" className={styles.back}>Explorar el catálogo <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </main>
    </>
  );
}
