/* Interfaz de Garaje: pestañas Garaje, Avisos, Historial, Gastos y Ajustes, y el panel de cada vehículo. */
const M = () => document.getElementById('m');
let TAB = 'garaje', SUB = null, ANIO = String(new Date().getFullYear()), F_CAR = '', F_TIPO = '', BUSQ = '', LIM_H = 40, SEL_MES = -1;
const VERSION_APP = '1.0';

/* Conexión con las piezas compartidas (sync.js y setup.js) */
const APP = {
  name: 'Garaje', desc: 'Los datos de vuestros vehículos', stateKey: 'garaje-state',
  ownDoc: id => id.startsWith('g-'),
  start() { render(); novedadesSiToca(); ARCH.sincronizar(); },
  clear() { closeModal(); const m = M(); if (m) m.innerHTML = ''; },
  goSettings() { TAB = 'ajustes'; SUB = { v: 'seguridad' }; render(); window.scrollTo(0, 0); },
  refreshSettings() { if (TAB === 'ajustes') render(); },
  afterRelogin() { TAB = 'ajustes'; SUB = { v: 'seguridad' }; },
  afterSync() { ARCH.sincronizar(); },
};

/* ───── Apariencia (preferencia de este dispositivo) ───── */
const tema = {
  get: () => { try { return localStorage.getItem('garaje.tema') || 'auto'; } catch (e) { return 'auto'; } },
  set: v => { try { localStorage.setItem('garaje.tema', v); } catch (e) {} aplicarTema(); },
};
function aplicarTema() {
  const v = tema.get(), r = document.documentElement, metas = document.querySelectorAll('meta[name="theme-color"]');
  if (v === 'light' || v === 'dark') r.dataset.theme = v; else delete r.dataset.theme;
  metas.forEach(m => { if (!m.dataset.orig) m.dataset.orig = m.content; m.content = v === 'light' ? '#F2F2F7' : v === 'dark' ? '#000000' : m.dataset.orig; });
}
aplicarTema();

