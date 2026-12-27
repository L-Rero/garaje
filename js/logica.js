/* Reglas de Garaje: fechas, ITV, kilometraje, revisiones, vencimientos, gastos y calendario.
 * Solo funciones puras (sin pantalla ni almacenamiento), comprobadas en pruebas/logica.test.js. */

/* ───── Fechas («YYYY-MM-DD») ───── */
const Fechas = {
  utc: s => { const [y, m, d] = String(s).split('-').map(Number); return Date.UTC(y, m - 1, d); },
  valida: s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Fechas.utc(s)) && new Date(Fechas.utc(s)).toISOString().slice(0, 10) === s,
  dias: (desde, hasta) => Math.round((Fechas.utc(hasta) - Fechas.utc(desde)) / 864e5),
  sumar: (n, s) => new Date(Fechas.utc(s) + n * 864e5).toISOString().slice(0, 10),
  /* Suma meses sin pasarse de mes: 31 de enero + 1 mes = 28 (o 29) de febrero */
  meses(n, s) {
    const [y, m, d] = s.split('-').map(Number), k = y * 12 + m - 1 + n, yy = Math.floor(k / 12), mm = k - yy * 12;
    const ult = new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate();
    return `${yy}-${String(mm + 1).padStart(2, '0')}-${String(Math.min(d, ult)).padStart(2, '0')}`;
  },
  hoy: () => today(),
};
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fmtFecha = s => Fechas.valida(s) ? `${+s.slice(8)} ${MESES[+s.slice(5, 7) - 1].slice(0, 3)} ${s.slice(0, 4)}` : '';
const nombreMes = ym => { const n = MESES[+ym.slice(5, 7) - 1]; return n[0].toUpperCase() + n.slice(1) + ' ' + ym.slice(0, 4); };
function relativo(dias) {
  if (dias === 0) return 'hoy'; if (dias === 1) return 'mañana'; if (dias === -1) return 'ayer';
  const a = Math.abs(dias), u = (n, x, xs) => n + ' ' + (n === 1 ? x : xs);
  const t = a < 60 ? u(a, 'día', 'días') : a < 730 ? u(Math.round(a / 30.44), 'mes', 'meses') : u(Math.floor(a / 365.25), 'año', 'años');
  return dias < 0 ? 'hace ' + t : 'en ' + t;
}

/* ───── Números en formato español ───── */
/* «1.234,56» → 1234.56. Con miles=true un punto seguido de 3 cifras separa miles («12.500» km); con false es decimal («35.125» litros). */
function numero(v, miles = true) {
  let s = String(v ?? '').replace(/[\s€]/g, ''); if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (miles && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return /^\d+(\.\d*)?$|^\.\d+$/.test(s) ? +s : NaN;
}
const fmtNum = (n, dec = 0) => { const [e, d] = Math.abs(n).toFixed(dec).split('.'); return (n < 0 ? '-' : '') + e.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d ? ',' + d : ''); };
const fmtKm = n => fmtNum(Math.round(n)) + ' km';
const fmtEur = n => fmtNum(n, Math.abs(n - Math.round(n)) < .005 ? 0 : 2) + ' €';

/* ───── Tipos de vehículo, combustible y apunte ───── */
const TIPOS_COCHE = { turismo: ['Turismo', '🚗'], moto: ['Moto', '🏍️'], furgoneta: ['Furgoneta (mercancías)', '🚐'], caravana: ['Autocaravana', '🚌'], otro: ['Otro', '🚙'] };
const COMBUSTIBLES = { gasolina: 'Gasolina', diesel: 'Diésel', hibrido: 'Híbrido', enchufable: 'Híbrido enchufable', electrico: 'Eléctrico', glp: 'GLP / GNC' };
const TIPOS = {
  km: { n: 'Kilómetros', v: 'Lectura de kilómetros' }, revision: { n: 'Revisión', v: 'Revisión en casa' }, taller: { n: 'Taller', v: 'Visita al taller' },
  itv: { n: 'ITV', v: 'ITV' }, neumaticos: { n: 'Neumáticos', v: 'Neumáticos' }, seguro: { n: 'Seguro', v: 'Seguro' }, gasto: { n: 'Otro gasto', v: 'Otro gasto' },
  combustible: { n: 'Combustible', v: 'Repostaje' },   // ya no se apunta: solo para leer apuntes de la versión 1.0
};
const CATS_GASTO = ['Impuesto de circulación', 'Aparcamiento', 'Peajes', 'Lavado', 'Accesorios', 'Multas', 'Financiación', 'Otros'];
const OPS_NEU = { cambio: 'Neumáticos nuevos', permuta: 'Cambio de temporada', rotacion: 'Rotación', reparacion: 'Reparación', presion: 'Revisar presión' };
const EJES = { todos: 'Los cuatro', del: 'Delanteros', tra: 'Traseros', uno: 'Solo uno' };
const RES_ITV = { favorable: 'Favorable', leves: 'Favorable con defectos leves', desfavorable: 'Desfavorable', negativa: 'Negativa' };
const COBERTURAS = ['Terceros', 'Terceros ampliado', 'Todo riesgo con franquicia', 'Todo riesgo'];
/* Revisiones recomendadas. t: «revision» se hace en casa; «taller» y «neumaticos» se completan con la visita al taller.
 * Son intervalos orientativos habituales; en cada vehículo se pueden cambiar u ocultar. no/solo: combustibles o tipos. */
