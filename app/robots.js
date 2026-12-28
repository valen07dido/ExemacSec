import { getSiteUrl } from '@/lib/site-url';

export default function robots() {
  const origin = getSiteUrl();
  return origin
    ? { rules: { userAgent: '*', allow: '/' }, sitemap: origin + '/sitemap.xml' }
    : { rules: { userAgent: '*', disallow: '/' } };
}
