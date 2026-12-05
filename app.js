// Menú de Casa RV — lógica de la app
import * as D from './data.js';
import * as Y from './sync.js';

const VERSION = '1.3.0';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 60) || 'x';
const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const UNITS = ['g', 'ml', 'pz', 'taza', 'reb', 'paq', 'scoop', '-'];
const DEF = { adults: 2, kids: 1, kidName: '', kidFixedDes: true, mode: 'plan', wview: 'simple' };

const S = { tab: 'hoy', hoy: null, week: '', wk: null, list: null, items: [], recipes: [], favs: {}, set: { ...DEF }, uid: '', names: {}, hh: null, hid: '',
  last: null, sheet: null, rq: '', rf: 'all', rview: 'rec', confirm: '', live: 'local', eqItem: 'pechuga de pollo', eqQ: 100 };
let ST = null;               // almacén activo (local o nube)
let SUBS = [], WSUBS = [];   // suscripciones
const EX = {};               // documentos que ya existen

/* ---------- fechas ---------- */
function monday(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
const wid = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const wdate = w => { const [a, b, c] = w.split('-').map(Number); return new Date(a, b - 1, c); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dshort = d => `${d.getDate()} ${MES[d.getMonth()]}`;
function weekLabel(w) { const a = wdate(w), b = addDays(a, 6); return a.getMonth() === b.getMonth() ? `${a.getDate()} al ${b.getDate()} de ${MES[b.getMonth()]}` : `${dshort(a)} al ${dshort(b)}`; }
S.week = wid(monday(new Date()));

/* ---------- recetas ---------- */
const kidLabel = () => (S.set.kidName || '').trim() || 'niño';
const rows = () => D.TIEMPOS.filter(t => t !== 'alm'); // el almuerzo del niño va dentro del desayuno
const tLabel = t => D.TNAME[t];
const slots = () => (S.wk && S.wk.slots) || {};
const allRecipes = () => [...D.RECIPES, ...S.recipes];
const byId = id => id === 'libre' ? D.LIBRE : (D.RECIPES.find(r => r.id === id) || S.recipes.find(r => r.id === id));
const eligible = t => allRecipes().filter(r => r.t.includes(t) && !r.kidOnly);
const planOpts = t => D.RECIPES.filter(r => r.src === 'plan' && r.opt && r.t.includes(t)).sort((a, b) => a.opt - b.opt);

function cleanIng(i) {
  if (!i || typeof i.n !== 'string' || !i.n.trim()) return null;
  const u = UNITS.includes(i.u) ? i.u : 'pz', q = Math.max(0, Math.min(5000, +i.q || 0));
  return { n: i.n.trim().slice(0, 60), q: u === '-' ? 0 : (q || 1), u, a: D.AISLE[i.a] ? i.a : guessAisle(i.n), est: !!i.est };
}
function cleanRecipe(id, d) {
  if (!d || typeof d.name !== 'string' || !d.name.trim()) return null;
  const t = (Array.isArray(d.t) ? d.t : [d.t]).filter(x => D.TNAME[x]);
  return { id, name: d.name.trim().slice(0, 80), t: t.length ? t : ['com'], src: 'casa', note: typeof d.note === 'string' ? d.note.slice(0, 300) : '',
    a: (Array.isArray(d.a) ? d.a : []).map(cleanIng).filter(Boolean).slice(0, 30),
    n: (Array.isArray(d.n) ? d.n : []).map(cleanIng).filter(Boolean).slice(0, 30), by: typeof d.by === 'string' ? d.by : '' };
}
const ING_AISLE = {}; D.RECIPES.forEach(r => [...r.a, ...r.n].forEach(i => ING_AISLE[norm(i.n)] = i.a)); Object.entries(D.EQ_AISLE).forEach(([k, v]) => ING_AISLE[norm(k)] = v);
const KW = [['L', /leche|queso|yogur|crema|mantequilla|cottage|requeson/], ['P', /pollo|carne|res\b|cerdo|pescado|atun|salmon|camaron|huevo|pavo|jamon|bistec|arrachera|claras/], ['C', /pan\b|tortilla|arroz|avena|pasta|cereal|galleta|tostada|papa|camote|granola/], ['F', /manzana|platano|fresa|naranja|mandarina|pera|uva|mango|papaya|melon|sandia|pina|limon|kiwi|arandano/], ['V', /lechuga|jitomate|tomate|cebolla|chile|calabac|zanahoria|pepino|nopal|espinaca|brocoli|chayote|champi|pimiento|ejote|repollo|cilantro/], ['G', /frijol|lenteja|garbanzo|haba|edamame/], ['A', /aguacate|nuez|almendra|cacahuate|semilla|chia/], ['D', /aceite|^sal$|pimienta|ajo|comino|oregano|consome|salsa|vinagre|azucar|splenda|stevia|canela|vainilla|mostaza|miel/]];
function guessAisle(n) {
  const k = norm(n).trim(); if (ING_AISLE[k]) return ING_AISLE[k];
  let best = '', bl = 0;
  if (k.length > 3) for (const key in ING_AISLE) { const l = k.includes(key) ? key.length : key.includes(k) ? k.length : 0; if (l > bl) { bl = l; best = key; } }
  if (best && bl > 3) return ING_AISLE[best];
  for (const [a, r] of KW) if (r.test(k)) return a; return 'O';
}

/* ---------- equivalentes ---------- */
function eqGroupsOf(n, u) { return D.EQ.filter(g => g.items.some(it => it[0] === n && (!u || it[2] === u))); }
function swapOptions(n, u) {
  const seen = new Set([n]), out = [];
  for (const g of eqGroupsOf(n, u)) for (const it of g.items) if (!seen.has(it[0])) { seen.add(it[0]); out.push(it[0]); }
  return out;
}
function convert(n, q, u, target) {
  for (const g of eqGroupsOf(n, u)) {
    const src = g.items.find(it => it[0] === n), tg = g.items.find(it => it[0] === target);
    if (src && tg) return { n: tg[0], q: q / src[1] * tg[1], u: tg[2] };
  }
  return null;
}
function applySw(ing, sw) {
  if (!sw) return ing;
  return ing.map(i => { const t = sw[slug(i.n)]; if (!t) return i; const c = convert(i.n, i.q, i.u, t); return c ? { ...i, ...c, a: D.EQ_AISLE[c.n] || i.a, swapped: i.n } : i; });
}
const scale = (ing, k) => ing.map(i => ({ ...i, q: i.u === '-' ? 0 : i.q * k }));

// quién come qué en un tiempo del día
function portionsFor(t, v) {
  const out = [], r = v ? byId(v.mid) : null, A = +S.set.adults || 0, K = +S.set.kids || 0;
  if (A && D.ADULT_T.includes(t) && r && !r.kidOnly) out.push({ who: 'a', r, ing: applySw(r.a.length ? r.a : scale(r.n, 2), v.sw), count: A });
  if (!K || !D.KID_T.includes(t)) return out;
  const kidPart = (kr, tag) => {
    let ing, shown = kr;
    if (kr.n.length) ing = kr.n; else if (kr.nAlt) { shown = byId(kr.nAlt); ing = shown.n; } else ing = scale(kr.a, 0.5);
    return { who: 'n', r: shown, ing: kr === r && v ? applySw(ing, v.sw) : ing, count: K, tag };
  };
  if (t === 'des' && S.set.kidFixedDes) {
    out.push(kidPart(byId('des-nino'), 'fijo'));          // su desayuno fijo
    if (r && !r.kidOnly && r.src !== 'libre') out.push(kidPart(r, 'alm')); // su almuerzo: lo mismo que los adultos, en su porción
  } else if (r) out.push(kidPart(r, ''));
  return out;
}

/* ---------- formato ---------- */
function frac(n) { if (Math.abs(n - Math.round(n)) < 0.02) return String(Math.round(n)); const w = Math.floor(n), f = n - w; const m = f >= .7 ? '¾' : f >= .6 ? '⅔' : f >= .45 ? '½' : f >= .3 ? '⅓' : f >= .2 ? '¼' : '⅛'; return w ? w + m : m; }
const UL = { reb: 'reb.', paq: 'paq.', scoop: 'scoop', taza: 'taza' };
function fmtPortion(i) {
  if (i.u === '-') return 'al gusto';
  if (i.est) return 'al gusto';
  const q = i.u === 'g' || i.u === 'ml' ? String(Math.round(i.q)) : frac(i.q);
  return `${q} ${UL[i.u] || i.u}`;
}
function fmtBuy(q, u, n) {
  if (u === 'g' || u === 'ml') { const r = Math.max(50, Math.ceil(q / 50) * 50); if (r >= 1000) return `${String(Math.round(r / 100) / 10).replace('.', ',')} ${u === 'g' ? 'kg' : 'l'}`; return `${r} ${u}`; }
  if (u === 'pz') { const c = Math.max(1, Math.ceil(q - 0.1)); return n === 'huevo' && c >= 12 ? `${c} pz (${frac(c / 12)} doc.)` : `${c} pz`; }
  if (u === 'taza') { const c = Math.ceil(q * 2) / 2; return `${frac(c)} ${c > 1 ? 'tazas' : 'taza'}`; }
  if (u === 'reb') return `${Math.ceil(q)} reb.`;
  if (u === 'paq') return `${Math.ceil(q)} paq.`;
  if (u === 'scoop') return `${Math.ceil(q)} scoops`;
  return '';
}

/* ---------- lista del súper ---------- */
function buildList() {
  const sl = slots(), agg = {}, staples = {};
  const any = Object.values(sl).some(Boolean);
  if (!any) return { items: [], staples: [] };
  for (let d = 0; d < 7; d++) for (const t of rows()) {
    for (const p of portionsFor(t, sl[`${d}_${t}`])) for (const i of p.ing) {
      const dish = p.r.name;
      if (i.u === '-') { staples[slug(i.n)] = i.n; continue; }
      const b = D.BUY[i.n], n = b ? b.n : i.n, u = b ? b.u : i.u, q = i.q * p.count * (b ? b.k : 1);
      const key = slug(n + '_' + u), g = agg[key] || (agg[key] = { key, n, u, a: i.a, q: 0, uses: 0, est: true, cooked: b && i.n !== n ? i.n : '', dishes: new Map() });
      g.q += q; g.uses++; if (!i.est) g.est = false;
      const ds = g.dishes.get(dish) || { days: new Set(), q: 0 }; ds.days.add(d); ds.q += q; g.dishes.set(dish, ds);
    }
  }
  return { items: Object.values(agg).sort((a, b) => a.n.localeCompare(b.n, 'es')), staples: Object.entries(staples).map(([key, n]) => ({ key: 's_' + key, n })).sort((a, b) => a.n.localeCompare(b.n, 'es')) };
}

/* ---------- sugerencias ---------- */
const PROT_OF = r => { const p = (r.a[0] || r.n[0] || {}).n || ''; return /pollo/.test(p) ? 'pollo' : /res|bistec|arrachera/.test(p) ? 'res' : /pescado|atún|salmón|camarón/.test(p) ? 'pescado' : /huevo|claras/.test(p) ? 'huevo' : /yogurt|cottage|queso/.test(p) ? 'lácteo' : 'otro'; };
function score(r, d, t, sl) {
  let s = Math.random() * .6, why = '';
  const vals = Object.values(sl).filter(Boolean), used = vals.filter(v => v.mid === r.id).length;
  s -= used * 2.5;
  if (r.src === 'plan') { s += 1; why = `Del plan · opción ${r.opt}`; }
  if (S.favs[r.id]) { s += 1.2; why = why || 'Favorita de la casa'; }
  const p = PROT_OF(r), nb = [sl[`${d - 1}_${t}`], sl[`${d + 1}_${t}`]];
  if (t === 'com') nb.push(sl[`${d}_cen`]); if (t === 'cen') nb.push(sl[`${d}_com`]); if (t === 'alm') nb.push(sl[`${d}_des`]); if (t === 'des') nb.push(sl[`${d}_alm`]);
  if (nb.some(v => v && byId(v.mid) && PROT_OF(byId(v.mid)) === p)) s -= 1;
  if ((t === 'com' || t === 'cen') && p !== 'otro' && !vals.some(v => byId(v.mid) && PROT_OF(byId(v.mid)) === p)) { s += .6; why = why || `Aún no hay ${p} esta semana`; }
  if (S.last && S.last.has(r.id)) s -= .5;
  if (r.src === 'var') why = why || `Variación de ${byId(r.of)?.name.toLowerCase() || 'el plan'}`;
  if (!why) why = used ? 'Ya está esta semana' : 'Para variar';
  return { r, s, why };
}
const suggest = (d, t, n, sl) => eligible(t).map(r => score(r, d, t, sl || slots())).sort((a, b) => b.s - a.s).slice(0, n || 4);
async function loadLast() {
  S.last = new Set();
  try { const w = await ST.get('weeks/' + wid(addDays(wdate(S.week), -7))); Object.values((w && w.slots) || {}).forEach(v => v && v.mid && S.last.add(v.mid)); } catch (e) { }
}
const slotVal = r => ({ mid: r.id, name: r.name, by: S.uid || '' });
async function propose() {
  if (!S.last) await loadLast();
  const sl = { ...slots() }, patch = {};
  for (const t of rows()) {
    if (t === 'des' && !+S.set.adults) continue;
    if (S.set.mode === 'plan') {
      const o = planOpts(t); if (!o.length) continue;
      for (let d = 0; d < 7; d++) { const k = `${d}_${t}`; if (!sl[k]) sl[k] = patch[k] = slotVal(o[(d + (t === 'alm' ? 1 : 0)) % o.length]); }
    } else {
      for (let d = 0; d < 7; d++) { const k = `${d}_${t}`; if (sl[k]) continue; const top = suggest(d, t, 1, sl)[0]; if (top) sl[k] = patch[k] = slotVal(top.r); }
    }
  }
  const n = Object.keys(patch).length;
  if (!n) return toast('La semana ya está completa');
  writeSlots(patch);
  toast(`Listo: ${n} tiempos. Toca cualquiera para cambiarlo.`);
}

/* ---------- escritura ---------- */
function onErr(e) {
  console.warn(e);
  const c = e && e.code;
  toast(c === 'permission-denied' ? 'Sin permiso para guardar en este hogar' : c === 'resource-exhausted' ? 'Se llegó al límite gratuito de hoy; intenta mañana' : 'No se pudo guardar, intenta de nuevo');
}
const run = p => Promise.resolve(p).catch(onErr);
function setKeys(path, field, patch) { if (ST) run(ST.update(path, patch, field)); }
function writeSlots(patch) { const w = 'weeks/' + S.week, full = { ...slots(), ...patch }; S.wk = { ...(S.wk || {}), slots: full }; render(); setKeys(w, 'slots', patch); }
function toggleCheck(key) { const p = 'lists/' + S.week, cur = (S.list && S.list.checked) || {}, patch = { [key]: !cur[key] }; S.list = { ...(S.list || {}), checked: { ...cur, ...patch } }; render(); setKeys(p, 'checked', patch); }
function toggleFav(id) { const patch = { [id]: !S.favs[id] }; S.favs = { ...S.favs, ...patch }; setKeys('meta/favs', 'ids', patch); }
function saveRecipe(id, r) { const c = cleanRecipe(id, r); if (!c) return null; S.recipes = [...S.recipes.filter(x => x.id !== id), c]; run(ST.set('recipes/' + id, r)); return c; }
function saveSettings() { run(ST.set('meta/settings', { ...S.set })); render(); }

/* ---------- suscripciones ---------- */
function setSync() {
  const el = $('#sync');
  if (S.live === 'local') { el.textContent = 'Local'; el.className = 'sync warn'; }
  else if (S.live === 'offline') { el.textContent = 'Sin señal'; el.className = 'sync warn'; }
  else if (S.live === 'saving') { el.textContent = 'Guardando…'; el.className = 'sync'; }
  else if (S.live === 'live') { el.textContent = 'En vivo'; el.className = 'sync ok'; }
  else { el.textContent = 'Conectando…'; el.className = 'sync'; }
}
function meta(m) { if (!ST || ST.kind !== 'cloud' || !m.status) return; if (m.status !== S.live) { S.live = m.status; setSync(); } }
function watchDoc(path, on, list) { list.push(ST.watchDoc(path, (d, m) => { EX[path] = !!d; on(d); meta(m); render(); })); }
function subscribeWeek() {
  WSUBS.forEach(u => u()); WSUBS = []; S.wk = null; S.list = null; S.last = null;
  watchDoc('weeks/' + S.week, d => { S.wk = d; }, WSUBS);
  watchDoc('lists/' + S.week, d => { S.list = d; }, WSUBS);
}
function subscribeAll() {
  SUBS.forEach(u => u()); SUBS = [];
  SUBS.push(ST.watchColl('items', (xs, m) => { S.items = xs.filter(i => typeof i.name === 'string').sort((a, b) => (a.at || 0) - (b.at || 0)); meta(m); render(); }));
  SUBS.push(ST.watchColl('recipes', (xs, m) => { S.recipes = xs.map(x => cleanRecipe(x.id, x)).filter(Boolean); meta(m); render(); redrawSheet(true); }));
  watchDoc('meta/settings', d => { if (d) S.set = { ...DEF, ...d, adults: Math.max(0, Math.min(8, +d.adults || 0)), kids: Math.max(0, Math.min(8, +d.kids || 0)) }; }, SUBS);
  watchDoc('meta/favs', d => { S.favs = (d && d.ids) || {}; }, SUBS);
  subscribeWeek();
}
let namesAsked = 0;
const who = id => {
  if (!id) return ''; if (id === S.uid) return 'tú';
  const n = (S.names[id] || '').split(' ')[0];
  if (!n && hhUnsub && hhUnsub.reload && Date.now() - namesAsked > 15000) { namesAsked = Date.now(); setTimeout(hhUnsub.reload); }
  return n || 'alguien';
};

/* ---------- vistas ---------- */
/* ---------- Hoy: lo que toca, con cantidades para cocinar ---------- */
const capKid = () => { const k = kidLabel(); return k[0].toUpperCase() + k.slice(1); };
const TIMES = [['des', 11], ['com', 17], ['col', 19.5], ['cen', 22.5]];
function nowSlot() {
  const n = new Date(), h = n.getHours() + n.getMinutes() / 60, d = (n.getDay() + 6) % 7, rs = rows();
  for (const [t, lim] of TIMES) if (rs.includes(t) && h < lim) return { d, t };
  return d < 6 ? { d: d + 1, t: 'des' } : { d, t: 'cen' };
}
function forWhom(parts) {
  const A = parts.filter(p => p.who === 'a').reduce((s, p) => s + p.count, 0), kp = parts.filter(p => p.who === 'n'), K = kp.reduce((s, p) => s + p.count, 0);
  const tag = kp.some(p => p.tag === 'alm') ? ' (almuerzo)' : kp.some(p => p.tag === 'fijo') ? ' · su desayuno' : '';
  return [A ? `${A} ${A === 1 ? 'adulto' : 'adultos'}` : '', K ? (K === 1 ? capKid() : `${K} niños`) + tag : ''].filter(Boolean).join(' y ');
}
const fmtQ = (q, u) => fmtPortion({ q: u === 'g' || u === 'ml' ? Math.round(q / 5) * 5 || Math.round(q) : q, u });
function prepGroups(t, v) {
  const groups = [];
  for (const p of portionsFor(t, v)) {
    let g = groups.find(x => x.r.id === p.r.id);
    if (!g) groups.push(g = { r: p.r, parts: [] });
    g.parts.push(p);
  }
  return groups.map(g => {
    const rowsM = {}, gusto = new Set(), multi = g.parts.length > 1 || g.parts[0].count > 1;
    for (const p of g.parts) for (const i of p.ing) {
      if (i.u === '-' || i.est) { gusto.add(i.n); continue; }
      const k = i.n + '|' + i.u, r = rowsM[k] || (rowsM[k] = { n: i.n, u: i.u, total: 0, by: [], swapped: i.swapped });
      r.total += i.q * p.count; r.by.push(`${fmtQ(i.q, i.u)} ${p.who === 'a' ? (p.count > 1 ? 'c/adulto' : 'adulto') : kidLabel()}`);
    }
    return { ...g, who: forWhom(g.parts), multi, rows: Object.values(rowsM), gusto: [...gusto] };
  });
}
function prepHTML(g, first) {
  return `<div class="${first ? '' : 'kidsec'}">${first ? `<h2>${esc(g.r.name)}</h2>` : `<h3>${esc(g.r.name)}</h3>`}<p class="for">${esc(g.who)}</p>
    <ul class="ingt">${g.rows.map(r => `<li><span class="n">${esc(r.n)}</span><span class="t">${esc(fmtQ(r.total, r.u))}</span>${g.multi ? `<span class="b">${esc(r.by.join(' · '))}</span>` : ''}${r.swapped ? `<span class="b">en vez de ${esc(r.swapped)}</span>` : ''}</li>`).join('')}</ul>
    ${g.gusto.length ? `<p class="gusto"><b>Al gusto:</b> ${esc(g.gusto.join(', '))}</p>` : ''}${g.r.note ? `<p class="gusto">${esc(g.r.note)}</p>` : ''}</div>`;
}
function hoyHTML() {
  const ns = nowSlot(), isCur = S.week === wid(monday(new Date())), today = (new Date().getDay() + 6) % 7;
  if (!S.hoy) S.hoy = isCur ? ns : { d: 0, t: 'des' };
  const { d, t } = S.hoy, sl = slots(), v = sl[`${d}_${t}`], w0 = wdate(S.week), rs = rows();
  const strip = DIA.map((x, i) => `<button class="${i === d ? 'on' : ''} ${isCur && i === today ? 'today' : ''}" data-act="hoy-d" data-d="${i}" aria-pressed="${i === d}" aria-label="${x} ${dshort(addDays(w0, i))}">${x.slice(0, 2)}<small>${addDays(w0, i).getDate()}</small></button>`).join('');
  const pills = rs.map(x => `<button class="${x === t ? 'on' : ''} ${isCur && ns.d === d && ns.t === x ? 'now' : ''}" data-act="hoy-t" data-t="${x}" aria-pressed="${x === t}">${D.TNAME[x]}</button>`).join('');
  const groups = prepGroups(t, v);
  let card;
  if (v && v.mid === 'libre') card = `<h2>Comida libre</h2><p class="for">${esc(D.LIBRE.note)}</p>`;
  else if (v) card = groups.map((g, i) => prepHTML(g, i === 0)).join('') || `<h2>${esc(v.name)}</h2><p class="for">Sin ingredientes: agrégalos en Recetas.</p>`;
  else {
    const kid = groups.find(g => g.parts.some(p => p.who === 'n'));
    card = `<h2 class="muted">Sin plan para ${D.TNAME[t].toLowerCase()}</h2>
      <div class="quick">${planOpts(t).map(r => `<button class="sug plan" data-act="quick" data-id="${esc(r.id)}"><b>${esc(r.name)}</b><span>Opción ${r.opt} del plan</span></button>`).join('')}</div>
      <button class="link" data-act="slot" data-d="${d}" data-t="${t}">Ver más opciones</button>${kid ? prepHTML(kid, false) : ''}`;
  }
  const idx = rs.indexOf(t), nt = rs[idx + 1], nv = nt ? sl[`${d}_${nt}`] : null;
  const label = isCur && d === today ? 'Hoy' : isCur && d === today + 1 ? 'Mañana' : DIA[d];
  return `<section class="hoyband"><div class="wrap"><p class="lbl">${label}, ${DIA[d].toLowerCase()} ${dshort(addDays(w0, d))}</p>
    <div class="dstrip">${strip}</div><div class="tpills" role="group" aria-label="Tiempo de comida">${pills}</div></div></section>
  <div class="wrap"><article class="prep">${card}
    ${v ? `<div class="acts" style="margin:16px 0 0"><button class="btn" data-act="slot" data-d="${d}" data-t="${t}">Cambiar</button></div>` : ''}</article>
    ${nt ? `<button class="next" data-act="hoy-t" data-t="${nt}"><span><span class="small muted">Después · ${D.TNAME[nt]}</span><br><b>${esc(nv ? nv.name : 'Sin plan')}</b></span><span aria-hidden="true">›</span></button>` : ''}
  </div>`;
}

/* ---------- Semana ---------- */
/* ---------- Menú sencillo: 2 opciones por tiempo, alternadas ---------- */
const SDAYS = { a: [0, 2, 4, 6], b: [1, 3, 5] };
const dayAbbr = ds => ds.map(d => DIA[d].slice(0, 2)).join(' · ');
const simple = () => (S.wk && S.wk.simple) || {};
function applySimple(map) {
  const cur = simple(), patch = {}, keys = {};
  for (const t in map) {
    const nv = { ...(cur[t] || {}) };
    for (const w of ['a', 'b']) {
      if (!(w in map[t])) continue;
      const r = map[t][w] ? byId(map[t][w]) : null; nv[w] = r ? r.id : null;
      for (const d of SDAYS[w]) patch[`${d}_${t}`] = r ? slotVal(r) : null;
    }
    keys[t] = nv;
  }
  S.wk = { ...(S.wk || {}), simple: { ...cur, ...keys } };
  writeSlots(patch);
  setKeys('weeks/' + S.week, 'simple', keys);
}
function simpleHTML() {
  const sim = simple(), sl = slots(), rs = rows();
  const any = rs.some(t => sim[t] && (sim[t].a || sim[t].b));
  const cards = rs.map(t => {
    const c = sim[t] || {};
    const row = w => {
      const r = c[w] ? byId(c[w]) : null;
      const changed = r && SDAYS[w].some(d => !sl[`${d}_${t}`] || sl[`${d}_${t}`].mid !== r.id);
      return `<button class="sopt ${r ? '' : 'empty'}" data-act="simple-pick" data-t="${t}" data-w="${w}"><span class="ab">${w.toUpperCase()}</span><span class="sn">${r ? esc(r.name) : 'Elegir'}<small>${dayAbbr(SDAYS[w])}${changed ? ' · con cambios por día' : ''}</small></span></button>`;
    };
    return `<article class="simp"><h3>${D.TNAME[t]}</h3>${row('a')}${row('b')}</article>`;
  }).join('');
  return `<div class="acts">${any ? '' : '<button class="btn pri" data-act="simple-plan">Usar las 2 del plan</button>'}<button class="btn" data-act="simple-last">Repetir la semana pasada</button>
    ${any ? `<button class="link" data-act="empty-week">${S.confirm === 'empty' ? '¿Seguro?' : 'Vaciar'}</button>` : ''}</div>
    <div class="simps">${cards}</div>`;
}
function weekHTML() {
  const sl = slots(), rs = rows(), w0 = wdate(S.week), now = new Date(), isCur = S.week === wid(monday(now)), di = (now.getDay() + 6) % 7;
  let planned = 0; for (let d = 0; d < 7; d++) for (const t of rs) if (sl[`${d}_${t}`]) planned++;
  const total = 7 * rs.length, libres = Object.values(sl).filter(v => v && v.mid === 'libre').length;
  const days = [0, 1, 2, 3, 4, 5, 6].map(d => `<article class="day ${isCur && d === di ? 'now' : ''}"><h3>${DIA[d]} <span>${dshort(addDays(w0, d))}</span></h3>${rs.map(t => { const v = sl[`${d}_${t}`]; return `<button class="slot ${v ? '' : 'empty'} ${v && v.mid === 'libre' ? 'libre' : ''}" data-act="slot" data-d="${d}" data-t="${t}"><span class="tl">${D.TNAME[t]}</span><span class="tn">${v ? esc(v.name) : '+'}</span></button>`; }).join('')}</article>`).join('');
  return `<div class="wrap page">
    <div class="wk"><button class="ib" data-act="wk" data-n="-1" aria-label="Semana anterior">‹</button><h2>${weekLabel(S.week)}</h2><button class="ib" data-act="wk" data-n="1" aria-label="Semana siguiente">›</button></div>
    <div class="seg2" role="tablist" aria-label="Forma de planear"><button class="${S.set.wview !== 'dias' ? 'on' : ''}" data-act="wview" data-v="simple" role="tab" aria-selected="${S.set.wview !== 'dias'}">Sencillo</button><button class="${S.set.wview === 'dias' ? 'on' : ''}" data-act="wview" data-v="dias" role="tab" aria-selected="${S.set.wview === 'dias'}">Por día</button></div>
    ${S.set.wview !== 'dias' ? simpleHTML() : `<div class="acts"><button class="btn pri" data-act="propose">${planned ? 'Completar' : 'Proponer semana'}</button>
      <div class="prog">${planned}/${total}${libres ? ` · ${libres} libre` : ''}<div class="meter"><i style="width:${Math.round(planned / total * 100)}%"></i></div></div>
      ${isCur ? '' : '<button class="link" data-act="wk" data-n="0">Hoy</button>'}
      ${planned ? `<button class="link" data-act="empty-week">${S.confirm === 'empty' ? '¿Seguro?' : 'Vaciar'}</button>` : ''}</div>
    ${libres > 1 ? '<p class="small" style="color:var(--tom);margin:-6px 2px 12px">El plan sugiere una comida libre por semana.</p>' : ''}
    <div class="days">${days}</div>`}</div>`;
}

function superHTML() {
  const L = buildList(), ck = (S.list && S.list.checked) || {};
  const dishText = i => { const ns = [...i.dishes.entries()].sort((a, b) => b[1].days.size - a[1].days.size).map(x => x[0]); return ns.length <= 2 ? ns.join(' · ') : `${ns.slice(0, 2).join(' · ')} y ${ns.length - 2} más`; };
  const entries = [...L.items.map(i => ({ k: 'g', key: i.key, n: i.n, a: i.a, q: fmtBuy(i.q, i.u, i.n), sub: dishText(i) + (i.cooked ? ' · se compra crudo' : i.est ? ' · aprox.' : ''), done: !!ck[i.key] })),
    ...S.items.map(i => ({ k: 'm', id: i.id, n: i.name, a: D.AISLE[i.a] ? i.a : 'O', q: '', sub: `lo agregó ${who(i.by)}`, done: !!i.done }))];
  const pend = entries.filter(e => !e.done), done = entries.filter(e => e.done);
  const row = e => `<li class="row ${e.done ? 'done' : ''}"><button class="ck" data-act="${e.k === 'g' ? 'chk' : 'ichk'}" data-k="${esc(e.key || e.id)}" aria-pressed="${e.done}"><span class="box"></span><span class="nm">${esc(e.n)}${e.sub ? `<small>${esc(e.sub)}</small>` : ''}</span><span class="qt">${esc(e.q)}</span></button>${e.k === 'm' ? `<button class="del" data-act="idel" data-k="${esc(e.id)}" aria-label="Quitar ${esc(e.n)}">×</button>` : `<button class="del more" data-act="uses" data-k="${esc(e.key)}" aria-label="En qué platillos va ${esc(e.n)}">›</button>`}</li>`;
  const groups = D.ORDER.map(a => { const xs = pend.filter(e => e.a === a); return xs.length ? `<h2 class="sec">${D.AISLE[a]}<span>${xs.length}</span></h2><ul class="list">${xs.map(row).join('')}</ul>` : ''; }).join('');
  const pct = entries.length ? Math.round(done.length / entries.length * 100) : 0, A = +S.set.adults, K = +S.set.kids;
  const ppl = [A ? `${A} ${A === 1 ? 'adulto' : 'adultos'}` : '', K ? `${K} ${K === 1 ? kidLabel() : 'niños'}` : ''].filter(Boolean).join(' y ');
  return `<div class="wrap page"><h1>Lista del súper</h1><p class="sub">${weekLabel(S.week)} · ${esc(ppl)}</p>
  <form class="add" data-form="item"><input id="additem" name="n" autocomplete="off" enterkeyhint="done" placeholder="¿Qué falta? ej. papel de baño, café" aria-label="Agregar a la lista" maxlength="120"><button class="btn pri">Agregar</button></form>
  ${entries.length ? `<div class="acts"><div class="prog">${pend.length} por comprar · ${done.length} en el carrito<div class="meter"><i style="width:${pct}%"></i></div></div><button class="btn" data-act="share">${navigator.share ? 'Compartir' : 'Copiar'}</button></div>` : ''}
  ${groups || (entries.length ? '<div class="emptybox"><b>¡Todo en el carrito!</b>Ya tienen todo lo de esta semana.</div>' : '<div class="emptybox"><b>La lista se arma sola</b>Planea la semana y aquí aparece lo que hay que comprar.</div>')}
  ${L.staples.length ? `<h2 class="sec">Revisa que haya en la alacena<span>${L.staples.length}</span></h2><div class="chips">${L.staples.map(s => `<button class="chip ${ck[s.key] ? 'done' : ''}" data-act="chk" data-k="${esc(s.key)}" aria-pressed="${!!ck[s.key]}">${esc(s.n)}</button>`).join('')}</div>` : ''}
  ${done.length ? `<details class="cart"><summary>En el carrito (${done.length})</summary><ul class="list">${done.map(row).join('')}</ul>${done.some(e => e.k === 'm') ? '<button class="link" data-act="clean">Borrar lo comprado que agregamos a mano</button>' : ''}</details>` : ''}
  </div>`;
}

function srcTag(r) { return r.src === 'plan' ? `<span class="tag plan">${r.kidOnly ? `Plan de ${esc(kidLabel())}` : `Del plan · opción ${r.opt}`}</span>` : r.src === 'var' ? '<span class="tag">Variación</span>' : '<span class="tag">De la casa</span>'; }
function recipeCards() {
  const q = norm(S.rq), f = S.rf;
  const xs = allRecipes().filter(r => (f === 'all' || (f === 'fav' ? S.favs[r.id] : f === 'plan' || f === 'var' || f === 'casa' ? r.src === f : r.t.includes(f))) && (!q || norm(r.name).includes(q) || [...r.a, ...r.n].some(i => norm(i.n).includes(q))));
  if (!xs.length) return '<div class="emptybox" style="margin-top:10px"><b>Nada por aquí</b>Prueba otra búsqueda o crea una receta.</div>';
  return `<div class="cards">${xs.map(r => `<button class="rc" data-act="recipe" data-id="${esc(r.id)}"><b>${S.favs[r.id] ? '<span class="star">★</span> ' : ''}${esc(r.name)}</b><span class="tags">${srcTag(r)}${r.t.filter(t => t !== 'alm').map(t => `<span class="tag">${D.TNAME[t]}</span>`).join('')}</span></button>`).join('')}</div>`;
}
function eqHTML() {
  const items = []; const seen = new Set();
  D.EQ.forEach(g => g.items.forEach(it => { if (!seen.has(it[0])) { seen.add(it[0]); items.push(it); } }));
  const cur = items.find(it => it[0] === S.eqItem) || items[0];
  const res = [];
  const seenT = new Set([cur[0]]);
  eqGroupsOf(cur[0], cur[2]).forEach(g => g.items.forEach(it => { if (!seenT.has(it[0])) { seenT.add(it[0]); const c = convert(cur[0], +S.eqQ || 0, cur[2], it[0]); if (c) res.push(c); } }));
  return `<div class="panel"><h2>Calculadora de intercambios</h2>
    <div class="eqcalc"><select id="eqItem" aria-label="Alimento">${D.EQ.map(g => `<optgroup label="${esc(g.g)}">${g.items.map(it => `<option value="${esc(it[0])}" ${it[0] === cur[0] ? 'selected' : ''}>${esc(it[0])}</option>`).join('')}</optgroup>`).join('')}</select>
    <input id="eqQ" type="number" inputmode="decimal" min="0" step="any" value="${esc(S.eqQ)}" aria-label="Cantidad en ${esc(UL[cur[2]] || cur[2])}"></div>
    <p class="small muted" style="margin:6px 2px 0">Cantidad en ${esc(UL[cur[2]] || cur[2])}. Equivale a:</p>
    <ul class="eqres" id="eqres">${res.map(c => `<li><span class="q">${esc(fmtPortion({ q: c.q, u: c.u }))}</span><span>${esc(c.n)}</span></li>`).join('')}</ul></div>
  <div class="panel eqg"><h2>Tabla de equivalentes</h2>${D.EQ.map(g => `<h3>${esc(g.g)}</h3><p>${g.items.map(it => `${esc(fmtPortion({ q: it[1], u: it[2] }))} ${esc(it[0])}`).join(' · ')}</p>`).join('')}</div>
  <h2 class="sec">Recomendaciones del nutriólogo</h2><ul class="tips">${D.TIPS.map(([a, b]) => `<li><b>${esc(a)}</b>${esc(b)}</li>`).join('')}</ul>`;
}
function recipesHTML() {
  const f = [['all', 'Todas'], ['plan', 'Del plan'], ['var', 'Variaciones'], ['casa', 'De la casa'], ['fav', 'Favoritas'], ['des', 'Desayuno'], ['com', 'Comida'], ['col', 'Colación'], ['cen', 'Cena']];
  return `<div class="wrap page"><h1>Recetas</h1>
  <div class="seg2" role="tablist"><button class="${S.rview === 'rec' ? 'on' : ''}" data-act="rview" data-v="rec" role="tab" aria-selected="${S.rview === 'rec'}">Recetas</button><button class="${S.rview === 'eq' ? 'on' : ''}" data-act="rview" data-v="eq" role="tab" aria-selected="${S.rview === 'eq'}">Equivalentes</button></div>
  ${S.rview === 'eq' ? eqHTML() : `<div class="acts"><input class="search" id="rsearch" type="search" placeholder="Buscar por platillo o ingrediente" value="${esc(S.rq)}" aria-label="Buscar receta"><button class="btn" data-act="new-recipe">Nueva receta</button></div>
  <div class="chips" role="group" aria-label="Filtrar">${f.map(([k, v]) => `<button class="chip ${S.rf === k ? 'on' : ''}" data-act="filter" data-f="${k}" aria-pressed="${S.rf === k}">${v}</button>`).join('')}</div>
  <div id="rlist">${recipeCards()}</div>`}</div>`;
}

function casaHTML() {
  const s = S.set, cloud = ST && ST.kind === 'cloud', hh = S.hh;
  const link = cloud ? `${location.origin}${location.pathname}?unirse=${S.hid}` : '';
  const hogar = cloud ? `<div class="panel"><h2>${esc((hh && hh.name) || 'Casa')}</h2>
      <p>${hh ? (hh.members || []).map(id => esc(id === S.uid ? `${S.names[id] || 'Tú'} (tú)` : (S.names[id] || 'Alguien'))).join(' · ') : 'Cargando…'}</p>
      <p class="small muted">Mándale este enlace a tu pareja: escribe su nombre y queda unida. Guarden el enlace o el código: con él vuelven a entrar si cambian de teléfono.</p>
      <div class="code">${esc(S.hid)}</div>
      <div class="acts" style="margin-top:10px"><button class="btn leaf" data-act="invite" data-link="${esc(link)}">${navigator.share ? 'Compartir invitación' : 'Copiar invitación'}</button><button class="link" data-act="logout">${S.confirm === 'logout' ? '¿Seguro? Guarda antes el código' : Y.isAnon() ? 'Salir de este teléfono' : 'Cerrar sesión'}</button></div></div>`
    : `<div class="panel"><h2>Modo local</h2><p>Por ahora todo se guarda solo en este teléfono. Para compartir el menú y la lista en tiempo real, conecta tu proyecto de Supabase siguiendo los pasos del README (unos 10 minutos).</p></div>`;
  return `<div class="wrap page"><h1>Casa</h1>
  ${hogar}
  <form data-form="settings">
  <div class="panel"><h2>¿Quién come?</h2><div class="grid2">
    <div class="field"><label for="sa">Adultos (plan de adulto)</label><input id="sa" name="adults" type="number" min="0" max="8" inputmode="numeric" value="${esc(s.adults)}"></div>
    <div class="field"><label for="sk">Niños (plan del niño)</label><input id="sk" name="kids" type="number" min="0" max="8" inputmode="numeric" value="${esc(s.kids)}"></div></div>
    <div class="field"><label for="sn">¿Cómo le dicen al niño?</label><input id="sn" name="kidName" maxlength="20" placeholder="ej. Nico" value="${esc(s.kidName)}"><span class="hint">Solo se guarda en su hogar.</span></div>
    <label class="sw"><input type="checkbox" name="kidFixedDes" ${s.kidFixedDes ? 'checked' : ''}> Desayuno fijo del niño, y de almuerzo lo mismo que desayunan los adultos</label></div>
  <div class="panel"><h2>Cómo proponer la semana</h2><div class="seg">
    <label><input type="radio" name="mode" value="plan" ${s.mode !== 'mix' ? 'checked' : ''}><span>Como el plan<small>Las 2 opciones de cada tiempo, alternadas día con día.</small></span></label>
    <label><input type="radio" name="mode" value="mix" ${s.mode === 'mix' ? 'checked' : ''}><span>Con variaciones<small>Mezcla plan, variaciones y recetas de la casa sin repetir proteína seguida.</small></span></label></div></div>
  </form>
  <div class="panel"><h2>La app</h2>
    <p class="small muted">Versión ${VERSION} · ${cloud ? 'sincronizada con Supabase' : 'modo local'}</p>
    <div class="acts" style="margin:8px 0 0"><button class="btn" data-act="install" id="installBtn" ${S.installable ? '' : 'hidden'}>Instalar app</button><button class="btn" data-act="update">Forzar actualización</button></div>
    <p class="small muted">iPhone: Safari → Compartir → Agregar a pantalla de inicio. Android: menú ⋮ → Instalar app.</p></div></div>`;
}

function render() {
  const v = $('#view'), a = document.activeElement, id = a && v.contains(a) && a.id ? a.id : null, val = id ? a.value : null;
  let ss = null; try { ss = id ? [a.selectionStart, a.selectionEnd] : null; } catch (e) { }
  v.innerHTML = S.tab === 'super' ? superHTML() : S.tab === 'recetas' ? recipesHTML() : S.tab === 'casa' ? casaHTML() : S.tab === 'semana' ? weekHTML() : hoyHTML();
  if (id) { const n = document.getElementById(id); if (n) { if (n.type !== 'checkbox' && n.type !== 'radio' && n.tagName !== 'SELECT') n.value = val; n.focus(); try { if (ss) n.setSelectionRange(ss[0], ss[1]); } catch (e) { } } }
  document.querySelectorAll('.tabs a').forEach(x => x.classList.toggle('on', x.dataset.tab === S.tab));
  const ck = (S.list && S.list.checked) || {}, n = buildList().items.filter(i => !ck[i.key]).length + S.items.filter(i => !i.done).length, b = $('#badge');
  b.hidden = !n; b.textContent = n > 99 ? '99+' : n;
}

/* ---------- hojas ---------- */
function ingList(ing) { return ing.length ? `<ul class="ings">${ing.map(i => `<li><span class="q">${esc(fmtPortion(i))}</span><span>${esc(i.n)}${i.swapped ? ` <span class="small muted">(en vez de ${esc(i.swapped)})</span>` : ''}</span></li>`).join('')}</ul>` : '<p class="muted">Sin ingredientes.</p>'; }
function pickList() {
  const { t } = S.sheet, q = norm(S.sheet.q || '');
  const xs = q ? allRecipes().filter(r => !r.kidOnly && (norm(r.name).includes(q) || [...r.a, ...r.n].some(i => norm(i.n).includes(q)))) : S.sheet.order.map(byId).filter(Boolean);
  return xs.length ? xs.map(r => `<button class="opt" data-act="pick" data-id="${esc(r.id)}"><b>${S.favs[r.id] ? '<span class="star">★</span> ' : ''}${esc(r.name)}</b><span>${r.src === 'var' ? 'variación' : r.src === 'plan' ? 'plan' : 'casa'}</span></button>`).join('') : '<p class="muted">Sin resultados. Escríbelo abajo.</p>';
}
function swapsHTML(v) {
  const r = byId(v.mid); if (!r) return '';
  const seen = new Set(), rowsH = [];
  for (const i of [...r.a, ...r.n]) {
    if (seen.has(i.n) || i.u === '-') continue; seen.add(i.n);
    const o = swapOptions(i.n, i.u); if (!o.length) continue;
    const cur = (v.sw || {})[slug(i.n)] || '';
    rowsH.push(`<label><span>${esc(i.n)}</span><select data-sw="${esc(slug(i.n))}"><option value="">Como en el plan</option>${o.map(x => `<option value="${esc(x)}" ${x === cur ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`);
  }
  return rowsH.length ? `<div class="swaps">${rowsH.join('')}</div>` : '';
}
function sheetHTML() {
  const sh = S.sheet;
  if (sh.k === 'pick') {
    const { d, t, w } = sh, dt = addDays(wdate(S.week), d), plan = planOpts(t);
    const v = w ? (simple()[t] && simple()[t][w] ? slotVal(byId(simple()[t][w]) || { id: '', name: '' }) : null) : slots()[`${d}_${t}`], sw = v && !w ? swapsHTML(v) : '';
    return `<header class="sh-h"><div><p class="muted" style="margin:0">${w ? `Opción ${w.toUpperCase()} · ${dayAbbr(SDAYS[w])}` : `${DIA[d]} ${dshort(dt)}`}</p><h2>${D.TNAME[t]}</h2></div><button class="x" data-act="close" aria-label="Cerrar">×</button></header>
    ${v ? `<div class="cur"><b>${esc(v.name)}</b><button class="link" data-act="clear-slot">Quitar</button></div>${sw ? `<details class="swd" ${v.sw && Object.values(v.sw).some(Boolean) ? 'open' : ''}><summary>Cambiar un ingrediente</summary>${sw}</details>` : ''}` : ''}
    ${plan.length ? `<h3>Del plan</h3><div class="sugs">${plan.map(r => `<button class="sug plan" data-act="pick" data-id="${esc(r.id)}"><b>${esc(r.name)}</b><span>Opción ${r.opt}</span></button>`).join('')}</div>` : ''}
    <h3>Otras opciones</h3><input class="search" id="psearch" type="search" placeholder="Buscar" aria-label="Buscar platillo" value="${esc(sh.q || '')}">
    <div class="opts" id="plist">${pickList()}</div>
    <div class="acts" style="margin-top:12px"><button class="btn" data-act="pick" data-id="libre">Comida libre</button></div>
    <form class="free" data-form="free"><input name="n" required maxlength="80" placeholder="Otra cosa…" aria-label="Escribir otro platillo"><button class="btn">Usar</button></form>`;
  }
  if (sh.k === 'uses') {
    const it = buildList().items.find(x => x.key === sh.key);
    if (!it) return '<p>Ya no está en la lista.</p><button class="btn" data-act="close">Cerrar</button>';
    const rowsU = [...it.dishes.entries()].sort((a, b) => [...a[1].days][0] - [...b[1].days][0]);
    return `<header class="sh-h"><div><p class="muted" style="margin:0">${esc(fmtBuy(it.q, it.u, it.n))} en la semana</p><h2>${esc(it.n)}</h2></div><button class="x" data-act="close" aria-label="Cerrar">×</button></header>
    ${it.cooked ? `<p class="muted">Se compra crudo; en las recetas va como ${esc(it.cooked)}.</p>` : ''}
    <ul class="ings">${rowsU.map(([name, x]) => `<li><span class="q">${esc(fmtQ(x.q, it.u))}</span><span><b>${esc(name)}</b><br><span class="small muted">${[...x.days].sort().map(d => DIA[d]).join(', ')}</span></span></li>`).join('')}</ul>`;
  }
  if (sh.k === 'rec') {
    const r = byId(sh.id); if (!r) return '<p>Esta receta ya no existe.</p><button class="btn" data-act="close">Cerrar</button>';
    const tsAll = rows(), first = tsAll.find(t => r.t.includes(t)) || tsAll[0];
    const kidIng = r.n.length ? r.n : r.nAlt ? null : scale(r.a, .5);
    return `<header class="sh-h"><div><p class="muted" style="margin:0">${r.t.filter(t => t !== 'alm').map(t => D.TNAME[t]).join(' · ')}</p><h2>${esc(r.name)}</h2></div><button class="x" data-act="close" aria-label="Cerrar">×</button></header>
    <div class="tags" style="margin-bottom:6px">${srcTag(r)}${r.src === 'var' && byId(r.of) ? `<span class="tag">Basada en ${esc(byId(r.of).name.toLowerCase())}</span>` : ''}</div>
    ${r.note ? `<p class="muted">${esc(r.note)}</p>` : ''}
    <div class="por">${r.kidOnly ? '' : `<div><h3>Porción de adulto</h3>${ingList(r.a.length ? r.a : scale(r.n, 2))}</div>`}
    <div><h3>Porción de ${esc(kidLabel())}</h3>${kidIng ? ingList(kidIng) + (!r.n.length ? '<p class="small muted">Sin porción del niño: se calcula la mitad.</p>' : '') : `<p class="muted">Ese día come ${esc(byId(r.nAlt).name.toLowerCase())}.</p>`}</div></div>
    ${r.kidOnly ? '' : `<h3>Ponerla en el menú · semana del ${weekLabel(S.week)}</h3>
    <div class="assign"><select id="adDay" aria-label="Día">${DIA.map((x, i) => `<option value="${i}">${x}</option>`).join('')}</select><select id="adT" aria-label="Tiempo">${tsAll.map(t => `<option value="${t}" ${t === first ? 'selected' : ''}>${esc(tLabel(t))}</option>`).join('')}</select><button class="btn pri" data-act="assign">Poner</button></div>`}
    <div class="acts" style="margin-top:16px"><button class="btn" data-act="fav" data-id="${esc(r.id)}">${S.favs[r.id] ? '★ Quitar de favoritas' : '☆ Marcar favorita'}</button>
    ${r.src === 'casa' ? `<button class="btn" data-act="edit-recipe">Editar</button><button class="link" data-act="rdel">${S.confirm === 'rdel' ? '¿Seguro? Toca otra vez' : 'Borrar'}</button>` : '<button class="btn" data-act="copy-recipe">Copiar y modificar</button>'}</div>`;
  }
  const r = sh.id ? byId(sh.id) : null, base = sh.from ? byId(sh.from) : null, src = r || base;
  const lines = ing => ing.map(i => i.u === '-' ? i.n : `${i.est ? '~' : ''}${+i.q.toFixed(2)} ${i.u} ${i.n}`).join('\n');
  return `<header class="sh-h"><h2>${r ? 'Editar receta' : 'Nueva receta'}</h2><button class="x" data-act="close" aria-label="Cerrar">×</button></header>
  <form data-form="recipe">
    <div class="field"><label for="fn">Nombre</label><input id="fn" name="name" required maxlength="80" value="${esc(r ? r.name : base ? base.name + ' (casa)' : '')}" placeholder="ej. Tacos de pescado"></div>
    <fieldset class="field" style="border:0;padding:0;margin:0 0 14px"><legend>¿En qué tiempo va?</legend><div class="checks">${rows().map(t => `<label><input type="checkbox" name="t" value="${t}" ${(src ? src.t : ['com']).includes(t) ? 'checked' : ''}>${D.TNAME[t]}</label>`).join('')}</div></fieldset>
    <div class="field"><label for="fa">Porción de adulto, un ingrediente por renglón</label><textarea id="fa" name="a" placeholder="200 g pechuga de pollo&#10;3 pz tortilla de maíz&#10;50 g aguacate&#10;~1 pz jitomate&#10;aceite en aerosol">${esc(src ? lines(src.a) : '')}</textarea></div>
    <div class="field"><label for="fk">Porción de ${esc(kidLabel())} (opcional)</label><textarea id="fk" name="n" placeholder="100 g pechuga de pollo&#10;2 pz tortilla de maíz">${esc(src ? lines(src.n) : '')}</textarea><span class="hint">Unidades: g, ml, pz, taza, reb, paq, scoop. “~” al inicio = al gusto. Sin cantidad = de la alacena. Si dejas vacía la del niño, se calcula la mitad.</span></div>
    <div class="field"><label for="fo">Nota</label><input id="fo" name="note" maxlength="300" value="${esc(src ? src.note || '' : '')}" placeholder="ej. receta de la abuela, sin aceite"></div>
    <button class="btn pri" style="width:100%">Guardar receta</button></form>`;
}
function openSheet(sh) { S.sheet = sh; S.confirm = ''; const el = $('#sheet'); el.innerHTML = sheetHTML(); $('#scrim').hidden = false; el.scrollTop = 0; document.body.style.overflow = 'hidden'; }
function redrawSheet(soft) { if (!S.sheet || (soft && S.sheet.k === 'form')) return; const el = $('#sheet'), y = el.scrollTop; el.innerHTML = sheetHTML(); el.scrollTop = y; }
function closeSheet() { S.sheet = null; $('#scrim').hidden = true; document.body.style.overflow = ''; }
function openSimplePicker(t, w) { openSheet({ k: 'pick', d: 0, t, w, q: '', order: suggest(0, t, 99).filter(x => x.r.src !== 'plan').map(x => x.r.id) }); if (!S.last) loadLast(); }
function openPicker(d, t) { openSheet({ k: 'pick', d, t, q: '', order: suggest(d, t, 99).filter(x => x.r.src !== 'plan').map(x => x.r.id) }); if (!S.last) loadLast(); }

function parseLine(line) {
  let s = line.trim(); if (!s) return null;
  const est = s.startsWith('~'); if (est) s = s.slice(1).trim();
  const m = s.match(/^(\d+(?:[.,]\d+)?|\d+\/\d+)\s*(kg|g|gr|ml|l|lt|pz|pza|pzas|piezas?|tazas?|reb|rebanadas?|paq|paquetes?|scoops?|tomas?|cdas?|cditas?)?\.?\s+(.+)$/i);
  if (!m) { const a = guessAisle(s); return a === 'D' || a === 'O' ? { n: s, q: 0, u: '-', a: 'D' } : { n: s, q: 1, u: 'pz', a, est: true }; }
  let q = m[1].includes('/') ? m[1].split('/').reduce((x, y) => +x / +y) : +m[1].replace(',', '.'), u = (m[2] || 'pz').toLowerCase();
  if (u === 'kg') { q *= 1000; u = 'g'; } else if (u === 'gr') u = 'g'; else if (u === 'l' || u === 'lt') { q *= 1000; u = 'ml'; }
  else if (/^paq/.test(u)) u = 'paq'; else if (/^p/.test(u)) u = 'pz'; else if (/^taz/.test(u)) u = 'taza'; else if (/^reb/.test(u)) u = 'reb'; else if (/^(scoop|toma)/.test(u)) u = 'scoop';
  else if (/^cd/.test(u)) return { n: m[3], q: 0, u: '-', a: 'D' };
  return { n: m[3], q, u, a: guessAisle(m[3]), est };
}

let tt = null;
function toast(m) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 3200); }
function armConfirm(k, fn) { if (S.confirm === k) { S.confirm = ''; fn(); return; } S.confirm = k; setTimeout(() => { if (S.confirm === k) { S.confirm = ''; render(); redrawSheet(); } }, 3500); }
async function shareText(text, title, url) {
  if (navigator.share) { try { await navigator.share(url ? { title, text, url } : { title, text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url ? `${text}\n${url}` : text); toast('Copiado'); } catch (e) { toast('No se pudo copiar en este navegador'); }
}

/* ---------- acciones ---------- */
const ACT = {
  wk: b => { const n = +b.dataset.n; S.week = n === 0 ? wid(monday(new Date())) : wid(addDays(wdate(S.week), 7 * n)); S.hoy = null; subscribeWeek(); render(); },
  slot: b => openPicker(+b.dataset.d, b.dataset.t),
  'hoy-d': b => { S.hoy = { ...S.hoy, d: +b.dataset.d }; render(); },
  'hoy-t': b => { S.hoy = { ...S.hoy, t: b.dataset.t }; render(); try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { } },
  quick: b => { const r = byId(b.dataset.id); if (!r) return; writeSlots({ [`${S.hoy.d}_${S.hoy.t}`]: slotVal(r) }); },
  pick: b => { const r = byId(b.dataset.id); if (!r) return; const { d, t, w } = S.sheet; if (w) applySimple({ [t]: { [w]: r.id } }); else writeSlots({ [`${d}_${t}`]: slotVal(r) }); closeSheet(); },
  'clear-slot': () => { const { d, t, w } = S.sheet; if (w) applySimple({ [t]: { [w]: null } }); else writeSlots({ [`${d}_${t}`]: null }); closeSheet(); },
  wview: b => { S.set = { ...S.set, wview: b.dataset.v }; saveSettings(); },
  'simple-pick': b => openSimplePicker(b.dataset.t, b.dataset.w),
  'simple-plan': () => { const m = {}; for (const t of rows()) { const o = planOpts(t); if (o.length) m[t] = { a: o[0].id, b: (o[1] || o[0]).id }; } applySimple(m); toast('Listo: las 2 opciones del plan, alternadas'); },
  'simple-last': async () => {
    const w = await ST.get('weeks/' + wid(addDays(wdate(S.week), -7))), m = (w && w.simple) || null;
    if (!m || !Object.values(m).some(x => x && (x.a || x.b))) return toast('La semana pasada no tiene menú sencillo');
    const clean = {}; for (const t of rows()) if (m[t]) clean[t] = { a: m[t].a && byId(m[t].a) ? m[t].a : null, b: m[t].b && byId(m[t].b) ? m[t].b : null };
    applySimple(clean); toast('Listo: el mismo menú de la semana pasada');
  },
  propose: () => propose(),
  'empty-week': () => { armConfirm('empty', () => { S.wk = { slots: {} }; run(ST.set('weeks/' + S.week, { slots: {} })); toast('Semana vaciada'); }); render(); },
  chk: b => toggleCheck(b.dataset.k),
  ichk: b => { const it = S.items.find(i => i.id === b.dataset.k); if (!it) return; it.done = !it.done; render(); run(ST.merge('items/' + it.id, { done: it.done })); },
  idel: b => { const id = b.dataset.k; S.items = S.items.filter(i => i.id !== id); render(); run(ST.del('items/' + id)); },
  clean: () => { const xs = S.items.filter(i => i.done); S.items = S.items.filter(i => !i.done); render(); xs.forEach(i => run(ST.del('items/' + i.id))); toast(`Borré ${xs.length} artículos comprados`); },
  share: () => {
    const L = buildList(), ck = (S.list && S.list.checked) || {}, lines = [`Súper · semana del ${weekLabel(S.week)}`];
    D.ORDER.forEach(a => { const xs = [...L.items.filter(i => i.a === a && !ck[i.key]).map(i => `• ${i.n} — ${fmtBuy(i.q, i.u, i.n)}`), ...S.items.filter(i => !i.done && (D.AISLE[i.a] ? i.a : 'O') === a).map(i => `• ${i.name}`)]; if (xs.length) lines.push('', D.AISLE[a], ...xs); });
    shareText(lines.join('\n'), 'Lista del súper');
  },
  rview: b => { S.rview = b.dataset.v; render(); },
  uses: b => openSheet({ k: 'uses', key: b.dataset.k }),
  filter: b => { S.rf = b.dataset.f; render(); },
  recipe: b => openSheet({ k: 'rec', id: b.dataset.id }),
  'new-recipe': () => openSheet({ k: 'form' }),
  'edit-recipe': () => openSheet({ k: 'form', id: S.sheet.id }),
  'copy-recipe': () => openSheet({ k: 'form', from: S.sheet.id }),
  rdel: () => { armConfirm('rdel', () => { const id = S.sheet.id; S.recipes = S.recipes.filter(r => r.id !== id); run(ST.del('recipes/' + id)); closeSheet(); render(); toast('Receta borrada'); }); redrawSheet(); },
  fav: b => { toggleFav(b.dataset.id); redrawSheet(); render(); },
  assign: () => { const r = byId(S.sheet.id); if (!r) return; const d = +$('#adDay').value, t = $('#adT').value; writeSlots({ [`${d}_${t}`]: slotVal(r) }); toast(`${r.name} → ${DIA[d]}, ${tLabel(t).toLowerCase()}`); closeSheet(); },
  invite: b => shareText('Te invito a nuestro Menú de Casa RV: menú de la semana y lista del súper compartida.', 'Menú de Casa RV', b.dataset.link),
  logout: () => { armConfirm('logout', () => { stopAll(); Y.logout(); }); render(); },
  install: async () => { if (!deferredPrompt) return; deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; S.installable = false; render(); },
  update: async () => {
    toast('Descargando la versión más nueva…');
    try {
      const r = await navigator.serviceWorker.getRegistration(); // solo la de esta app (no toca Mancuerna)
      if (r) await r.unregister();
      const ks = await caches.keys();
      await Promise.all(ks.filter(k => k.startsWith('menu-casa')).map(k => caches.delete(k)));
    } catch (e) { }
    location.reload();
  },
  close: () => closeSheet(),
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) { e.preventDefault(); ACT[b.dataset.act] && ACT[b.dataset.act](b, e); } });
$('#scrim').addEventListener('click', e => { if (e.target.id === 'scrim') closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.sheet) closeSheet(); });
document.addEventListener('input', e => {
  const id = e.target.id;
  if (id === 'psearch' && S.sheet) { S.sheet.q = e.target.value; $('#plist').innerHTML = pickList(); }
  if (id === 'rsearch') { S.rq = e.target.value; $('#rlist').innerHTML = recipeCards(); }
  if (id === 'eqQ') { S.eqQ = e.target.value; const tmp = document.createElement('div'); tmp.innerHTML = eqHTML(); $('#eqres').innerHTML = tmp.querySelector('#eqres').innerHTML; }
});
document.addEventListener('change', e => {
  if (e.target.id === 'eqItem') { S.eqItem = e.target.value; const it = D.EQ.flatMap(g => g.items).find(x => x[0] === S.eqItem); S.eqQ = it ? it[1] : 1; render(); return; }
  if (e.target.dataset.sw !== undefined && S.sheet && S.sheet.k === 'pick') {
    const { d, t } = S.sheet, k = `${d}_${t}`, v = slots()[k]; if (!v) return;
    const sw = { ...(v.sw || {}), [e.target.dataset.sw]: e.target.value || null };
    writeSlots({ [k]: { ...v, sw } }); redrawSheet(); toast(e.target.value ? 'Cambio aplicado a ese día y a la lista' : 'De vuelta como en el plan'); return;
  }
  const f = e.target.closest('form[data-form="settings"]'); if (!f) return;
  const fd = new FormData(f);
  S.set = { ...S.set, adults: Math.max(0, Math.min(8, +fd.get('adults') || 0)), kids: Math.max(0, Math.min(8, +fd.get('kids') || 0)), kidName: String(fd.get('kidName') || '').slice(0, 20), kidFixedDes: fd.get('kidFixedDes') === 'on', mode: fd.get('mode') === 'mix' ? 'mix' : 'plan' };
  saveSettings();
});
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'); if (!f || f.closest('#gate')) return; e.preventDefault();
  const fd = new FormData(f), k = f.dataset.form;
  if (k === 'item') {
    const parts = String(fd.get('n') || '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 15); if (!parts.length) return;
    parts.forEach(n => { const id = rid(), a = guessAisle(n), data = { name: n.slice(0, 80), a: a === 'D' ? 'O' : a, done: false, by: S.uid, at: Date.now() }; S.items = [...S.items, { id, ...data }]; run(ST.set('items/' + id, data)); });
    f.reset(); render(); const i = $('#additem'); if (i) i.focus(); toast(parts.length > 1 ? `Agregué ${parts.length} cosas` : `Agregado: ${parts[0]}`);
  }
  if (k === 'free') { const n = String(fd.get('n') || '').trim(); if (!n) return; const { d, t, w } = S.sheet, id = 'r' + rid(); const c = saveRecipe(id, { name: n, t: [t], a: [], n: [], note: '', by: S.uid, at: Date.now() }); if (w) applySimple({ [t]: { [w]: c.id } }); else writeSlots({ [`${d}_${t}`]: slotVal(c) }); closeSheet(); toast('Listo. Ponle ingredientes en Recetas para que salga en la lista.'); }
  if (k === 'recipe') {
    const id = S.sheet.id || ('r' + rid()), old = S.sheet.id ? byId(S.sheet.id) : null;
    const pl = s => String(s || '').split('\n').map(parseLine).filter(Boolean).slice(0, 30);
    const ts = fd.getAll('t').filter(x => D.TNAME[x]);
    const c = saveRecipe(id, { name: String(fd.get('name')).trim(), t: ts.length ? ts : ['com'], a: pl(fd.get('a')), n: pl(fd.get('n')), note: String(fd.get('note') || ''), by: old ? old.by : S.uid, at: Date.now() });
    if (c) { const sl = slots(), patch = {}; for (const key in sl) if (sl[key] && sl[key].mid === id && sl[key].name !== c.name) patch[key] = { ...sl[key], name: c.name }; if (Object.keys(patch).length) writeSlots(patch); openSheet({ k: 'rec', id }); render(); toast('Receta guardada'); }
  }
});
function route() { const h = location.hash.slice(1); S.tab = ['hoy', 'semana', 'super', 'recetas', 'casa'].includes(h) ? h : 'hoy'; if (S.sheet) closeSheet(); render(); try { window.scrollTo(0, 0); } catch (e) { } }
addEventListener('hashchange', route);
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') hiddenAt = Date.now();
  else if (hiddenAt && Date.now() - hiddenAt > 30 * 60e3) { const cur = wid(monday(new Date())); if (S.week !== cur && ST) { S.week = cur; subscribeWeek(); } S.hoy = null; render(); }
});
let deferredPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; S.installable = true; if (S.tab === 'casa') render(); });

/* ---------- entrada: cuenta y hogar ---------- */
const gate = $('#gate'), gin = $('#gateIn');
const pendingJoin = (() => { const q = new URLSearchParams(location.search).get('unirse'); if (q) { try { localStorage.setItem('menu-casa-join', q); } catch (e) { } history.replaceState(null, '', location.pathname + location.hash); } try { return localStorage.getItem('menu-casa-join') || ''; } catch (e) { return q || ''; } })();
function showGate(html) { gin.innerHTML = `<div class="glogo"><img src="icons/rv-logo.png" alt="Menú de Casa RV"></div>${html}`; gate.hidden = false; }
function hideGate() { gate.hidden = true; }
function welcomeGate(msg) {
  const saved = (() => { try { return JSON.parse(localStorage.getItem('menu-casa-name') || '""'); } catch (e) { return ''; } })();
  showGate(`<h1>Menú de Casa RV</h1><p>${pendingJoin ? 'Te invitaron a su casa.' : 'El menú de la semana y la lista del súper, compartidos en casa.'}</p>
  <form class="card" id="fHi"><h2>¿Cómo te llamas?</h2>
    <div class="field"><input id="gname" name="name" required maxlength="30" autocomplete="given-name" placeholder="Tu nombre" value="${esc(saved)}" aria-label="Tu nombre"></div>
    ${pendingJoin ? '<button class="btn pri full" name="go" value="join">Entrar a la casa</button>'
      : `<button class="btn pri full" name="go" value="new">Crear nuestra casa</button><div class="or">o, si ya la creó tu pareja</div>
      <div class="field"><input id="gc" name="code" autocomplete="off" placeholder="Pega aquí el enlace o código" aria-label="Código de invitación"></div><button class="btn full" name="go" value="join">Unirme</button>`}
    <p class="err" id="gErr">${esc(msg || '')}</p></form>
  <button class="lk" id="gMail" type="button">Entrar con correo y contraseña</button>`);
  const err = m => { $('#gErr').textContent = m; };
  $('#gMail').onclick = () => loginGate();
  $('#fHi').onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), go = (e.submitter && e.submitter.value) || 'join', name = String(f.get('name') || '').trim();
    let code = pendingJoin || String(f.get('code') || ''); const m = code.match(/unirse=([a-z0-9]+)/i); if (m) code = m[1];
    if (go === 'join' && !code.trim()) return err('Pega el enlace o código que te mandaron.');
    e.target.querySelectorAll('button').forEach(b => b.disabled = true); err('');
    S.gateBusy = true;
    try {
      await Y.signInAnon(name);
      const hid = go === 'new' ? await Y.createHousehold('Casa') : await Y.joinHousehold(code);
      try { localStorage.removeItem('menu-casa-join'); } catch (x) { }
      S.gateBusy = false; enterHousehold(hid);
      toast(go === 'new' ? 'Casa creada. Invita a tu pareja desde la casita de arriba.' : 'Listo, ya están conectados');
    } catch (x) { S.gateBusy = false; err(x && x.message && !x.code ? x.message : Y.authError(x)); e.target.querySelectorAll('button').forEach(b => b.disabled = false); }
  };
}
function loginGate(msg) {
  showGate(`<h1>Menú de Casa RV</h1><p>${pendingJoin ? 'Te invitaron a un hogar. Entra o crea tu cuenta para unirte.' : 'El menú de la semana y la lista del súper, compartidos en casa.'}</p>
  <form class="card" id="fLogin"><h2>Entrar</h2>
    <div class="field"><label for="ge">Correo</label><input id="ge" name="email" type="email" autocomplete="email" required></div>
    <div class="field"><label for="gp">Contraseña</label><input id="gp" name="pw" type="password" autocomplete="current-password" minlength="6" required></div>
    <div class="field" id="gnWrap" hidden><label for="gn">Tu nombre</label><input id="gn" name="name" autocomplete="given-name" maxlength="30" placeholder="Así te verá tu familia"></div>
    <button class="btn pri full" id="gGo">Entrar</button>
    <p class="err" id="gErr">${esc(msg || '')}</p></form>
  <button class="lk" id="gToggle" type="button">¿Primera vez? Crear cuenta</button> · <button class="lk" id="gReset" type="button">Olvidé mi contraseña</button><br><button class="lk" id="gNoMail" type="button">← Entrar sin correo</button>`);
  $('#gNoMail').onclick = () => welcomeGate();
  let mode = 'in';
  const err = m => { $('#gErr').textContent = m; };
  $('#gToggle').onclick = () => { mode = mode === 'in' ? 'up' : 'in'; $('#gnWrap').hidden = mode === 'in'; $('#gGo').textContent = mode === 'in' ? 'Entrar' : 'Crear cuenta'; $('#gToggle').textContent = mode === 'in' ? '¿Primera vez? Crear cuenta' : 'Ya tengo cuenta'; $('#gp').autocomplete = mode === 'in' ? 'current-password' : 'new-password'; $('#fLogin h2').textContent = mode === 'in' ? 'Entrar' : 'Crear cuenta'; };
  $('#gReset').onclick = async () => { const em = $('#ge').value.trim(); if (!em) return err('Escribe tu correo arriba y vuelve a tocar.'); try { await Y.resetPw(em); err('Te mandamos un correo para cambiar la contraseña.'); } catch (e) { err(Y.authError(e)); } };
  $('#fLogin').onsubmit = async e => { e.preventDefault(); const f = new FormData(e.target); $('#gGo').disabled = true; err('');
    try {
      if (mode === 'in') await Y.signIn(String(f.get('email')).trim(), f.get('pw'));
      else { const r = await Y.signUp(String(f.get('email')).trim(), f.get('pw'), String(f.get('name') || '').trim()); if (r.needsConfirm) { err('Te mandamos un correo para confirmar tu cuenta. Ábrelo, confirma y vuelve aquí a entrar.'); $('#gGo').disabled = false; $('#gToggle').click(); } }
    } catch (x) { err(Y.authError(x)); $('#gGo').disabled = false; } };
}
function recoveryGate() {
  S.recovering = true;
  showGate(`<h1>Nueva contraseña</h1><p>Escribe la contraseña nueva para tu cuenta.</p>
  <form class="card" id="fRec"><div class="field"><label for="gnp">Contraseña nueva</label><input id="gnp" name="pw" type="password" autocomplete="new-password" minlength="6" required></div><button class="btn pri full">Guardar</button><p class="err" id="gErr"></p></form>`);
  $('#fRec').onsubmit = async e => { e.preventDefault(); try { await Y.setNewPassword(new FormData(e.target).get('pw')); S.recovering = false; toast('Contraseña cambiada'); onUser(S.pendingUser || null); } catch (x) { $('#gErr').textContent = Y.authError(x); } };
}
function householdGate(msg) {
  showGate(`<h1>Su hogar</h1><p>Crea el hogar una vez y comparte la invitación; o únete al que ya creó tu pareja.</p>
  <form class="card" id="fJoin"><h2>Unirme con un código</h2><div class="field"><label for="gc">Código o enlace de invitación</label><input id="gc" name="code" autocomplete="off" value="${esc(pendingJoin)}" required></div><button class="btn pri full">Unirme</button></form>
  <form class="card" id="fNew"><h2>Crear un hogar nuevo</h2><div class="field"><label for="gh">Nombre</label><input id="gh" name="name" maxlength="40" value="Casa" required></div><button class="btn leaf full">Crear hogar</button></form>
  <p class="err" id="gErr" style="color:#ffd2c6">${esc(msg || '')}</p><button class="lk" id="gOut" type="button">Cerrar sesión</button>`);
  const err = m => { $('#gErr').textContent = m; };
  $('#gOut').onclick = () => Y.logout();
  $('#fJoin').onsubmit = async e => { e.preventDefault(); let c = String(new FormData(e.target).get('code') || ''); const m = c.match(/unirse=([a-z0-9]+)/i); if (m) c = m[1];
    try { const hid = await Y.joinHousehold(c); try { localStorage.removeItem('menu-casa-join'); } catch (x) { } enterHousehold(hid); } catch (x) { err(x.message); } };
  $('#fNew').onsubmit = async e => { e.preventDefault(); try { const hid = await Y.createHousehold(String(new FormData(e.target).get('name') || 'Casa')); enterHousehold(hid); toast('Hogar creado. Invita a tu pareja desde Casa.'); } catch (x) { err('No se pudo crear: ' + (x.message || x)); } };
}
let hhUnsub = null;
function stopAll() { SUBS.forEach(u => u()); WSUBS.forEach(u => u()); SUBS = []; WSUBS = []; if (hhUnsub) hhUnsub(); hhUnsub = null; if (ST && ST.close) ST.close(); }
function start() { hideGate(); subscribeAll(); route(); setSync(); }
function enterHousehold(hid) {
  stopAll(); S.hid = hid; S.live = 'connecting'; setSync();
  ST = Y.cloudStore(hid, e => { console.warn(e); toast(e && e.code === '42501' ? 'Sin permiso para guardar en este hogar' : 'Un cambio no se pudo guardar'); });
  hhUnsub = Y.watchHousehold(hid, (d, fresh) => { if (d) { S.hh = d; S.names = d.names || {}; if (fresh && S.uid && d.members.length && !d.members.includes(S.uid)) { stopAll(); Y.forgetHousehold(); householdGate('Ya no eres parte de ese hogar.'); return; } render(); } });
  start();
}
async function onUser(u) {
  S.pendingUser = u;
  if (S.recovering) return;
  if (!u) { stopAll(); S.uid = ''; ST = null; welcomeGate(); return; }
  S.uid = u.uid;
  if (S.gateBusy) return; // la pantalla de bienvenida termina de entrar sola
  showGate('<h1>Menú de Casa RV</h1><p>Abriendo su hogar…</p>');
  let hid = null;
  try { hid = await Y.myHousehold(); } catch (e) { }
  if (pendingJoin && pendingJoin !== hid) { try { hid = await Y.joinHousehold(pendingJoin); localStorage.removeItem('menu-casa-join'); toast('Te uniste al hogar'); } catch (e) { return householdGate(e.message); } }
  if (!hid) return householdGate();
  enterHousehold(hid);
}

async function boot() {
  render();
  if (!Y.configured) { ST = Y.localStore(); S.live = 'local'; S.uid = 'local'; start(); return; }
  setSync();
  try { await Y.initCloud(onUser, recoveryGate); }
  catch (e) { console.error(e); ST = Y.localStore(); S.live = 'local'; start(); toast('No se pudo conectar con Supabase; modo local.'); }
}
boot();
