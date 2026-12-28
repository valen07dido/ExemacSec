import { getDbConnection } from '@/lib/db';
import { catalogReply, groupCatalog, localFallback, parseQuestion, redirectQuestion } from '@/lib/catalog-advisor';
import { askGemini } from '@/lib/catalog-gemini';

const headers = { 'Cache-Control': 'no-store' };
const json = (body, status = 200) => Response.json(body, { status, headers });
const unavailable = () => json({ error: 'Asistente local deshabilitado.' }, 404);

function isLocal(request) {
  const host = request.headers.get('host');
  const origin = request.headers.get('origin');
  return process.env.NODE_ENV === 'development'
    && /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/i.test(host)
    && (!origin || origin === 'http://' + host || origin === 'https://' + host);
}

export function GET(request) {
  if (!isLocal(request)) return unavailable();
  return json({ configured: Boolean(process.env.GEMINI_API_KEY?.trim()) });
}

// One local demo, with a shared in-process cap on provider calls.
let nextWindow = 0;
let calls = 0;
function withinBudget() {
  if (Date.now() >= nextWindow) {
    nextWindow = Date.now() + 60000;
    calls = 0;
  }
  return ++calls <= 10;
}

async function getCatalog() {
  const pool = await getDbConnection();
  const { recordset } = await pool.request().query(
    "SELECT Codigo, Descripcion, Familia, Rubro, Marca, Linea, Detalles, Url1 FROM Productos WHERE Discontinuado = 0 ORDER BY Codigo"
  );
  return groupCatalog(recordset);
}

export async function POST(request) {
  if (!isLocal(request)) return unavailable();
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    return json({ error: 'Se requiere JSON.' }, 415);
  }
  if (Number(request.headers.get('content-length')) > 24000) return json({ error: 'Consulta demasiado larga.' }, 413);
  const body = await request.json().catch(() => null);
  let question;
  try {
    question = parseQuestion(body);
  } catch (error) {
    return json({ error: error.message }, 400);
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) question.history = [];
  const redirect = redirectQuestion(question);
  if (redirect) return json(redirect);
  if (apiKey && body.useGemini !== true) {
    return json({ error: 'La configuración cambió. Actualizá la página antes de consultar a Gemini.' }, 409);
  }
  const direct = /\b\d{8}\b/.test(question.message);
  if (!direct && apiKey && !withinBudget()) return json({ error: 'Esperá un minuto para seguir consultando.' }, 429);
  let groups;
  try {
    groups = await getCatalog();
  } catch {
    return json({ error: 'No pude leer el catálogo. Volvé a intentar en unos minutos.' }, 503);
  }

  if (!apiKey || direct) return json(catalogReply(groups, question, {}, apiKey ? 'gemini' : 'local'));
  let plan;
  try {
    plan = await askGemini(apiKey, question, groups);
  } catch {
    return json(localFallback(groups, question));
  }
  if (plan.status === 429) return json(localFallback(groups, question));
  if (plan.error) return json({ error: plan.error }, plan.status);
  return json(catalogReply(groups, question, plan));
}
