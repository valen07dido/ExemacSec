import path from 'node:path';

const validCode = /^[a-z0-9][a-z0-9._-]{0,79}$/i;
const reservedName = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;

export function getProductImageDirectory() {
  return path.join(process.cwd(), 'public', 'Imagenes.Genesis.Seg');
}

export function getProductImagePaths(codes) {
  if (!Array.isArray(codes) || codes.length === 0 || codes.length > 100) return null;

  const normalized = [];
  for (const code of codes) {
    if (typeof code !== 'string' && !Number.isSafeInteger(code)) return null;

    const name = String(code);
    if (!validCode.test(name) || reservedName.test(name)) return null;
    normalized.push(name);
  }

  const directory = getProductImageDirectory();
  const paths = [...new Set(normalized)].map((code) => path.join(directory, `${code}.jpg`));
  return { directory, paths };
}
