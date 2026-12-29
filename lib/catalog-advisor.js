import { getProductNameAndSize, orderVariants, productIdentity } from './product-variants.js';
import { sheetHighlights } from './product-sheet.js';
import { getCatalogName } from './catalog-names.js';

const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();
const fold = text => clean(text).toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
const codePattern = /^[a-z0-9][a-z0-9._-]{0,79}$/i;
const privateData = /@|https?:\/\/|(?:\d[\s().+-]*){9,}|(?:AIza|AQ\.)[\w.-]{15,}|\b(?:dni|cuit|cuil|contrase[nñ]a|api[_ ]?key)\b/i;
const highRisk = /\b(?:espacios? confinados?|(?:trabaj\w*|caidas?) (?:en|de) altura|electri\w*|tension|volt\w*|dielec\w*|quimic\w*|acido\w*|solvente\w*|corrosiv\w*|incendio\w*|fuego|altas? temperaturas?|explosi\w*|gas(?:es)?|biologic\w*|amianto|certific\w*|homolog\w*|normas?|iram|ansi|en\s?\d{3,})\b|\d\s*k?v\b/;

export function parseQuestion(body) {
  const { message, history = [] } = body ?? {};
  const valid = (value, limit) => typeof value === 'string' && value.trim() && value.length <= limit;
  if (!valid(message, 500) || !Array.isArray(history) || history.length > 4 ||
      history.some(turn => !valid(turn?.message, 500) || !valid(turn?.answer, 800)
        || !Array.isArray(turn.codes) || turn.codes.length > 3
        || turn.codes.some(code => typeof code !== 'string' || !codePattern.test(code)))) {
    throw new Error('Escribí una consulta de hasta 500 caracteres.');
  }
  const previous = history.map(({ message, answer, codes }) => ({ message, answer, codes }));
  if ([message, ...previous.flatMap(turn => [turn.message, turn.answer])].some(text => privateData.test(text))) {
    throw new Error('Quitá los datos personales, las claves y los enlaces antes de consultar.');
  }
  return { message: message.trim(), history: previous };
}

const money = /[$€£¥]|\b(?:u\.?s\.?d|ars|pesos?|dolares?|euros?|precios?|costos?|importes?|montos?|cotiza\w*|tarifas?|presupuesto|descuentos?|valor|barat\w*|car[oa]s?|econom\w*|cuanto (?:sale\w*|cuesta\w*|vale\w*|cobran|pago|pagan)|a cuanto)\b/;
const monetary = text => money.test(fold(text));
const publicText = value => privateData.test(value) || /[$€£¥]|\b(?:usd|ars|pesos?|dolares?|euros?|precios?|costo|importe|tarifa|valor|descuento)\b/.test(fold(value)) ? '' : clean(value);
const labels = values => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
const normalizedSize = value => fold(value).replace(',', '.').replace(/\s*\/\s*/g, '/')
  .replace(/\b(x{2,4})l\b/g, (_, xs) => xs.length + 'xl');

function matchesSize(published, requested) {
  const size = normalizedSize(published);
  const target = normalizedSize(requested);
  return size === target || (/^\d+\/[a-z0-9]+$/.test(size) && size.split('/').includes(target));
}
const codeList = message => message.match(/\b\d{6,8}\b/g) ?? [];

export const prompts = {
  tarea: '¿Qué tarea vas a hacer y con qué herramientas?',
  entorno: '¿Vas a trabajar bajo techo o a la intemperie? ¿Hay humedad o lluvia?',
  material: '¿Qué material vas a manipular? ¿Está seco, húmedo o aceitado?',
  piso: '¿Cómo es el piso donde vas a trabajar? ¿Está seco, mojado o con barro?',
  visibilidad: '¿Es de día o de noche? ¿Necesitás identificar a las personas o delimitar la zona?',
  zona: '¿Qué parte del cuerpo querés cubrir y qué tarea vas a realizar?',
  medidas: '¿Qué dimensiones necesitás y dónde lo vas a usar?',
  talle: '¿Qué talle buscás? Puedo revisar los talles publicados en cada ficha.',
  tipo: '¿Buscás algún tipo de producto, material o marca en particular?',
  ninguna: '',
};