/* ───── Piezas comunes de la interfaz ───── */
const svg = (d, w) => `<svg viewBox="0 0 24 24" width="${w || 24}" height="${w || 24}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  garaje: '<path d="M3 20V9.5L12 4l9 5.5V20"/><path d="M7 20v-4.2l1.3-3a1.3 1.3 0 0 1 1.2-.8h5a1.3 1.3 0 0 1 1.2.8l1.3 3V20M7 16h10M7 19h10"/>',
  avisos: '<path d="M6 10a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 15 6 10Z"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/>',
  historial: '<path d="M9.5 6h10M9.5 12h10M9.5 18h10"/><circle cx="5" cy="6" r="1.2"/><circle cx="5" cy="12" r="1.2"/><circle cx="5" cy="18" r="1.2"/>',
  gastos: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
};
const ICO = {
  km: '<path d="M4.5 18a9 9 0 1 1 15 0"/><path d="m12 14 4-5"/><circle cx="12" cy="14" r="1.2"/>',
  combustible: '<path d="M5 20V6a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v14M3.5 20h12M5 10h9"/><path d="M14 13h1.5a1.5 1.5 0 0 1 1.5 1.5v2a1.5 1.5 0 0 0 3 0V9l-3-3"/>',
  taller: '<path d="M14.5 6.5a4 4 0 0 1 5-1l-2.6 2.6.4 2 2 .4L21 8.9a4 4 0 0 1-5.6 4.6L8.5 20.4a2 2 0 0 1-2.9-2.9l6.9-6.9a4 4 0 0 1 2-4.1Z"/>',
  itv: '<rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9 4.5V3h6v1.5M8.5 13l2.4 2.4 4.6-5"/>',
  neumaticos: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/><path d="M12 3.5v5M12 15.5v5M3.5 12h5M15.5 12h5"/>',
  seguro: '<path d="M12 3.5 5 6v5.5c0 4.3 2.9 7.4 7 9 4.1-1.6 7-4.7 7-9V6l-7-2.5Z"/><path d="m9 12 2.2 2.2L15.2 10"/>',
  gasto: '<path d="M17 6.5A6.5 6.5 0 1 0 17 17.5M4.5 10.5h9M4.5 13.5h9"/>',
  cita: '<rect x="4" y="5.5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3.5v4M16 3.5v4"/>',
  doc: '<path d="M7 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19V5a1.5 1.5 0 0 1 1-1.5Z"/><path d="M14 3.5v4h4M9 12.5h6M9 16h6"/>',
  tema: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
  descarga: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14"/>', subir: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19h14"/>',
  candado: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  estrella: '<path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8L12 3.5Z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/>', casa: '<path d="M4 11.5 12 4l8 7.5V20H4v-8.5Z"/><path d="m9 14 2.2 2.2L15 12.4"/>',
  mas: '<path d="M12 5v14M5 12h14"/>', lapiz: '<path d="m5 19 .8-3.6L16 5.2a1.8 1.8 0 0 1 2.8 2.8L8.6 18.2 5 19Z"/>',
};
const COLOR_T = { km: '#8E8E93', combustible: '#FF9500', taller: '#007AFF', itv: '#34C759', neumaticos: '#48484A', seguro: '#5856D6', gasto: '#FF2D55', cita: '#007AFF', doc: '#8E8E93' };
const ico = (k, c) => `<span class="ico" style="background:${c || COLOR_T[k]}">${svg(ICO[k], 18)}</span>`;
const CHEV = '<span class="chev">' + svg('<path d="m9 5 7 7-7 7"/>', 14) + '</span>';
const TITULOS = { garaje: 'Garaje', avisos: 'Avisos', historial: 'Historial', gastos: 'Gastos', ajustes: 'Ajustes' };
const PALETA = ['#007AFF', '#34C759', '#FF9500', '#FF3B30', '#AF52DE', '#5856D6', '#30B0C7', '#8E8E93'];
const colorOk = c => /^#[0-9A-Fa-f]{6}$/.test(c || '') ? c : PALETA[0];
const fotoOk = p => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p || '') ? p : '';
const emojiDe = c => (TIPOS_COCHE[c.type] || TIPOS_COCHE.turismo)[1];
const avatar = (c, t) => `<span class="av car" style="width:${t}px;height:${t}px;background:${colorOk(c.color)}33">${fotoOk(c.photo) ? `<img src="${fotoOk(c.photo)}" alt="">` : `<span style="font-size:${Math.round(t * .55)}px">${emojiDe(c)}</span>`}</span>`;
const seccion = (titulo, cuerpo, pie, extra) => `${titulo ? `<div class="gh"><span>${titulo}</span>${extra || ''}</div>` : ''}<div class="grp">${cuerpo}</div>${pie ? `<div class="gf">${pie}</div>` : ''}`;
const ESTADOS = { venc: ['Vencido', 'bonus', '!'], pronto: ['Pronto', 'toca', '•'], ok: ['Al día', 'aldia', '✓'], falta: ['Sin datos', 'nd', '?'] };
const etiqueta = st => `<span class="tag ${ESTADOS[st][1]}">${ESTADOS[st][0]}</span>`;
const iconoAviso = a => a.kind !== 'plan' ? a.kind : ((planDe(a) || {}).once ? 'cita' : (planDe(a) || {}).t || 'taller');
const planDe = a => S.plans.find(p => p.id === a.plan);
const confirmar = (titulo, texto, boton, destructivo) => askChoice(titulo, texto, [{ label: 'Cancelar', cls: 'g', v: 0 }, { label: boton, cls: destructivo ? 'd' : '', v: 1 }]);
const unidad = e => e.unit === 'kwh' ? 'kWh' : 'l';
const chips = (op, act, fn) => `<div class="chips hab">${op.map(([v, t]) => `<button class="${act === v ? 'on' : ''}" data-v="${esc(v)}" onclick="${fn}">${esc(t)}</button>`).join('')}</div>`;
const chipsCoche = () => cochesTodos().length > 1 ? chips([['', 'Todos'], ...cochesTodos().map(c => [c.id, c.name])], F_CAR, 'F_CAR=this.dataset.v;render()') : '';

/* Hoja de edición: «Guardar» queda bloqueado mientras se guarda para no duplicar apuntes */
function hoja(titulo, cuerpo, okLabel, onOk, cancelar) {
  const w = modal(`<div class="sh-head"><button class="lnk" id="shc">${cancelar || 'Cancelar'}</button><b>${esc(titulo)}</b><button class="lnk b" id="sho">${esc(okLabel)}</button></div><div class="sh-body">${cuerpo}</div>`);
  w.querySelector('.md').classList.add('sheet');
  const b = w.querySelector('#sho'); if (!okLabel) { b.style.visibility = 'hidden'; b.textContent = 'Cerrar'; b.disabled = true; }
  w.querySelector('#shc').onclick = closeModal;
  b.onclick = async () => { if (b.disabled) return; b.disabled = true; try { if (await onOk(w) !== false) { if (w.isConnected) closeModal(); } } catch (e) { errorHoja(w, e.message || String(e)); } b.disabled = false; };
  deslizarParaCerrar(w); return w;
}
const errorHoja = (w, t) => { const e = w.querySelector('.err'); if (e) { e.textContent = t; e.scrollIntoView({ block: 'nearest' }); } return false; };
function deslizarParaCerrar(w) {
  const md = w.querySelector('.md'); let y0 = null, dy = 0, t0 = 0;
  md.addEventListener('touchstart', e => { if (md.scrollTop > 0 || e.touches.length > 1 || e.target.closest('input,textarea,select,.crop,.days')) { y0 = null; return; } y0 = e.touches[0].clientY; dy = 0; t0 = Date.now(); md.style.transition = 'none'; }, { passive: true });
  md.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); if (dy > 0) md.style.transform = `translateY(${dy}px)`; }, { passive: true });
  md.addEventListener('touchend', () => {
    if (y0 == null) return; y0 = null; md.style.transition = '';
    if (dy > 120 || (dy > 50 && dy / (Date.now() - t0) > .6)) { md.style.transform = 'translateY(100%)'; w.style.opacity = 0; setTimeout(closeModal, 220); }
    else md.style.transform = '';
  });
}

/* Filas de formulario */
const fila = (lbl, ctl, extra) => `<div class="row"${extra || ''}><span class="tx">${lbl}</span>${ctl}</div>`;
const iNum = (id, v, dec, uni, ph) => `<input id="${id}" class="num-in" inputmode="${dec ? 'decimal' : 'numeric'}" autocomplete="off" placeholder="${ph || '—'}" value="${v == null || v === '' ? '' : dec ? fmtNum(v, dec).replace(/(,\d*?)0+$/, '$1').replace(/,$/, '') : fmtNum(v)}">${uni ? `<span class="mu un">${uni}</span>` : ''}`;
const iTxt = (id, v, ph, max) => `<input id="${id}" class="plain" autocomplete="off" placeholder="${ph}" maxlength="${max || 80}" value="${esc(v || '')}">`;
const iFecha = (id, v, max) => `<input type="date" id="${id}" value="${esc(v || '')}"${max ? ` max="${max}"` : ''}>`;
const iSel = (id, ops, v) => `<select id="${id}">${ops.map(([k, t]) => `<option value="${esc(k)}"${k === (v || '') ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
const iNota = (id, v) => `<div class="row"><textarea id="${id}" rows="2" maxlength="2000" placeholder="Notas">${esc(v || '')}</textarea></div>`;
const val = (w, id) => { const e = w.querySelector('#' + id); return e ? e.value.trim() : ''; };
/* Lee un número; lanza un error claro si no se entiende */
function num(w, id, nombre, miles) { const n = numero(val(w, id), miles); if (Number.isNaN(n)) throw new Error(`Revisa «${nombre}»: no es un número válido.`); return n; }
const limpiar = o => { Object.keys(o).forEach(k => { if (o[k] == null || o[k] === '' || (Array.isArray(o[k]) && !o[k].length)) delete o[k]; }); return o; };

/* ───── Navegación ───── */
{ const h = location.hash.slice(1); if (TITULOS[h]) TAB = h; }
document.querySelector('.tabbar').innerHTML = Object.keys(TITULOS).map(t => `<button data-t="${t}" onclick="go('${t}')"><span class="ti">${svg(ICON[t])}${t === 'avisos' ? '<span id="badge" class="badge" hidden></span>' : ''}</span>${TITULOS[t]}</button>`).join('');
function animar(c) { const m = M(); if (!m) return; m.classList.remove('a-tab', 'a-push', 'a-pop'); void m.offsetWidth; m.classList.add(c); }
function go(t) {
  if (t === TAB) { if (SUB) { volver(); return; } window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  TAB = t; SUB = null; try { history.replaceState(null, '', '#' + t); } catch (e) {}
  render(); window.scrollTo(0, 0); animar('a-tab');
}
function abrir(v, id) { SUB = { v, id }; render(); window.scrollTo(0, 0); animar('a-push'); }
function verCoche(id) { TAB = 'garaje'; abrir('coche', id); }
function volver() { SUB = null; render(); window.scrollTo(0, 0); animar('a-pop'); }
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TITULOS[h] && h !== TAB && !$('#app').hidden) { TAB = h; SUB = null; render(); window.scrollTo(0, 0); } });
function alDesplazar() { const n = $('#nav'); if (n) n.classList.toggle('sc', window.scrollY > 36); }
window.addEventListener('scroll', alDesplazar, { passive: true });
function render() {
  if (!M()) return;
  if (SUB && SUB.v === 'coche' && !coche(SUB.id)) SUB = null;
  if (F_CAR && !coche(F_CAR)) F_CAR = '';
  document.querySelectorAll('.tabbar [data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === TAB));
  const av = avisos(S, Fechas.hoy()), n = av.filter(a => a.st === 'venc' || a.st === 'pronto').length, bd = $('#badge');
  if (bd) { bd.textContent = n; bd.hidden = !n; }
  const c = SUB && SUB.v === 'coche' ? coche(SUB.id) : null, titulo = c ? c.name : SUB ? 'Seguridad' : TITULOS[TAB];
  $('#navL').innerHTML = SUB ? `<button class="back" onclick="volver()">${svg('<path d="m15 5-7 7 7 7"/>', 22)}${TITULOS[TAB]}</button>` : `<span class="sdot" onclick="toast(($('#syncst')||{}).textContent||'')">${syncBadge()}</span>`;
  $('#navT').textContent = titulo;
  const circ = (fn, lbl, i) => `<button class="circ" onclick="${fn}" aria-label="${lbl}">${svg(ICO[i], 18)}</button>`;
  $('#navR').innerHTML = c ? circ(`editorCoche('${c.id}')`, 'Editar vehículo', 'lapiz') + circ(`menuApunte('${c.id}')`, 'Nuevo apunte', 'mas')
    : SUB ? '' : TAB === 'ajustes' ? circ('editorCoche()', 'Añadir vehículo', 'mas') : S.cars.length ? circ(TAB === 'avisos' ? 'menuAviso()' : 'menuApunte()', TAB === 'avisos' ? 'Nuevo aviso' : 'Nuevo apunte', 'mas') : '';
  M().innerHTML = `<h1 class="lt">${esc(titulo)}</h1>` + (c ? vCoche(c, av.filter(a => a.car === c.id)) : SUB ? vSeguridad() : ({ garaje: vGaraje, avisos: vAvisos, historial: vHistorial, gastos: vGastos, ajustes: vAjustes })[TAB](av));
  alDesplazar(); if (SUB && SUB.v === 'seguridad') secLoad();
}
const vSeguridad = () => secCard() + `<div style="margin:14px 4px">${syncBadge()}</div>`;

/* ───── Filas compartidas ───── */
function filaAviso(a, conCoche) {
  const c = coche(a.car);
  return `<button class="row" data-id="${esc(a.id)}" onclick="opcionesAviso(this.dataset.id)">${ico(iconoAviso(a))}<span class="tx"><b>${esc(a.title)}</b><small>${conCoche ? esc(c.name) + ' · ' : ''}${esc(textoAviso(a, Fechas.hoy()))}</small></span>${etiqueta(a.st)}</button>`;
}
function detalleApunte(e, conCoche) {
  const t = []; if (conCoche) t.push((coche(e.car) || {}).name); if (e.km != null) t.push(fmtKm(e.km)); if (e.qty) t.push(fmtNum(e.qty, 2) + ' ' + unidad(e)); if (e.place) t.push(e.place);
  if (S.files.some(f => f.ev === e.id)) t.push('📎'); return t.filter(Boolean).join(' · ');
}
const filaApunte = (e, conCoche, conFecha) => `<button class="row" data-id="${esc(e.id)}" onclick="verApunte(this.dataset.id)">${ico(e.type)}<span class="tx"><b>${esc(tituloApunte(e))}</b><small>${conFecha ? fmtFecha(e.date) + (detalleApunte(e, conCoche) ? ' · ' : '') : ''}${esc(detalleApunte(e, conCoche))}</small></span>${e.cost ? `<span class="num">${fmtEur(e.cost)}</span>` : ''}</button>`;
const filaDoc = f => `<button class="row" data-id="${esc(f.id)}" onclick="verDoc(this.dataset.id)">${ico('doc', f.mime === 'application/pdf' ? '#FF3B30' : '#30B0C7')}<span class="tx"><b>${esc(f.name)}</b><small>${esc(f.cat || 'Documento')} · ${fmtFecha(f.date)}</small></span>${CHEV}</button>`;

/* ───── Garaje (inicio) ───── */
function vGaraje(av) {
  const L = coches(), hoy = Fechas.hoy();
  if (!S.cars.length) return `<div class="empty big"><div style="font-size:54px">🚗</div><b>Tu garaje está vacío</b><p>Añade tu primer vehículo para llevar su ITV, seguro, taller, neumáticos, kilómetros y gastos.</p><button class="bt" onclick="editorCoche()">Añadir vehículo</button></div>`;
  const at = av.filter(a => a.st === 'venc' || a.st === 'pronto');
  let h = at.length ? seccion('Necesita atención', at.slice(0, 4).map(a => filaAviso(a, true)).join(''), '', at.length > 4 ? `<button class="lnk" onclick="go('avisos')">Ver ${at.length}</button>` : '') : `<div class="grp"><div class="row"><span class="ok">✓</span><span class="tx">Todo al día</span></div></div>`;
  h += `<h2 class="sub">Vehículos</h2><div class="cars">${L.map(c => {
    const u = ultimaLectura(S.log, c.id), m = av.filter(a => a.car === c.id), p = m.find(a => a.st !== 'falta'), st = m.some(a => a.st === 'venc') ? 'venc' : m.some(a => a.st === 'pronto') ? 'pronto' : p ? 'ok' : 'falta';
    return `<button class="ccard" data-id="${esc(c.id)}" onclick="verCoche(this.dataset.id)">${portada(c)}<span class="cinfo"><span class="cl"><b>${esc(c.name)}</b>${etiqueta(st)}</span><small>${[u ? fmtKm(u.km) : 'Sin kilómetros', c.plate].filter(Boolean).map(esc).join(' · ')}</small>${p ? `<small>Próximo: ${esc(p.title)}, ${p.date ? relativo(Fechas.dias(hoy, p.date)) : p.kmLeft < 0 ? 'pasado de km' : 'en ' + fmtKm(p.kmLeft)}</small>` : ''}</span></button>`;
  }).join('')}</div>`;
  if (!L.length) h += '<div class="gf">Todos los vehículos están archivados. Los tienes en Ajustes.</div>';
  return h + `<button class="bt g w mt" onclick="editorCoche()">Añadir vehículo</button>`;
}
const portada = c => `<span class="cover" style="--c:${colorOk(c.color)}">${fotoOk(c.photo) ? `<img src="${fotoOk(c.photo)}" alt="">` : `<i>${emojiDe(c)}</i>`}</span>`;

/* ───── Gráficos (HTML y SVG propios, un solo color; al tocar se lee el valor) ───── */
function barras(D, sel) {   // D: [{l, t, v}] · l etiqueta corta, t texto completo
  const max = Math.max(...D.map(d => d.v), 1), i = sel != null && sel >= 0 ? sel : -1;
  return `<div class="chart"><div class="cap">${i >= 0 ? `<b>${fmtEur(D[i].v)}</b> ${esc(D[i].t)}` : '<span class="mu">Toca un mes para ver su importe</span>'}</div><div class="bars">${D.map((d, k) => `<button class="${k === i ? 'on' : ''}" data-k="${k}" data-cap="${esc(`<b>${fmtEur(d.v)}</b> ${esc(d.t)}`)}" onclick="tocarBarra(this)" onpointerenter="if(event.pointerType==='mouse')tocarBarra(this)" aria-label="${esc(d.t)}: ${fmtEur(d.v)}"><span><i style="height:${d.v ? Math.max(3, d.v * 100 / max) : 0}%"></i></span><small>${esc(d.l)}</small></button>`).join('')}</div></div>`;
}
function tocarBarra(b) { const c = b.closest('.chart'); c.querySelectorAll('.bars button').forEach(x => x.classList.toggle('on', x === b)); c.querySelector('.cap').innerHTML = b.dataset.cap; }
function linea(P, fmt) {   // P: [{date, v}] ordenados por fecha
  const t0 = Fechas.utc(P[0].date), t1 = Fechas.utc(P[P.length - 1].date), a = Math.min(...P.map(p => p.v)), b = Math.max(...P.map(p => p.v));
  const X = p => t1 === t0 ? 50 : (Fechas.utc(p.date) - t0) * 100 / (t1 - t0), Y = p => b === a ? 50 : 100 - (p.v - a) * 100 / (b - a), u = P[P.length - 1];
  const pts = P.map(p => `${X(p).toFixed(2)},${Y(p).toFixed(2)}`).join(' '), cap = p => `<b>${fmt(p.v)}</b> ${fmtFecha(p.date)}`;
  return `<div class="chart"><div class="cap">${cap(u)}</div><div class="line" onpointermove="tocarLinea(this,event)" onpointerdown="tocarLinea(this,event)"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}"/></svg>${P.map((p, i) => `<i class="${i === P.length - 1 ? 'on' : ''}" style="left:${X(p)}%;top:${Y(p)}%" data-x="${X(p)}" data-cap="${esc(cap(p))}"></i>`).join('')}</div><div class="ejes"><small>${fmtFecha(P[0].date)}</small><small>${b > a ? `de ${fmt(a)} a ${fmt(b)}` : ''}</small><small>${fmtFecha(u.date)}</small></div></div>`;
}
function tocarLinea(el, ev) {
  const r = el.getBoundingClientRect(), x = (ev.clientX - r.left) * 100 / r.width; let m = null;
  el.querySelectorAll('i').forEach(i => { i.classList.remove('on'); if (!m || Math.abs(i.dataset.x - x) < Math.abs(m.dataset.x - x)) m = i; });
  if (m) { m.classList.add('on'); el.closest('.chart').querySelector('.cap').innerHTML = m.dataset.cap; }
}
function anillo(a) {
  const hoy = Fechas.hoy(), R = 26, L = 2 * Math.PI * R, d = a.date ? Fechas.dias(hoy, a.date) : null, porKm = a.kmLeft != null && (d == null || a.kmLeft <= AVISO_KM && d > a.margen);
  const [n, u] = a.st === 'falta' ? ['?', ''] : porKm ? [Math.abs(a.kmLeft) >= 1000 ? fmtNum(Math.abs(a.kmLeft) / 1000, 1) : fmtNum(Math.abs(a.kmLeft)), Math.abs(a.kmLeft) >= 1000 ? 'mil km' : 'km'] : Math.abs(d) < 60 ? [Math.abs(d), Math.abs(d) === 1 ? 'día' : 'días'] : [Math.round(Math.abs(d) / 30.44), 'meses'];
  const resta = a.pct == null ? (a.st === 'falta' ? 0 : 1) : 1 - a.pct;
  return `<button class="ring ${a.st}" data-id="${esc(a.id)}" onclick="opcionesAviso(this.dataset.id)"><span class="rg"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${R}"/><circle class="v" cx="32" cy="32" r="${R}" stroke-dasharray="${(L * (a.st === 'venc' ? 1 : resta)).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 32 32)"/></svg><span><b>${n}</b><small>${u}</small></span></span><b class="rt">${esc(a.title.split(' · ')[0])}</b><small class="rs">${a.st === 'venc' ? 'Vencido' : a.st === 'falta' ? 'Sin datos' : a.st === 'pronto' ? 'Pronto' : 'Quedan'}</small></button>`;
}
const dato = (v, l, s) => `<div class="stat"><small>${l}</small><b>${v}</b>${s ? `<small class="s2">${s}</small>` : ''}</div>`;

