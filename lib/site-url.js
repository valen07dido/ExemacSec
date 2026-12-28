export function getSiteUrl() {
  const configured = process.env.SITE_URL?.trim();
  const environment = process.env.VERCEL_ENV;
  if (!configured || (environment && environment !== 'production')) return null;
  try {
    const url = new URL(configured);
    const host = url.hostname;
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
        url.pathname !== '/' || url.search || url.hash || !host.includes('.') ||
        /(^|\.)(localhost|local|vercel\.app)\.?$/.test(host) || /^[\d.]+$/.test(host)) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function canonical(path) {
  const origin = getSiteUrl();
  if (!origin) return {};
  // Next resolves URL objects against the requested variant's pathname.
  const url = new URL(path, origin).href;
  const images = [new URL('/inspeccion-industrial.webp', origin).href];
  return {
    alternates: { canonical: url },
    openGraph: { type: 'website', siteName: 'Exemac', locale: 'es_AR', url, images },
    twitter: { card: 'summary_large_image', images },
  };
}