export const specialist = {
  mode: 'specialist', products: [],
  answer: 'Para evaluar ese riesgo o confirmar una certificación, consultá al equipo técnico de EXEMAC. Indicá la tarea, el entorno y, si ya lo tenés, el código del producto.',
};
export const quote = {
  mode: 'quote', products: [],
  answer: 'Las cotizaciones las prepara el equipo comercial. Agregá los productos desde el chat o la ficha. Revisá las cantidades en Mi pedido y enviá la consulta por WhatsApp.',
};
export const noMatch = {
  mode: 'empty', products: [],
  answer: 'No encontré una coincidencia con esos datos en el catálogo activo. ¿Tenés un código o querés probar con otra característica?',
};

export function redirectQuestion({ message }) {
  if (monetary(message)) return quote;
  if (highRisk.test(fold(message))) return specialist;
  return null;
}

function words(value) {
  return fold(value)
    .replace(/\b(?:gte|gta|gnte|guantes)\b/g, 'guante')
    .replace(/\b(?:antic|anticor|anricorte)\b/g, 'anticorte')
    .replace(/\b(?:nitr|nitrilicos?)\b/g, 'nitrilo')
    .replace(/\b(?:botines|botin)\b/g, 'botin')
    .replace(/\b(?:gafas|anteojos|lentes)\b/g, 'anteojo')
    .replace(/\b(?:vaq)\b/g, 'vaqueta')
    .replace(/\btej\b/g, 'tejido')
    .replace(/\b(?:negra|negras|negros)\b/g, 'negro')
    .replace(/\b(?:amarilla|amarillas|amarillos)\b/g, 'amarillo')
    .replace(/\b(?:blanca|blancas|blancos)\b/g, 'blanco')
    .replace(/\b(?:soldar|soldadura|soldadores)\b/g, 'soldador')
    .replace(/\b(?:talle|t)\s*[:.]?\s*(\d+|x*[sl]|m)\b/g, '')
    .split(/[^a-z0-9]+/)
    .map(word => word.length > 4 ? word.replace(/([aeiou])s$/, '$1') : word)
    .filter(word => (word.length >= 3 || word === 'pu') && !/^(?:para|con|sin|por|que|del|una?|unos|como|las|los|son|hay|tenes|busco|necesito|talle|tienen|ver|quiero|trabajo|uso|mejor|seguridad|marca|modelo|proteccion)$/.test(word));
}

// The only source of names, brands and sizes rendered by the assistant is the active catalog.
export function groupCatalog(rows) {
  const groups = new Map();
  for (const row of rows) {
    const code = clean(row.Codigo);
    if (row.Discontinuado || !codePattern.test(code)) continue;
    const { baseName, size } = getProductNameAndSize(row);
    const ambiguous = /\b(?:nivel|galga|al)$/i.test(baseName);
    const key = productIdentity(row, ambiguous ? row.Descripcion : baseName);
    const name = publicText(getCatalogName(code, ambiguous ? row.Descripcion : baseName));
    if (!name) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({
      code, name, size: ambiguous ? 'Único' : size,
      brand: publicText(row.Marca), category: publicText(row.Rubro), family: publicText(row.Familia),
      detail: String(row.Detalles ?? '').split(/\r?\n/).map(publicText).join('\n').slice(0, 650), image: row.Url1 || null,
    });
  }
  return [...groups.values()].map(orderVariants);
}

// Gemini gets a compact index, never the full table, descriptions, URLs or prices.
export function catalogIndex(groups) {
  const categories = new Map();
  for (const [item] of groups) {
    if (!categories.has(item.category)) categories.set(item.category, new Set());
    const examples = categories.get(item.category);
    const first = words(item.name).find(word => !/^\d/.test(word));
    if (first && examples.size < 20) examples.add(first);
  }
  return {
    rubros: Object.fromEntries([...categories].map(([key, examples]) => [key, [...examples]])),
    marcas: labels(groups.map(([item]) => item.brand).filter(brand => fold(brand) !== 'varios')),
  };
}

const includesPhrase = (value, phrase) => (' ' + fold(value).replace(/[^\p{L}\d]+/gu, ' ') + ' ')
  .includes(' ' + fold(phrase).replace(/[^\p{L}\d]+/gu, ' ') + ' ');

