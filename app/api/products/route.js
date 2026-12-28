import { NextResponse } from 'next/server';
import { getDbConnection, sql } from '@/lib/db';
import { readdir } from 'node:fs/promises';
import { getProductImageDirectory } from '@/lib/product-image-paths';
import { getCatalogName } from '@/lib/catalog-names';

import { getProductNameAndSize, normalize, productIdentity } from '@/lib/product-variants';

function photoKey(code) {
  const name = String(code);
  return process.platform === 'win32' ? name.toLowerCase() : name;
}

async function getLocalPhotoCodes() {
  try {
    const files = await readdir(getProductImageDirectory(), { withFileTypes: true });
    return new Set(files
      .filter((file) => file.isFile() && photoKey(file.name).endsWith('.jpg'))
      .map((file) => photoKey(file.name.slice(0, -4))));
  } catch (error) {
    if (error.code === 'ENOENT') return new Set();
    throw error;
  }
}

function searchWords(value) {
  return normalize(value).normalize('NFD').replace(/\p{Diacritic}/gu, '').split(/[^\p{Letter}\p{Number}]+/u).filter(Boolean);
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search')?.trim() || '';
    const family = searchParams.get('family') || '';
    const photosFirst = searchParams.get('sort') === 'photos';
    const requestedWords = searchWords(search);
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

    if (category) {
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

    const groups = new Map();
    const exactCode = normalize(search);
    for (const row of recordset) {
      const { baseName, size } = getProductNameAndSize(row);
      const key = productIdentity(row, baseName);

      if (!groups.has(key)) {
        groups.set(key, {
          id: row.Codigo,
          baseName,
          Familia: row.Familia,
          Rubro: row.Rubro,
          Marca: row.Marca,
          Detalles: row.Detalles,
          Url1: row.Url1,
          Url2: row.Url2,
          defaultVariantCode: null,
          hasLocalPhoto: false,
          variants: [],
        });
      }

      const group = groups.get(key);
      const hasLocalPhoto = photoCodes.has(photoKey(row.Codigo));
      const variant = { Codigo: row.Codigo, size, Descripcion: row.Descripcion || baseName, Url1: row.Url1 };
      group.variants.push(variant);
      const publicName = getCatalogName(row.Codigo);
      const titleWords = publicName ? searchWords(publicName) : [];
      const matchesPublicName = requestedWords.length > 0 && requestedWords.every((word) => titleWords.includes(word));
      const currentIsExact = normalize(group.defaultVariantCode) === exactCode && Boolean(search);
      if ((row.MatchesSearch || matchesPublicName) && (
        group.defaultVariantCode === null || normalize(row.Codigo) === exactCode ||
        (!currentIsExact && hasLocalPhoto && !group.hasLocalPhoto)
      )) {
        group.defaultVariantCode = row.Codigo;
        group.hasLocalPhoto = hasLocalPhoto;
      }
    }

    const matchingProducts = [...groups.values()].filter((group) => group.defaultVariantCode !== null);
    if (photosFirst) {
      matchingProducts.sort((first, second) => Number(second.hasLocalPhoto) - Number(first.hasLocalPhoto));
    }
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