/* ───── Panel de un vehículo ───── */
const ACCIONES = ['km', 'combustible', 'taller', 'itv', 'neumaticos', 'seguro', 'gasto'];
function vCoche(c, av) {
  const hoy = Fechas.hoy(), log = S.log.filter(e => e.car === c.id).sort(porFecha).reverse(), u = ultimaLectura(S.log, c.id), r = ritmo(S.log, c.id), id = c.id;
  let h = `<div class="hero">${portada(c)}<div class="hinfo">${c.plate ? `<span class="plate">${esc(c.plate)}</span>` : ''}<span class="hkm"><b>${u ? fmtNum(u.km) : '—'}</b> km</span><small>${esc([[c.brand, c.model].filter(Boolean).join(' '), COMBUSTIBLES[c.fuel], c.mat ? c.mat.slice(0, 4) : ''].filter(Boolean).join(' · '))}</small></div></div>`;
  if (c.old) h += '<div class="gf">Este vehículo está archivado: no genera avisos.</div>';
  h += `<div class="acts">${ACCIONES.map(t => `<button onclick="editorApunte('${t}',null,{car:'${id}'})">${ico(t)}<small>${TIPOS[t].n}</small></button>`).join('')}</div>`;
  // Próxima cita: lo primero que toca hacerle al vehículo (taller, neumáticos o ITV), por fecha o por kilómetros
  const tec = av.filter(a => a.st !== 'falta' && (a.kind === 'itv' || (a.kind === 'plan' && (planDe(a) || {}).t !== 'gasto'))),
    esTaller = a => a.kind === 'itv' || planDe(a).once || planDe(a).t === 'taller', prox = tec.find(esTaller) || tec[0], luego = tec.filter(a => a !== prox)[0];
  if (!c.old) h += prox ? tarjetaCita(prox, hoy) + (luego ? `<div class="gf">Además: ${esc(luego.title)}, ${esc(textoAviso(luego, hoy))}.</div>` : '') : `<div class="gh"><span>Próxima cita</span></div><div class="grp"><div class="empty">Aún no hay nada programado.<br><button class="bt sm" onclick="menuAviso('${id}')">Programar cita o mantenimiento</button></div></div>`;
  if (av.length) h += `<div class="gh"><span>Vencimientos</span><button class="lnk" onclick="menuAviso('${id}')">Añadir</button></div><div class="grp rings">${av.map(anillo).join('')}</div>`;
  // Mecánico
  const t = resumenTaller(S.log, id, hoy);
  h += `<div class="gh"><span>Visitas al mecánico</span>${t.n ? `<button class="lnk" onclick="verFiltro('${id}','taller')">Ver todas</button>` : ''}</div>`;
  h += t.n ? `<div class="stats">${dato(t.n, t.n === 1 ? 'visita' : 'visitas', t.lugar ? esc(t.lugar) : '')}${dato(relativo(-t.dias), 'última visita', t.kmDesde != null ? `${fmtKm(t.kmDesde)} desde entonces` : fmtFecha(t.ultima.date))}${dato(fmtEur(t.anio), 'últimos 12 meses')}${dato(t.media != null ? fmtEur(Math.round(t.media)) : '—', 'media por visita', `${fmtEur(t.total)} en total`)}</div>
    <div class="grp tl">${t.visitas.slice(0, 4).map(e => `<button class="row" data-id="${esc(e.id)}" onclick="verApunte(this.dataset.id)"><i class="td"></i><span class="tx"><small>${fmtFecha(e.date)}${e.km != null ? ' · ' + fmtKm(e.km) : ''}</small><b>${esc(tituloApunte(e))}</b>${trabajos(e) || e.place ? `<small>${esc([trabajos(e), e.place].filter(Boolean).join(' · '))}</small>` : ''}</span>${e.cost ? `<span class="num">${fmtEur(e.cost)}</span>` : ''}</button>`).join('')}</div>`
    : `<div class="grp"><div class="empty">Aún no has apuntado ninguna visita.<br><button class="bt sm" onclick="editorApunte('taller',null,{car:'${id}'})">Apuntar visita</button></div></div>`;
  // Kilómetros
  const lec = lecturas(S.log, id), porDia = [...new Map(lec.map(e => [e.date, { date: e.date, v: e.km }])).values()];
  if (porDia.length > 1) h += seccion('Kilómetros', linea(porDia, fmtKm), r ? `Ritmo actual: unos ${fmtKm(Math.round(r * 365 / 100) * 100)} al año (${fmtNum(r * 30.44)} al mes).` : '');
  // Gastos
  const doce = ultimos12(S.log, id, hoy), tot = suma2(doce), ck = costeKm(S.log, id);
  if (tot) {
    const L = S.log.filter(e => e.car === id && e.cost > 0 && e.date.slice(0, 7) >= doce[0].ym && e.date.slice(0, 7) <= doce[11].ym);
    h += seccion('Gastos de los últimos 12 meses', `<div class="tot"><b>${fmtEur(tot)}</b><small>${fmtEur(Math.round(tot / 12))} al mes${ck ? ` · ${fmtNum(ck, 2)} €/km` : ''}</small></div>` + barras(doce.map(d => ({ l: MESES[+d.ym.slice(5) - 1][0].toUpperCase(), t: nombreMes(d.ym).toLowerCase(), v: d.v }))) + filasCat(porCategoria(L).slice(0, 5), tot), '', `<button class="lnk" onclick="F_CAR='${id}';go('gastos')">Detalle</button>`);
  }
  // Consumo
  for (const un of ['l', 'kwh']) {
    const k = consumo(S.log, id, un), U = un === 'l' ? 'l' : 'kWh'; if (!k.total) continue; const ul = k.tramos[k.tramos.length - 1];
    h += `<div class="gh"><span>${un === 'l' ? 'Combustible' : 'Recargas'}</span><button class="lnk" onclick="verFiltro('${id}','combustible')">Ver todo</button></div><div class="stats">${dato(k.media ? fmtNum(k.media, 1) : '—', `${U}/100 km de media`, ul ? `último: ${fmtNum(ul.c, 1)}` : 'hacen falta dos llenados completos con km')}${dato(k.precio ? fmtNum(k.precio, 3) + ' €' : '—', `precio medio por ${U}`, `${fmtNum(k.total)} ${U} en total`)}</div>`;
    if (k.tramos.length > 2) h += `<div class="grp mt">${linea(k.tramos.map(x => ({ date: x.date, v: x.c })), v => fmtNum(v, 1) + ` ${U}/100 km`)}</div>`;
  }
  // Neumáticos y seguro
  const eje = k => ultimoDe(S.log, id, e => e.type === 'neumaticos' && e.op === 'cambio' && (e.axle === 'todos' || e.axle === k)), neu = [['Delanteros', eje('del')], ['Traseros', eje('tra')]];
  if (neu.some(x => x[1])) h += seccion('Neumáticos', neu.map(([n, e]) => e ? `<button class="row" data-id="${esc(e.id)}" onclick="verApunte(this.dataset.id)">${ico('neumaticos')}<span class="tx"><b>${n}</b><small>${esc([e.brand, e.size, 'puestos ' + relativo(Fechas.dias(hoy, e.date))].filter(Boolean).join(' · '))}</small></span>${e.km != null && u ? `<span class="mu">${fmtKm(u.km - e.km)}</span>` : ''}</button>` : `<div class="row">${ico('neumaticos')}<span class="tx"><b>${n}</b><small>Sin datos</small></span></div>`).join(''));
  const seg = vigenteSeguro(S, c);
  if (seg) h += seccion('Seguro', filaVal('Compañía', seg.company) + filaVal('Póliza', seg.policy, 1) + filaVal('Cobertura', seg.cover) + (seg.phone ? `<a class="row" href="tel:${esc(seg.phone.replace(/[^\d+]/g, ''))}"><span class="tx">Asistencia</span><span class="lnk">${esc(seg.phone)}</span></a>` : '') + filaVal('Vence', fmtFecha(seg.next)) + (seg.cost ? filaVal('Prima', fmtEur(seg.cost)) : ''), 'Para no renovar, avisa a la compañía al menos un mes antes del vencimiento.', `<button class="lnk" data-id="${esc(seg.id)}" onclick="editorApunte('seguro',this.dataset.id)">Editar</button>`);
  // Documentos y ficha
  const docs = S.files.filter(f => f.car === id && !f.ev).sort((a, b) => a.date < b.date ? 1 : -1);
  h += seccion('Documentos', docs.map(filaDoc).join('') + `<button class="row acc" onclick="nuevoDoc('${id}')">${ico('mas', 'var(--ac)')}<span class="tx"><b>Añadir foto o PDF</b></span></button>`, docs.length ? '' : 'Permiso de circulación, ficha técnica, póliza… Se cifran antes de guardarse.');
  const ficha = FICHA.filter(f => c[f[0]]).map(f => filaVal(f[1], valorFicha(c, f), 1)).join('');
  h += seccion('Ficha técnica', (ficha || '<div class="empty">Bastidor, potencia, medidas y presiones, aceite…</div>') + `<button class="row acc" onclick="editorFicha('${id}')">${ico('lapiz', 'var(--ac)')}<span class="tx"><b>${ficha ? 'Editar' : 'Rellenar'} ficha técnica</b></span></button>`, ficha ? 'Toca un dato para copiarlo.' : '');
  if (log.length) h += seccion('Actividad reciente', log.slice(0, 5).map(e => filaApunte(e, false, true)).join(''), '', `<button class="lnk" onclick="verFiltro('${id}','')">Ver todo</button>`);
  return h;
}
const suma2 = D => D.reduce((a, d) => a + d.v, 0);
const trabajos = e => (e.plans || []).map(p => (S.plans.find(x => x.id === p) || {}).name).filter(Boolean).join(', ');
const filaVal = (l, v, copiar) => v ? `<${copiar ? `button data-v="${esc(v)}" onclick="copiar(this.dataset.v)"` : 'div'} class="row"><span class="tx">${l}</span><span class="mu sel">${esc(v)}</span></${copiar ? 'button' : 'div'}>` : '';
async function copiar(t) { try { await navigator.clipboard.writeText(t); toast('Copiado'); } catch (e) { toast(t, 6000); } }
function verFiltro(car, tipo) { F_CAR = car; F_TIPO = tipo; BUSQ = ''; LIM_H = 40; go('historial'); }
const filasCat = (C, tot) => C.map(([n, v]) => `<div class="row cat"><span class="tx"><span class="cl"><span>${esc(n)}</span><span class="num">${fmtEur(v)}</span></span><span class="bar"><i style="width:${Math.max(1, v * 100 / tot)}%;background:var(--ac)"></i></span></span><small class="pc">${Math.round(v * 100 / tot)} %</small></div>`).join('');
function tarjetaCita(a, hoy) {
  const medidor = (t, d, p) => `<div class="med"><span class="cl"><span>${t}</span><b>${d}</b></span><span class="bar"><i style="width:${Math.max(3, (p ?? 0) * 100)}%"></i></span></div>`, lim = x => Math.min(1, Math.max(0, x));
  const d = a.date ? Fechas.dias(hoy, a.date) : null;
  let m = '';
  if (a.date) m += medidor(fmtFecha(a.date) + (a.time ? ', ' + esc(a.time) : ''), d < 0 ? 'venció ' + relativo(d) : relativo(d), a.desde && a.desde < a.date ? lim(Fechas.dias(a.desde, hoy) / Fechas.dias(a.desde, a.date)) : d < 0 ? 1 : lim(1 - d / 365));
  if (a.km != null) m += medidor(`A los ${fmtKm(a.km)}`, a.kmLeft == null ? 'apunta los km' : a.kmLeft < 0 ? 'pasado ' + fmtKm(-a.kmLeft) : 'faltan ' + fmtKm(a.kmLeft), a.kmLeft == null ? 0 : a.desdeKm != null && a.km > a.desdeKm ? lim(1 - a.kmLeft / (a.km - a.desdeKm)) : a.kmLeft < 0 ? 1 : lim(1 - a.kmLeft / 15000));
  const est = a.est && a.kmLeft > 0 && (!a.date || a.est < a.date) ? `<small class="mu">Al ritmo actual llegarás a esos km hacia el ${fmtFecha(a.est)}.</small>` : '';
  return `<div class="gh"><span>Próxima cita</span>${etiqueta(a.st)}</div><div class="grp cita ${a.st}"><div class="cl"><span class="ct">${ico(iconoAviso(a))}<span class="tx"><b class="big">${esc(a.title)}</b>${a.place ? `<small>${esc(a.place)}</small>` : ''}</span></span></div>${m}${est}<div class="bbrow"><button class="bt sm" data-id="${esc(a.id)}" onclick="hacerAviso(this.dataset.id)">${a.kind === 'itv' ? 'Apuntar ITV' : 'Marcar como hecha'}</button>${fechaAviso(a) >= hoy ? `<button class="bt sm g" data-id="${esc(a.id)}" onclick="alCalendario([this.dataset.id])">Calendario</button>` : ''}</div></div>`;
}

