import { categories } from '@/lib/collections';
import { NextResponse } from 'next/server';
import { getDbConnection, sql } from '@/lib/db';
import { getLocalPhotoCodes, groupProducts } from '@/lib/catalog-groups';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search')?.trim() || '';
    const family = searchParams.get('family') || '';
    const photosFirst = searchParams.get('sort') === 'photos';
    const brand = searchParams.get('brand') || '';
    const category = searchParams.get('category') || '';
    const page = Math.max(1, Number.parseInt(searchParams.get('page'), 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(searchParams.get('limit'), 10) || 20));

    const pool = await getDbConnection();
    const catalogRequest = pool.request();
    const conditions = ['Discontinuado = 0'];

    if (family) {
      catalogRequest.input('family', sql.VarChar, family);
      conditions.push('Familia = @family');
    }
    if (brand) {
      catalogRequest.input('brand', sql.VarChar, brand);
      conditions.push('Marca = @brand');
    }

    const collection = categories.find(item => item.slug === category);
    if (category && !collection) {
      catalogRequest.input('category', sql.VarChar, category);
      conditions.push('Rubro = @category');
    }

    // Mark matches without removing the other sizes of a matching product.
    let matchesSearch = '1';
    if (search) {
      catalogRequest.input('search', sql.VarChar, `%${search}%`);
      matchesSearch = 'CASE WHEN Descripcion LIKE @search OR Marca LIKE @search OR Codigo LIKE @search OR Detalles LIKE @search THEN 1 ELSE 0 END';
    }

    const [{ recordset }, photoCodes] = await Promise.all([
      catalogRequest.query(`
      SELECT Codigo, Familia, Rubro, Marca, Linea, Descripcion, Detalles, Url1, Url2,
             ${matchesSearch} AS MatchesSearch
      FROM Productos
      WHERE ${conditions.join(' AND ')}
      ORDER BY Descripcion ASC, Codigo ASC
    `),
      photosFirst ? getLocalPhotoCodes() : new Set(),
    ]);

    const matchingProducts = groupProducts(collection ? recordset.filter(collection.match) : recordset, photoCodes, search, photosFirst);
    const total = matchingProducts.length;
    const totalPages = Math.ceil(total / limit);
    const currentPage = Math.min(page, Math.max(1, totalPages));
    const offset = (currentPage - 1) * limit;
    return NextResponse.json({
      products: matchingProducts.slice(offset, offset + limit),
      pagination: { total, page: currentPage, limit, totalPages },
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
