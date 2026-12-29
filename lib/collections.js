const key = value => (value || '').trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

export const categories = [
  ['guantes-de-seguridad', 'Guantes de seguridad', 'Compará guantes de trabajo por material, recubrimiento y talle. Para cotizar, indicá qué piezas manipulás y si hay contacto con líquidos.', /^guantes?$/],
  ['calzado-de-seguridad', 'Calzado de seguridad', 'Botines, zapatos, botas y zapatillas de trabajo. Armá la curva de talles de tu equipo y consultá por punteras y tipos de suela.', /^(calzad[op]|botin|bota( de lluvia)?|zapato|zapatilla)s?$/],
  ['ropa-de-trabajo', 'Ropa de trabajo', 'Camisas, pantalones, mamelucos y prendas de abrigo para uniformes de planta. Prepará el pedido por sector, color y cantidad por talle.', /^(ropa|pantalon|camisa|remera|buzo|campera|chomba|ignifugo|mameluco|sweater|chaleco|saco|delantal|gastronomia)/],
  ['proteccion-ocular-y-facial', 'Protección ocular y facial', 'Anteojos, antiparras, visores y accesorios. Si necesitás un repuesto, incluí en tu consulta la marca y el modelo del soporte.', /^(ocular|facial)$/],
  ['proteccion-respiratoria', 'Protección respiratoria', 'Máscaras, filtros y cartuchos. Para revisar compatibilidades con el equipo técnico, identificá el contaminante y el modelo de máscara en uso.', /^respiradores$/],
  ['proteccion-auditiva', 'Protección auditiva', 'Explorá protectores de copa y de inserción. Indicá si se usan con casco y compartí la evaluación de ruido del puesto al consultar.', /^auditivos?$/],
  ['cascos-y-accesorios', 'Cascos y accesorios', 'Cascos de obra, arneses interiores y mentoneras. Consultá por el modelo de casco antes de pedir componentes de reposición.', /^craneal$/, /casco|mentonera|casquete|arnes|yugular/],
  ['trabajo-en-altura', 'Trabajo en altura', 'Arneses, líneas de vida y equipos retráctiles. Describí la estructura, el acceso y los puntos de anclaje para solicitar una evaluación en planta.', /^izaje y altura$/, /arnes|vida|anticaida|anclaje|retractil|salvacaida|amarre|mosqueton|rescate|antitrauma|descensor/],
  ['izaje-y-sujecion', 'Izaje y sujeción', 'Eslingas, grilletes y sistemas de sujeción de carga. Detallá la maniobra y las medidas requeridas para consultar la ficha correspondiente.', /^izaje y altura$/, /esl(?:inga|l?\.? pol)|gril|criqu|criq|gancho|suj |sujecion|tensor/],
  ['senalizacion-vial', 'Señalización vial', 'Conos, cintas, balizas y elementos de demarcación para accesos y circulación interna. Indicá las dimensiones y el entorno a señalizar.', /^vial$/],
  ['proteccion-contra-incendios', 'Protección contra incendios', 'Extintores y cartelería para instalaciones industriales. Consultá al equipo sobre el relevamiento de tu planta y la documentación necesaria.', /^matafuego$/],
  ['control-de-derrames', 'Control de derrames', 'Kits y pallets de contención. Para consultar por capacidad y compatibilidad, detallá el producto almacenado y el volumen de los recipientes.', /.*/, /antiderrame/],
].map(([slug, name, intro, rubro, pattern]) => ({
  slug, name, intro, match: row => rubro.test(key(row.Rubro)) && (!pattern || pattern.test(key(row.Descripcion))),
}));

