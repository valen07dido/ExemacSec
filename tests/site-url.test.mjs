import test from 'node:test';
import assert from 'node:assert/strict';
import { canonical, getSiteUrl } from '../lib/site-url.js';

test('Solo se publica el dominio definitivo en producción', (t) => {
  const previous = { ...process.env };
  t.after(() => { process.env = previous; });
  delete process.env.SITE_URL;
  assert.equal(getSiteUrl(), null);
  process.env.VERCEL_ENV = 'production';
  for (const value of ['invalid', 'http://ejemplo.com', 'https://localhost', 'https://127.0.0.1',
    'https://demo.vercel.app', 'https://usuario@ejemplo.com', 'https://ejemplo.com/productos',
    'https://ejemplo.com?test=1', 'https://ejemplo.com/#inicio']) {
    process.env.SITE_URL = value;
    assert.deepEqual(canonical('/productos'), {}, value);
  }

  process.env.SITE_URL = ' https://catalogo.example/ ';
  const metadata = canonical('/productos');
  assert.equal(metadata.alternates.canonical, 'https://catalogo.example/productos');
  assert.equal(metadata.openGraph.url, metadata.alternates.canonical);
  assert.equal(metadata.twitter.images[0], 'https://catalogo.example/inspeccion-industrial.webp');
  process.env.VERCEL_ENV = 'preview';
  assert.equal(getSiteUrl(), null);
});
