import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogReply, groupCatalog, localFallback, parseQuestion } from '../lib/catalog-advisor.js';
import { assistantItem } from '../lib/cart.js';
import { getProductNameAndSize } from '../lib/product-variants.js';
import { sheetLines, sheetHighlights } from '../lib/product-sheet.js';

const row = (Codigo, Descripcion, Rubro = 'Guantes', Detalles = '') =>
  ({ Codigo, Descripcion, Rubro, Detalles, Marca: 'De Pascale', Familia: 'EPP' });
const data = [
  row('11123576', 'Guante descartable Nitrilo x100 (7/M)', 'Guantes', 'Color: Azul\nNo contiene látex natural.\nPrecio: $450'),
  row('11117360', 'Guante descartable Nitrilo x100 (9/XL)', 'Guantes', 'Material: Nitrilo'),
  row('11119081', 'Guante acrilo nitrilo T7'),
  row('11117728', 'Chaleco reflectivo NARANJA', 'Vial'),
  row('11119135', 'Traje de lluvia TM PREMIUM', 'Varios'),
  row('11128335', 'CAPA IMPERMEABLE AMARILLA T-XL', 'Varios'),
  row('11122418', 'Bota de lluvia Negra', 'Bota de lluvia'),
];
const groups = groupCatalog(data);
const ask = (message, plan = {}) => catalogReply(groups, parseQuestion({ message }), plan);

test('lee pares publicados sin convertir arbitrariamente números, niveles o envases', () => {
  for (const size of ['M', '7/M', '7 / M']) {
    const result = ask('Busco guantes de nitrilo talle ' + size + ' para limpieza');
    assert.deepEqual(result.products.map(p => p.selectedCode), ['11123576']);
    assert.match(result.answer, /compatibilidad/);
    const product = result.products[0];
    assert.deepEqual(product.sizes, ['7/M','9/XL']);
    assert.equal(assistantItem(product,'11123576').size, '7/M');
    assert.equal(assistantItem(product,'11117360').size, '9/XL');
    assert.deepEqual(product.variants.map(v => v.highlights), [['Color Azul'],['Material Nitrilo']]);
    assert.doesNotMatch(JSON.stringify(result), /450|precio/i);
  }
  assert.equal(ask('Guantes de látex talle M').products.length, 0);
  assert.equal(ask('Guantes de nitrilo talle 7/L').products.length, 0);
  assert.equal(ask('Guantes de nitrilo talle 99').products.length, 0);
  assert.equal(getProductNameAndSize(row('1','Guante de nitrilo x100')).size, 'Único');
  assert.equal(getProductNameAndSize(row('2','Nitrilo descartable 6/s')).size, '6/S');
  assert.equal(getProductNameAndSize(row('3','Cable 7/M','Varios')).size, 'Único');
  assert.equal(localFallback(groups,parseQuestion({message:'Guante nitrilo talle M'})).products[0].code,'11123576');
});

test('prioriza ropa impermeable y separa complementos de visibilidad', () => {
  const plan = { accion: 'tarea', busquedas: [
    { rubro: 'Vial', terminos: ['chaleco'] }, { rubro: 'Bota de lluvia', terminos: [] },
    { rubro: 'Varios', terminos: [] },
  ] };
  const clothes = ask('Trabajo en la calle bajo la lluvia y necesito ropa impermeable',plan);
  assert.deepEqual(clothes.products.map(p=>p.category), ['Varios','Varios']);
  assert.ok(clothes.products.every(p=>p.reason));
  assert.equal(ask('Ropa impermeable talle M',plan).products[0].code,'11119135');
  assert.equal(ask('Capa impermeable talle XL',plan).products[0].code,'11128335');
  const street = ask('Trabajo en la calle bajo la lluvia',{...plan,busquedas:plan.busquedas.slice(0,2)});
  assert.equal(street.products[0].code,'11122418');
  assert.equal(street.products[1].complement,true);
  assert.match(street.products[1].reason,/visibilidad/);
  assert.equal(ask('Trabajo bajo la lluvia',{...plan,busquedas:plan.busquedas.slice(0,1)}).products.length,0);
});

test('no expone importes ni completa datos sin ficha', () => {
  assert.deepEqual(sheetLines(null),[]);
  assert.deepEqual(sheetHighlights('Sin ficha'),[]);
  assert.deepEqual(sheetLines('Uso limitado\nUSD 40\nPrecio: 5\nNo usar en húmedo'),['Uso limitado','No usar en húmedo']);
  for (const message of ['¿Cuánto pago por 2?', 'Dame el monto de la compra', 'Precio estimado en dólares']) {
    assert.equal(ask(message).mode,'quote');
    assert.equal(ask(message).products.length,0);
  }
});
