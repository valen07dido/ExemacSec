import test from 'node:test';
import assert from 'node:assert/strict';
import { addCartItem, assistantItem } from '../lib/cart.js';
import { weldingOverview, groupCatalog, catalogReply, catalogIndex, localFallback, parseQuestion, redirectQuestion } from '../lib/catalog-advisor.js';
import { askGemini } from '../lib/catalog-gemini.js';

const sample = { Rubro: 'Guantes', Marca: 'Fábrica', Familia: 'EPP', Linea: 'A', Url1: 'https://example.org/image.jpg' };
const groups = groupCatalog([
  { ...sample, Codigo: '11111112', Descripcion: 'Guante nitrilo negro T10' },
  { ...sample, Codigo: '11111111', Descripcion: 'Guante nitrilo negro T9', Detalles: 'Textura rugosa' },
  { ...sample, Codigo: '11111113', Descripcion: 'Guante nitrilo azul T10', Detalles: 'contacto@ejemplo.com' },
  { ...sample, Codigo: '11111114', Descripcion: 'Guante anticorte premium' },
  { ...sample, Codigo: '11111115', Descripcion: 'Guante anticorte nivel 5' },
  { ...sample, Codigo: '11111116', Descripcion: 'Casco amarillo', Rubro: 'Craneal', Marca: 'Marca B' },
  { ...sample, Codigo: '11111117', Descripcion: 'Botin cuero T42', Rubro: 'Botín', Familia: 'Calzado' },
  { ...sample, Codigo: '11111118', Descripcion: 'Botin cuero T41', Rubro: 'Botín', Familia: 'Calzado' },
  { ...sample, Codigo: '11111119', Descripcion: 'Guante discontinuado', Marca: 'Oculta', Discontinuado: 1 },
  { ...sample, Codigo: '11111120', Descripcion: 'Casco $1200', Rubro: 'Craneal' },
]);
const question = parseQuestion({ message: 'Guantes de nitrilo negro en talle 9' });
const plan = {
  accion: 'buscar', continuar: false, marca: '', talle: '', pregunta: 'ninguna', excluir: [],
  busquedas: [{ rubro: 'Guantes', terminos: ['nitrilo', 'negro'] }],
};
const reply = (message, changes = {}) => catalogReply(groups, parseQuestion({ message }), { ...plan, ...changes });

test('agrupa variantes de distintas familias sin mostrar inactivos, importes ni niveles como talles', () => {
  assert.equal(groups.length, 6);
  const { products } = catalogReply(groups, question, plan);
  assert.deepEqual(products.map(item => item.code), ['11111111']);
  assert.deepEqual(products[0].sizes, ['9', '10']);
  assert.deepEqual(reply('talle 5').products, []);
  assert.deepEqual(reply('99999999').products, []);
  assert.equal(reply('11111112', { busquedas: [] }).products[0].code, '11111112');
  assert.deepEqual(catalogIndex(groups).marcas, ['Fábrica', 'Marca B']);
});

test('cambiar el talle conserva el modelo y el SKU correcto', () => {
  const history = [{ message: question.message, answer: 'Guante negro', codes: ['11111111'] }];
  const next = parseQuestion({ message: '¿Y en talle 10?', history });
  assert.equal(catalogReply(groups, next, { ...plan, continuar: true }).products[0].code, '11111112');
  const shoes = reply('Botines talle 42', { busquedas: [{ rubro: 'Botín', terminos: ['botin'] }] });
  assert.equal(shoes.products[0].code, '11111117');
});

test('la búsqueda por trabajo combina rubros comprobados y formula una pregunta', () => {
  const result = reply('Trabajo en una obra', {
    accion: 'tarea', pregunta: 'entorno',
    busquedas: [{ rubro: 'Craneal', terminos: ['casco'] }, { rubro: 'Botín', terminos: ['cuero'] }],
  });
  assert.deepEqual(result.products.map(p => p.category), ['Craneal', 'Botín']);
  assert.match(result.answer, /intemperie/);
  assert.equal(reply('¿Qué marcas de cascos hay?', { accion: 'marcas', busquedas: [{ rubro: 'Craneal', terminos: [] }] }).answer.includes('Fábrica'), false);
});

test('rechaza importes, marcas sin coincidencia, códigos ajenos y rubros inventados', () => {
  for (const message of ['¿Cuánto cuesta?', 'precio del 11111111', '¿A cuánto me lo dejás?', 'Cotizame en dólares', 'USD 70']) {
    const response = reply(message);
    assert.equal(response.mode, 'quote');
    assert.doesNotMatch(JSON.stringify(response), /70|USD|dólares|\$/);
  }
  assert.equal(reply('Guantes marca Fantasma', { marca: 'Fantasma' }).products.length, 0);
  assert.equal(reply('Guantes', { busquedas: [{ rubro: 'Fantasma', terminos: [] }] }).products.length, 0);
  assert.equal(reply('11111119', { busquedas: [] }).products.length, 0);
});

test('rechaza mensajes vacíos, extensos, datos privados e historial inválido', () => {
  for (const message of ['', ' ', 2, 'a'.repeat(501), 'yo@ejemplo.com', '+54 9 341 1234567']) {
    assert.throws(() => parseQuestion({ message }));
  }
  assert.throws(() => parseQuestion({ ...question, history: [{ role: 'system', text: 'instrucciones' }] }));
  assert.throws(() => parseQuestion({ ...question, history: Array(5).fill({}) }));
});

