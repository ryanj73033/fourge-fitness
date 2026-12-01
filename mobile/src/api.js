// Network features: Open Food Facts barcode lookup and Claude (photos, labels, coach).
import { DB } from './store';

/* ---------- Open Food Facts (free, open barcode database) ---------- */
export async function lookupBarcode(code) {
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,brands,serving_size,serving_quantity,nutriments`;
  const r = await fetch(url, { headers: { 'User-Agent': 'FORGE/1.0 (personal fitness app)' } });
  if (!r.ok) return null;
  const j = await r.json();
  if (j.status !== 1 || !j.product) return null;
  const p = j.product, n = p.nutriments || {}, sg = +p.serving_quantity || 0;
  // Prefer per-serving values; fall back to per-100 g (scaled to the serving when known).
  const val = key => {
    if (n[key + '_serving'] != null && sg) return +n[key + '_serving'];
    if (n[key + '_100g'] != null) return sg ? (+n[key + '_100g'] * sg) / 100 : +n[key + '_100g'];
    return 0;
  };
  return {
    name: p.product_name || 'Product', brand: String(p.brands || '').split(',')[0].trim(),
    sd: p.serving_size || (sg ? `${sg} g` : '100 g'), sg: sg || 100, bc: code,
    k: val('energy-kcal'), p: val('proteins'), c: val('carbohydrates'), f: val('fat'), src: 'Open Food Facts',
  };
}

/* ---------- Claude ---------- */
export const hasAI = () => !!DB.settings.apiKey;

async function callClaude(messages, maxTokens = 1500, system) {
  const { apiKey, model } = DB.settings;
  if (!apiKey) { const e = new Error('Add your Claude API key in Profile → Settings to use AI features.'); e.code = 'nokey'; throw e; }
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: model || 'claude-sonnet-5-5', max_tokens: maxTokens, ...(system ? { system } : {}), messages }),
  });
  if (!r.ok) {
    let msg = `Claude request failed (${r.status}).`;
    if (r.status === 401) msg = 'Your Claude API key was rejected. Check it in Profile → Settings.';
    if (r.status === 429) msg = 'Too many requests. Wait a minute and try again.';
    throw new Error(msg);
  }
  const j = await r.json();
  return (j.content || []).map(c => c.text || '').join('');
}
function parseJSON(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('Claude returned an unexpected answer. Try again.');
  return JSON.parse(text.slice(a, b + 1));
}
const img = b64 => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } });

export async function readLabel(b64) {
  const t = await callClaude([{ role: 'user', content: [img(b64), { type: 'text', text:
    'This photo shows a food package and/or its Nutrition Facts label. Read the values PER SERVING exactly as printed. Return ONLY JSON: {"readable":true,"name":"product name if visible, else a short description","brand":"","servingDesc":"as printed, e.g. 2/3 cup (55g)","servingG":55,"kcal":0,"protein":0,"carbs":0,"fat":0}. If no nutrition label is visible, return {"readable":false}.' }] }], 600);
  const r = parseJSON(t);
  if (!r || r.readable === false) return null;
  return { name: String(r.name || ''), brand: String(r.brand || ''), sd: String(r.servingDesc || ''), sg: +r.servingG || 0, k: +r.kcal || 0, p: +r.protein || 0, c: +r.carbs || 0, f: +r.fat || 0 };
}

export async function estimateMeal({ b64, place, desc }) {
  const prompt = `Estimate the nutrition of ${b64 ? 'the food in this photo' : 'this meal'} for one person${place ? `, from ${place}` : ''}.${desc ? ` The person describes it as: ${desc}.` : ''} If it's from a chain restaurant whose published nutrition you know, use those numbers; otherwise estimate typical portions. Break it into visible components with estimated weights in grams. Return ONLY JSON: {"name":"short meal name","items":[{"food":"","g":0,"k":0,"p":0,"c":0,"f":0}],"note":"one short thing to double-check"}. If there's no food, return {"items":[]}.`;
  const t = await callClaude([{ role: 'user', content: b64 ? [img(b64), { type: 'text', text: prompt }] : prompt }], 1000);
  const r = parseJSON(t);
  const items = (Array.isArray(r.items) ? r.items : []).slice(0, 12).map(x => ({ food: String(x.food || ''), g: +x.g || 0, k: +x.k || 0, p: +x.p || 0, c: +x.c || 0, f: +x.f || 0 }));
  if (!items.length) throw new Error('No food found. Try again with the whole plate in frame.');
  return { name: String(r.name || 'Meal'), items, note: String(r.note || '') };
}

export async function chat(system, messages) {
  return callClaude(messages.map(m => ({ role: m.role, content: m.content })), 900, system);
}
