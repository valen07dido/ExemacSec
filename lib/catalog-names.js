// Public titles maintained by Genesis Catalog, keyed by external SKU.
const publicNames = Object.freeze({
  '11117063': 'Anteojos de seguridad De Pascale – negro',
  '11128311': 'Anteojos de seguridad Libus Argon – gris',
  '11129776': 'Anteojos de seguridad De Pascale Extremo Confort – gris',
});

export function getCatalogName(code, fallback) {
  return Object.hasOwn(publicNames, code) ? publicNames[code] : fallback;
}