/* ───── Avisos ───── */
function vAvisos(av) {
  if (!S.cars.length) return vGaraje(av);
  let h = chipsCoche(); const L = av.filter(a => !F_CAR || a.car === F_CAR);
  if (!L.length) return h + seccion('', '<div class="empty">No hay avisos para este vehículo.</div>');
  [['venc', 'Vencido'], ['pronto', 'Pronto'], ['ok', 'Más adelante'], ['falta', 'Falta información']].forEach(([st, t]) => { const x = L.filter(a => a.st === st); if (x.length) h += seccion(t, x.map(a => filaAviso(a, true)).join('')); });
  const f = L.filter(a => a.st !== 'venc' && fechaAviso(a));
  if (f.length) h += `<button class="bt t w mt" onclick="alCalendario()">Añadir ${f.length === 1 ? 'la fecha' : 'las ' + f.length + ' fechas'} al calendario</button><div class="gf">El calendario te avisará 30 días, 7 días y 1 día antes. Si cambias una fecha aquí, vuelve a añadirla.</div>`;
  return h;
}
const buscarAviso = id => avisos(S, Fechas.hoy()).find(a => a.id === id);
const fechaAviso = a => a.date && a.est ? (a.est < a.date ? a.est : a.date) : a.date || a.est || '';
async function opcionesAviso(id) {
  const a = buscarAviso(id); if (!a) return; const p = planDe(a), c = coche(a.car), ops = [{ label: 'Cancelar', cls: 'g', v: 0 }];
  if (a.kind === 'plan') ops.push({ label: p.once ? 'Editar cita' : 'Editar mantenimiento', cls: 'g', v: 'ed' });
  if (a.st === 'falta' && a.kind !== 'plan') ops.push({ label: 'Poner solo la fecha', cls: 'g', v: 'car' });
  if (fechaAviso(a) && fechaAviso(a) >= Fechas.hoy()) ops.push({ label: 'Añadir al calendario', cls: 't', v: 'cal' });
  ops.push({ label: a.kind === 'itv' ? 'Apuntar ITV' : a.kind === 'seguro' ? 'Apuntar seguro' : 'Marcar como hecho', v: 'ok' });
  const v = await askChoice(a.title, `${esc(c.name)}<br>${esc(textoAviso(a, Fechas.hoy()))}`, ops);
  if (v === 'ed') editorPlan(p.id); else if (v === 'car') editorCoche(a.car); else if (v === 'cal') alCalendario([id]); else if (v === 'ok') hacerAviso(id);
}
function hacerAviso(id) {
  const a = buscarAviso(id); if (!a) return; const p = planDe(a);
  if (!p) return editorApunte(a.kind, null, { car: a.car });
  editorApunte(p.t || 'taller', null, { car: a.car, plans: [p.id], title: p.t === 'gasto' ? '' : p.name, place: p.place, op: /presi/i.test(p.name) ? 'presion' : 'rotacion', cat: CATS_GASTO.includes(p.name) ? p.name : 'Otros' });
}
async function alCalendario(ids) {
  const hoy = Fechas.hoy(), L = avisos(S, hoy).filter(a => ids ? ids.includes(a.id) : a.st !== 'venc' && (!F_CAR || a.car === F_CAR)).filter(fechaAviso);
  const evs = L.map(a => { const c = coche(a.car), f = fechaAviso(a); return { uid: a.id, date: f, time: f === a.date ? a.time : '', title: `${a.title} · ${c.name}`, text: [c.plate, a.place, textoAviso(a, hoy).replace(/ \([^)]*\)/, ''), f === a.est ? 'Fecha estimada según los kilómetros.' : ''].filter(Boolean).join('\n') }; });
  if (!evs.length) return toast('No hay fechas que añadir');
  const v = evs.length > 1 ? 'ics' : await askChoice('Añadir al calendario', esc(evs[0].title) + '<br>' + fmtFecha(evs[0].date), [{ label: 'Cancelar', cls: 'g', v: 0 }, { label: 'Google Calendar', cls: 't', v: 'g' }, { label: 'Calendario del iPhone u otro', v: 'ics' }]);
  if (v === 'g') window.open(urlGoogle(evs[0]), '_blank', 'noopener');
  if (v === 'ics') downloadFile('garaje.ics', ics(evs), 'text/calendar');
}
async function elegir(titulo, op) {   // hoja con una lista de opciones [valor, texto, icono, color, detalle]
  return new Promise(res => {
    const w = hoja(titulo, `<div class="grp">${op.map((o, i) => `<button class="row" data-i="${i}">${o[2] ? ico(o[2], o[3]) : ''}<span class="tx"><b>${esc(o[1])}</b>${o[4] ? `<small>${esc(o[4])}</small>` : ''}</span>${CHEV}</button>`).join('')}</div>`, '', () => {});
    w.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { closeModal(); res(op[+b.dataset.i][0]); });
  });
}
async function menuApunte(car) { const t = await elegir('Nuevo apunte', ACCIONES.map(t => [t, TIPOS[t].v, t])); if (t) editorApunte(t, null, { car }); }
async function menuAviso(car) {
  car = car || F_CAR || (coches()[0] || {}).id; if (!car) return toast('Añade antes un vehículo');
  const cada = p => [p.months ? (p.months === 1 ? 'cada mes' : p.months % 12 ? `cada ${p.months} meses` : p.months === 12 ? 'cada año' : `cada ${p.months / 12} años`) : '', p.km ? `${p.months ? 'o ' : 'cada '}${fmtKm(p.km)}` : ''].filter(Boolean).join(' ');
  const v = await elegir('Nuevo aviso', [['cita', 'Cita en el taller', 'cita', '', 'Una vez, por fecha, por kilómetros o ambos'], ...PLANTILLAS.map((p, i) => [i, p.name, p.t, '', cada(p)]), ['otro', 'Otro mantenimiento periódico', 'mas', '#8E8E93']]);
  editorPlan(null, v === 'cita' ? { car, once: true, name: 'Cita en el taller', t: 'taller' } : v === 'otro' ? { car, name: '', months: 12, km: 0, t: 'taller' } : Object.assign({ car }, PLANTILLAS[v]));
}
const selCoche = (id, v) => coches().length > 1 || (v && !coches().some(c => c.id === v)) ? fila('Vehículo', iSel(id, cochesTodos().filter(c => !c.old || c.id === v).map(c => [c.id, c.name]), v)) : `<input type="hidden" id="${id}" value="${esc(v)}">`;
function editorPlan(id, pre) {
  const o = id ? S.plans.find(p => p.id === id) : null, d = o || pre, hoy = Fechas.hoy();
  const usado = o && !o.once && S.log.some(e => (e.plans || []).includes(o.id));
  const w = hoja(o ? 'Editar aviso' : d.once ? 'Nueva cita' : 'Nuevo mantenimiento', `<div class="grp">${selCoche('pc', d.car)}<div class="row">${iTxt('pn', d.name, 'Nombre', 60)}</div></div>` + (d.once ? `
    <div class="gh">¿Cuándo?</div><div class="grp">${fila('Fecha', iFecha('pd', d.date))}${fila('Hora', `<input type="time" id="ph" value="${esc(d.time || '')}">`)}${fila('O al llegar a', iNum('pk', d.dueKm, 0, 'km'))}</div><div class="gf">Rellena la fecha, los kilómetros o ambos: avisa lo que llegue antes.</div>
    <div class="grp mt"><div class="row">${iTxt('pp', d.place, 'Taller o lugar')}</div></div>` : `
    <div class="gh">Se repite</div><div class="grp">${fila('Cada', iNum('pm', d.months || null, 0, 'meses'))}${fila('O cada', iNum('pk', d.km || null, 0, 'km'))}</div><div class="gf">Intervalos orientativos: comprueba los de tu vehículo en el libro de mantenimiento.</div>
    ${usado ? '<div class="gf">La última vez se toma de tus apuntes.</div>' : `<div class="gh">Última vez que se hizo</div><div class="grp">${fila('Fecha', iFecha('pd', d.lastDate, hoy))}${fila('Con', iNum('pl', d.lastKm, 0, 'km'))}</div>`}`) + `
    ${o ? '<div class="grp mt"><button class="row rojo" id="pdel">Eliminar aviso</button></div>' : ''}<p class="err"></p>`, 'Guardar', w => {
    const name = val(w, 'pn'), car = val(w, 'pc'), date = val(w, 'pd'), k = num(w, 'pk', 'kilómetros'); if (!name) return errorHoja(w, 'Ponle un nombre.');
    let p;
    if (d.once) {
      if (!date && !k) return errorHoja(w, 'Indica una fecha o unos kilómetros.');
      const u = ultimaLectura(S.log, car); p = { once: true, date, time: date ? val(w, 'ph') : '', dueKm: k, place: val(w, 'pp'), since: o ? o.since : hoy, sinceKm: o ? o.sinceKm : u ? u.km : null };
    } else {
      const m = num(w, 'pm', 'meses'); if (!m && !k) return errorHoja(w, 'Indica cada cuántos meses o kilómetros.'); if (m && (m > 600 || m % 1)) return errorHoja(w, 'Revisa los meses.');
      const lk = usado ? o.lastKm : num(w, 'pl', 'kilómetros de la última vez'), ld = usado ? o.lastDate : date;
      if (!usado && !(m && ld) && !(k && (lk != null || ld))) return errorHoja(w, 'Indica cuándo se hizo por última vez. Si no lo sabes, pon una fecha aproximada.');
      p = { months: m || 0, km: k || 0, lastDate: ld, lastKm: lk };
    }
    putItem('plans', limpiar(Object.assign({ id: o ? o.id : uid(), car, name, t: d.t || 'taller' }, p))); render();
  });
  if (o) w.querySelector('#pdel').onclick = async () => { closeModal(); if (await confirmar('¿Eliminar este aviso?', 'Los apuntes ya hechos se conservan.', 'Eliminar', 1)) { borrar('plans', o.id); render(); } };
}