const TERMICOS = ['gasolina', 'diesel', 'hibrido', 'enchufable', 'glp'];
const RECOMENDADAS = [
  { k: 'presion', name: 'Presión de los neumáticos', months: 1, km: 0, t: 'revision' },
  { k: 'nivelaceite', name: 'Nivel de aceite', months: 1, km: 1500, t: 'revision', solo: TERMICOS },
  { k: 'nivelrefri', name: 'Nivel de refrigerante', months: 1, km: 0, t: 'revision' },
  { k: 'nivelfrenos', name: 'Nivel de líquido de frenos', months: 3, km: 0, t: 'revision' },
  { k: 'lavaparabrisas', name: 'Líquido lavaparabrisas', months: 1, km: 0, t: 'revision', no: ['moto'] },
  { k: 'luces', name: 'Luces e intermitentes', months: 1, km: 0, t: 'revision' },
  { k: 'dibujo', name: 'Dibujo y estado de los neumáticos', months: 3, km: 5000, t: 'revision' },
  { k: 'escobillas', name: 'Escobillas del limpiaparabrisas', months: 12, km: 0, t: 'revision', no: ['moto'] },
  { k: 'cadena', name: 'Tensar y engrasar la cadena', months: 0, km: 1000, t: 'revision', solo: ['moto'] },
  { k: 'aceite', name: 'Aceite y filtro', months: 12, km: 15000, t: 'taller', solo: TERMICOS },
  { k: 'filtroaire', name: 'Filtro de aire', months: 24, km: 30000, t: 'taller', solo: TERMICOS },
  { k: 'habitaculo', name: 'Filtro del habitáculo', months: 12, km: 15000, t: 'taller', no: ['moto'] },
  { k: 'filtrocomb', name: 'Filtro de combustible', months: 48, km: 60000, t: 'taller', solo: TERMICOS },
  { k: 'bujias', name: 'Bujías', months: 0, km: 60000, t: 'taller', solo: ['gasolina', 'hibrido', 'enchufable', 'glp'] },
  { k: 'pastillas', name: 'Pastillas de freno', months: 0, km: 40000, t: 'taller' },
  { k: 'discos', name: 'Discos de freno', months: 0, km: 80000, t: 'taller' },
  { k: 'liqfrenos', name: 'Líquido de frenos', months: 24, km: 0, t: 'taller' },
  { k: 'refrigerante', name: 'Cambio de refrigerante', months: 60, km: 100000, t: 'taller' },
  { k: 'correa', name: 'Correa de distribución', months: 120, km: 120000, t: 'taller', solo: TERMICOS, no: ['moto'] },
  { k: 'bateria', name: 'Batería de 12 V', months: 60, km: 0, t: 'taller' },
  { k: 'aire', name: 'Aire acondicionado', months: 24, km: 0, t: 'taller', no: ['moto'] },
  { k: 'amortiguadores', name: 'Amortiguadores', months: 0, km: 80000, t: 'taller' },
  { k: 'rotacion', name: 'Rotación de neumáticos', months: 0, km: 10000, t: 'neumaticos', no: ['moto'] },
  { k: 'alineacion', name: 'Alineación de la dirección', months: 0, km: 20000, t: 'neumaticos', no: ['moto'] },
  { k: 'neumaticos', name: 'Cambio de neumáticos', months: 72, km: 40000, t: 'neumaticos' },
];
const recDe = p => RECOMENDADAS.find(x => x.k === p.rec) || (p.once ? null : RECOMENDADAS.find(x => x.name === p.name)) || null;
/* Recomendadas que tienen sentido para el vehículo, con el plan guardado (si ya se ha usado o cambiado) */
function recomendadas(s, c) {
  const vale = x => !(x.no || []).includes(c.type) && (!x.solo || (x.solo.includes('moto') ? c.type === 'moto' : x.solo.includes(c.fuel || 'gasolina')));
  const pl = s.plans.filter(p => p.car === c.id && !p.once);
  return RECOMENDADAS.map(x => ({ rec: x, plan: pl.find(p => recDe(p) === x) || null })).filter(o => o.plan || vale(o.rec));
}
const tipoPlan = p => (recDe(p) || {}).t || p.t || 'taller';
function cadaCuanto(m, km) {
  const t = m ? (m === 1 ? (km ? '1 mes' : 'mes') : m === 12 ? (km ? '1 año' : 'año') : m % 12 ? `${m} meses` : `${m / 12} años`) : '';
  return [km ? 'cada ' + fmtKm(km) : '', t ? (km ? 'o ' : 'cada ') + t : ''].filter(Boolean).join(' ');
}