function requestedSize(message) {
  const text = fold(message);
  const pair = text.match(/\b((?:[5-9]|1[0-3])\s*\/\s*(?:[2-9]xl|x{0,4}[sl]|m))\b/);
  if (pair) return pair[1];
  const labeled = text.match(/\b(?:talles?|numero|nro|n[°º]|t)\s*[:.-]?\s*([2-9]xl|\d{1,3}(?:[,.]5)?|x{0,4}[sl]|m)\b/);
  if (labeled) return labeled[1];
  return text.match(/(?:^|\ben\s+)([2-9]xl|\d{1,3}(?:[,.]5)?|x{0,4}[sl]|m)\s*[?!.]*$/)?.[1]
    ?? text.match(/\b([2-9]xl|x{0,4}[sl]|m)\s*[?!.]*$/)?.[1];
}

function matchScore(item, query, terms, excluded) {
  const name = words(item.name);
  const title = [...name, ...words(item.category), ...words(item.family)];
  // "No contiene látex" must never count as a positive match for latex.
  const details = words(item.detail.split('\n').filter(line =>
    !/\b(?:no|sin|libre de|exento de|excepto)\b/.test(fold(line))).join(' '));
  if (excluded.some(term => name.includes(term) || details.includes(term))) return -1;
  const attributes = /^(negro|blanco|azul|amarillo|naranja|verde|gris|rojo|nitrilo|latex|cuero|vaqueta|anticorte|pvc|poliuretano)$/;
  if (query.some(term => attributes.test(term) && !excluded.includes(term) && !name.includes(term) && !details.includes(term))) return -1;
  const count = (list, keys) => keys.filter(key => list.includes(key)).length;
  const direct = count(title, query);
  const relevance = count(name, terms) * 5 + count(title, terms) * 2 + Math.min(2, count(details, terms));
  if (terms.length && !relevance) return -1;
  return direct * 5 + relevance + Math.min(2, count(details, query));
}

const rainTitle = /\b(?:lluv(?:ia)?|impermeables?)\b/;
const visibilityTitle = /\b(?:chaleco|bandolera)\b.*reflec/;
const clothingTitle = /\b(?:capas?|trajes?|camperas?|pantalon(?:es)?|ponchos?)\b/;

function rainIntent(message) {
  const text = fold(message);
  if (!/\b(?:lluvia|llueve|impermeables?)\b/.test(text)) return null;
  if (/\b(?:guantes?|cascos?|anteojos?|senalizar|senalizacion|chalecos?|bandoleras?)\b/.test(text)) return null;
  const clothes = /\b(?:ropa|indumentaria|vestimenta)\b/.test(text) || clothingTitle.test(text);
  const shoes = /\b(?:botas?|botines?|calzado)\b/.test(text);
  if (clothes && !shoes) return 'clothing';
  if (shoes && !clothes) return 'footwear';
  return 'general';
}

// Only describe published attributes. Never relay model output or claim suitability.
function explain(item, features) {
  const title = fold(item.name);
  if (rainTitle.test(title)) {
    if (/\bbotas?\b/.test(title)) return 'Calzado de lluvia. Revisá el talle y consultá por el tipo de suela.';
    if (/\bcapas?\b/.test(title)) return 'Capa de lluvia. Compará el largo y el talle con la ropa que vas a llevar debajo.';
    if (/\btrajes?\b/.test(title)) return 'Traje de lluvia. Consultá qué prendas incluye y sus medidas.';
  }
  if (visibilityTitle.test(title)) return 'Para visibilidad. La característica reflectiva no indica impermeabilidad.';
  if (/soldador|soldadura|soldar/.test(title)) {
    if (/careta|mascara/.test(title)) return 'Para el rostro. Consultá qué filtro corresponde a tu proceso de soldadura.';
    if (/guante/.test(title)) return 'Para las manos. Compará el largo del puño y el material.';
    if (/manga/.test(title)) return 'Para los brazos. Revisá el largo y el ajuste con los guantes.';
    if (/campera/.test(title)) return 'Para el torso y los brazos. Revisá el talle y el cierre.';
  }
  if (/\bnitrilo\b/.test(title) && /descartable/.test(title))
    return 'Nitrilo descartable. Verificá los usos y las limitaciones en la ficha técnica.';
  if (/\bbotin\b/.test(title)) return 'Compará la suela y la puntera según el piso y la tarea.';
  if (features.length) return 'La ficha menciona ' + list.format(features) + '.';
  const focus = taskFocus(item);
  return focus ? 'En el catálogo lo encontrás en ' + focus + '.' : '';
}