/* ───── Historial ───── */
function vHistorial(av) {
  if (!S.cars.length) return vGaraje(av);
  return `<label class="search">${svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', 16)}<input type="search" placeholder="Buscar" value="${esc(BUSQ)}" oninput="BUSQ=this.value;LIM_H=40;$('#lh').innerHTML=listaHist()"></label>${chipsCoche()}${chips([['', 'Todo'], ...ACCIONES.map(t => [t, TIPOS[t].n])], F_TIPO, 'F_TIPO=this.dataset.v;LIM_H=40;render()')}<div id="lh">${listaHist()}</div>`;
}
const plano = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function listaHist() {
  const q = plano(BUSQ.trim()), L = S.log.filter(e => (!F_CAR || e.car === F_CAR) && (!F_TIPO || e.type === F_TIPO) && (!q || plano([tituloApunte(e), e.place, e.note, e.company, e.brand, e.cat, trabajos(e), (coche(e.car) || {}).name].join(' ')).includes(q))).sort(porFecha).reverse();
  if (!L.length) return `<div class="empty big"><div style="font-size:44px">🗒️</div><b>${S.log.length ? 'Nada por aquí' : 'Sin apuntes todavía'}</b><p>${S.log.length ? 'No hay apuntes con estos filtros.' : 'Pulsa + para apuntar kilómetros, un repostaje o una visita al taller.'}</p></div>`;
  const g = new Map(); L.slice(0, LIM_H).forEach(e => { const k = e.date.slice(0, 7); g.has(k) ? g.get(k).push(e) : g.set(k, [e]); });
  return [...g].map(([k, x]) => { const t = suma(L.filter(e => e.cost > 0 && e.date.startsWith(k))); return seccion(nombreMes(k), x.map(e => filaApunte(e, !F_CAR && S.cars.length > 1, true)).join(''), '', t ? `<span>${fmtEur(t)}</span>` : ''); }).join('') + (L.length > LIM_H ? `<button class="bt g w mt" onclick="LIM_H+=40;$('#lh').innerHTML=listaHist()">Mostrar más</button>` : '');
}
function verApunte(id) {
  const e = S.log.find(x => x.id === id); if (!e) return; const c = coche(e.car) || {}, fs = S.files.filter(f => f.ev === id);
  const F = [['Vehículo', c.name], ['Fecha', fmtFecha(e.date)], ['Kilómetros', e.km != null ? fmtKm(e.km) : ''], ['Importe', e.cost ? fmtEur(e.cost) : ''], ['Resultado', RES_ITV[e.result]], ['Trabajo', OPS_NEU[e.op]], ['Ruedas', EJES[e.axle]], ['Marca y modelo', e.brand], ['Medida', e.size],
    ['Cantidad', e.qty ? `${fmtNum(e.qty, 2)} ${unidad(e)}` : ''], ['Precio', e.qty && e.cost ? `${fmtNum(e.cost / e.qty, 3)} €/${unidad(e)}` : ''], ['Depósito', e.type === 'combustible' ? (e.full ? 'Lleno' : 'Parcial') : ''], ['Categoría', e.cat], ['Compañía', e.company], ['Póliza', e.policy], ['Cobertura', e.cover], ['Asistencia', e.phone], [e.type === 'itv' ? 'Próxima ITV' : 'Vence', fmtFecha(e.next)], ['Lugar', e.place], ['Mantenimiento', trabajos(e)]];
  hoja(TIPOS[e.type].n, `<h2 class="dt">${esc(tituloApunte(e))}</h2><div class="grp">${F.map(([l, v]) => filaVal(l, v)).join('')}</div>${e.note ? `<div class="gh">Notas</div><div class="grp"><div class="row nota">${esc(e.note)}</div></div>` : ''}${fs.length ? `<div class="gh">Documentos</div><div class="grp">${fs.map(filaDoc).join('')}</div>` : ''}`, 'Editar', () => { editorApunte(e.type, e.id); return false; }, 'Cerrar');
}