/* ───── ITV (España, RD 920/2017) ───── */
/* Tramos [hasta qué edad en meses, cada cuántos meses]; el primero es el periodo sin ITV. */
const ITV_REGLAS = {
  turismo: [[48, 0], [120, 24], [Infinity, 12]], caravana: [[48, 0], [120, 24], [Infinity, 12]],
  moto: [[48, 0], [Infinity, 24]], furgoneta: [[24, 0], [72, 24], [120, 12], [Infinity, 6]],
};
const primeraITV = (tipo, mat) => ITV_REGLAS[tipo] && Fechas.valida(mat) ? Fechas.meses(ITV_REGLAS[tipo][0][0], mat) : '';
/* Próxima ITV tras pasarla en «fecha». Si se pasa hasta un mes antes de caducar, se conserva la fecha de caducidad anterior. */
function proximaITV(tipo, mat, fecha, caducaba) {
  const R = ITV_REGLAS[tipo]; if (!R || !Fechas.valida(mat) || !Fechas.valida(fecha)) return '';
  const base = Fechas.valida(caducaba) && caducaba > fecha && Fechas.meses(-1, caducaba) <= fecha ? caducaba : fecha;
  if (base < primeraITV(tipo, mat)) return primeraITV(tipo, mat);
  return Fechas.meses(R.find(([hasta]) => hasta === Infinity || base < Fechas.meses(hasta, mat))[1], base);
}

/* ───── Kilometraje ───── */
const porFecha = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.km ?? 0) - (b.km ?? 0) || (a.id < b.id ? -1 : 1);
const lecturas = (log, car) => log.filter(e => e.car === car && e.km != null).sort(porFecha);
const ultimaLectura = (log, car) => lecturas(log, car).pop() || null;
/* Puntos de la gráfica: todas las lecturas, también varias del mismo día (repartidas dentro del día). t en días. */
function serieKm(log, car) {
  const L = lecturas(log, car), n = {}, v = {}; L.forEach(e => n[e.date] = (n[e.date] || 0) + 1);
  return L.map(e => { const i = v[e.date] = (v[e.date] || 0) + 1; return { id: e.id, date: e.date, type: e.type, v: e.km, t: Fechas.utc(e.date) / 864e5 + (i - 1) / n[e.date] }; });
}
/* Marcas redondas para un eje: [mín, …, máx] */
function escala(a, b, n = 4) {
  if (a === b) { a = Math.max(0, a - 500); b += 500; }
  const p = 10 ** Math.floor(Math.log10((b - a) / n)), paso = [1, 2, 2.5, 5, 10].map(k => k * p).find(k => (b - a) / k <= n), ini = Math.floor(a / paso + 1e-9) * paso, out = [];
  for (let x = ini; ; x += paso) { out.push(Math.round(x)); if (x >= b - 1e-6) return out; }
}
/* Lectura conocida más cercana hasta esa fecha (para revisiones apuntadas sin kilómetros) */
const kmEn = (log, car, fecha) => { const l = lecturas(log, car).filter(e => e.date <= fecha).pop(); return l ? l.km : null; };
/* Kilómetros al día según el último año de lecturas; null si aún no hay datos suficientes */
function ritmo(log, car) {
  const L = lecturas(log, car); if (L.length < 2) return null;
  const u = L[L.length - 1], desde = Fechas.sumar(-365, u.date), p = L.find(e => e.date >= desde), d = Fechas.dias(p.date, u.date);
  return d >= 14 && u.km > p.km ? (u.km - p.km) / d : null;
}
/* Aviso si una lectura no encaja con las demás (menos km que antes o más que después) */
function kmNoCuadra(log, car, fecha, km, id) {
  const L = lecturas(log, car).filter(e => e.id !== id), a = L.filter(e => e.date <= fecha).pop(), b = L.find(e => e.date > fecha);
  if (a && km < a.km) return `El ${fmtFecha(a.date)} ya tenía ${fmtKm(a.km)}.`;
  if (b && km > b.km) return `El ${fmtFecha(b.date)} tenía ${fmtKm(b.km)}.`;
  return '';
}