function card(item, variants, selected) {
  const { code, name, brand, category, family, image } = item;
  const options = variants.map(({ code, name, size, image, detail }) => ({
    code, name, size, image, highlights: sheetHighlights(detail),
  }));
  const sizes = [...new Set(variants.map(option => option.size).filter(size => size !== 'Único'))];
  const features = [...new Set(fold(name).match(/\b(?:nitrilo|algodon|poliester|latex|cuero|vaqueta|pvc|poliuretano|descarne|jean|polar|acero|plastico|policarbonato|cordon|espuma|copa|cierre|capucha)\b/g) ?? [])]
    .map(term => ({ algodon: 'algodón', poliester: 'poliéster', latex: 'látex', pvc: 'PVC', plastico: 'plástico', cordon: 'cordón' })[term] ?? term);
  return {
    code, name, brand, category, family, image, sizes, features, reason: explain(item, features),
    variants: options, selectedCode: selected || options.length === 1 ? code : '',
  };
}

// Broad browsing requests can use verified welding headings even without a provider.
// Leave suitability, specifications, brand requests and individual items to the normal flow.
export function weldingOverview(groups, question) {
  const message = fold(question.message);
  if (!/\b(?:soldar|soldadura|soldaduras)\b/.test(message) || redirectQuestion(question)) return null;
  const general = /^(?:tengo|voy|a|que|necesito|para|quiero|busco|puedo|comprar|protegerme|proteccion|personal|equipo|equipos|ese|esa|este|esta|productos|ponerme|usar|hago|me|hace|falta|en|una?|la|con|de|por|soldar|soldaduras?|electrodos?|arco|trabajo|hacer|hay|hola|epp|el|los|las|y|recomendas|tienen|tenes|mostrar|mostrame)$/;
  if (message.split(/[^a-z0-9]+/).some(word => word && !general.test(word))) return null;
  const products = [];
  for (const type of [/^(?:careta|mascara) /, /^guante /, /^campera /]) {
    const group = groups.find(([item]) => {
      const title = fold(item.name);
      return type.test(title) && /\b(?:soldador|soldar|soldadura)\b/.test(title);
    });
    if (group) products.push(card(group[0], group, false));
  }
  if (!products.length) return null;
  const task = message.includes('electrodo') ? 'soldadura con electrodo' : 'soldadura';
  return {
    mode: 'welding', products,
    answer: 'Para ' + task + ' podés comparar estas opciones del catálogo. Consultá con el equipo técnico qué protección y qué filtro requiere tu tarea.',
  };
}

