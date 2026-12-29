import { readdir } from 'node:fs/promises';
import { getProductImageDirectory } from '@/lib/product-image-paths';
import { getCatalogName } from '@/lib/catalog-names';

import { getProductNameAndSize, normalize, productIdentity } from '@/lib/product-variants';

function photoKey(code) {
  const name = String(code);
  return process.platform === 'win32' ? name.toLowerCase() : name;
}

export async function getLocalPhotoCodes() {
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

export function searchWords(value) {
  return normalize(value).normalize('NFD').replace(/\p{Diacritic}/gu, '').split(/[^\p{Letter}\p{Number}]+/u).filter(Boolean);
}

export function groupProducts(recordset, photoCodes, search = '', photosFirst = true) {
  const requestedWords = searchWords(search);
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
    if ((!search || row.MatchesSearch || matchesPublicName) && (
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
  return matchingProducts;
}