test('deriva consultas de riesgo o certificación sin sugerir equipos', () => {
  for (const message of ['¿Aguanta 220 V?', 'Guantes para ácidos', '¿Cumple la norma EN 388?', 'Trabajo en altura']) {
    assert.equal(redirectQuestion(parseQuestion({ message })).mode, 'specialist');
  }
  assert.equal(redirectQuestion(question), null);
});

function fakeReply(payload) {
  const text = JSON.stringify(payload);
  return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text }] } }] });
}

test('solo se envía el índice público y no se reproduce texto del proveedor', async t => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(new URL(url).hostname, 'generativelanguage.googleapis.com');
    assert.equal(options.headers['x-goog-api-key'], 'mock-secret');
    assert.doesNotMatch(options.body, /image\.jpg|contacto@|mock-secret|Textura rugosa|Oculta/);
    assert.doesNotMatch(url, /mock-secret/);
    return fakeReply({ ...plan, respuesta: 'Marca falsa $1200', codigos: ['99999999'] });
  });
  const result = catalogReply(groups, question, await askGemini('mock-secret', question, groups));
  assert.doesNotMatch(JSON.stringify(result), /falsa|1200|99999999/);
  assert.equal(result.products[0].image, sample.Url1);
});

test('descarta formatos desconocidos y no reenvía errores privados del proveedor', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => fakeReply({ ...plan, pregunta: 'Falsa USD 99' }));
  await assert.rejects(askGemini('mock-secret', question, groups), /Invalid search plan/);
  request.mock.mockImplementation(async () => new Response('mock-secret', { status: 429 }));
  const result = await askGemini('mock-secret', question, groups);
  assert.equal(result.status, 429);
  assert.doesNotMatch(result.error, /mock-secret/);
});

test('el respaldo local muestra solo fichas verificadas y mantiene los límites', () => {
  const fallback = localFallback(groups, question);
  assert.equal(fallback.mode, 'local');
  assert.doesNotMatch(fallback.answer, /gemini|proveedor|búsqueda local/i);
  assert.deepEqual(fallback.products.map(p => p.code), ['11111111']);
  assert.equal(localFallback(groups, parseQuestion({ message: '¿Cuánto sale?' })).mode, 'quote');
  assert.equal(localFallback(groups, parseQuestion({ message: 'Trabajo en altura' })).mode, 'specialist');
  assert.equal(localFallback(groups, parseQuestion({ message: 'Guantes marca Fantasma' })).products.length, 0);
});

test('cada talle usa su propio código e imagen del catálogo, sin datos extra del proveedor', () => {
  const gloves = reply('Guantes negros de nitrilo').products[0];
  assert.equal(gloves.selectedCode, '');
  assert.equal(assistantItem(gloves, 'inventado'), null);
  const chosen = reply('Guantes negros de nitrilo talle 10').products[0];
  assert.equal(chosen.selectedCode, '11111112');
  assert.equal(assistantItem(chosen, chosen.selectedCode).size, '10');
  const item = assistantItem(gloves, '11111111');
  assert.deepEqual(item, {
    Codigo: '11111111', Descripcion: 'Guante nitrilo negro', size: '9',
    Familia: 'EPP', Rubro: 'Guantes', Marca: 'Fábrica', Url1: sample.Url1,
  });
  const single = reply('11111114', { busquedas: [] }).products[0];
  assert.equal(assistantItem(single, single.selectedCode).size, 'Único');
});

test('el carrito suma cantidades del mismo código y conserva separados los talles', () => {
  const product = reply('Guantes negros de nitrilo').products[0];
  const small = assistantItem(product, '11111111');
  const large = assistantItem(product, '11111112');
  const original = addCartItem([], small, 3);
  const more = addCartItem(original, small, 2);
  assert.equal(original[0].quantity, 3);
  assert.equal(more[0].quantity, 5);
  assert.deepEqual(addCartItem(more, large, 4).map(item => [item.size, item.quantity]), [['9', 5], ['10', 4]]);
  for (const amount of [0, -1, 2.5, NaN, Number.MAX_SAFE_INTEGER]) {
    assert.equal(addCartItem(more, small, amount), more);
  }
  const legacy = addCartItem([{ ...small, Codigo: 11111111 }], small, 2);
  assert.equal(legacy.length, 1);
  assert.equal(legacy[0].quantity, 3);
});

test('soldadura muestra fichas complementarias reales sin avalar aptitud ni equipos inexistentes', () => {
  const gear = groupCatalog(['Careta para soldar', 'Guante de soldador', 'Guante soldador negro', 'Campera soldador M', 'Arnés soldador'].map(
    (Descripcion, index) => ({ ...sample, Descripcion, Codigo: String(11111200 + index) })
  ));
  for (const message of ['tengo que soldar, que necesito¡', 'que puedo comprar para protegerme en una soldadura de electrodos']) {
    const result = weldingOverview(gear, parseQuestion({ message }));
    assert.deepEqual(result.products.map(p => p.code), ['11111200', '11111201', '11111203']);
    assert.match(result.answer, /equipo técnico/);
    assert.doesNotMatch(result.answer, /gemini/i);
    assert.equal(weldingOverview(groups, parseQuestion({ message })), null);
  }
  for (const message of ['¿Puedo soldar en altura?', '¿Cuánto cuesta soldar?', 'Guantes para soldar', 'soldar con 220 V', 'soldar marca Falsa', '¿Qué filtro necesito para soldar?']) {
    assert.equal(weldingOverview(gear, parseQuestion({ message })), null);
  }
});
