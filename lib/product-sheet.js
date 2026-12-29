// Preserve the wording and order of the selected SKU, including limitations.
const commercial = /[$€£¥@]|\b(?:usd|ars|pesos?|d[oó]lares?|euros?|precios?|costos?|importe|tarifas?|descuentos?|cotizaci[oó]n|https?)\b/i;

export function sheetLines(details) {
  return String(details ?? '').split(/\r?\n/).map(line => line.trim())
    .filter(line => line && !commercial.test(line) && !/^caracter[ií]sticas del producto:?$/i.test(line));
}

// Only short, explicitly labelled, non-commercial fields can appear in a chat summary.
export function sheetHighlights(details) {
  const fields = [];
  for (const line of sheetLines(details)) {
    const match = line.match(/^[•*-]?\s*(Puntera|Capellada|Forro|Color|Material|Gramaje|Composici[oó]n|Planta exterior)\s*:\s*([\p{L}\d ,.\/-]{1,65})$/iu);
    if (match) fields.push(match[1] + ' ' + match[2].replace(/\.$/, ''));
  }
  return fields.sort((a,b) => Number(/^color /i.test(a)) - Number(/^color /i.test(b))).slice(0,2);
}