/* ───── Editor de apuntes ───── */
function editorApunte(tipo, id, pre) {
  const o = id ? S.log.find(e => e.id === id) : null, hoy = Fechas.hoy(), ult = pref.get('coche', ''); pre = pre || {};
  if (!S.cars.length) return editorCoche();
  const c0 = o ? o.car : pre.car || (SUB && SUB.v === 'coche' ? SUB.id : F_CAR) || (coches().some(c => c.id === ult) ? ult : (coches()[0] || S.cars[0]).id);
  const prev = !o && tipo === 'seguro' ? vigenteSeguro(S, coche(c0)) : null;
  const d = o || Object.assign({ date: hoy, car: c0, full: true, op: 'cambio', axle: 'todos', result: 'favorable', cat: CATS_GASTO[0] }, prev ? { company: prev.company, policy: prev.policy, cover: prev.cover, phone: prev.phone, date: prev.next, next: Fechas.meses(12, prev.next) } : {}, pre, { car: c0 });
  if (!o && tipo === 'seguro' && !d.next) d.next = Fechas.meses(12, d.date);
  const mk = new Set(d.plans || []), docs = [], quitar = new Set(); let avisado = '', nextTocado = !!o, unit = d.unit || ((coche(c0) || {}).fuel === 'electrico' ? 'kwh' : 'l');
  const conPlanes = ['taller', 'neumaticos', 'gasto'].includes(tipo);
  const esp = {
    km: '', combustible: `${fila('Cantidad', iNum('aq', d.qty, 2, `<span id="auu"></span>`))}<div class="row" id="aur"><span class="tx">Unidad</span>${iSel('au', [['l', 'Litros'], ['kwh', 'kWh']], unit)}</div><label class="row"><span class="tx">Depósito lleno<small>Para calcular el consumo</small></span><input type="checkbox" class="sw" id="af"${d.full ? ' checked' : ''}></label>`,
    taller: `<div class="row">${iTxt('at', d.title, 'Qué se hizo (p. ej. Cambio de aceite)')}</div>`,
    itv: `${fila('Resultado', iSel('ar', Object.entries(RES_ITV), d.result))}${fila('Próxima ITV', iFecha('ax', d.next))}`,
    neumaticos: `${fila('Trabajo', iSel('ao', Object.entries(OPS_NEU), d.op))}${fila('Ruedas', iSel('ae', Object.entries(EJES), d.axle))}<div class="row">${iTxt('ab', d.brand, 'Marca y modelo')}</div><div class="row">${iTxt('as', d.size || (coche(c0) || {}).neuDel, 'Medida (p. ej. 205/55 R16 91V)')}</div>`,
    seguro: `<div class="row">${iTxt('ac', d.company, 'Compañía')}</div><div class="row">${iTxt('ay', d.policy, 'Número de póliza')}</div>${fila('Cobertura', iSel('av', [['', 'Sin indicar'], ...COBERTURAS.map(x => [x, x])], d.cover))}<div class="row">${iTxt('ah', d.phone, 'Teléfono de asistencia', 30)}</div>${fila('Vence', iFecha('ax', d.next))}`,
    gasto: `${fila('Categoría', iSel('ag', CATS_GASTO.map(x => [x, x]), d.cat))}<div class="row">${iTxt('at', d.title, 'Concepto (opcional)')}</div>`,
  }[tipo];
  const w = hoja(o ? 'Editar' : TIPOS[tipo].v, `<div class="grp">${selCoche('aca', c0)}${fila(tipo === 'seguro' ? 'Inicio' : 'Fecha', iFecha('ad', d.date, tipo === 'seguro' ? '' : hoy))}${tipo === 'seguro' ? '' : fila('Kilómetros', iNum('ak', d.km, 0, 'km'))}${tipo === 'km' ? '' : fila(tipo === 'seguro' ? 'Prima total' : 'Importe', iNum('ai', d.cost, 2, '€'))}</div><div class="gf" id="akm"></div>
    ${esp ? `<div class="grp mt">${esp}</div><div class="gf" id="ainfo"></div>` : ''}<div id="apl"></div>
    <div class="grp mt">${['km', 'seguro'].includes(tipo) ? '' : `<div class="row">${iTxt('ap', d.place, tipo === 'taller' || tipo === 'neumaticos' ? 'Taller' : tipo === 'itv' ? 'Estación' : 'Lugar')}</div>`}${iNota('an', d.note)}</div>
    ${tipo === 'km' ? '' : `<div class="gh">Documentos</div><div class="grp" id="adocs"></div>`}
    ${o ? '<div class="grp mt"><button class="row rojo" id="adel">Eliminar apunte</button></div>' : ''}<p class="err"></p>`, 'Guardar', async w => {
    const car = val(w, 'aca'), date = val(w, 'ad'), km = num(w, 'ak', 'kilómetros'), cost = num(w, 'ai', 'importe'), q = num(w, 'aq', 'cantidad', false);
    if (!Fechas.valida(date)) return errorHoja(w, 'Pon una fecha.'); if (tipo !== 'seguro' && date > hoy) return errorHoja(w, 'La fecha no puede ser futura. Para programar algo, usa Avisos.');
    if (tipo === 'km' && km == null) return errorHoja(w, 'Escribe los kilómetros.'); if (km != null && km > 3e6) return errorHoja(w, 'Revisa los kilómetros.');
    if (tipo === 'combustible' && !q) return errorHoja(w, 'Escribe la cantidad.'); if (tipo === 'gasto' && !cost) return errorHoja(w, 'Escribe el importe.');
    const next = val(w, 'ax'); if (next && next <= date) return errorHoja(w, 'El próximo vencimiento debe ser posterior a la fecha.'); if (tipo === 'seguro' && !next) return errorHoja(w, 'Pon la fecha de vencimiento.');
    // Una lectura que no cuadra se avisa una vez; al guardar de nuevo se acepta (p. ej. cuentakilómetros cambiado)
    const mal = km != null ? kmNoCuadra(S.log, car, date, Math.round(km), id) : '', marca = [car, date, km].join();
    if (mal && avisado !== marca) { avisado = marca; return errorHoja(w, `Los kilómetros no cuadran. ${mal} Si son correctos, pulsa Guardar otra vez.`); }
    const x = { id: o ? o.id : uid(), car, type: tipo, date, km: km == null ? null : Math.round(km), cost: cost || null, note: val(w, 'an'), place: val(w, 'ap'), title: val(w, 'at'), next, plans: conPlanes ? [...mk].filter(p => S.plans.some(y => y.id === p && y.car === car)) : [] };
    if (tipo === 'combustible') Object.assign(x, { qty: q, unit, full: w.querySelector('#af').checked });
    if (tipo === 'itv') x.result = val(w, 'ar'); if (tipo === 'gasto') x.cat = val(w, 'ag');
    if (tipo === 'neumaticos') Object.assign(x, { op: val(w, 'ao'), axle: val(w, 'ae'), brand: val(w, 'ab'), size: val(w, 'as') });
    if (tipo === 'seguro') Object.assign(x, { company: val(w, 'ac'), policy: val(w, 'ay'), cover: val(w, 'av'), phone: val(w, 'ah') });
    const nuevos = []; for (const p of docs) nuevos.push(await ARCH.guardar(p, { car, ev: x.id, cat: TIPOS[tipo].n }));
    ARCH.olvidar([...quitar]); S.files = S.files.filter(f => !quitar.has(f.id)).concat(nuevos); S.files.forEach(f => { if (f.ev === x.id) f.car = car; });
    putItem('log', limpiar(x)); pref.set('coche', car); render(); toast(o ? 'Cambios guardados' : 'Apuntado');
  });
  const $w = s => w.querySelector(s), carSel = () => coche(val(w, 'aca')) || coche(c0);
  const pintaPlanes = () => {
    if (!conPlanes) return; const L = S.plans.filter(p => p.car === carSel().id && (mk.has(p.id) || (!(p.once && (p.done || S.log.some(e => (e.plans || []).includes(p.id)))) && (tipo === 'gasto') === (p.t === 'gasto'))));
    $w('#apl').innerHTML = L.length ? `<div class="gh">${tipo === 'gasto' ? '¿Corresponde a un aviso?' : 'Mantenimiento realizado'}</div><div class="grp">${L.map(p => `<button class="row" data-p="${esc(p.id)}"><span class="tx">${esc(p.name)}</span><span class="chk2">${mk.has(p.id) ? '✓' : ''}</span></button>`).join('')}</div><div class="gf">Al marcarlo se calcula la próxima vez desde esta fecha y estos kilómetros.</div>` : '';
    $w('#apl').querySelectorAll('[data-p]').forEach(b => b.onclick = () => { mk.has(b.dataset.p) ? mk.delete(b.dataset.p) : mk.add(b.dataset.p); pintaPlanes(); });
  };
  const pinta = () => {
    const c = carSel(), u = ultimaLectura(S.log.filter(e => e.id !== id), c.id); if (tipo !== 'seguro') $w('#akm').textContent = u ? `Última lectura: ${fmtKm(u.km)} (${fmtFecha(u.date)}).` : '';
    if (tipo === 'combustible') { $w('#aur').hidden = c.fuel !== 'enchufable'; unit = c.fuel === 'enchufable' ? val(w, 'au') : c.fuel === 'electrico' ? 'kwh' : 'l'; $w('#auu').textContent = unit === 'l' ? 'l' : 'kWh'; const q = numero(val(w, 'aq'), false), k = numero(val(w, 'ai')); $w('#ainfo').textContent = q > 0 && k > 0 ? `${fmtNum(k / q, 3)} € por ${unit === 'l' ? 'litro' : 'kWh'}.` : ''; }
    if (tipo === 'itv') {
      const mala = /desf|neg/.test(val(w, 'ar')), f = val(w, 'ad'), v = vigenteITV({ log: S.log.filter(e => e.id !== id && e.date < f) }, c);
      if (!nextTocado) $w('#ax').value = !Fechas.valida(f) ? '' : mala ? Fechas.meses(2, f) : proximaITV(c.type, c.mat, f, v ? v.next : c.itv0);
      $w('#ainfo').textContent = mala ? 'Plazo de dos meses para reparar y volver a pasarla.' : c.mat ? 'Fecha calculada con la normativa española según la antigüedad. Compruébala con la pegatina.' : 'Pon la fecha de matriculación del vehículo para calcularla automáticamente.';
    }
    if (tipo === 'seguro') $w('#ainfo').textContent = 'Si lo pagas a plazos, pon la prima total del año.';
  };
  const pintaDocs = () => {
    const e = $w('#adocs'); if (!e) return; const ya = o ? S.files.filter(f => f.ev === o.id && !quitar.has(f.id)) : [];
    e.innerHTML = ya.map(f => `<div class="row"><button class="minus" data-q="${esc(f.id)}" aria-label="Quitar">−</button><span class="tx"><b>${esc(f.name)}</b></span></div>`).join('') + docs.map((f, i) => `<div class="row"><button class="minus" data-n="${i}" aria-label="Quitar">−</button><span class="tx"><b>${esc(f.name)}</b><small>Nuevo</small></span></div>`).join('') + `<label class="row acc fl">${ico('mas', 'var(--ac)')}<span class="tx"><b>Añadir foto o PDF</b></span><input type="file" accept="image/*,application/pdf" multiple></label>`;
    e.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { quitar.add(b.dataset.q); pintaDocs(); }); e.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { docs.splice(+b.dataset.n, 1); pintaDocs(); });
    e.querySelector('input').onchange = async ev => { const ok = $w('#sho'); ok.disabled = true; for (const f of [...ev.target.files]) { try { docs.push(await ARCH.preparar(f)); } catch (x) { errorHoja(w, x.message); } } ok.disabled = false; pintaDocs(); };
  };
  w.querySelectorAll('input,select').forEach(i => i.addEventListener('input', () => { if (i.id === 'ax') nextTocado = true; pinta(); if (i.id === 'aca') pintaPlanes(); }));
  if (o) $w('#adel').onclick = async () => { closeModal(); if (await confirmar('¿Eliminar este apunte?', 'También se borran sus documentos. Los avisos se recalculan.', 'Eliminar', 1)) { borrar('log', o.id); render(); } };
  pinta(); pintaPlanes(); pintaDocs();
}

