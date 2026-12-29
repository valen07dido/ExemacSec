import { cache } from 'react';
import { notFound } from 'next/navigation';
import { getDbConnection } from '@/lib/db';
import { brandSlug, categories, entries, sections } from '@/lib/collections';
import { groupProducts, getLocalPhotoCodes } from '@/lib/catalog-groups';
import { canonical } from '@/lib/site-url';

export const readCatalog = cache(async () => {
  const pool = await getDbConnection();
  const { recordset } = await pool.request().query(
    'SELECT Codigo, Familia, Rubro, Marca, Linea, Descripcion, Url1 FROM Productos WHERE Discontinuado = 0 ORDER BY Descripcion, Codigo'
  );
  return recordset;
});

export const collection = cache(async (section, slug, page) => {
  if (!Object.hasOwn(sections, section)) notFound();
  const rows = await readCatalog();
  const links = entries(section, rows);
  const root = '/' + section;
  if (!slug) return { ...sections[section], section, path: root, links };
  const entry = links.find(item => item.slug === slug);
  if (!entry) notFound();
  const selected = rows.filter(row => section === 'marcas' ? brandSlug(row.Marca) === slug : entry.match(row));
  const products = groupProducts(selected, await getLocalPhotoCodes());
  const size = 12;
  const pages = Math.ceil(products.length / size);
  if (!Number.isSafeInteger(page) || page < 1 || page > pages) notFound();
  const path = root + '/' + slug;
  const related = categories.filter(cat => entry.related ? entry.related.includes(cat.slug) : selected.some(cat.match));
  const examples = related.map(cat => cat.name.toLowerCase()).slice(0, 3);
  const intro = entry.intro || 'Explorá el catálogo de ' + entry.name + ' en Exemac. ' +
    (examples.length ? 'En esta selección vas a encontrar ' + new Intl.ListFormat('es').format(examples) + '. ' : '') +
    'Abrí la ficha para consultar por código o agregar el artículo a tu pedido.';
  return { ...entry, section, path, page, pages, intro, total: products.length,
    products: products.slice((page - 1) * size, page * size),
    related: section === 'categorias' ? entries('marcas', selected) : related,
  };
});


export async function routeData({ params, searchParams }) {
  const { seccion, slug } = await params;
  const query = await searchParams;
  return collection(seccion, slug, Number(query?.page ?? 1));
}

export async function collectionMetadata(props) {
  const data = await routeData(props);
  const prefix = data.section === 'industrias' && data.slug ? 'Seguridad industrial para ' : '';
  const title = prefix + data.name + (data.page > 1 ? ' · Página ' + data.page : '');
  const url = data.path + (data.page > 1 ? '?page=' + data.page : '');
  const meta = canonical(url);
  return { ...meta, title, description: data.intro,
    ...(meta.openGraph && { openGraph: { ...meta.openGraph, title, description: data.intro } }) };
}