/* ───── Vencimientos ───── */
const ultimoDe = (log, car, f) => log.filter(e => e.car === car && f(e)).sort(porFecha).pop() || null;
const vigenteITV = (s, c) => ultimoDe(s.log, c.id, e => e.type === 'itv');
const vigenteSeguro = (s, c) => ultimoDe(s.log, c.id, e => e.type === 'seguro');
const AVISO_KM = 1000;
function estado(a, hoy) {
  const d = a.date ? Fechas.dias(hoy, a.date) : null;
  if ((d != null && d < 0) || (a.kmLeft != null && a.kmLeft < 0)) return 'venc';
  if ((d != null && d <= a.margen) || (a.kmLeft != null && a.kmLeft <= AVISO_KM)) return 'pronto';
  return d == null && a.kmLeft == null ? 'falta' : 'ok';
}
/* Un plan es una revisión periódica (cada X meses o Y km) o un aviso de una sola vez */
function vencePlan(s, c, p) {
  const h = ultimoDe(s.log, c.id, e => (e.plans || []).includes(p.id));
  if (p.once) return p.done || h ? null : { date: p.date || '', km: p.dueKm || null, desde: p.since || '', desdeKm: p.sinceKm ?? null };
  const f = h ? h.date : p.lastDate || '', k = h ? h.km ?? kmEn(s.log, c.id, h.date) : p.lastKm ?? (f ? kmEn(s.log, c.id, f) : null);
  return { date: p.months && f ? Fechas.meses(p.months, f) : '', km: p.km && k != null ? k + p.km : null, desde: f, desdeKm: k };
}
/* Parte del intervalo ya consumida (0 a 1), por fecha o por kilómetros: la que vaya más adelantada */
function progreso(a, hoy) {
  const v = [], lim = x => Math.min(1, Math.max(0, x));
  if (a.date && a.desde && a.desde < a.date) v.push(lim(Fechas.dias(a.desde, hoy) / Fechas.dias(a.desde, a.date)));
  if (a.kmLeft != null && a.desdeKm != null && a.km > a.desdeKm) v.push(lim(1 - a.kmLeft / (a.km - a.desdeKm)));
  return v.length ? Math.max(...v) : a.st === 'venc' ? 1 : null;
}
function avisos(s, hoy) {
  const out = [];
  s.cars.filter(c => !c.old).forEach(c => {
    const u = ultimaLectura(s.log, c.id), r = ritmo(s.log, c.id), add = a => { a.car = c.id; a.id = `${a.kind}-${a.plan || c.id}`; a.st = estado(a, hoy); a.pct = progreso(a, hoy); a.orden = [a.date, a.est].filter(Boolean).sort()[0] || (a.st === 'venc' ? hoy : '9999'); out.push(a); };
    const itv = vigenteITV(s, c), fi = itv ? itv.next || '' : c.itv0 || (primeraITV(c.type, c.mat) >= hoy ? primeraITV(c.type, c.mat) : '');
    const mala = itv && /desfavorable|negativa/.test(itv.result || '');
    if (!itv || fi) add({ kind: 'itv', title: mala ? 'Repetir la ITV' : 'ITV', date: fi, desde: itv ? itv.date : '', margen: 45 });
    const seg = vigenteSeguro(s, c); if (!seg || seg.next) add({ kind: 'seguro', title: 'Seguro' + (seg && seg.company ? ' · ' + seg.company : ''), date: seg ? seg.next : c.seg0 || '', desde: seg ? seg.date : '', margen: 45 });
    s.plans.filter(p => p.car === c.id).forEach(p => {
      if (p.off || (!p.once && !p.months && !p.km)) return;   // oculta, o sin repetición
      const v = vencePlan(s, c, p); if (!v || (recDe(p) && !v.desde && v.desdeKm == null)) return;
      const kmLeft = v.km != null && u ? v.km - u.km : null;
      // Fecha estimada en la que se alcanzarán los kilómetros, al ritmo actual
      const est = kmLeft != null && r ? Fechas.sumar(Math.min(36500, Math.max(-36500, Math.round(kmLeft / r))), u.date) : '';
      add({ kind: 'plan', plan: p.id, title: p.name, date: v.date, km: v.km, desde: v.desde, desdeKm: v.desdeKm, time: p.once && v.date ? p.time || '' : '', place: p.once ? p.place || '' : '', kmLeft, est, margen: p.months === 1 ? 5 : 30 });
    });
  });
  const peso = { venc: 0, pronto: 1, ok: 2, falta: 3 };
  return out.sort((a, b) => peso[a.st] - peso[b.st] || (a.orden < b.orden ? -1 : a.orden > b.orden ? 1 : 0) || (a.id < b.id ? -1 : 1));
}
function textoAviso(a, hoy) {
  const t = [];
  if (a.date) { const d = Fechas.dias(hoy, a.date); t.push(`${fmtFecha(a.date)}${a.time ? ', ' + a.time : ''} (${relativo(d)})`); }
  if (a.kmLeft != null) t.push(a.kmLeft < 0 ? `pasado por ${fmtKm(-a.kmLeft)}` : `faltan ${fmtKm(a.kmLeft)}`);
  return t.join(' · ') || 'Sin fecha: toca para completarlo';
}