/* ───── Vehículo: datos y ficha técnica ───── */
function editorCoche(id) {
  const o = id ? coche(id) : null, d = o || { type: 'turismo', fuel: 'gasolina', color: PALETA[S.cars.length % PALETA.length] }, st = { color: colorOk(d.color), photo: fotoOk(d.photo) }, hoy = Fechas.hoy();
  const hayItv = o && vigenteITV(S, o), haySeg = o && vigenteSeguro(S, o);
  const w = hoja(o ? 'Editar vehículo' : 'Nuevo vehículo', `<div class="avedit"><span id="cph"></span><div class="bar"><label class="lnk fl"><span id="cfl"></span><input type="file" accept="image/*" id="cf"></label><button class="lnk rojo" id="cq">Quitar</button></div></div>
    <div class="grp"><div class="row">${iTxt('cn', d.name, 'Nombre (p. ej. El Golf)', 30)}</div><div class="row">${iTxt('cm', d.plate, 'Matrícula', 12)}</div></div>
    <div class="grp"><div class="row">${iTxt('cb', d.brand, 'Marca', 30)}</div><div class="row">${iTxt('co', d.model, 'Modelo y versión', 60)}</div>${fila('Tipo', iSel('ct', Object.entries(TIPOS_COCHE).map(([k, v]) => [k, v[0]]), d.type))}${fila('Combustible', iSel('cu', Object.entries(COMBUSTIBLES), d.fuel))}${fila('Matriculación', iFecha('cd', d.mat, hoy))}</div><div class="gf">Con el tipo y la fecha de matriculación se calcula la ITV.</div>
    ${o ? '' : `<div class="grp mt">${fila('Kilómetros actuales', iNum('ck', null, 0, 'km'))}</div>`}
    ${hayItv && haySeg ? '' : `<div class="grp mt">${hayItv ? '' : fila('Próxima ITV', iFecha('ci', d.itv0))}${haySeg ? '' : fila('Vencimiento del seguro', iFecha('cs', d.seg0))}</div><div class="gf">Si no las sabes ahora, puedes ponerlas más tarde.</div>`}
    <div class="gh">Color</div><div class="grp"><div class="row sw">${PALETA.map(c => `<button data-c="${c}" style="background:${c}" aria-label="Color ${c}"></button>`).join('')}</div></div>
    ${o ? `<div class="grp mt"><label class="row"><span class="tx">Archivado<small>Vendido o dado de baja: conserva sus datos sin avisos</small></span><input type="checkbox" class="sw" id="cold"${o.old ? ' checked' : ''}></label></div><div class="grp"><button class="row rojo" id="cdel">Eliminar vehículo</button></div>` : ''}<p class="err"></p>`, 'Guardar', w => {
    const name = val(w, 'cn') || [val(w, 'cb'), val(w, 'co')].filter(Boolean).join(' ').slice(0, 30); if (!name) return errorHoja(w, 'Ponle un nombre.');
    const km = num(w, 'ck', 'kilómetros'); if (km != null && km > 3e6) return errorHoja(w, 'Revisa los kilómetros.');
    const x = Object.assign({}, o, { id: o ? o.id : uid(), name, plate: val(w, 'cm').toUpperCase(), brand: val(w, 'cb'), model: val(w, 'co'), type: val(w, 'ct'), fuel: val(w, 'cu'), mat: val(w, 'cd'), color: st.color, photo: st.photo, old: o && w.querySelector('#cold').checked ? 1 : null });
    if (w.querySelector('#ci')) x.itv0 = val(w, 'ci'); if (w.querySelector('#cs')) x.seg0 = val(w, 'cs');
    if (km != null) S.log.push({ id: uid(), car: x.id, type: 'km', date: hoy, km: Math.round(km), title: 'Kilómetros iniciales' });
    putItem('cars', limpiar(x)); if (o) render(); else verCoche(x.id);
  });
  const upd = () => { w.querySelector('#cph').innerHTML = portada({ color: st.color, photo: st.photo, type: val(w, 'ct') }); w.querySelector('#cfl').textContent = st.photo ? 'Cambiar foto' : 'Añadir foto'; w.querySelector('#cq').hidden = !st.photo; w.querySelectorAll('[data-c]').forEach(b => b.textContent = b.dataset.c === st.color ? '✓' : ''); };
  w.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { st.color = b.dataset.c; upd(); }); w.querySelector('#ct').onchange = upd; w.querySelector('#cq').onclick = () => { st.photo = ''; upd(); };
  w.querySelector('#cf').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const l = await ARCH.lienzo(f, 1600), W = 720, H = 405, k = Math.max(W / l.width, H / l.height), c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(l, (W - l.width * k) / 2, (H - l.height * k) / 2, l.width * k, l.height * k); st.photo = c.toDataURL('image/jpeg', .78); upd(); } catch (x) { errorHoja(w, x.message); } };
  if (o) w.querySelector('#cdel').onclick = async () => { closeModal(); if (await confirmar(`¿Eliminar «${o.name}»?`, 'Se borran también sus apuntes, avisos y documentos, en todos los dispositivos. Si lo has vendido, es mejor archivarlo.', 'Eliminar', 1)) { borrar('cars', o.id); SUB = null; render(); } };
  upd();
}
/* [clave, etiqueta, tipo (t texto, n número, f fecha, s selección), unidad u opciones] */
const FICHA = [['vin', 'Bastidor (VIN)', 't'], ['motor', 'Código de motor', 't'], ['cc', 'Cilindrada', 'n', 'cc'], ['cv', 'Potencia', 'n', 'CV'], ['kw', 'Potencia', 'n', 'kW'], ['etq', 'Etiqueta ambiental', 's', ['0', 'ECO', 'C', 'B', 'Sin etiqueta']], ['neuDel', 'Neumáticos delanteros', 't'], ['neuTra', 'Neumáticos traseros', 't'], ['preDel', 'Presión delantera', 'n', 'bar'], ['preTra', 'Presión trasera', 'n', 'bar'], ['aceite', 'Aceite', 't'], ['aceiteL', 'Capacidad de aceite', 'n', 'l'], ['bateria', 'Batería', 't'], ['deposito', 'Depósito', 'n', 'l'], ['mma', 'Masa máxima', 'n', 'kg'], ['plazas', 'Plazas', 'n', ''], ['compra', 'Fecha de compra', 'f'], ['precio', 'Precio de compra', 'n', '€'], ['fnota', 'Otros datos', 't']];
const valorFicha = (c, [k, , t, u]) => t === 'n' ? (fmtNum(c[k], 2).replace(/,?0+$/, '') + ' ' + u).trim() : t === 'f' ? fmtFecha(c[k]) : String(c[k]);
function editorFicha(id) {
  const c = coche(id); if (!c) return;
  hoja('Ficha técnica', `<div class="grp">${FICHA.map(([k, l, t, u]) => t === 'n' ? fila(l, iNum('f_' + k, c[k], 2, u)) : t === 'f' ? fila(l, iFecha('f_' + k, c[k])) : t === 's' ? fila(l, iSel('f_' + k, [['', 'Sin indicar'], ...u.map(x => [x, x])], c[k])) : fila(l, `<input id="f_${k}" class="plain der" autocomplete="off" maxlength="80" placeholder="—" value="${esc(c[k] || '')}">`)).join('')}</div><div class="gf">El precio de compra es informativo: no se suma a los gastos.</div><p class="err"></p>`, 'Guardar', w => {
    const x = Object.assign({}, coche(id)); FICHA.forEach(([k, l, t]) => x[k] = t === 'n' ? num(w, 'f_' + k, l, ['precio', 'mma', 'cc'].includes(k)) : val(w, 'f_' + k)); putItem('cars', limpiar(x)); render();
  });
}

