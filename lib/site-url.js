export function getSiteUrl() {
  const configured = process.env.SITE_URL?.trim();
  if (!configured) return null;
  try {
    const url = new URL(configured);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.origin;
  } catch {
    return null;
  }
  return null;
}

export function canonical(path) {
  const origin = getSiteUrl();
  return origin ? { alternates: { canonical: new URL(path, origin) } } : {};
}
