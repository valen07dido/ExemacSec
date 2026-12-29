const letterSize = '(?:[2-9]XL|X{0,4}[SL]|M)';
const sizeValue = `(?:${letterSize}|\\d{1,3}(?:[.,]5)?)`;
const labeledSize = new RegExp(`\\s+(?:TALLE\\s+|T\\.\\s*|T\\s+|T(?=\\d))(${sizeValue})(?=\\s|$)`, 'i');
const trailingLetterSize = new RegExp(`\\s+(${letterSize})$`, 'i');
const markedNumberSize = /\s+N[.°º]?\s*(\d{2}(?:[.,]5)?)(?=\s|$)/i;
const trailingNumberSize = /\s+([2-6]\d(?:[.,]5)?(?:[-/][2-6]\d)?)$/;
// Only explicit glove pairs are aliases. Never infer a letter from a number alone.
const glovePair = /\s+\(?((?:[5-9]|1[0-3])\s*\/\s*(?:[2-9]XL|X{0,4}[SL]|M))\)?$/i;
const compactSize = new RegExp('\\s+T-?(' + letterSize + ')(?=\\s|$)', 'i');
const numericSizeCategories = /^(?:bota(?: de lluvia)?|bot[ií]n|zapatilla|zapato|camisas?|pantal[oó]n(?: .+)?|pantalones(?: .+)?)$/;

export function normalize(value) {
  return (value || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

export function getProductNameAndSize(row) {
  const name = (row.Descripcion || '').trim().replace(/\s+/g, ' ') || row.Codigo;
  const category = normalize(row.Rubro);
  const usesNumericSizes = numericSizeCategories.test(category);
  const match = name.match(labeledSize) || (usesNumericSizes && name.match(markedNumberSize));
  const afterSize = match ? name.slice(match.index + match[0].length) : '';
  const isGlove = /^guantes?$/.test(category);
  if (isGlove) {
    const pair = name.match(glovePair);
    if (pair) return {
      baseName: name.slice(0, pair.index).trim(),
      size: pair[1].replace(/\s/g, '').toUpperCase(),
    };
  }
  const rainwear = /^(?:capas?|trajes?)\s+(?:de lluvia|impermeables?)\b/i.test(name);
  const permitsEmbeddedSize = usesNumericSizes || isGlove || normalize(row.Familia) === 'ropa';

  // Some product descriptions place the size before the color, material or finish.
  let sizeMatch;
  if (match && (!afterSize || (permitsEmbeddedSize && !/^\s+(?:al?|hasta)\s+\d/i.test(afterSize)))) {
    sizeMatch = match;
  } else {
    sizeMatch = (rainwear || isGlove || normalize(row.Familia) === 'ropa')
      ? name.match(compactSize) || name.match(trailingLetterSize)
      : name.match(trailingLetterSize);
    if (!sizeMatch && usesNumericSizes) sizeMatch = name.match(trailingNumberSize);
    if (!sizeMatch && isGlove) sizeMatch = name.match(/\s+(?:N[.°º]?\s*)?([5-9]|1[0-3])$/i);
  }

  if (!sizeMatch) return { baseName: name, size: 'Único' };
  const baseName = (name.slice(0, sizeMatch.index) + name.slice(sizeMatch.index + sizeMatch[0].length)).replace(/\s+/g, ' ').trim();
  return { baseName, size: sizeMatch[1].toUpperCase() };
}

export function productIdentity(row, baseName = getProductNameAndSize(row).baseName) {
  return JSON.stringify([baseName, row.Familia, row.Rubro, row.Marca, row.Linea].map(normalize));
}

export function orderVariants(variants) {
  const sizes = ["XXXS", "XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "XXXL", "3XL", "XXXXL", "4XL"];
  return [...variants].sort((a, b) => {
    const first = sizes.indexOf(a.size);
    const second = sizes.indexOf(b.size);
    if (first >= 0 && second >= 0) return first - second;
    return a.size.localeCompare(b.size, "es", { numeric: true });
  });
}
