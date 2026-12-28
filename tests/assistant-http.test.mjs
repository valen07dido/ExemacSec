import test from 'node:test';
import assert from 'node:assert/strict';
import { clientId, isSameOrigin, minuteLimit, readSubmission } from '../lib/assistant-http.js';

test('acepta el origen HTTPS del catálogo y el entorno local, rechaza orígenes ajenos', () => {
  const check = (host, origin, site) => isSameOrigin(new Headers({
    host, ...(origin && { origin }), ...(site && { 'sec-fetch-site': site }),
  }));
  const site = 'catalogo.example';
  assert.ok(check(site, 'https://' + site, 'same-origin'));
  assert.ok(check('127.0.0.1:3000', 'http://127.0.0.1:3000'));
  assert.ok(check('localhost:3100', 'http://localhost:3100'));
  for (const value of [null, 'null', 'http://' + site, 'https://otro.example', 'https://' + site + '.otro.example']) {
    assert.equal(check(site, value), false);
  }
  assert.equal(check(site, 'https://' + site, 'cross-site'), false);
});

test('limita el JSON real incluso cuando la longitud no está indicada', async () => {
  const submit = (body, headers = {}) => readSubmission(new Request('https://catalogo.example', {
    method: 'POST', headers: { 'content-type': 'application/json; charset=UTF-8', ...headers }, body,
  }));
  const valid = { message: '¿Qué guantes hay?' };
  assert.deepEqual((await submit(JSON.stringify(valid))).body, valid);
  assert.equal((await submit('x')).status, 400);
  assert.equal((await submit('{}', { 'content-type': 'text/plain' })).status, 415);
  assert.equal((await submit('{}', { 'content-length': '24001' })).status, 413);
  assert.equal((await submit(JSON.stringify('á'.repeat(12000)))).status, 413);
});

test('aplica límites por cliente y por instancia durante un minuto móvil', () => {
  const allow = minuteLimit(3, 2);
  assert.ok(allow('uno', 0));
  assert.ok(allow('uno', 100));
  assert.equal(allow('uno', 101), false);
  assert.ok(allow('dos', 102));
  assert.equal(allow('tres', 59999), false);
  assert.ok(allow('uno', 60000));
  assert.equal(allow('uno', 60001), false);
  assert.ok(allow('uno', 60100));
});

test('solo confía en la IP reenviada dentro de Vercel', () => {
  const headers = new Headers({ 'x-forwarded-for': '192.0.2.1' });
  assert.equal(clientId(headers, true), '192.0.2.1');
  assert.equal(clientId(headers, false), 'shared');
  assert.equal(clientId(new Headers(), true), 'shared');
});
