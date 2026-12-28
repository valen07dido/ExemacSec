const maxBytes = 24000;

export function isSameOrigin(headers) {
  const host = headers.get('host')?.toLowerCase();
  const origin = headers.get('origin');
  const site = headers.get('sec-fetch-site');
  if (!host || !origin || (site && site !== 'same-origin')) return false;
  const local = /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/.test(host);
  return origin === 'https://' + host || (local && origin === 'http://' + host);
}

// Bound the actual stream even for requests without Content-Length.
export async function readSubmission(request) {
  const type = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') return { status: 415, error: 'Se requiere JSON.' };
  const oversized = { status: 413, error: 'Consulta demasiado larga.' };
  if (Number(request.headers.get('content-length')) > maxBytes) return oversized;
  const invalid = { status: 400, error: 'Consulta inválida.' };
  const reader = request.body?.getReader();
  if (!reader) return invalid;
  const buffer = new Uint8Array(maxBytes);
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.byteLength > maxBytes) {
        await reader.cancel().catch(() => {});
        return oversized;
      }
      buffer.set(value, length);
      length += value.byteLength;
    }
    const text = new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, length));
    return { body: JSON.parse(text) };
  } catch {
    return invalid;
  } finally {
    reader.releaseLock();
  }
}

// A bounded sliding window per server instance. Never rely on headers outside Vercel.
export function clientId(headers, onVercel) {
  return (onVercel && headers.get('x-forwarded-for')?.split(',')[0].trim()) || 'shared';
}

export function minuteLimit(total, perClient = total) {
  const calls = [];
  return (client, now = Date.now()) => {
    while (calls.length && calls[0].time <= now - 60000) calls.shift();
    if (calls.length >= total || calls.filter(call => call.client === client).length >= perClient) return false;
    calls.push({ client, time: now });
    return true;
  };
}