export function selectProducts(groups, question, plan = {}) {
  const { message, history } = question;
  const previous = plan.continuar ? history.at(-1) : null;
  const query = [...new Set(words(message))];
  const codes = codeList(message);
  const chosenSize = requestedSize(message);
  const size = chosenSize || plan.talle;
  const brands = labels(groups.map(([item]) => item.brand));
  const explicit = brands.filter(brand => fold(brand) !== 'varios' && includesPhrase(message, brand));
  const brand = fold(plan.marca);
  if (brand && !brands.some(value => fold(value) === brand)) return [];
  if (/\b(?:de la marca|marca)\s+[\p{L}\d-]+/iu.test(message) && !explicit.length && !brand) return [];
  const rain = codes.length ? null : rainIntent(message);
  const gloves = query.includes('guante');
  const boots = query.includes('botin');
  const sizeFollowUp = previous?.codes.length && chosenSize && !codes.length && !query.length;
  const filters = plan.busquedas?.length ? plan.busquedas : [{ rubro: '', terminos: [] }];
  const exclude = words(plan.excluir?.join(' '));
  const buckets = filters.map(({ rubro, terminos }) => {
    const terms = [...new Set(words(terminos.join(' ')))];
    const ranked = [];
    for (const variants of groups) {
      const exact = variants.find(item => codes.includes(item.code));
      if (codes.length && !exact) continue;
      const prior = variants.find(item => previous?.codes.includes(item.code));
      if (sizeFollowUp && !prior) continue;
      const selected = exact ?? (size ? variants.find(item => matchesSize(item.size, size)) : prior ?? variants[0]);
      if (!selected || (size && !matchesSize(selected.size, size))) continue;
      const title = fold(selected.name);
      if (!exact && gloves && !boots && !/^guantes?$/.test(fold(selected.category)) && !words(title).includes('guante')) continue;
      if (!exact && boots && !gloves && !words(title).includes('botin')) continue;
      if (rain) {
        const listed = rainTitle.test(title);
        if (rain === 'clothing' && !(listed && clothingTitle.test(title))) continue;
        if (rain === 'footwear' && !(listed && /\bbotas?\b/.test(title))) continue;
        if (rain === 'general' && !listed && !visibilityTitle.test(title)) continue;
      }
      if (rubro && fold(selected.category) !== fold(rubro)) continue;
      if (brand && fold(selected.brand) !== brand) continue;
      if (explicit.length && !explicit.includes(selected.brand)) continue;
      const score = matchScore(selected, query, terms, exclude);
      if (score < 0 || (!score && !exact && !prior && !rubro && !brand && !explicit.length && !size)) continue;
      const product = card(selected, variants, exact || size || prior);
      if (rain && !rainTitle.test(title)) product.complement = true;
      ranked.push({ score: score + (prior ? 10 : 0), card: product });
    }
    return ranked.sort((a, b) => b.score - a.score).map(result => result.card);
  });

  // Give different parts of a task a turn before offering another model of the same type.
  const result = new Map();
  let complement;
  const limit = plan.accion === 'comparar' && !/\b(?:tres|3)\b/i.test(message) ? 2 : 3;
  for (let i = 0; buckets.some(bucket => bucket[i]); i++) {
    for (const bucket of buckets) {
      const item = bucket[i];
      if (item?.complement) {
        complement ??= item;
        continue;
      }
      if (item) result.set(item.code, item);
      if (result.size === limit) return [...result.values()];
    }
  }
  if (result.size && complement) result.set(complement.code, complement);
  return [...result.values()];
}

const list = new Intl.ListFormat('es', { type: 'conjunction' });

function taskFocus(item) {
  const title = fold(item.name);
  if (/bota/.test(title) && /lluvia/.test(title)) return 'botas de lluvia';
  if (/lluvia|impermeable/.test(title)) return 'indumentaria de lluvia';
  if (/chaleco.*reflec|bandolera.*reflec/.test(title)) return 'visibilidad del personal';
  if (/soldador|soldadura/.test(title)) return 'artículos de soldadura';
  if (/casco/.test(title)) return 'cascos y accesorios';
  const rubro = fold(item.category);
  if (/^(?:bota|botin|zapato|zapatilla|calzad)/.test(rubro)) return 'calzado';
  return ({
    auditivo: 'protección auditiva', auditivos: 'protección auditiva', ocular: 'protección ocular',
    facial: 'protección facial', craneal: 'protección de la cabeza', vial: 'señalización vial', varios: '',
  })[rubro] ?? item.category.toLowerCase();
}

function comparison(products) {
  if (products.length === 1) return 'Encontré un solo modelo con esas características. ¿Querés ampliar la búsqueda?';
  const [a, b] = products;
  const difference = (a, b) => a.filter(value => !b.includes(value));
  if (a.sizes.length && b.sizes.length) {
    const shared = a.sizes.filter(size => b.sizes.includes(size));
    if (!shared.length) return 'Los dos primeros modelos no comparten talles publicados. Revisá las medidas de cada ficha.';
    if (shared.length < 6) return 'Los dos primeros coinciden en ' + (shared.length === 1 ? 'el talle ' : 'los talles ') + list.format(shared) + '.';
  }
  const first = difference(a.features, b.features);
  const second = difference(b.features, a.features);
  if (first.length && second.length) return 'El primer modelo figura con ' + list.format(first) + ' y el segundo con ' + list.format(second) + '.';
  if (a.brand && b.brand && a.brand !== b.brand) return 'El primer modelo es de ' + a.brand + ' y el segundo de ' + b.brand + '. Revisá las características en cada ficha.';
  return 'Las fichas no permiten confirmar más diferencias. Podés abrirlas y consultar al equipo comercial.';
}

