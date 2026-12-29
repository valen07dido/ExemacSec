import test from 'node:test';
import assert from 'node:assert/strict';
import { entries, brandsFor, industries, categories } from '../lib/collections.js';

test('Marcas públicas sin duplicados por tildes, espacios o mayúsculas', () => {
  const rows = ['Ombú','OMBU ', 'Varios', null, 'De Pascale'].map(Marca => ({ Marca }));
  assert.deepEqual(brandsFor(rows).map(b => b.slug), ['de-pascale','ombu']);
  assert.equal(rows[1].Marca,'OMBU ');
});

test('Las categorías agrupan variantes locales sin alterar el rubro', () => {
  const rows = ['Auditivo ', 'Auditivos', 'Calzadp', 'Zapato', 'Guantes'].map(Rubro => ({ Rubro }));
  assert.deepEqual(entries('categorias', rows).map(x => x.slug), ['guantes-de-seguridad','calzado-de-seguridad','proteccion-auditiva']);
  assert.equal(rows[2].Rubro, 'Calzadp');
});

test('Las selecciones consideran la descripción cuando el rubro es ambiguo', () => {
  const item = { Rubro:'Antiderrame', Descripcion:'Botín strong' };
  assert.equal(entries('categorias',[item]).length,0);
  assert.ok(entries('categorias',[{Rubro:'derrames', Descripcion:'Kit antiderrame'}]).some(x=>x.slug==='control-de-derrames'));
  assert.ok(entries('industrias',[{Descripcion:'Guante soldador'}]).some(x=>x.slug==='soldadura'));
  for(const i of industries) for(const slug of i.related) assert.ok(categories.some(c=>c.slug===slug));
});