/* ───── Documentos ───── */
const CATS_DOC = ['Ficha técnica', 'Permiso de circulación', 'Póliza', 'Recibo del seguro', 'Informe de ITV', 'Factura', 'Garantía', 'Manual', 'Otro'];
function nuevoDoc(car) {
  let p = null;
  const w = hoja('Nuevo documento', `<div class="grp"><label class="row acc fl">${ico('mas', 'var(--ac)')}<span class="tx"><b id="dl">Elegir foto o PDF</b></span><input type="file" id="df" accept="image/*,application/pdf"></label>${fila('Tipo', iSel('dc', CATS_DOC.map(x => [x, x]), CATS_DOC[0]))}<div class="row">${iTxt('dn', '', 'Nombre (opcional)')}</div></div><div class="gf">Las fotos se reducen y los PDF pueden ocupar hasta 8 MB. Se cifran en este dispositivo antes de subirse.</div><p class="err"></p>`, 'Guardar', async w => {
    if (!p) return errorHoja(w, 'Elige un archivo.'); if (!coche(car)) return;
    const cat = val(w, 'dc'), f = await ARCH.guardar(p, { car, cat }); f.name = val(w, 'dn') || cat; S.files.push(f); save(); render();
  });
  w.querySelector('#df').onchange = async e => { const f = e.target.files[0]; if (!f) return; const b = w.querySelector('#sho'); b.disabled = true; w.querySelector('.err').textContent = ''; try { p = await ARCH.preparar(f); w.querySelector('#dl').textContent = p.name; } catch (x) { p = null; w.querySelector('#dl').textContent = 'Elegir foto o PDF'; errorHoja(w, x.message); } b.disabled = false; };
}
async function verDoc(id) {
  const f = S.files.find(x => x.id === id); if (!f) return;
  const w = hoja(f.cat || 'Documento', `<h2 class="dt">${esc(f.name)}</h2><div class="visor"><span class="mu">Abriendo…</span></div><div class="grp mt"><button class="row" id="vs" disabled><span class="tx lnk">Compartir o guardar</span></button><button class="row rojo" id="vd">Eliminar documento</button></div><p class="err"></p>`, '', () => {}, 'Cerrar');
  w.querySelector('#vd').onclick = async () => { closeModal(); if (await confirmar('¿Eliminar este documento?', esc(f.name), 'Eliminar', 1)) { borrar('files', id); render(); } };
  try {
    const b = await ARCH.abrir(f), url = URL.createObjectURL(b), v = w.querySelector('.visor'); if (!w.isConnected) return URL.revokeObjectURL(url);
    v.innerHTML = b.type === 'image/jpeg' ? `<img src="${url}" alt="${esc(f.name)}">` : `<a class="bt" href="${url}" target="_blank" rel="noopener">Abrir PDF</a>`;
    const ext = b.type === 'image/jpeg' ? '.jpg' : '.pdf', s = w.querySelector('#vs'); s.disabled = false; s.onclick = () => downloadFile(f.name.replace(/\.(jpg|pdf)$/i, '').replace(/[\\/:*?"<>|]/g, '-') + ext, b, b.type);
    setTimeout(() => URL.revokeObjectURL(url), 6e5);
  } catch (e) { w.querySelector('.visor').innerHTML = ''; errorHoja(w, 'No se pudo abrir. ' + (e.message || '')); }
}

/* ───── Gastos ───── */
function vGastos(av) {
  if (!S.cars.length) return vGaraje(av);
  const L = gastosDe(S.log, ANIO, F_CAR), tot = suma(L), ant = suma(gastosDe(S.log, String(ANIO - 1), F_CAR)), hoyA = Fechas.hoy().slice(0, 4), min = S.log.reduce((a, e) => e.date.slice(0, 4) < a ? e.date.slice(0, 4) : a, hoyA), max = S.log.reduce((a, e) => e.date.slice(0, 4) > a ? e.date.slice(0, 4) : a, hoyA);
  let h = chipsCoche() + `<div class="month mt"><button onclick="ANIO=String(ANIO-1);render()" ${ANIO <= min ? 'disabled' : ''} aria-label="Año anterior">${svg('<path d="m15 5-7 7 7 7"/>', 22)}</button><b>${ANIO}</b><button onclick="ANIO=String(+ANIO+1);render()" ${ANIO >= max ? 'disabled' : ''} aria-label="Año siguiente">${svg('<path d="m9 5 7 7-7 7"/>', 22)}</button></div>`;
  if (!tot) return h + seccion('', `<div class="empty">No hay gastos apuntados en ${ANIO}.</div>`);
  h += seccion('', `<div class="tot"><b>${fmtEur(tot)}</b><small>${ant ? `En ${ANIO - 1} fueron ${fmtEur(ant)}` : `${L.length} ${L.length === 1 ? 'gasto' : 'gastos'}`}</small></div>` + barras(porMes(L).map((v, i) => ({ l: MESES[i][0].toUpperCase(), t: `${MESES[i]} de ${ANIO}`, v }))));
  h += seccion('En qué se va', filasCat(porCategoria(L), tot));
  const cs = cochesTodos().filter(c => !F_CAR || c.id === F_CAR).map(c => [c, suma(L.filter(e => e.car === c.id)), costeKm(S.log, c.id)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  h += seccion('Por vehículo', cs.map(([c, v, k]) => `<button class="row" data-id="${esc(c.id)}" onclick="verCoche(this.dataset.id)">${avatar(c, 34)}<span class="tx"><b>${esc(c.name)}</b><small>${k ? fmtNum(k, 2) + ' € por km desde el primer apunte' : 'Sin km suficientes para el coste por km'}</small></span><span class="num">${fmtEur(v)}</span></button>`).join(''));
  return h + seccion('Mayores gastos', [...L].sort((a, b) => b.cost - a.cost).slice(0, 5).map(e => filaApunte(e, !F_CAR && S.cars.length > 1, true)).join(''));
}

/* ───── Ajustes ───── */
const SINC_TXT = () => ({ local: 'Solo aquí', ok: 'Sincronizado', busy: 'Sincronizando…', off: 'Sin conexión', err: 'Error, se reintentará', auth: 'Hay que iniciar sesión', rekey: 'Contraseña cambiada' })[DEV.d && DEV.d.mode === 'sync' ? SYNC.status : 'local'] || '';
function vAjustes() {
  const t = tema.get(), tam = S.files.reduce((a, f) => a + (f.size || 0), 0);
  let h = seccion('Vehículos', cochesTodos().map(c => `<button class="row" data-id="${esc(c.id)}" onclick="editorCoche(this.dataset.id)">${avatar(c, 40)}<span class="tx"><b>${esc(c.name)}</b><small>${esc([c.plate, c.old ? 'Archivado' : ''].filter(Boolean).join(' · ')) || 'Sin matrícula'}</small></span>${CHEV}</button>`).join('') + `<button class="row acc" onclick="editorCoche()">${ico('mas', 'var(--ac)')}<span class="tx"><b>Añadir vehículo</b></span></button>`);
  h += seccion('Este dispositivo', `<div class="row">${ico('tema', '#5856D6')}<span class="tx">Apariencia</span><select onchange="tema.set(this.value)">${[['auto', 'Automática'], ['light', 'Clara'], ['dark', 'Oscura']].map(([v, l]) => `<option value="${v}"${t === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div>`);
  h += seccion('Datos', `<button class="row" onclick="downloadFile('garaje.csv',csv(S),'text/csv')">${ico('descarga', '#34C759')}<span class="tx">Exportar a Excel (CSV)</span>${CHEV}</button><button class="row" onclick="copiaSalida()">${ico('descarga', '#007AFF')}<span class="tx">Guardar copia de seguridad</span>${CHEV}</button><label class="row fl">${ico('subir', '#FF9500')}<span class="tx">Recuperar una copia</span>${CHEV}<input type="file" accept=".json,application/json" onchange="copiaEntrada(this)"></label>`, `La copia va cifrada e incluye todo menos los documentos adjuntos.${tam ? ` Los documentos ocupan ${fmtNum(Math.max(.1, tam / 1e6), 1)} MB.` : ''}`);
  h += seccion('Otras apps del hogar', `<a class="row" href="../gastos/">${ico('gasto', '#34C759')}<span class="tx">Gastos</span>${CHEV}</a><a class="row" href="../tareas/">${ico('casa', '#30B0C7')}<span class="tx">Tareas de casa</span>${CHEV}</a>`, 'Misma cuenta, mismo hogar y misma contraseña del hogar.');
  h += seccion('', `<button class="row" onclick="abrir('seguridad')">${ico('candado', '#FF3B30')}<span class="tx">Seguridad y sincronización</span><span class="mu">${esc(SINC_TXT())}</span>${CHEV}</button>`);
  h += seccion('', `<button class="row" onclick="mostrarNovedades()">${ico('estrella', '#FF2D55')}<span class="tx">Novedades</span>${CHEV}</button><div class="row">${ico('info', '#8E8E93')}<span class="tx">Versión</span><span class="mu">${VERSION_APP}</span></div>`);
  return h + '<div class="pie">Garaje · datos cifrados de extremo a extremo</div>';
}
async function copiaSalida() {
  const pw = await askText('Contraseña de la copia', { pw: 1, newpw: 1, confirm: 1, min: 8, ok: 'Guardar', text: 'La necesitarás para recuperarla.' }); if (!pw) return;
  toast('Preparando la copia…'); await downloadFile(`garaje-${Fechas.hoy()}.json`, JSON.stringify(await CR.sealBackup(pw, { app: 'garaje', S })));
}
async function copiaEntrada(inp) {
  const f = inp.files[0]; inp.value = ''; if (!f) return; let o; try { o = JSON.parse(await f.text()); } catch (e) { return toast('Ese archivo no es una copia de Garaje'); }
  if (!o || !o.salt || !o.data) return toast('Ese archivo no es una copia de Garaje');
  const pw = await askText('Contraseña de la copia', { pw: 1, ok: 'Abrir' }); if (!pw) return;
  let n; try { n = leerCopia(await CR.openBackup(pw, o)); } catch (e) { return toast('Contraseña incorrecta o copia dañada'); }
  if (!n) return toast('Ese archivo no es una copia de Garaje');
  if (!(await confirmar('¿Recuperar esta copia?', `Contiene ${n.cars.length} vehículos y ${n.log.length} apuntes. Se añade lo que falte y se conserva la versión más reciente de cada cosa. También vuelve lo que hubieras borrado después de hacerla.`, 'Recuperar'))) return;
  LISTAS.forEach(k => S[k] = mergeList(S[k], n[k], {})); save(); render(); toast('Copia recuperada');
}

/* ───── Novedades: se enseñan una vez en cada dispositivo después de actualizar ───── */
const NOVEDADES = { v: VERSION_APP, items: [
  ['🚗', 'Un panel para cada vehículo', 'Próxima cita por fecha o kilómetros, visitas al mecánico, evolución de kilómetros, gastos, consumo, neumáticos y seguro.'],
  ['🔔', 'Avisos que se calculan solos', 'ITV, seguro y mantenimientos. Puedes pasar las fechas al calendario para que te avise.'],
  ['📎', 'Documentos cifrados', 'Guarda la ficha técnica, la póliza o las facturas en foto o PDF.'],
  ['🏠', 'Compartido con tu hogar', 'La misma cuenta y la misma contraseña del hogar que en Gastos y Tareas.'],
] };
function mostrarNovedades() {
  const w = modal(`<div class="news"><div class="nh"><div class="nico">🚗</div><h2>Garaje</h2><p class="mu">Versión ${NOVEDADES.v}</p></div>${NOVEDADES.items.map(([e, t, d]) => `<div class="ni"><span class="ne">${e}</span><span><b>${esc(t)}</b><small>${esc(d)}</small></span></div>`).join('')}<button class="bt big w" id="nok">Continuar</button></div>`);
  w.querySelector('.md').classList.add('wide', 'newsmd'); w.querySelector('#nok').onclick = closeModal;
}
function novedadesSiToca() { if (pref.get('novedades', '') === NOVEDADES.v) return; pref.set('novedades', NOVEDADES.v); setTimeout(() => { if (!$('#app').hidden && !$('#mdw')) mostrarNovedades(); }, 450); }