/* ───── Resumen de visitas al mecánico (los neumáticos se cambian en el taller: también son visitas) ───── */
const esVisita = e => e.type === 'taller' || e.type === 'neumaticos';
function resumenTaller(log, car, hoy) {
  const V = log.filter(e => e.car === car && esVisita(e) && e.date <= hoy).sort(porFecha).reverse(), con = V.filter(e => e.cost > 0), u = V[0] || null;
  const km = u ? u.km ?? kmEn(log, car, u.date) : null, act = ultimaLectura(log, car), lug = {};
  V.forEach(e => { if (e.place) lug[e.place] = (lug[e.place] || 0) + 1; });
  return { visitas: V, n: V.length, total: suma(con), media: con.length ? suma(con) / con.length : null, ultima: u, dias: u ? Fechas.dias(u.date, hoy) : null, kmDesde: km != null && act ? act.km - km : null,
    anio: suma(con.filter(e => e.date > Fechas.meses(-12, hoy))), lugar: (Object.entries(lug).sort((a, b) => b[1] - a[1])[0] || [''])[0] };
}
/* Gasto de los últimos 12 meses, del más antiguo al actual: [{ym, v}] */
function ultimos12(log, car, hoy) {
  return Array.from({ length: 12 }, (_, i) => { const ym = Fechas.meses(i - 11, hoy.slice(0, 7) + '-01').slice(0, 7); return { ym, v: suma(gastosDe(log, ym, car)) }; });
}

/* ───── Gastos ───── */
const catDe = e => e.type === 'gasto' ? e.cat || 'Otros' : TIPOS[e.type].n;
const gastosDe = (log, anio, car) => log.filter(e => e.cost > 0 && (!anio || e.date.startsWith(anio)) && (!car || e.car === car));
const suma = L => L.reduce((a, e) => a + e.cost, 0);
function porCategoria(L) { const m = {}; L.forEach(e => { const k = catDe(e); m[k] = (m[k] || 0) + e.cost; }); return Object.entries(m).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); }
function porMes(L) { const m = Array(12).fill(0); L.forEach(e => m[+e.date.slice(5, 7) - 1] += e.cost); return m; }
/* Coste por km: lo gastado entre la primera y la última lectura, a partir de 500 km recorridos */
function costeKm(log, car) {
  const L = lecturas(log, car); if (L.length < 2) return null;
  const a = L[0], b = L[L.length - 1], km = b.km - a.km; if (km < 500) return null;
  return suma(log.filter(e => e.car === car && e.cost > 0 && e.date >= a.date && e.date <= b.date)) / km;
}

