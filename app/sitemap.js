import { entries, sections } from '@/lib/collections';
import { getDbConnection } from '@/lib/db';
import { productIdentity } from '@/lib/product-variants';
import { services } from '@/lib/services';
import { getSiteUrl } from '@/lib/site-url';

export const revalidate = 3600;

export default async function sitemap() {
  const origin = getSiteUrl();
  if (!origin) return [];
  const paths = ['/', '/productos', ...services.map(({ slug }) => '/servicios/' + slug)];
  try {
    const pool = await getDbConnection();
    const { recordset } = await pool.request().query(
      'SELECT Codigo, Familia, Rubro, Marca, Linea, Descripcion FROM Productos WHERE Discontinuado = 0 ORDER BY Codigo'
    );
    for (const section of Object.keys(sections)) {
      paths.push('/' + section);
      for (const { slug } of entries(section, recordset)) paths.push('/' + section + '/' + slug);
    }
    const grouped = new Set();
    for (const row of recordset) {
      const key = productIdentity(row);
      if (grouped.has(key)) continue;
      grouped.add(key);
      paths.push('/producto/' + encodeURIComponent(row.Codigo));
    }
  } catch (error) {
    console.error('No se pudieron agregar los productos al sitemap:', error);
  }
  return paths.map(path => ({ url: new URL(path, origin).href }));
}