export const industries = [
  ['metalurgia', 'Metalurgia', 'Para organizar el pedido de un taller metalúrgico, separá los puestos de corte, mecanizado y terminación. Indicá qué materiales trabaja cada equipo.', /anticorte|antiparra|protector auditivo|facial|lente |anteojo/, ['guantes-de-seguridad','proteccion-ocular-y-facial','proteccion-auditiva']],
  ['construccion', 'Construcción', 'Armá una lista por obra y etapa. Diferenciá los elementos personales de la señalización de accesos y los equipos que requieren una evaluación en altura.', /casco|botin|arnes de seguridad|chaleco reflectivo|valla vial/, ['cascos-y-accesorios','calzado-de-seguridad','trabajo-en-altura'], 'proteccion-en-altura'],
  ['agroindustria', 'Agroindustria', 'Para el trabajo en campo, acopios y plantas de procesamiento, separá las necesidades de los equipos de recepción, mantenimiento y carga.', /bota |lluvia|mameluco|guante moteado|antiparra/, ['ropa-de-trabajo','calzado-de-seguridad','guantes-de-seguridad']],
  ['electricidad', 'Industria eléctrica', 'Para mantenimiento eléctrico, indicá el equipo intervenido y las especificaciones de tu área de seguridad. Pedí la documentación de cada modelo antes de seleccionarlo.', /dielect|arco electrico|de bloqueo/, ['guantes-de-seguridad','proteccion-ocular-y-facial']],
  ['industria-quimica', 'Industria química', 'Organizá la consulta por sustancia y proceso. Compartí las hojas de seguridad para evaluar las tareas de trasvase, almacenamiento y respuesta a derrames.', /antiderrame|proteccion quimica|lavaojos|cartucho |semimascara/, ['control-de-derrames','proteccion-respiratoria'], 'deteccion-de-gases'],
  ['petroleo-y-gas', 'Petróleo y gas', 'Para cuadrillas de campo y paradas de planta, indicá las condiciones del sitio y los requisitos del operador. Consultá por relevamientos de detección de gases.', /petroler|ignif|inherente|antiderrame/, ['ropa-de-trabajo','control-de-derrames'], 'deteccion-de-gases'],
  ['logistica', 'Logística y transporte', 'Separá el pedido para depósito, playa de maniobras y transporte. Detallá los recorridos internos y las operaciones de sujeción de carga.', /criquet|cono |chaleco reflectivo|cinta reflectiva|baliza|tope de rueda/, ['senalizacion-vial','izaje-y-sujecion','calzado-de-seguridad']],
  ['soldadura', 'Soldadura', 'Para cotizar equipamiento de soldadura, indicá el proceso, el entorno y los puestos cercanos. Consultá por prendas, guantes y máscaras para el taller.', /soldador|soldadura|soldar|fotosensible/, ['guantes-de-seguridad','proteccion-ocular-y-facial','proteccion-respiratoria'], 'proteccion-contra-incendios'],
].map(([slug, name, intro, pattern, related, service]) => ({
  slug, name, intro, related, service, match: row => pattern.test(key(row.Descripcion)),
}));

const logos = ['de-pascale','libus','ombu','gamisol','bracol','worksafe'];
export function brandSlug(name) {
  return key(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function brandsFor(rows) {
  const brands = new Map();
  for (const { Marca } of rows) {
    const slug = brandSlug(Marca);
    if (!slug || ['varios','estampa'].includes(slug) || brands.has(slug)) continue;
    const name = ({ ombu: 'Ombú', worksafe: 'Worksafe', 'maximo-esfuerzo': 'Máximo Esfuerzo', 'delta-plus': 'Delta Plus' })[slug]
      || Marca.trim().replace(/^./, c => c.toUpperCase());
    brands.set(slug, {
      slug, name, logo: logos.includes(slug) ? '/marcas/' + slug + '.png' : null,
      dark: ['libus','ombu','gamisol','worksafe'].includes(slug),
    });
  }
  return [...brands.values()].sort((a,b) => a.name.localeCompare(b.name, 'es'));
}

export const sections = {
  categorias: { name: 'Categorías de productos', intro: 'Explorá el catálogo por tipo de equipo y compará modelos y talles.' },
  marcas: { name: 'Marcas del catálogo', intro: 'Buscá una marca para ver sus productos y consultar por un modelo específico.' },
  industrias: { name: 'Soluciones por industria', intro: 'Elegí tu actividad para armar un pedido y consultar por asesoramiento en planta.' },
};

export function entries(section, rows) {
  if (section === 'marcas') return brandsFor(rows);
  return (section === 'categorias' ? categories : industries).filter(entry => rows.some(entry.match));
}