/* ───── Exportar: calendario (.ics) y hoja de cálculo (.csv) ───── */
function plegar(l) {   // las líneas de un .ics no pueden pasar de 75 bytes
  const te = new TextEncoder(); let out = '', n = 0;
  for (const ch of l) { const b = te.encode(ch).length; if (n + b > 74) { out += '\r\n '; n = 1; } out += ch; n += b; }
  return out;
}
/* Con hora: una hora de duración en la hora local. Sin hora: todo el día. */
function rango(e) {
  const f = s => s.replace(/-/g, ''); if (!/^\d{2}:\d{2}$/.test(e.time || '')) return [f(e.date), f(Fechas.sumar(1, e.date))];
  const h = +e.time.slice(0, 2), m = e.time.slice(3), fin = h === 23 ? f(Fechas.sumar(1, e.date)) + 'T00' : f(e.date) + 'T' + String(h + 1).padStart(2, '0');
  return [`${f(e.date)}T${e.time.replace(':', '')}00`, `${fin}${m}00`];
}
const cuando = e => { const [a, b] = rango(e), k = a.includes('T') ? ':' : ';VALUE=DATE:'; return ['DTSTART' + k + a, 'DTEND' + k + b]; };
const escIcs = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function ics(evs, ahora) {   // evs: [{uid, date, title, text}]
  const sello = (ahora || new Date()).toISOString().replace(/[-:]|\.\d+/g, '');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Garaje//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  evs.forEach(e => {
    L.push('BEGIN:VEVENT', 'UID:' + e.uid + '@garaje', 'DTSTAMP:' + sello, ...cuando(e), 'SUMMARY:' + escIcs(e.title), 'DESCRIPTION:' + escIcs(e.text || ''), 'TRANSP:TRANSPARENT');
    [30, 7, 1].forEach(d => L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + escIcs(e.title), `TRIGGER:-P${d}D`, 'END:VALARM'));
    L.push('END:VEVENT');
  });
  return L.concat('END:VCALENDAR').map(plegar).join('\r\n') + '\r\n';
}
const urlGoogle = e => 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(e.title) + '&dates=' + rango(e).join('/') + '&details=' + encodeURIComponent(e.text || '');
function csv(s) {
  const c = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[";\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }, n = (v, d) => v == null ? '' : v.toFixed(d).replace('.', ',');
  const F = [['Fecha', 'Vehículo', 'Matrícula', 'Tipo', 'Concepto', 'Lugar', 'Km', 'Importe', 'Notas']];
  [...s.log].sort(porFecha).forEach(e => { const k = s.cars.find(x => x.id === e.car) || {}; F.push([e.date, k.name, k.plate, catDe(e), tituloApunte(e), e.place || e.company, e.km == null ? '' : e.km, n(e.cost, 2), e.note]); });
  return '\ufeff' + F.map(r => r.map(c).join(';')).join('\r\n') + '\r\n';
}
function tituloApunte(e) {
  if (e.title) return e.title;
  if (e.type === 'itv') return 'ITV' + (e.result ? ' · ' + RES_ITV[e.result] : '');
  if (e.type === 'neumaticos') return OPS_NEU[e.op] || 'Neumáticos';
  if (e.type === 'seguro') return 'Seguro' + (e.company ? ' · ' + e.company : '');
  if (e.type === 'gasto') return e.cat || 'Otros';
  if (e.type === 'combustible') return e.unit === 'kwh' ? 'Recarga' : 'Repostaje';
  return TIPOS[e.type].v;
}
if (typeof module !== 'undefined') module.exports = { esVisita, Fechas, relativo, numero, fmtNum, fmtEur, primeraITV, proximaITV, ritmo, kmNoCuadra, avisos, textoAviso, porCategoria, recomendadas, tipoPlan, cadaCuanto, serieKm, escala, porMes, costeKm, ics, csv, kmEn, resumenTaller, ultimos12, urlGoogle };
