import 'server-only';
import { getDbConnection } from '@/lib/db';
import { catalogReply, groupCatalog, localFallback, parseQuestion, redirectQuestion, weldingOverview } from '@/lib/catalog-advisor';
import { askGemini } from '@/lib/catalog-gemini';
import { clientId, isSameOrigin, minuteLimit, readSubmission } from '@/lib/assistant-http';

const headers = { 'Cache-Control': 'no-store' };
const json = (body, status = 200) => Response.json(body, { status, headers });
const allowRequest = minuteLimit(60, 12);
const allowGemini = minuteLimit(10, 6);

export function GET() {
  return json({ configured: Boolean(process.env.GEMINI_API_KEY?.trim()) });
}

async function getCatalog() {
  const pool = await getDbConnection();
  const { recordset } = await pool.request().query(
    "SELECT Codigo, Descripcion, Familia, Rubro, Marca, Linea, Detalles, Url1 FROM Productos WHERE Discontinuado = 0 ORDER BY Codigo"
  );
  return groupCatalog(recordset);
}

// Only simultaneous questions share the same read, never a conversation or reply.
let pendingCatalog;

export async function POST(request) {
  if (!isSameOrigin(request.headers)) return json({ error: 'Origen no permitido.' }, 403);
  const client = clientId(request.headers, process.env.VERCEL === '1');
  if (!allowRequest(client)) return json({ error: 'Esperá un minuto para seguir consultando.' }, 429);

  const { body, error, status } = await readSubmission(request);
  if (error) return json({ error }, status);
  let question;
  try {
    question = parseQuestion(body);
  } catch (error) {
    return json({ error: error.message }, 400);
  }

  const redirect = redirectQuestion(question);
  if (redirect) return json(redirect);

  // Only use Gemini when the client has displayed the provider disclosure.
  const apiKey = body.useGemini === true && process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) question.history = [];
  let groups;
  try {
    pendingCatalog ??= getCatalog().finally(() => { pendingCatalog = undefined; });
    groups = await pendingCatalog;
  } catch {
    return json({ error: 'No pude leer el catálogo. Volvé a intentar en unos minutos.' }, 503);
  }

  const overview = weldingOverview(groups, question);
  if (overview) return json(overview);
  const direct = /\b\d{8}\b/.test(question.message);
  if (!apiKey || direct) return json(catalogReply(groups, question, {}, apiKey ? 'gemini' : 'local'));
  if (!allowGemini(client)) return json(localFallback(groups, question));
  try {
    const plan = await askGemini(apiKey, question, groups);
    if (plan.error) return json(localFallback(groups, question));
    return json(catalogReply(groups, question, plan));
  } catch {
    return json(localFallback(groups, question));
  }
}