export function catalogReply(groups, question, plan, mode = 'gemini') {
  const redirect = redirectQuestion(question);
  if (redirect) return redirect;
  if (plan.accion === 'cotizar') return quote;
  if (plan.accion === 'especialista') return specialist;
  if (plan.accion === 'inexistente') return noMatch;
  const followUp = prompts[plan.pregunta] || '';
  if (plan.accion === 'fuera') return { mode, products: [], answer: 'Puedo ayudarte con el catálogo de EXEMAC. ' + prompts.tarea };
  if (plan.accion === 'aclarar') return { mode, products: [], answer: followUp || prompts.tarea };
  if (plan.accion === 'marcas') {
    const categories = plan.busquedas.map(search => fold(search.rubro)).filter(Boolean);
    const available = categories.length ? groups.filter(([item]) => categories.includes(fold(item.category))) : groups;
    const { marcas } = catalogIndex(available);
    return marcas.length ? { mode, products: [], answer: 'En el catálogo figuran ' + list.format(marcas) + '. ¿Qué producto querés buscar?' } : noMatch;
  }

  const products = selectProducts(groups, question, plan);
  if (!products.length) return noMatch;
  const categories = labels(products.filter(item => !item.complement).map(taskFocus));
  let intro = products.length === 1 ? 'Encontré esta ficha en el catálogo.' : 'Encontré estas opciones en el catálogo.';
  if (plan.accion === 'comparar') intro = comparison(products);
  if (plan.accion === 'tarea') {
    intro = categories.length
      ? 'Para esa tarea podemos revisar ' + list.format(categories) + '.'
      : 'Estas fichas coinciden con las condiciones que describiste.';
    intro += ' Confirmá con el equipo técnico qué protección requiere el trabajo.';
    if (!followUp && categories.length > 1) intro += ' ¿En cuál de estos temas querés que profundicemos?';
  }
  let next = followUp;
  if (plan.accion !== 'comparar' && !codeList(question.message).length) {
    const rain = rainIntent(question.message);
    if (rain) {
      intro = rain === 'clothing' ? 'Estas prendas figuran para lluvia o como impermeables en el catálogo.'
        : 'Estas opciones principales mencionan lluvia o impermeabilidad en la ficha.';
      next = rain === 'clothing' ? '¿Preferís una capa o un traje?'
        : rain === 'general' ? '¿Buscás ropa, calzado o ambos?' : prompts.piso;
    } else if (products.every(item => /nitrilo/i.test(item.name)) && /limpi/.test(fold(question.message))) {
      intro = 'Encontré opciones de nitrilo. El material por sí solo no confirma que sirvan para tu limpieza.';
      next = '¿Qué producto de limpieza usás? Consultá la compatibilidad con el equipo técnico.';
    } else if (products.every(item => /\bbotin\b/.test(fold(item.name)))) {
      intro = requestedSize(question.message) ? 'Estos botines figuran en el talle que pediste.' : 'Podés comparar estos botines del catálogo.';
      next ||= prompts.piso;
    } else if (!next && !requestedSize(question.message) && products.some(item => item.sizes.length > 1)) {
      next = prompts.talle;
    }
  }
  return { mode, products, answer: [intro, next].filter(Boolean).join(' ') };
}

export function localFallback(groups, question) {
  const redirect = redirectQuestion(question);
  if (redirect) return redirect;
  const comparing = /\bcompar\w*/i.test(fold(question.message));
  const result = catalogReply(groups, question, {
    accion: comparing ? 'comparar' : 'buscar', continuar: true,
  }, 'local');
  if (!result.products.length) {
    return { ...result, mode: 'local', answer: 'Probá con el nombre del producto, un material o un código para que pueda buscar en el catálogo.' };
  }
  return result;
}
