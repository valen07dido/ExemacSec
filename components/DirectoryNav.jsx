import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { sections } from '@/lib/collections';
import styles from './Collection.module.css';

export default function DirectoryNav() {
  return <nav aria-label="Explorar catálogo" className={styles.nav}>
    {Object.entries(sections).map(([key, item]) => <Link key={key} href={'/' + key}>{item.name} <ArrowUpRight size={16} /></Link>)}
  </nav>;
}
