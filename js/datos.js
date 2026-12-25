/* Datos de Garaje: estado local, detección de cambios, unión entre dispositivos y copia de seguridad.
 * cars: vehículos y su ficha · log: apuntes (km, repostajes, taller, ITV…) · plans: mantenimientos y citas ·
 * files: datos de los adjuntos (el contenido cifrado va aparte, ver archivos.js) · del: borrados. */
const LISTAS = ['cars', 'log', 'plans', 'files'];
const blank = () => ({ v: 1, cars: [], log: [], plans: [], files: [], del: {} });
let S = blank();

/* Cada elemento lleva «u» (cuándo cambió) y los borrados quedan anotados en «del» */
const CACHE = new Map();
const todos = s => LISTAS.flatMap(k => s[k]);
function rebase() { CACHE.clear(); todos(S).forEach(x => CACHE.set(x.id, noU(x))); }
function stamp() {
  const now = Date.now(), seen = new Set();
  todos(S).forEach(x => {
    if (!x.id) x.id = uid(); seen.add(x.id); const j = noU(x);
    if (CACHE.get(x.id) !== j || S.del[x.id] || !x.u) { x.u = now; delete S.del[x.id]; CACHE.set(x.id, j); }
  });
  for (const k of [...CACHE.keys()]) if (!seen.has(k)) { S.del[k] = now; CACHE.delete(k); }
  const old = now - 400 * 864e5; Object.keys(S.del).forEach(k => { if (S.del[k] < old) delete S.del[k]; });
}
function merge(L, R) {
  const del = Object.assign({}, L.del);
  Object.keys(R.del || {}).forEach(k => { if (!(del[k] >= R.del[k])) del[k] = R.del[k]; });
  const o = { v: 1, del }; LISTAS.forEach(k => o[k] = mergeList(L[k], R[k], del)); return o;
}
/* Documentos cifrados del hogar. Todos empiezan por «g-»: Tareas usa «t-» y Gastos ignora los que no conoce. */
function docsOf(s, known) {
  const d = { 'g-meta': { cars: [...s.cars].sort(byId), plans: [...s.plans].sort(byId), files: [...s.files].sort(byId), del: s.del } };
  const by = {}; s.log.forEach(e => { const k = 'g-log-' + String(e.date || '0000').slice(0, 4); (by[k] = by[k] || []).push(e); });
  Object.keys(known || {}).forEach(k => { if (k.startsWith('g-log-') && !by[k]) by[k] = []; });
  Object.keys(by).forEach(k => d[k] = { items: by[k].sort(byId) });
  return d;
}
function fromDocs(p) {
  const r = blank(), m = p['g-meta']; if (m) ['cars', 'plans', 'files'].forEach(k => r[k] = m[k] || []), r.del = m.del || {};
  Object.keys(p).filter(k => k.startsWith('g-log-')).forEach(k => r.log = r.log.concat(p[k].items || []));
  return r;
}

/* Accesos cómodos */
const coches = () => S.cars.filter(c => !c.old).sort((a, b) => a.name.localeCompare(b.name, 'es'));
const cochesTodos = () => [...S.cars].sort((a, b) => (a.old ? 1 : 0) - (b.old ? 1 : 0) || a.name.localeCompare(b.name, 'es'));
const coche = id => S.cars.find(c => c.id === id) || null;
const putItem = (k, x) => { const L = S[k], i = L.findIndex(y => y.id === x.id); if (i >= 0) L[i] = x; else L.push(x); save(); };
function borrar(k, id) {
  if (k === 'files') ARCH.olvidar([id]);
  if (k === 'log') { const f = S.files.filter(x => x.ev === id).map(x => x.id); ARCH.olvidar(f); S.files = S.files.filter(x => x.ev !== id);
    // el aviso creado con este apunte se va con él, si no se ha usado en otro
    if (!S.log.some(e => e.id !== id && (e.plans || []).includes(id + 'p'))) S.plans = S.plans.filter(p => p.id !== id + 'p'); }
  if (k === 'plans') S.log.forEach(e => { if ((e.plans || []).includes(id)) e.plans = e.plans.filter(p => p !== id); });
  if (k === 'cars') { ARCH.olvidar(S.files.filter(x => x.car === id).map(x => x.id)); ['log', 'plans', 'files'].forEach(l => S[l] = S[l].filter(x => x.car !== id)); }
  S[k] = S[k].filter(y => y.id !== id); save();
}

/* Preferencias de este dispositivo (no se sincronizan) */
const pref = { get: (k, d) => { try { return localStorage.getItem('garaje.' + k) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem('garaje.' + k, v); } catch (e) {} } };

/* Comprueba y limpia una copia importada: solo pasan listas con la forma esperada */
function leerCopia(o) {
  if (!o || o.app !== 'garaje' || !LISTAS.every(k => Array.isArray(o.S && o.S[k]))) return null;
  const n = blank(), idOk = x => x && typeof x.id === 'string' && /^[a-z0-9]{1,40}$/.test(x.id);
  n.cars = o.S.cars.filter(c => idOk(c) && typeof c.name === 'string'); const ids = new Set(n.cars.map(c => c.id));
  n.log = o.S.log.filter(e => idOk(e) && ids.has(e.car) && TIPOS[e.type] && Fechas.valida(e.date) && (e.km == null || Number.isFinite(e.km)) && (e.cost == null || Number.isFinite(e.cost)) && (e.qty == null || Number.isFinite(e.qty)));
  n.plans = o.S.plans.filter(p => idOk(p) && ids.has(p.car) && typeof p.name === 'string');
  n.files = o.S.files.filter(f => idOk(f) && ids.has(f.car) && typeof f.k === 'string');
  return n;
}
