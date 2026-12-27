/* Interfaz de Garaje: pestañas Garaje, Revisiones, Historial, Gastos y Ajustes, y el panel de cada vehículo. */
const M = () => document.getElementById('m');
const pref0 = k => { try { return localStorage.getItem('garaje.' + k); } catch (e) { return null; } };
let TAB = pref0('inicio') || 'garaje', SUB = null, ANIO = String(new Date().getFullYear()), F_CAR = '', F_TIPO = '', BUSQ = '', LIM_H = 40, RANGO = '';
const VERSION_APP = '1.0';

/* Conexión con las piezas compartidas (sync.js y setup.js) */
const APP = {
  name: 'Garaje', desc: 'Los datos de vuestros vehículos', stateKey: 'garaje-state',
  ownDoc: id => id.startsWith('g-'),
  start() {
    if (!SUB && TAB === 'garaje') SUB = ultimoCoche();
    render(); notasSiToca(); ARCH.sincronizar();
    // Pide al navegador que no borre los datos guardados aunque falte espacio
    try { navigator.storage.persist().catch(() => {}); } catch (e) {}
  },
  clear() { closeModal(); const m = M(); if (m) m.innerHTML = ''; },
  goSettings() { TAB = 'ajustes'; SUB = { v: 'seguridad' }; render(); window.scrollTo(0, 0); },
  refreshSettings() { if (TAB === 'ajustes') render(); },
  afterRelogin() { TAB = 'ajustes'; SUB = { v: 'seguridad' }; },
  afterSync() { ARCH.sincronizar(); },
};

/* ───── Apariencia (preferencias de este dispositivo) ───── */
const TEMAS = [['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro'], ['sepia', 'Sepia'], ['midnight', 'Noche']];
/* Color principal: [modo claro, modo oscuro, nombre, texto encima en modo oscuro] */
const ACENTOS = { azul: ['#007AFF', '#0A84FF', 'Azul', '#fff'], indigo: ['#5856D6', '#7D7AFF', 'Índigo', '#fff'], verde: ['#248A3D', '#30D158', 'Verde', '#000'], menta: ['#0C8F87', '#40C8C0', 'Menta', '#000'], naranja: ['#C93400', '#FF9F0A', 'Naranja', '#000'], frambuesa: ['#D30F45', '#FF375F', 'Frambuesa', '#fff'], grafito: ['#48484A', '#AEAEB2', 'Grafito', '#000'] };
function aplicarTema() {
  const v = pref0('tema') || 'auto', a = ACENTOS[pref0('color')] || ACENTOS.azul, r = document.documentElement, st = r.style;
  if (v !== 'auto' && TEMAS.some(t => t[0] === v)) r.dataset.theme = v; else delete r.dataset.theme;
  st.setProperty('--acl', a[0]); st.setProperty('--acd', a[1]); st.setProperty('--oad', a[3]);
  const bg = getComputedStyle(r).getPropertyValue('--bg').trim();
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => { if (!m.dataset.orig) m.dataset.orig = m.content; m.content = v === 'auto' ? m.dataset.orig : bg || m.dataset.orig; });
}
const ajustar = (k, v) => { pref.set(k, v); aplicarTema(); render(); };
aplicarTema();

/* ───── Piezas comunes de la interfaz ───── */
const svg = (d, w) => `<svg viewBox="0 0 24 24" width="${w || 24}" height="${w || 24}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  garaje: '<path d="M3 20V9.5L12 4l9 5.5V20"/><path d="M7 20v-4.2l1.3-3a1.3 1.3 0 0 1 1.2-.8h5a1.3 1.3 0 0 1 1.2.8l1.3 3V20M7 16h10M7 19h10"/>',
  revisiones: '<rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9 4.5V3h6v1.5M8 10l1.2 1.2L11.3 9M8 15.5l1.2 1.2 2.1-2.2M13.5 10.5H16M13.5 16H16"/>',
  historial: '<path d="M9.5 6h10M9.5 12h10M9.5 18h10"/><circle cx="5" cy="6" r="1.2"/><circle cx="5" cy="12" r="1.2"/><circle cx="5" cy="18" r="1.2"/>',
  gastos: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
};
const ICO = {
  km: '<path d="M4.5 18a9 9 0 1 1 15 0"/><path d="m12 14 4-5"/><circle cx="12" cy="14" r="1.2"/>',
  combustible: '<path d="M5 20V6a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v14M3.5 20h12M5 10h9"/><path d="M14 13h1.5a1.5 1.5 0 0 1 1.5 1.5v2a1.5 1.5 0 0 0 3 0V9l-3-3"/>',
  revision: '<path d="m4 7 1.5 1.5L8 6M4 13l1.5 1.5L8 12M4 19l1.5 1.5L8 18M11.5 7H20M11.5 13H20M11.5 19H20"/>',
  camara: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.5-2.5h5L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-9Z"/><circle cx="12" cy="12.8" r="3.3"/>',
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
  coches: '<rect x="4" y="4.5" width="16" height="6" rx="1.8"/><rect x="4" y="13.5" width="16" height="6" rx="1.8"/>',
  ajustar: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', subirF: '<path d="m6 14 6-6 6 6"/>', bajarF: '<path d="m6 10 6 6 6-6"/>',
  mas: '<path d="M12 5v14M5 12h14"/>', lapiz: '<path d="m5 19 .8-3.6L16 5.2a1.8 1.8 0 0 1 2.8 2.8L8.6 18.2 5 19Z"/>',
};
const COLOR_T = { km: '#8E8E93', combustible: '#FF9500', revision: '#30B0C7', taller: '#007AFF', itv: '#34C759', neumaticos: '#48484A', seguro: '#5856D6', gasto: '#FF2D55', cita: '#007AFF', doc: '#8E8E93' };
const ico = (k, c) => `<span class="ico" style="background:${c || COLOR_T[k]}">${svg(ICO[k], 18)}</span>`;
const CHEV = '<span class="chev">' + svg('<path d="m9 5 7 7-7 7"/>', 14) + '</span>';
const TITULOS = { garaje: 'Garaje', revisiones: 'Revisiones', historial: 'Historial', gastos: 'Gastos', ajustes: 'Ajustes' };
const PALETA = ['#007AFF', '#34C759', '#FF9500', '#FF3B30', '#AF52DE', '#5856D6', '#30B0C7', '#8E8E93'];
const colorOk = c => /^#[0-9A-Fa-f]{6}$/.test(c || '') ? c : PALETA[0];
const fotoOk = p => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p || '') ? p : '';
const emojiDe = c => (TIPOS_COCHE[c.type] || TIPOS_COCHE.turismo)[1];
const avatar = (c, t) => `<span class="av car" style="width:${t}px;height:${t}px;background:${colorOk(c.color)}33">${fotoOk(c.photo) ? `<img src="${fotoOk(c.photo)}" alt="">` : `<span style="font-size:${Math.round(t * .55)}px">${emojiDe(c)}</span>`}</span>`;
const seccion = (titulo, cuerpo, pie, extra) => `${titulo ? `<div class="gh"><span>${titulo}</span>${extra || ''}</div>` : ''}<div class="grp">${cuerpo}</div>${pie ? `<div class="gf">${pie}</div>` : ''}`;
const ESTADOS = { venc: ['Vencido', 'bonus', '!'], pronto: ['Pronto', 'toca', '•'], ok: ['Al día', 'aldia', '✓'], falta: ['Sin datos', 'nd', '?'] };
const etiqueta = st => `<span class="tag ${ESTADOS[st][1]}">${ESTADOS[st][0]}</span>`;
const iconoAviso = a => a.kind !== 'plan' ? a.kind : ((planDe(a) || {}).once ? 'cita' : tipoPlan(planDe(a) || {}));
const planDe = a => S.plans.find(p => p.id === a.plan);
const confirmar = (titulo, texto, boton, destructivo) => askChoice(titulo, texto, [{ label: 'Cancelar', cls: 'g', v: 0 }, { label: boton, cls: destructivo ? 'd' : '', v: 1 }]);
const chips = (op, act, fn) => `<div class="chips hab">${op.map(([v, t]) => `<button class="${act === v ? 'on' : ''}" data-v="${esc(v)}" onclick="${fn}">${esc(t)}</button>`).join('')}</div>`;
/* Filtro por vehículo: siempre visible y con su foto, para distinguirlo de los demás filtros */
const chipsCoche = () => `<div class="fcar">${cochesTodos().length > 1 ? `<button class="${F_CAR ? '' : 'on'}" data-v="" onclick="F_CAR=this.dataset.v;render()"><span class="av car todos">${svg(ICON.garaje, 20)}</span>Todos</button>` : ''}${cochesTodos().map(c => `<button class="${F_CAR === c.id || cochesTodos().length === 1 ? 'on' : ''}" data-v="${esc(c.id)}" onclick="F_CAR=this.dataset.v;render()">${avatar(c, 34)}${esc(c.name)}</button>`).join('')}</div>`;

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
document.querySelector('.tabbar').innerHTML = Object.keys(TITULOS).map(t => `<button data-t="${t}" onclick="go('${t}')"><span class="ti">${svg(ICON[t])}${t === 'revisiones' ? '<span id="badge" class="badge" hidden></span>' : ''}</span>${TITULOS[t]}</button>`).join('');
function animar(c) { const m = M(); if (!m) return; m.classList.remove('a-tab', 'a-push', 'a-pop'); void m.offsetWidth; m.classList.add(c); }
function go(t) {
  if (t === TAB) { if (SUB && SUB.v !== 'coche') return volver(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  TAB = t; SUB = t === 'garaje' ? ultimoCoche() : null; try { history.replaceState(null, '', '#' + t); } catch (e) {}
  render(); window.scrollTo(0, 0); animar('a-tab');
}
/* Garaje recuerda el último vehículo abierto; «» significa que se dejó en la lista */
function ultimoCoche() { const v = pref0('visto'), L = coches(), id = v == null && L.length === 1 ? L[0].id : v; return id && coche(id) ? { v: 'coche', id } : null; }
function abrir(v, id) { SUB = { v, id }; if (v === 'coche') pref.set('visto', id); render(); window.scrollTo(0, 0); animar('a-push'); }
function verCoche(id) { TAB = 'garaje'; abrir('coche', id); }
function volver() { if (SUB && SUB.v === 'coche') pref.set('visto', ''); SUB = null; render(); window.scrollTo(0, 0); animar('a-pop'); }
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TITULOS[h] && h !== TAB && !$('#app').hidden) { TAB = h; SUB = h === 'garaje' ? ultimoCoche() : null; render(); window.scrollTo(0, 0); } });
function alDesplazar() { const n = $('#nav'); if (n) n.classList.toggle('sc', window.scrollY > 36); }
window.addEventListener('scroll', alDesplazar, { passive: true });
function render() {
  if (!M()) return;
  if (SUB && SUB.v === 'coche' && !coche(SUB.id)) SUB = null;
  if (F_CAR && !coche(F_CAR)) F_CAR = '';
  document.querySelectorAll('.tabbar [data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === TAB));
  const av = avisos(S, Fechas.hoy()), n = av.filter(a => a.st === 'venc').length, bd = $('#badge');
  if (bd) { bd.textContent = n; bd.hidden = !n; }
  try { (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); } catch (e) {}   // número en el icono, donde se permita
  const c = SUB && SUB.v === 'coche' ? coche(SUB.id) : null, titulo = c ? c.name : SUB ? 'Seguridad' : TITULOS[TAB];
  const punto = `<span class="sdot" onclick="toast(($('#syncst')||{}).textContent||'')">${syncBadge()}</span>`;
  $('#navL').innerHTML = c ? `<button class="back lista" onclick="volver()" aria-label="Ver todos los vehículos">${svg(ICO.coches, 20)}Vehículos</button>${punto}` : SUB ? `<button class="back" onclick="volver()">${svg('<path d="m15 5-7 7 7 7"/>', 22)}${TITULOS[TAB]}</button>` : punto;
  $('#navT').textContent = titulo;
  const circ = (fn, lbl, i) => `<button class="circ" onclick="${fn}" aria-label="${lbl}">${svg(ICO[i], 18)}</button>`;
  $('#navR').innerHTML = c ? circ(`editorCoche('${c.id}')`, 'Editar vehículo', 'lapiz') + circ(`menuApunte('${c.id}')`, 'Nuevo apunte', 'mas')
    : SUB ? '' : TAB === 'ajustes' ? circ('editorCoche()', 'Añadir vehículo', 'mas') : S.cars.length ? circ(TAB === 'revisiones' ? 'menuAviso()' : 'menuApunte()', TAB === 'revisiones' ? 'Nuevo aviso' : 'Nuevo apunte', 'mas') : '';
  M().innerHTML = (c ? '' : `<h1 class="lt">${esc(titulo)}</h1>`) + (c ? vCoche(c, av.filter(a => a.car === c.id)) : SUB ? vSeguridad() : ({ garaje: vGaraje, revisiones: vRevisiones, historial: vHistorial, gastos: vGastos, ajustes: vAjustes })[TAB](av));
  alDesplazar(); if (SUB && SUB.v === 'seguridad') secLoad();
}
const vSeguridad = () => secCard() + `<div style="margin:14px 4px">${syncBadge()}</div>`;

/* ───── Filas compartidas ───── */
function filaAviso(a, conCoche) {
  const c = coche(a.car);
  return `<button class="row" data-id="${esc(a.id)}" onclick="opcionesAviso(this.dataset.id)">${ico(iconoAviso(a))}<span class="tx"><b>${esc(a.title)}</b><small>${conCoche ? esc(c.name) + ' · ' : ''}${esc(textoAviso(a, Fechas.hoy()))}</small></span>${etiqueta(a.st)}</button>`;
}
function detalleApunte(e, conCoche) {
  const t = []; if (conCoche) t.push((coche(e.car) || {}).name); if (e.km != null) t.push(fmtKm(e.km)); if (e.place) t.push(e.place);
  if (S.files.some(f => f.ev === e.id)) t.push('📎'); if (e.type === 'revision') t.push(trabajos(e)); return t.filter(Boolean).join(' · ');
}
const filaApunte = (e, conCoche, conFecha) => `<button class="row" data-id="${esc(e.id)}" onclick="verApunte(this.dataset.id)">${ico(e.type)}<span class="tx"><b>${esc(tituloApunte(e))}</b><small>${conFecha ? fmtFecha(e.date) + (detalleApunte(e, conCoche) ? ' · ' : '') : ''}${esc(detalleApunte(e, conCoche))}</small></span>${e.cost ? `<span class="num">${fmtEur(e.cost)}</span>` : ''}</button>`;
const filaDoc = f => `<button class="row" data-id="${esc(f.id)}" onclick="verDoc(this.dataset.id)">${ico('doc', f.mime === 'application/pdf' ? '#FF3B30' : '#30B0C7')}<span class="tx"><b>${esc(f.name)}</b><small>${esc(f.cat || 'Documento')} · ${fmtFecha(f.date)}</small></span>${CHEV}</button>`;

/* ───── Garaje (inicio) ───── */
function vGaraje(av) {
  const L = coches();
  if (!S.cars.length) return `<div class="empty big"><div style="font-size:54px">🚗</div><b>Tu garaje está vacío</b><p>Añade tu primer vehículo para llevar su ITV, seguro, taller, neumáticos, kilómetros y gastos.</p><button class="bt" onclick="editorCoche()">Añadir vehículo</button></div>`;
  let h = L.length ? `<div class="grp">${filaResumen(av)}</div>` : '';
  h += `<div class="cars">${L.map(c => {
    const u = ultimaLectura(S.log, c.id), m = av.filter(a => a.car === c.id), st = estadoGrupo(m);
    return `<button class="ccard" data-id="${esc(c.id)}" onclick="verCoche(this.dataset.id)">${portada(c)}<span class="cinfo"><span class="cl"><b>${esc(c.name)}</b>${placa(c)}</span><span class="cl"><small>${u ? fmtKm(u.km) : 'Sin kilómetros'}</small>${m.length ? etiqueta(st) : ''}</span></span></button>`;
  }).join('')}</div>`;
  if (!L.length) h += '<div class="gf">Todos los vehículos están archivados. Los tienes en Ajustes.</div>';
  return h + `<button class="bt g w mt" onclick="editorCoche()">Añadir vehículo</button>`;
}
const SILUETA = '<svg class="sil" viewBox="0 0 240 90" aria-hidden="true"><path d="M14 66c-5 0-8-3-8-8 0-11 4-17 15-20l30-7c17-14 31-22 57-22 30 0 47 8 66 23l36 7c14 3 22 9 22 20 0 5-3 7-8 7h-13a21 21 0 0 0-42 0H78a21 21 0 0 0-42 0Z"/><path class="v" d="M66 32c12-9 24-14 41-14v15H66Zm49-14c20 0 34 5 45 16h-45Z"/><circle cx="57" cy="67" r="15"/><circle cx="190" cy="67" r="15"/></svg>';
const portada = c => `<span class="cover${fotoOk(c.photo) ? '' : ' nofoto'}" style="--c:${colorOk(c.color)}">${fotoOk(c.photo) ? `<img src="${fotoOk(c.photo)}" alt="">` : c.type === 'turismo' || c.type === 'otro' || !c.type ? SILUETA : `<i>${emojiDe(c)}</i>`}</span>`;
const placa = c => c.plate ? `<span class="plate"><i>E</i><span>${esc(c.plate)}</span></span>` : '';
/* Todos los vencimientos agrupados en una sola fila */
const estadoGrupo = m => ['venc', 'pronto', 'ok'].find(st => m.some(a => a.st === st)) || 'falta';
function filaResumen(av, car) {
  const n = st => av.filter(a => a.st === st).length, v = n('venc'), p = n('pronto'), st = estadoGrupo(av);
  const t = [v ? (v === 1 ? '1 vencido' : v + ' vencidos') : '', p ? (p === 1 ? '1 pronto' : p + ' pronto') : ''].filter(Boolean).join(' · ') || (st === 'ok' ? 'Todo al día' : 'ITV, seguro, mantenimientos y citas');
  return `<button class="row" data-id="${esc(car || '')}" onclick="F_CAR=this.dataset.id;go('revisiones')">${ico('revision', { venc: 'var(--ng)', pronto: 'var(--or)', ok: 'var(--ps)', falta: '#8E8E93' }[st])}<span class="tx"><b>Revisiones y vencimientos</b><small>${t}</small></span>${CHEV}</button>`;
}

/* ───── Gráficos (HTML y SVG propios, un solo color; al tocar se lee el valor) ───── */
function barras(D, sel) {   // D: [{l, t, v}] · l etiqueta corta, t texto completo
  const max = Math.max(...D.map(d => d.v), 1), i = sel != null && sel >= 0 ? sel : -1;
  return `<div class="chart"><div class="cap">${i >= 0 ? `<b>${fmtEur(D[i].v)}</b> ${esc(D[i].t)}` : '<span class="mu">Toca un mes para ver su importe</span>'}</div><div class="bars">${D.map((d, k) => `<button class="${k === i ? 'on' : ''}" data-k="${k}" data-cap="${esc(`<b>${fmtEur(d.v)}</b> ${esc(d.t)}`)}" onclick="tocarBarra(this)" onpointerenter="if(event.pointerType==='mouse')tocarBarra(this)" aria-label="${esc(d.t)}: ${fmtEur(d.v)}"><span><i style="height:${d.v ? Math.max(3, d.v * 100 / max) : 0}%"></i></span><small>${esc(d.l)}</small></button>`).join('')}</div></div>`;
}
function tocarBarra(b) { const c = b.closest('.chart'); c.querySelectorAll('.bars button').forEach(x => x.classList.toggle('on', x === b)); c.querySelector('.cap').innerHTML = b.dataset.cap; }
/* Kilómetros en el tiempo: cada apunte con km es un punto. Eje vertical en km y horizontal en fechas. */
function graficaKm(P) {
  const Y = escala(Math.min(...P.map(p => p.v)), Math.max(...P.map(p => p.v))), y0 = Y[0], y1 = Y[Y.length - 1], u = P[P.length - 1];
  let t0 = P[0].t, t1 = u.t; if (t1 - t0 < .01) { t0 -= 15; t1 += 15; }
  const X = p => (p.t - t0) * 100 / (t1 - t0), H = v => 100 - (v - y0) * 100 / (y1 - y0), pts = P.map(p => `${X(p).toFixed(2)},${H(p.v).toFixed(2)}`).join(' ');
  const cap = p => `<b>${fmtKm(p.v)}</b> ${fmtFecha(p.date)} · ${esc(TIPOS[p.type].v)}`, corto = t1 - t0 > 330, dia = t => new Date(Math.floor(t) * 864e5).toISOString().slice(0, 10), eti = s => corto ? `${MESES[+s.slice(5, 7) - 1].slice(0, 3)} ${s.slice(2, 4)}` : `${+s.slice(8)} ${MESES[+s.slice(5, 7) - 1].slice(0, 3)}`;
  const ejeX = [...new Set([0, 1 / 3, 2 / 3, 1].map(k => eti(dia(t0 + (t1 - t0) * k))))];
  return `<div class="chart"><div class="cap">${cap(u)}</div><div class="gk"><div class="ey">${Y.map(v => `<small style="top:${H(v)}%">${fmtNum(v)}</small>`).join('')}</div><div class="line${P.length > 40 ? ' muchos' : ''}" onpointermove="tocarLinea(this,event)" onpointerdown="tocarLinea(this,event)">${Y.map(v => `<u style="top:${H(v)}%"></u>`).join('')}<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${panel().graf === 'area' ? `<polygon points="${X(P[0]).toFixed(2)},100 ${pts} ${X(u).toFixed(2)},100"/>` : ''}<polyline points="${pts}"/></svg>${P.map((p, i) => `<i class="${i === P.length - 1 ? 'on' : ''}" style="left:${X(p)}%;top:${H(p.v)}%" data-x="${X(p)}" data-cap="${esc(cap(p))}"></i>`).join('')}</div></div><div class="ejes">${ejeX.map(t => `<small>${t}</small>`).join('')}</div></div>`;
}
function tocarLinea(el, ev) {
  const b = el.getBoundingClientRect(), x = (ev.clientX - b.left) * 100 / b.width; let m = null;
  el.querySelectorAll('i').forEach(i => { i.classList.remove('on'); if (!m || Math.abs(i.dataset.x - x) < Math.abs(m.dataset.x - x)) m = i; });
  if (m) { m.classList.add('on'); el.closest('.chart').querySelector('.cap').innerHTML = m.dataset.cap; }
}
function seccionKm(c) {
  const T = serieKm(S.log, c.id), hoy = Fechas.hoy(), add = `<button class="lnk" onclick="editorApunte('km',null,{car:'${c.id}'})">Añadir</button>`;
  if (!T.length) return seccion('Kilometraje', '<div class="empty">Aquí verás la evolución de los kilómetros. Se añade un punto cada vez que apuntas algo con kilómetros.</div>', '', add);
  const desde = RANGO ? Fechas.meses(-RANGO, hoy) : '', P = T.filter(p => p.date >= desde), V = P.length ? P : T.slice(-1);
  const dif = V[V.length - 1].v - V[0].v, largo = Fechas.dias(T[0].date, hoy) > 180;
  return seccion('Kilometraje', (largo ? `<div class="seg s3">${[['6', '6 meses'], ['12', '1 año'], ['', 'Todo']].map(([v, t]) => `<button class="${RANGO === v ? 'on' : ''}" onclick="RANGO='${v}';render()">${t}</button>`).join('')}</div>` : '') + graficaKm(V),
    V.length > 1 ? `${fmtKm(dif)} recorridos en este periodo.` : 'Con el próximo apunte verás la línea. También puedes añadir lecturas antiguas con su fecha.', add);
}
const dato = (v, l, s) => `<div class="stat"><small>${l}</small><b>${v}</b>${s ? `<small class="s2">${s}</small>` : ''}</div>`;

/* ───── Panel de un vehículo ───── */
const ACCIONES = ['km', 'revision', 'taller', 'itv', 'seguro', 'gasto'];
const FILTROS = ['km', 'revision', 'taller', 'neumaticos', 'itv', 'seguro', 'gasto'];
/* Personalización del panel: qué se ve y en qué orden. Las claves nuevas aparecen al final. */
const SECCIONES = { kpi: 'Indicadores', km: 'Kilometraje', rev: 'Revisiones y vencimientos', taller: 'Visitas al taller', gastos: 'Gastos', neu: 'Neumáticos', seguro: 'Seguro', docs: 'Documentos', ficha: 'Ficha técnica', act: 'Actividad reciente' };
const INDICADORES = { km: 'Kilómetros', anio: 'Kilómetros al año', gasto: 'Gasto en 12 meses', coste: 'Coste por km', visita: 'Última visita al taller', edad: 'Antigüedad' };
function panel() {
  let p = {}; try { p = JSON.parse(pref0('panel')) || {}; } catch (e) {}
  const sec = (Array.isArray(p.sec) ? p.sec : []).filter(x => x && SECCIONES[x.id]);
  Object.keys(SECCIONES).forEach(id => { if (!sec.some(x => x.id === id)) sec.push({ id, on: 1 }); });
  return { sec, kpi: Array.isArray(p.kpi) ? p.kpi.filter(k => INDICADORES[k]) : ['km', 'anio', 'gasto', 'coste'], graf: p.graf === 'linea' ? 'linea' : 'area' };
}
function editorPanel() {
  const w = hoja('Personalizar panel', '', '', () => {}, 'Listo'), b = w.querySelector('.sh-body'), poner = p => { pref.set('panel', JSON.stringify(p)); render(); pinta(); };
  const sw = (on, a, t) => `<input type="checkbox" class="sw"${on ? ' checked' : ''} ${a} aria-label="${t}">`;
  const pinta = () => {
    const p = panel();
    b.innerHTML = `<div class="gf">Los cambios se ven al momento y se guardan en este dispositivo.</div>
    <div class="gh">Gráfica de kilometraje</div><div class="seg s2">${[['area', 'Área'], ['linea', 'Línea']].map(([k, t]) => `<button class="${p.graf === k ? 'on' : ''}" data-g="${k}">${t}</button>`).join('')}</div>
    <div class="gh">Indicadores</div><div class="grp">${Object.entries(INDICADORES).map(([k, t]) => `<label class="row"><span class="tx">${t}</span>${sw(p.kpi.includes(k), `data-i="${k}"`, t)}</label>`).join('')}</div>
    <div class="gh">Secciones y orden</div><div class="grp">${p.sec.map((x, i) => `<div class="row orden${x.on ? '' : ' off'}">${sw(x.on, `data-s="${i}"`, SECCIONES[x.id])}<span class="tx">${SECCIONES[x.id]}</span><button data-m="${i}" data-d="-1" aria-label="Subir ${SECCIONES[x.id]}"${i ? '' : ' disabled'}>${svg(ICO.subirF, 20)}</button><button data-m="${i}" data-d="1" aria-label="Bajar ${SECCIONES[x.id]}"${i < p.sec.length - 1 ? '' : ' disabled'}>${svg(ICO.bajarF, 20)}</button></div>`).join('')}</div>
    <div class="grp mt"><button class="row acc" data-r><span class="tx"><b>Restablecer</b></span></button></div>`;
    b.querySelectorAll('[data-g]').forEach(e => e.onclick = () => { p.graf = e.dataset.g; poner(p); });
    b.querySelectorAll('[data-i]').forEach(e => e.onchange = () => { p.kpi = Object.keys(INDICADORES).filter(k => k === e.dataset.i ? e.checked : p.kpi.includes(k)); poner(p); });
    b.querySelectorAll('[data-s]').forEach(e => e.onchange = () => { p.sec[+e.dataset.s].on = e.checked ? 1 : 0; poner(p); });
    b.querySelectorAll('[data-m]').forEach(e => e.onclick = () => { const i = +e.dataset.m; p.sec.splice(i + +e.dataset.d, 0, p.sec.splice(i, 1)[0]); poner(p); });
    b.querySelector('[data-r]').onclick = () => poner({});
  };
  pinta();
}
function vCoche(c, av) {
  const id = c.id, sub = [[c.brand, c.model].filter(Boolean).join(' '), COMBUSTIBLES[c.fuel], c.mat ? c.mat.slice(0, 4) : ''].filter(Boolean).join(' · ');
  let h = `<div class="hero">${portada(c)}${c.photo ? '' : `<button class="addf" onclick="editorCoche('${id}')">${svg(ICO.camara, 18)}Añadir foto</button>`}</div>
    <div class="hinfo"><div class="hn"><h1>${esc(c.name)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div>${placa(c)}</div>`;
  if (c.old) h += '<div class="gf">Este vehículo está archivado: no genera avisos.</div>';
  h += `<div class="acts">${ACCIONES.map(t => `<button onclick="editorApunte('${t}',null,{car:'${id}'})">${ico(t)}<small>${TIPOS[t].n}</small></button>`).join('')}</div>`;
  h += panel().sec.filter(x => x.on).map(x => PINTA[x.id](c, av)).join('');
  return h + `<button class="bt g w mt pers" onclick="editorPanel()">${svg(ICO.ajustar, 18)}Personalizar panel</button>`;
}
/* Cada sección del panel: (vehículo, sus avisos) → HTML, o vacío si no hay nada que enseñar */
const PINTA = {
  kpi(c) {
    const hoy = Fechas.hoy(), u = ultimaLectura(S.log, c.id), r = ritmo(S.log, c.id), g = suma2(ultimos12(S.log, c.id, hoy)), ck = costeKm(S.log, c.id), t = resumenTaller(S.log, c.id, hoy);
    const V = { km: u && [fmtKm(u.km), 'a ' + fmtFecha(u.date)], anio: r && [fmtKm(Math.round(r * 365 / 100) * 100), 'al ritmo actual'], gasto: g && [fmtEur(g), fmtEur(Math.round(g / 12)) + ' al mes'], coste: ck && [fmtNum(ck, 2) + ' €', 'desde el primer apunte'], visita: t.n && [relativo(-t.dias), t.kmDesde != null ? fmtKm(t.kmDesde) + ' desde entonces' : fmtFecha(t.ultima.date)], edad: Fechas.valida(c.mat) && c.mat <= hoy && [relativo(-Fechas.dias(c.mat, hoy)).replace('hace ', ''), 'desde la matriculación'] };
    const L = panel().kpi.filter(k => V[k]); return L.length ? `<div class="stats mt">${L.map(k => dato(V[k][0], INDICADORES[k], V[k][1])).join('')}</div>` : '';
  },
  km: c => seccionKm(c),
  rev: (c, av) => c.old ? '' : `<div class="grp mt">${filaResumen(av, c.id)}</div>`,
  /* Todas las visitas: la lista se desliza dentro de su tarjeta */
  taller(c) {
    const id = c.id, t = resumenTaller(S.log, id, Fechas.hoy()), add = `<button class="lnk" onclick="editorApunte('taller',null,{car:'${id}'})">Añadir</button>`;
    if (!t.n) return seccion('Visitas al taller', '<div class="empty">Aún no has apuntado ninguna visita.</div>', '', add);
    return seccion('Visitas al taller', `<div class="thead"><b>${t.n} ${t.n === 1 ? 'visita' : 'visitas'}</b><span>${[t.total ? fmtEur(t.total) + ' en total' : '', 'última ' + relativo(-t.dias)].filter(Boolean).join(' · ')}</span></div>
      <div class="tl${t.n > 4 ? ' desl' : ''}"${t.n > 4 ? ' tabindex="0" role="region" aria-label="Historial de visitas al taller"' : ''}>${t.visitas.map(e => `<button class="row" data-id="${esc(e.id)}" onclick="verApunte(this.dataset.id)"><i class="td"></i><span class="tx"><small>${fmtFecha(e.date)}${e.km != null ? ' · ' + fmtKm(e.km) : ''}</small><b>${esc(tituloApunte(e))}</b>${trabajos(e) || e.place ? `<small>${esc([trabajos(e), e.place].filter(Boolean).join(' · '))}</small>` : ''}</span>${e.cost ? `<span class="num">${fmtEur(e.cost)}</span>` : ''}</button>`).join('')}</div>`, t.n > 4 ? 'Desliza dentro de la lista para ver todas las visitas.' : '', add);
  },
  gastos(c) {
    const id = c.id, doce = ultimos12(S.log, id, Fechas.hoy()), tot = suma2(doce); if (!tot) return '';
    const L = S.log.filter(e => e.car === id && e.cost > 0 && e.date.slice(0, 7) >= doce[0].ym && e.date.slice(0, 7) <= doce[11].ym);
    return seccion('Gastos de los últimos 12 meses', `<div class="tot"><b>${fmtEur(tot)}</b><small>${fmtEur(Math.round(tot / 12))} al mes</small></div>` + barras(doce.map(d => ({ l: MESES[+d.ym.slice(5) - 1][0].toUpperCase(), t: nombreMes(d.ym).toLowerCase(), v: d.v }))) + filasCat(porCategoria(L).slice(0, 5), tot), '', `<button class="lnk" onclick="F_CAR='${id}';go('gastos')">Detalle</button>`);
  },
  neu(c) {
    const u = ultimaLectura(S.log, c.id), hoy = Fechas.hoy(), eje = k => ultimoDe(S.log, c.id, e => e.op === 'cambio' && (e.axle === 'todos' || e.axle === k)), neu = [['Delanteros', eje('del')], ['Traseros', eje('tra')]];
    return neu.some(x => x[1]) ? seccion('Neumáticos', neu.map(([n, e]) => e ? `<button class="row" data-id="${esc(e.id)}" onclick="verApunte(this.dataset.id)">${ico('neumaticos')}<span class="tx"><b>${n}</b><small>${esc([e.brand, e.size, 'puestos ' + relativo(Fechas.dias(hoy, e.date))].filter(Boolean).join(' · '))}</small></span>${e.km != null && u ? `<span class="mu">${fmtKm(u.km - e.km)}</span>` : ''}</button>` : `<div class="row">${ico('neumaticos')}<span class="tx"><b>${n}</b><small>Sin datos</small></span></div>`).join('')) : '';
  },
  seguro(c) {
    const seg = vigenteSeguro(S, c); if (!seg) return '';
    return seccion('Seguro', filaVal('Compañía', seg.company) + filaVal('Póliza', seg.policy, 1) + filaVal('Cobertura', seg.cover) + (seg.phone ? `<a class="row" href="tel:${esc(seg.phone.replace(/[^\d+]/g, ''))}"><span class="tx">Asistencia</span><span class="lnk">${esc(seg.phone)}</span></a>` : '') + (seg.next ? filaVal('Vence', fmtFecha(seg.next)) : '') + (seg.cost ? filaVal('Prima', fmtEur(seg.cost)) : ''), 'Para no renovar, avisa a la compañía al menos un mes antes del vencimiento.', `<button class="lnk" data-id="${esc(seg.id)}" onclick="editorApunte('seguro',this.dataset.id)">Editar</button>`);
  },
  docs(c) {
    const docs = S.files.filter(f => f.car === c.id && !f.ev).sort((a, b) => a.date < b.date ? 1 : -1);
    return seccion('Documentos', docs.map(filaDoc).join('') + `<button class="row acc" onclick="nuevoDoc('${c.id}')">${ico('mas', 'var(--ac)')}<span class="tx"><b>Añadir foto o PDF</b></span></button>`, docs.length ? '' : 'Permiso de circulación, ficha técnica, póliza… Se cifran antes de guardarse.');
  },
  ficha(c) {
    const ficha = FICHA.filter(f => c[f[0]]).map(f => filaVal(f[1], valorFicha(c, f), 1)).join('');
    return seccion('Ficha técnica', ficha + `<button class="row acc" onclick="editorFicha('${c.id}')">${ico('lapiz', 'var(--ac)')}<span class="tx"><b>${ficha ? 'Editar' : 'Rellenar'} ficha técnica</b></span></button>`, ficha ? 'Toca un dato para copiarlo.' : 'Bastidor, potencia, medidas y presiones, aceite…');
  },
  act(c) {
    const log = S.log.filter(e => e.car === c.id).sort(porFecha).reverse();
    return log.length ? seccion('Actividad reciente', log.slice(0, 5).map(e => filaApunte(e, false, true)).join(''), '', `<button class="lnk" onclick="verFiltro('${c.id}','')">Ver todo</button>`) : '';
  },
};
const suma2 = D => D.reduce((a, d) => a + d.v, 0);
const trabajos = e => [e.type === 'taller' && e.op ? OPS_NEU[e.op] : '', ...(e.plans || []).map(p => (S.plans.find(x => x.id === p) || {}).name)].filter(Boolean).join(', ');
const filaVal = (l, v, copiar) => v ? `<${copiar ? `button data-v="${esc(v)}" onclick="copiar(this.dataset.v)"` : 'div'} class="row"><span class="tx">${l}</span><span class="mu sel">${esc(v)}</span></${copiar ? 'button' : 'div'}>` : '';
async function copiar(t) { try { await navigator.clipboard.writeText(t); toast('Copiado'); } catch (e) { toast(t, 6000); } }
function verFiltro(car, tipo) { F_CAR = car; F_TIPO = tipo; BUSQ = ''; LIM_H = 40; go('historial'); }
const filasCat = (C, tot) => C.map(([n, v]) => `<div class="row cat"><span class="tx"><span class="cl"><span>${esc(n)}</span><span class="num">${fmtEur(v)}</span></span><span class="bar"><i style="width:${Math.max(1, v * 100 / tot)}%;background:var(--ac)"></i></span></span><small class="pc">${Math.round(v * 100 / tot)} %</small></div>`).join('');
/* ───── Revisiones: vencimientos, comprobaciones en casa y mantenimientos recomendados ───── */
function vRevisiones(av) {
  if (!S.cars.length) return vGaraje(av);
  const act = coches(), c = F_CAR ? coche(F_CAR) : act.length === 1 ? act[0] : null;
  let h = chipsCoche();
  if (!c) {   // todos juntos: solo lo vencido
    const V = av.filter(a => a.st === 'venc'), p = av.filter(a => a.st === 'pronto').length;
    h += V.length ? seccion('Vencidas', V.map(a => filaAviso(a, true)).join('')) : '<div class="empty big"><div style="font-size:44px">✅</div><b>Nada vencido</b><p>Cuando se pase la fecha o los kilómetros de algo, aparecerá aquí.</p></div>';
    return h + `<div class="gf${V.length ? '' : ' cen'}">${p ? (p === 1 ? 'Hay 1 que vence pronto. ' : `Hay ${p} que vencen pronto. `) : ''}Elige un vehículo para ver todas sus revisiones.</div>`;
  }
  if (c.old) return h + seccion('', '<div class="empty">Este vehículo está archivado: no tiene revisiones pendientes.</div>');
  const L = av.filter(a => a.car === c.id), hoy = Fechas.hoy();
  // Lo periódico que está al día se ve en su propia lista
  const V = L.filter(a => a.st === 'venc' || a.st === 'pronto' || a.kind !== 'plan' || planDe(a).once);
  h += seccion('Vencimientos y citas', V.map(a => filaAviso(a)).join('') + `<button class="row acc" onclick="editorPlan(null,{car:'${c.id}',once:true,name:'Cita en el taller',t:'taller'})">${ico('mas', 'var(--ac)')}<span class="tx"><b>Programar una cita</b></span></button>`);
  const f = L.filter(a => a.st !== 'venc' && fechaAviso(a));
  if (f.length) h += `<button class="bt t w mt" onclick="alCalendario()">Añadir ${f.length === 1 ? 'la fecha' : 'las ' + f.length + ' fechas'} al calendario</button><div class="gf">El calendario te avisará 30 días, 7 días y 1 día antes. Si cambias una fecha aquí, vuelve a añadirla.</div>`;
  // Recomendadas y propias, juntas según dónde se hacen
  const R = recomendadas(S, c), ocu = R.filter(o => o.plan && o.plan.off), usados = new Set(R.map(o => o.plan && o.plan.id));
  const T = R.filter(o => !(o.plan && o.plan.off)).concat(S.plans.filter(p => p.car === c.id && !p.once && !p.off && !usados.has(p.id) && (p.months || p.km)).map(plan => ({ plan })));
  const tipo = o => o.plan ? tipoPlan(o.plan) : o.rec.t, aviso = o => o.plan && L.find(x => x.plan === o.plan.id), peso = o => ({ venc: 0, pronto: 1 })[(aviso(o) || {}).st] ?? 2;
  const fr = o => {
    const p = o.plan || o.rec, a = aviso(o), k = esc(o.rec ? o.rec.k : p.id), ult = o.plan && (ultimoDe(S.log, c.id, e => (e.plans || []).includes(p.id)) || (p.lastDate ? { date: p.lastDate, km: p.lastKm } : null));
    const cuerpo = `<span class="tx"><b>${esc(p.name)}</b><small>${cadaCuanto(p.months, p.km) || 'Sin repetición'}${ult ? ` · última ${fmtFecha(ult.date)}${ult.km != null ? ' a ' + fmtKm(ult.km) : ''}` : ''}</small>${a ? `<small class="${a.st === 'venc' ? 'rojo' : a.st === 'pronto' ? 'naranja' : ''}">${esc(textoAviso(a, hoy))}</small>` : ''}</span>`;
    return `<div class="row"><button class="rowb" data-k="${k}" onclick="opcionesRec('${c.id}',this.dataset.k)">${cuerpo}</button>${tipo(o) === 'revision' ? `<button class="bt sm t" data-k="${k}" onclick="hechaHoy('${c.id}',this.dataset.k)" aria-label="${esc(p.name)}: hecha hoy">Hecha</button>` : a ? etiqueta(a.st) : '<span class="tag nd">Sin apuntar</span>'}</div>`;
  };
  const lista = F => T.filter(o => F.includes(tipo(o))).map((o, i) => [peso(o), i, o]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => fr(x[2])).join('');
  const nueva = (t, txt) => `<button class="row acc" onclick="nuevaRevision('${c.id}','${t}')">${ico('mas', 'var(--ac)')}<span class="tx"><b>${txt}</b></span></button>`;
  h += seccion('Revisar en casa', lista(['revision']) + nueva('revision', 'Añadir revisión en casa'), 'Pulsa «Hecha» al comprobarla, o apunta varias a la vez.', `<button class="lnk" onclick="editorApunte('revision',null,{car:'${c.id}'})">Apuntar varias</button>`);
  h += seccion('En el taller', lista(['taller', 'neumaticos']) + nueva('taller', 'Añadir revisión de taller'), 'Se completan al apuntar una visita al taller. Los intervalos recomendados son orientativos: toca uno para poner el de tu libro de mantenimiento.', `<button class="lnk" onclick="editorApunte('taller',null,{car:'${c.id}'})">Apuntar visita</button>`);
  const otros = lista(['gasto', 'seguro']); if (otros) h += seccion('Otros avisos', otros);
  if (ocu.length) h += seccion('Ocultas', ocu.map(o => `<button class="row" onclick="ocultarRec('${c.id}','${o.rec.k}',0)"><span class="tx mu">${esc(o.rec.name)}</span><span class="lnk">Mostrar</span></button>`).join(''));
  return h;
}
const nuevaRevision = (car, t) => editorPlan(null, { car, name: '', months: t === 'revision' ? 1 : 12, km: 0, t });
/* k: clave de una recomendada o id de una revisión propia */
const planPor = (car, k) => RECOMENDADAS.some(x => x.k === k) ? planRec(car, k) : S.plans.find(p => p.id === k);
/* Plan guardado de una recomendada; si aún no existe, uno nuevo sin guardar. El id fijo evita duplicados entre dispositivos. */
function planRec(car, k) { const x = RECOMENDADAS.find(y => y.k === k); return S.plans.find(p => p.car === car && !p.once && recDe(p) === x) || { id: car + 'r' + k, car, rec: k, name: x.name, months: x.months, km: x.km, t: x.t }; }
const guardarSi = p => { if (!S.plans.some(x => x.id === p.id)) S.plans.push(p); return p; };
function ocultarRec(car, k, off) { const p = Object.assign({}, planRec(car, k), { off: off ? 1 : null }); putItem('plans', limpiar(p)); render(); }
function hechaHoy(car, k) {
  const p = guardarSi(planPor(car, k)), hoy = Fechas.hoy(), e = S.log.find(x => x.car === car && x.type === 'revision' && x.date === hoy), id = e ? e.id : uid();
  if (e && (e.plans || []).includes(p.id)) return toast('Ya estaba apuntada hoy');
  if (e) e.plans = (e.plans || []).concat(p.id); else S.log.push({ id, car, type: 'revision', date: hoy, plans: [p.id] });
  save(); render();
  toast(`${p.name}: hecha hoy`, 5000, { t: 'Deshacer', fn() {
    const y = S.log.find(x => x.id === id); if (!y) return; y.plans = (y.plans || []).filter(i => i !== p.id);
    if (!y.plans.length) borrar('log', id); else save(); render();
  } });
}
async function opcionesRec(car, k) {
  const p = planPor(car, k); if (!p) return; const x = RECOMENDADAS.find(y => y.k === k), t = tipoPlan(p), txt = { revision: 'Apuntar revisión', gasto: 'Apuntar gasto', seguro: 'Apuntar seguro' }[t] || 'Apuntar visita al taller';
  const v = await askChoice(p.name, x ? `Recomendado ${cadaCuanto(x.months, x.km)}.` : `Se repite ${cadaCuanto(p.months, p.km)}.`, [{ label: 'Cancelar', cls: 'g', v: 0 }, ...(x ? [{ label: 'No la necesito: ocultar', cls: 'g', v: 'off' }] : []), { label: x ? 'Cambiar cada cuánto' : 'Editar o eliminar', cls: 't', v: 'ed' }, { label: txt, v: 'ok' }]);
  if (v === 'off') ocultarRec(car, k, 1); else if (v === 'ed') editorPlan(S.plans.includes(p) ? p.id : null, p); else if (v === 'ok') editorApunte(t === 'neumaticos' ? 'taller' : t, null, x ? { car, recs: [k] } : { car, plans: [p.id], cat: CATS_GASTO.includes(p.name) ? p.name : 'Otros' });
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
  const t = tipoPlan(p); editorApunte(t === 'neumaticos' ? 'taller' : t, null, { car: a.car, plans: [p.id], title: recDe(p) || t === 'gasto' ? '' : p.name, place: p.place, cat: CATS_GASTO.includes(p.name) ? p.name : 'Otros' });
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
async function menuApunte(car) { const t = await elegir('Nuevo apunte', ACCIONES.map(t => [t, TIPOS[t].v, t, '', t === 'taller' ? 'Mantenimiento, averías y neumáticos' : ''])); if (t) editorApunte(t, null, { car }); }
async function menuAviso(car) {
  car = car || F_CAR || (coches()[0] || {}).id; if (!car) return toast('Añade antes un vehículo');
  const v = await elegir('Nuevo aviso', [['revision', 'Revisión en casa', 'revision', '', 'La que quieras, cada cierto tiempo o kilómetros'], ['taller', 'Revisión de taller', 'taller', '', 'La que quieras, cada cierto tiempo o kilómetros'], ['cita', 'Cita en el taller', 'cita', '', 'Una vez, por fecha, por kilómetros o ambos'], ['imp', 'Impuesto de circulación', 'gasto', '', 'Cada año']]);
  if (v === 'cita') editorPlan(null, { car, once: true, name: 'Cita en el taller', t: 'taller' }); else if (v === 'imp') editorPlan(null, { car, name: 'Impuesto de circulación', months: 12, km: 0, t: 'gasto' }); else if (v) nuevaRevision(car, v);
}
const selCoche = (id, v) => coches().length > 1 || (v && !coches().some(c => c.id === v)) ? fila('Vehículo', iSel(id, cochesTodos().filter(c => !c.old || c.id === v).map(c => [c.id, c.name]), v)) : `<input type="hidden" id="${id}" value="${esc(v)}">`;
function editorPlan(id, pre) {
  const o = id ? S.plans.find(p => p.id === id) : null, d = o || pre, hoy = Fechas.hoy(), propia = !d.once && !d.rec && !recDe(d), varios = !o && propia && coches().length > 1;
  const usado = o && !o.once && S.log.some(e => (e.plans || []).includes(o.id));
  const w = hoja(d.once ? (o ? 'Editar cita' : 'Nueva cita') : !propia ? 'Cada cuánto' : o ? 'Editar revisión' : d.t === 'gasto' ? 'Nuevo aviso' : 'Nueva revisión', `<div class="grp">${d.rec ? `<input type="hidden" id="pc" value="${esc(d.car)}"><input type="hidden" id="pn" value="${esc(d.name)}"><div class="row"><b>${esc(d.name)}</b></div>` : `${selCoche('pc', d.car)}<div class="row">${iTxt('pn', d.name, d.once ? 'Nombre' : 'Nombre (p. ej. Correa auxiliar)', 60)}</div>${propia && ['revision', 'taller'].includes(tipoPlan(d)) ? fila('Dónde se hace', iSel('pt', [['revision', 'En casa'], ['taller', 'En el taller']], tipoPlan(d))) : ''}`}</div>` + (d.once ? `
    <div class="gh">¿Cuándo?</div><div class="grp">${fila('Fecha', iFecha('pd', d.date))}${fila('Hora', `<input type="time" id="ph" value="${esc(d.time || '')}">`)}${fila('O al llegar a', iNum('pk', d.dueKm, 0, 'km'))}</div><div class="gf">Rellena la fecha, los kilómetros o ambos: avisa lo que llegue antes.</div>
    <div class="grp mt"><div class="row">${iTxt('pp', d.place, 'Taller o lugar')}</div></div>` : `
    <div class="gh">Se repite</div><div class="grp">${fila('Cada', iNum('pm', d.months || null, 0, 'meses'))}${fila('O cada', iNum('pk', d.km || null, 0, 'km'))}</div><div class="gf">Rellena los meses, los kilómetros o ambos: avisa lo que llegue antes.</div>
    ${usado ? '<div class="gf">La última vez se toma de tus apuntes.</div>' : `<div class="gh">Última vez que se hizo</div><div class="grp">${fila('Fecha', iFecha('pd', d.lastDate || (o || !propia ? '' : hoy), hoy))}${fila('Con', iNum('pl', d.lastKm, 0, 'km'))}</div><div class="gf">${propia ? 'Si no lo sabes, deja la fecha de hoy y empezará a contar desde ahora.' : 'Opcional. Sin este dato no avisa hasta que la apuntes por primera vez.'}</div>`}${varios ? `<div class="grp mt"><label class="row"><span class="tx">Añadir a todos los vehículos</span><input type="checkbox" class="sw" id="pall"></label></div>` : ''}`) + `
    ${o ? '<div class="grp mt"><button class="row rojo" id="pdel">Eliminar aviso</button></div>' : ''}<p class="err"></p>`, 'Guardar', w => {
    const name = val(w, 'pn'), car = val(w, 'pc'), date = val(w, 'pd'), k = num(w, 'pk', 'kilómetros'); if (!name) return errorHoja(w, 'Ponle un nombre.');
    const repe = c => !d.once && S.plans.some(x => x.car === c && !x.once && x.id !== (o || d).id && plano(x.name) === plano(name));
    if (repe(car)) return errorHoja(w, 'Este vehículo ya tiene una revisión con ese nombre. Si no la ves, mira en «Ocultas».');
    let p;
    if (d.once) {
      if (!date && !k) return errorHoja(w, 'Indica una fecha o unos kilómetros.');
      const u = ultimaLectura(S.log, car); p = { once: true, date, time: date ? val(w, 'ph') : '', dueKm: k, place: val(w, 'pp'), since: o ? o.since : hoy, sinceKm: o ? o.sinceKm : u ? u.km : null };
    } else {
      const m = num(w, 'pm', 'meses'); if (!m && !k) return errorHoja(w, 'Indica cada cuántos meses o kilómetros.'); if (m && (m > 600 || m % 1)) return errorHoja(w, 'Revisa los meses.');
      const lk = usado ? o.lastKm : num(w, 'pl', 'kilómetros de la última vez'), ld = usado ? o.lastDate : date;
      if (!usado && propia && !ld) return errorHoja(w, 'Indica cuándo se hizo por última vez. Si no lo sabes, pon la fecha de hoy.');
      if (!usado && propia && k && lk == null && kmEn(S.log, car, ld) == null) return errorHoja(w, 'Para avisar por kilómetros, escribe los que tenía entonces.');
      p = { months: m || 0, km: k || 0, lastDate: ld, lastKm: lk };
    }
    const t = val(w, 'pt') || d.t || 'taller'; putItem('plans', limpiar(Object.assign({}, o, { id: o ? o.id : d.id || uid(), car, name, t, rec: d.rec }, p)));
    if (varios && w.querySelector('#pall').checked) coches().filter(c => c.id !== car && !repe(c.id)).forEach(c => putItem('plans', limpiar(Object.assign({ id: uid(), car: c.id, name, t }, p, { lastKm: null }))));
    render(); toast(o ? 'Cambios guardados' : 'Añadido');
  });
  if (o) w.querySelector('#pdel').onclick = async () => { closeModal(); if (await confirmar('¿Eliminar este aviso?', 'Los apuntes ya hechos se conservan.', 'Eliminar', 1)) { borrar('plans', o.id); render(); } };
}

/* ───── Historial ───── */
function vHistorial(av) {
  if (!S.cars.length) return vGaraje(av);
  return `<label class="search">${svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', 16)}<input type="search" placeholder="Buscar" value="${esc(BUSQ)}" oninput="BUSQ=this.value;LIM_H=40;$('#lh').innerHTML=listaHist()"></label>${chipsCoche()}${chips([['', 'Todo'], ...FILTROS.map(t => [t, TIPOS[t].n])], F_TIPO, 'F_TIPO=this.dataset.v;LIM_H=40;render()')}<div id="lh">${listaHist()}</div>`;
}
const plano = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function listaHist() {
  const q = plano(BUSQ.trim()), L = S.log.filter(e => (!F_CAR || e.car === F_CAR) && (!F_TIPO || e.type === F_TIPO || (F_TIPO === 'taller' && esVisita(e)) || (F_TIPO === 'neumaticos' && e.op)) && (!q || plano([tituloApunte(e), e.place, e.note, e.company, e.brand, e.cat, trabajos(e), (coche(e.car) || {}).name].join(' ')).includes(q))).sort(porFecha).reverse();
  if (!L.length) return `<div class="empty big"><div style="font-size:44px">🗒️</div><b>${S.log.length ? 'Nada por aquí' : 'Sin apuntes todavía'}</b><p>${S.log.length ? 'No hay apuntes con estos filtros.' : 'Pulsa + para apuntar kilómetros, una revisión o una visita al taller.'}</p></div>`;
  const g = new Map(); L.slice(0, LIM_H).forEach(e => { const k = e.date.slice(0, 7); g.has(k) ? g.get(k).push(e) : g.set(k, [e]); });
  return [...g].map(([k, x]) => { const t = suma(L.filter(e => e.cost > 0 && e.date.startsWith(k))); return seccion(nombreMes(k), x.map(e => filaApunte(e, !F_CAR && S.cars.length > 1, true)).join(''), '', t ? `<span>${fmtEur(t)}</span>` : ''); }).join('') + (L.length > LIM_H ? `<button class="bt g w mt" onclick="LIM_H+=40;$('#lh').innerHTML=listaHist()">Mostrar más</button>` : '');
}
function verApunte(id) {
  const e = S.log.find(x => x.id === id); if (!e) return; const c = coche(e.car) || {}, fs = S.files.filter(f => f.ev === id);
  const F = [['Vehículo', c.name], ['Fecha', fmtFecha(e.date)], ['Kilómetros', e.km != null ? fmtKm(e.km) : ''], ['Importe', e.cost ? fmtEur(e.cost) : ''], ['Resultado', RES_ITV[e.result]], ['Trabajo', OPS_NEU[e.op]], ['Ruedas', EJES[e.axle]], ['Marca y modelo', e.brand], ['Medida', e.size],
    ['Categoría', e.cat], ['Compañía', e.company], ['Póliza', e.policy], ['Cobertura', e.cover], ['Asistencia', e.phone], [e.type === 'itv' ? 'Próxima ITV' : 'Vence', fmtFecha(e.next)], ['Lugar', e.place], ['Mantenimiento', trabajos(e)]];
  hoja(TIPOS[e.type].n, `<h2 class="dt">${esc(tituloApunte(e))}</h2><div class="grp">${F.map(([l, v]) => filaVal(l, v)).join('')}</div>${e.note ? `<div class="gh">Notas</div><div class="grp"><div class="row nota">${esc(e.note)}</div></div>` : ''}${fs.length ? `<div class="gh">Documentos</div><div class="grp">${fs.map(filaDoc).join('')}</div>` : ''}`, 'Editar', () => { editorApunte(e.type, e.id); return false; }, 'Cerrar');
}

/* ───── Editor de apuntes ───── */
function editorApunte(tipo, id, pre) {
  const o = id ? S.log.find(e => e.id === id) : null, hoy = Fechas.hoy(), ult = pref.get('coche', ''); pre = pre || {};
  let neu = tipo === 'neumaticos' || !!(o && o.op); if (neu) tipo = 'taller';   // los neumáticos forman parte de la visita al taller
  if (!S.cars.length) return editorCoche();
  const c0 = o ? o.car : pre.car || (SUB && SUB.v === 'coche' ? SUB.id : F_CAR) || (coches().some(c => c.id === ult) ? ult : (coches()[0] || S.cars[0]).id);
  const prev = !o && tipo === 'seguro' ? vigenteSeguro(S, coche(c0)) : null, sig = prev && prev.next || hoy;
  const d = o || Object.assign({ date: hoy, car: c0, op: 'cambio', axle: 'todos', result: 'favorable', cat: CATS_GASTO[0] }, prev ? { company: prev.company, policy: prev.policy, cover: prev.cover, phone: prev.phone, date: sig, next: Fechas.meses(12, sig) } : {}, pre, { car: c0 });
  if (!o && tipo === 'seguro' && !d.next) d.next = Fechas.meses(12, d.date);
  const docs = [], quitar = new Set(); let avisado = '', nextTocado = !!o;
  // Trabajos elegidos: id del plan → {km, months} con cada cuánto repetirlos (editable y opcional)
  const conPlanes = ['revision', 'taller', 'gasto', 'seguro'].includes(tipo), mk = new Map(), propio = { km: '', months: '' };
  const vale = p => { const t = tipoPlan(p); return tipo === 'taller' ? t === 'taller' || t === 'neumaticos' : t === tipo; };
  const opcionesPlan = car => { const c = coche(car), R = ['revision', 'taller'].includes(tipo) ? recomendadas(S, c).filter(x => !(x.plan && x.plan.off)).map(x => planRec(car, x.rec.k)) : [], ids = new Set(R.map(p => p.id));
    return R.concat(S.plans.filter(p => p.car === car && !ids.has(p.id) && !p.off)).filter(p => mk.has(p.id) || (vale(p) && !(p.once && (p.done || S.log.some(e => (e.plans || []).includes(p.id)))))); };
  const elegirPlan = p => mk.set(p.id, { km: p.km || '', months: p.months || '' });
  (d.plans || []).forEach(i => { const p = S.plans.find(x => x.id === i); if (p) elegirPlan(p); }); (pre.recs || []).forEach(k => elegirPlan(planRec(c0, k)));
  // Trabajo de neumáticos ↔ mantenimiento recomendado que completa
  const OP_REC = { cambio: 'neumaticos', rotacion: 'rotacion' }, opDe = p => Object.keys(OP_REC).find(x => OP_REC[x] === (recDe(p) || {}).k);
  if (!o && tipo === 'taller') for (const i of mk.keys()) { const x = opDe(S.plans.find(p => p.id === i) || planRec(c0, i.slice(c0.length + 1))); if (x) { neu = true; d.op = x; } }
  const esp = {
    km: '', revision: '', combustible: '',
    taller: `<div class="row">${iTxt('at', d.title, 'Qué se hizo (opcional)')}</div><label class="row">${ico('neumaticos')}<span class="tx">Neumáticos<small>Cambio, rotación, reparación…</small></span><input type="checkbox" class="sw" id="aneu"${neu ? ' checked' : ''}></label></div>
      <div class="grp" id="aneub"${neu ? '' : ' hidden'}>${fila('Trabajo', iSel('ao', Object.entries(OPS_NEU), d.op))}${fila('Ruedas', iSel('ae', Object.entries(EJES), d.axle))}<div class="row">${iTxt('ab', d.brand, 'Marca y modelo')}</div><div class="row">${iTxt('as', d.size || (coche(c0) || {}).neuDel, 'Medida (p. ej. 205/55 R16 91V)')}</div>`,
    itv: `${fila('Resultado', iSel('ar', Object.entries(RES_ITV), d.result))}${fila('Próxima ITV', iFecha('ax', d.next))}`,
    seguro: `<div class="row">${iTxt('ac', d.company, 'Compañía')}</div><div class="row">${iTxt('ay', d.policy, 'Número de póliza')}</div>${fila('Cobertura', iSel('av', [['', 'Sin indicar'], ...COBERTURAS.map(x => [x, x])], d.cover))}<div class="row">${iTxt('ah', d.phone, 'Teléfono de asistencia', 30)}</div>${fila('Vence', iFecha('ax', d.next))}`,
    gasto: `${fila('Categoría', iSel('ag', CATS_GASTO.map(x => [x, x]), d.cat))}<div class="row">${iTxt('at', d.title, 'Concepto (opcional)')}</div>`,
  }[tipo];
  const w = hoja(o ? 'Editar' : TIPOS[tipo].v, `<div class="grp">${selCoche('aca', c0)}${fila(tipo === 'seguro' ? 'Inicio' : 'Fecha', iFecha('ad', d.date, tipo === 'seguro' ? '' : hoy))}${tipo === 'seguro' ? '' : fila('Kilómetros', iNum('ak', d.km, 0, 'km'))}${['km', 'revision'].includes(tipo) ? '' : fila(tipo === 'seguro' ? 'Prima total' : 'Importe', iNum('ai', d.cost, 2, '€'))}</div><div class="gf" id="akm"></div>
    ${esp ? `<div class="grp mt">${esp}</div><div class="gf" id="ainfo"></div>` : ''}<div id="apl"></div><div id="arep"></div>
    <div class="grp mt">${['km', 'seguro', 'revision'].includes(tipo) ? '' : `<div class="row">${iTxt('ap', d.place, tipo === 'taller' ? 'Taller' : tipo === 'itv' ? 'Estación' : 'Lugar')}</div>`}${iNota('an', d.note)}</div>
    ${tipo === 'km' ? '' : `<div class="gh">Documentos</div><div class="grp" id="adocs"></div>`}
    ${o ? '<div class="grp mt"><button class="row rojo" id="adel">Eliminar apunte</button></div>' : ''}<p class="err"></p>`, 'Guardar', async w => {
    const car = val(w, 'aca'), date = val(w, 'ad'), km = num(w, 'ak', 'kilómetros'), cost = num(w, 'ai', 'importe');
    if (!Fechas.valida(date)) return errorHoja(w, 'Pon una fecha.'); if (tipo !== 'seguro' && date > hoy) return errorHoja(w, 'La fecha no puede ser futura. Para programar algo, usa Revisiones.');
    if (tipo === 'km' && km == null) return errorHoja(w, 'Escribe los kilómetros.'); if (km != null && km > 3e6) return errorHoja(w, 'Revisa los kilómetros.');
    if (tipo === 'revision' && !mk.size) return errorHoja(w, 'Marca al menos una revisión.'); if (tipo === 'gasto' && !cost) return errorHoja(w, 'Escribe el importe.');
    const next = val(w, 'ax'); if (next && next <= date) return errorHoja(w, 'El próximo vencimiento debe ser posterior a la fecha.');
    const rep = {}; for (const i of w.querySelectorAll('#arep [data-r]')) { const n = numero(i.value); if (Number.isNaN(n) || (n && (n % 1 || n > (i.dataset.c === 'km' ? 1e6 : 600)))) return errorHoja(w, 'Revisa cada cuánto se repite.'); (rep[i.dataset.r] = rep[i.dataset.r] || {})[i.dataset.c] = n || 0; }
    if (km == null && Object.values(rep).some(x => x.km) && kmEn(S.log, car, date) == null) return errorHoja(w, 'Para avisar por kilómetros, escribe los que tiene ahora.');
    // Una lectura que no cuadra se avisa una vez; al guardar de nuevo se acepta (p. ej. cuentakilómetros cambiado)
    const mal = km != null ? kmNoCuadra(S.log, car, date, Math.round(km), id) : '', marca = [car, date, km].join();
    if (mal && avisado !== marca) { avisado = marca; return errorHoja(w, `Los kilómetros no cuadran. ${mal} Si son correctos, pulsa Guardar otra vez.`); }
    const x = { id: o ? o.id : uid(), car, type: tipo, date, km: km == null ? null : Math.round(km), cost: cost || null, note: val(w, 'an'), place: val(w, 'ap'), title: val(w, 'at'), next, plans: [] };
    if (tipo === 'combustible') Object.assign(x, { qty: o.qty, unit: o.unit, full: o.full });
    if (tipo === 'itv') x.result = val(w, 'ar'); if (tipo === 'gasto') x.cat = val(w, 'ag');
    // Solo neumáticos: se guarda como tal, para que los gastos lo clasifiquen bien
    const conNeu = tipo === 'taller' && w.querySelector('#aneu').checked;
    if (conNeu && !x.title && !opcionesPlan(car).some(p => mk.has(p.id) && tipoPlan(p) === 'taller')) x.type = 'neumaticos';
    if (conNeu) Object.assign(x, { op: val(w, 'ao'), axle: val(w, 'ae'), brand: val(w, 'ab'), size: val(w, 'as') });
    if (tipo === 'seguro') Object.assign(x, { company: val(w, 'ac'), policy: val(w, 'ay'), cover: val(w, 'av'), phone: val(w, 'ah') });
    const nuevos = []; for (const p of docs) nuevos.push(await ARCH.guardar(p, { car, ev: x.id, cat: TIPOS[tipo].n }));
    // Guarda los trabajos marcados y cada cuánto se repiten
    if (conPlanes) opcionesPlan(car).filter(p => mk.has(p.id)).forEach(p => {
      const n = Object.assign({}, S.plans.find(y => y.id === p.id) || p), y = rep[p.id]; if (y && !n.once) Object.assign(n, y);
      const i = S.plans.findIndex(z => z.id === n.id); if (i >= 0) S.plans[i] = n; else S.plans.push(n); x.plans.push(n.id);
    });
    if (rep.propio && (rep.propio.km || rep.propio.months)) {
      const name = x.title || (tipo === 'seguro' ? 'Revisar el seguro' : tituloApunte(x)), ya = S.plans.find(p => p.car === car && !p.once && plano(p.name) === plano(name) && vale(p)), n = Object.assign({}, ya || { id: x.id + 'p', car, name, t: tipo }, rep.propio);
      if (ya) S.plans[S.plans.indexOf(ya)] = n; else S.plans.push(n); x.plans.push(n.id);
    }
    ARCH.olvidar([...quitar]); S.files = S.files.filter(f => !quitar.has(f.id)).concat(nuevos); S.files.forEach(f => { if (f.ev === x.id) f.car = car; });
    putItem('log', limpiar(x)); pref.set('coche', car); render(); toast(o ? 'Cambios guardados' : 'Apuntado');
  });
  const $w = s => w.querySelector(s), carSel = () => coche(val(w, 'aca')) || coche(c0);
  const pintaPlanes = () => {
    if (!conPlanes) return; const L = opcionesPlan(carSel().id);
    $w('#apl').innerHTML = L.length ? `<div class="gh">${{ gasto: '¿Corresponde a un aviso?', seguro: '¿Corresponde a un aviso?', revision: 'Qué has revisado' }[tipo] || 'Mantenimientos hechos'}</div><div class="picks">${L.map(p => `<button class="${mk.has(p.id) ? 'on' : ''}" data-p="${esc(p.id)}" aria-pressed="${mk.has(p.id)}">${mk.has(p.id) ? '✓ ' : ''}${esc(p.name)}</button>`).join('')}</div>` : '';
    $w('#apl').querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const p = L.find(x => x.id === b.dataset.p); if (mk.has(p.id)) mk.delete(p.id); else { elegirPlan(p); const x = tipo === 'taller' && opDe(p); if (x && !$w('#aneu').checked) { $w('#aneu').checked = true; $w('#aneub').hidden = false; $w('#ao').value = x; } } pintaPlanes(); });
    if (tipo === 'revision') return;
    const el = L.filter(p => mk.has(p.id) && !p.once), par = (id, v) => `<span class="rep"><span>tras</span><input class="num-in" inputmode="numeric" autocomplete="off" placeholder="—" data-r="${esc(id)}" data-c="km" value="${v.km ? fmtNum(v.km) : ''}" aria-label="Kilómetros"><span>km</span><span>o</span><input class="num-in m" inputmode="numeric" autocomplete="off" placeholder="—" data-r="${esc(id)}" data-c="months" value="${v.months || ''}" aria-label="Meses"><span>meses</span></span>`;
    $w('#arep').innerHTML = `<div class="gh">Volver a avisar (opcional)</div><div class="grp">${el.length ? el.map(p => `<div class="row col"><b>${esc(p.name)}</b>${par(p.id, mk.get(p.id))}</div>`).join('') : `<div class="row col">${par('propio', propio)}</div>`}</div><div class="gf">Cuenta desde este apunte y avisa lo que llegue antes. Déjalo vacío si no quieres aviso.</div>`;
    $w('#arep').querySelectorAll('[data-r]').forEach(i => i.oninput = () => { const g = i.dataset.r === 'propio' ? propio : mk.get(i.dataset.r), n = numero(i.value); g[i.dataset.c] = Number.isFinite(n) ? n : ''; });
  };
  // Al apuntar neumáticos nuevos o una rotación se marca solo su mantenimiento (se puede desmarcar)
  let auto = '';
  const autoNeu = () => {
    const on = $w('#aneu').checked; $w('#aneub').hidden = !on; if (o) return;
    if (auto) mk.delete(auto); auto = ''; const k = on && OP_REC[val(w, 'ao')], p = k && planRec(carSel().id, k);
    if (p && !p.off && !mk.has(p.id)) { elegirPlan(p); auto = p.id; } pintaPlanes();
  };
  const pinta = () => {
    const c = carSel(), u = ultimaLectura(S.log.filter(e => e.id !== id), c.id); if (tipo !== 'seguro') $w('#akm').textContent = u ? `Última lectura: ${fmtKm(u.km)} (${fmtFecha(u.date)}).` : '';
    if (tipo === 'itv') {
      const mala = /desf|neg/.test(val(w, 'ar')), f = val(w, 'ad'), v = vigenteITV({ log: S.log.filter(e => e.id !== id && e.date < f) }, c);
      if (!nextTocado) $w('#ax').value = !Fechas.valida(f) ? '' : mala ? Fechas.meses(2, f) : proximaITV(c.type, c.mat, f, v ? v.next : c.itv0);
      $w('#ainfo').textContent = mala ? 'Plazo de dos meses para reparar y volver a pasarla.' : c.mat ? 'Fecha calculada con la normativa española según la antigüedad. Compruébala con la pegatina.' : 'Pon la fecha de matriculación del vehículo para calcularla automáticamente.';
    }
    if (tipo === 'seguro') $w('#ainfo').textContent = 'El vencimiento es opcional. Si lo pagas a plazos, pon la prima total del año.';
  };
  const pintaDocs = () => {
    const e = $w('#adocs'); if (!e) return; const ya = o ? S.files.filter(f => f.ev === o.id && !quitar.has(f.id)) : [];
    e.innerHTML = ya.map(f => `<div class="row"><button class="minus" data-q="${esc(f.id)}" aria-label="Quitar">−</button><span class="tx"><b>${esc(f.name)}</b></span></div>`).join('') + docs.map((f, i) => `<div class="row"><button class="minus" data-n="${i}" aria-label="Quitar">−</button><span class="tx"><b>${esc(f.name)}</b><small>Nuevo</small></span></div>`).join('') + `<label class="row acc fl">${ico('mas', 'var(--ac)')}<span class="tx"><b>Añadir foto o PDF</b></span><input type="file" accept="image/*,application/pdf" multiple></label>`;
    e.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { quitar.add(b.dataset.q); pintaDocs(); }); e.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { docs.splice(+b.dataset.n, 1); pintaDocs(); });
    e.querySelector('input').onchange = async ev => { const ok = $w('#sho'); ok.disabled = true; for (const f of [...ev.target.files]) { try { docs.push(await ARCH.preparar(f)); } catch (x) { errorHoja(w, x.message); } } ok.disabled = false; pintaDocs(); };
  };
  w.querySelectorAll('input,select').forEach(i => i.addEventListener('input', () => { if (i.id === 'ax') nextTocado = true; pinta(); if (i.id === 'aca') { mk.clear(); auto = ''; pintaPlanes(); } if (tipo === 'taller' && ['aca', 'aneu', 'ao'].includes(i.id)) autoNeu(); }));
  if (o) $w('#adel').onclick = async () => { closeModal(); if (await confirmar('¿Eliminar este apunte?', 'También se borran sus documentos. Los avisos se recalculan.', 'Eliminar', 1)) { borrar('log', o.id); render(); } };
  pinta(); pintaPlanes(); pintaDocs();
}

/* ───── Vehículo: datos y ficha técnica ───── */
function editorCoche(id) {
  const o = id ? coche(id) : null, d = o || { type: 'turismo', fuel: 'gasolina', color: PALETA[S.cars.length % PALETA.length] }, st = { color: colorOk(d.color), photo: fotoOk(d.photo) }, hoy = Fechas.hoy();
  const hayItv = o && vigenteITV(S, o), haySeg = o && vigenteSeguro(S, o);
  const w = hoja(o ? 'Editar vehículo' : 'Nuevo vehículo', `<div class="avedit"><span id="cph"></span><div id="crec" hidden></div><div class="bar" id="cbar"><label class="lnk fl"><span id="cfl"></span><input type="file" accept="image/*" id="cf"></label><button class="lnk rojo" id="cq">Quitar</button></div></div>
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
  w.querySelector('#cf').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { await encuadrar(w, f, u => { if (u) st.photo = u; upd(); }); } catch (x) { errorHoja(w, x.message); } };
  if (o) w.querySelector('#cdel').onclick = async () => { closeModal(); if (await confirmar(`¿Eliminar «${o.name}»?`, 'Se borran también sus apuntes, avisos y documentos, en todos los dispositivos. Si lo has vendido, es mejor archivarlo.', 'Eliminar', 1)) { borrar('cars', o.id); SUB = null; render(); } };
  upd();
}
/* Encuadre de la foto (16:9): arrastrar para mover, pellizcar o usar la barra para acercar */
async function encuadrar(w, file, fin) {
  const l = await ARCH.lienzo(file, 1800), caja = w.querySelector('#crec'), vista = w.querySelector('#cph'), barra = w.querySelector('#cbar'), ok = w.querySelector('#sho');
  caja.innerHTML = `<div class="crop"><img alt="" draggable="false"></div><input type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom"><small class="mu">Arrastra para encuadrar y usa la barra para acercar</small><div class="bar"><button class="lnk" data-x="0">Cancelar</button><button class="lnk b" data-x="1">Usar foto</button></div>`;
  caja.hidden = false; vista.hidden = barra.hidden = true; ok.disabled = true;
  const vp = caja.querySelector('.crop'), im = vp.querySelector('img'), zr = caja.querySelector('input'), W = vp.clientWidth, H = vp.clientHeight, k0 = Math.max(W / l.width, H / l.height); im.src = l.toDataURL('image/jpeg', .85);
  let z = 1, x = (W - l.width * k0) / 2, y = (H - l.height * k0) / 2, prev = null; const dedos = new Map();
  const pinta = () => { const k = k0 * z; x = Math.min(0, Math.max(W - l.width * k, x)); y = Math.min(0, Math.max(H - l.height * k, y)); im.style.width = l.width * k + 'px'; im.style.height = l.height * k + 'px'; im.style.transform = `translate(${x}px,${y}px)`; zr.value = z; };
  const zoom = (n, px, py) => { n = Math.min(4, Math.max(1, n)); x = px - (px - x) * n / z; y = py - (py - y) * n / z; z = n; pinta(); };
  const est = () => { const p = [...dedos.values()], r = vp.getBoundingClientRect(), n = p.length; return n ? { n, x: p.reduce((a, q) => a + q.x, 0) / n - r.left, y: p.reduce((a, q) => a + q.y, 0) / n - r.top, d: n > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 } : null; };
  vp.onpointerdown = e => { e.preventDefault(); try { vp.setPointerCapture(e.pointerId); } catch (_) {} dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); prev = est(); };
  vp.onpointermove = e => { if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); const a = est(); if (prev && a.n === prev.n) { x += a.x - prev.x; y += a.y - prev.y; if (a.n > 1 && prev.d) zoom(z * a.d / prev.d, a.x, a.y); else pinta(); } prev = a; };
  vp.onpointerup = vp.onpointercancel = e => { dedos.delete(e.pointerId); prev = est(); };
  zr.oninput = () => zoom(+zr.value, W / 2, H / 2); pinta();
  caja.querySelectorAll('[data-x]').forEach(b => b.onclick = () => {
    let u = ''; if (b.dataset.x === '1') { const k = k0 * z, c = document.createElement('canvas'); c.width = 960; c.height = 540; c.getContext('2d').drawImage(l, -x / k, -y / k, W / k, H / k, 0, 0, 960, 540); u = c.toDataURL('image/jpeg', .8); }
    caja.hidden = true; caja.innerHTML = ''; vista.hidden = barra.hidden = false; ok.disabled = false; fin(u);
  });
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
  const t = pref0('tema') || 'auto', ac = ACENTOS[pref0('color')] ? pref0('color') : 'azul', tam = S.files.reduce((a, f) => a + (f.size || 0), 0);
  let h = seccion('Vehículos', cochesTodos().map(c => `<button class="row" data-id="${esc(c.id)}" onclick="editorCoche(this.dataset.id)">${avatar(c, 40)}<span class="tx"><b>${esc(c.name)}</b><small>${esc([c.plate, c.old ? 'Archivado' : ''].filter(Boolean).join(' · ')) || 'Sin matrícula'}</small></span>${CHEV}</button>`).join('') + `<button class="row acc" onclick="editorCoche()">${ico('mas', 'var(--ac)')}<span class="tx"><b>Añadir vehículo</b></span></button>`);
  h += seccion('Personalización', `<div class="row col"><span>Tema</span><div class="picks">${TEMAS.map(([v, l]) => `<button class="${t === v ? 'on' : ''}" aria-pressed="${t === v}" onclick="ajustar('tema','${v}')">${l}</button>`).join('')}</div></div>
    <div class="row col"><span>Color principal</span><div class="acs">${Object.entries(ACENTOS).map(([k, a]) => `<button class="${ac === k ? 'on' : ''}" aria-pressed="${ac === k}" style="--c:${a[0]}" onclick="ajustar('color','${k}')"><i></i><small>${a[2]}</small></button>`).join('')}</div></div>
    <div class="row"><span class="tx">Pestaña al abrir la app</span><select onchange="pref.set('inicio',this.value)" aria-label="Pestaña al abrir la app">${Object.entries(TITULOS).filter(x => x[0] !== 'ajustes').map(([v, l]) => `<option value="${v}"${(pref0('inicio') || 'garaje') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
    <button class="row" onclick="editorPanel()">${ico('ajustar', '#5856D6')}<span class="tx">Panel de cada vehículo<small>Indicadores, secciones, orden y gráfica</small></span>${CHEV}</button>`, 'Se guarda solo en este dispositivo: cada persona del hogar elige lo suyo.');
  h += seccion('Datos', `<button class="row" onclick="downloadFile('garaje.csv',csv(S),'text/csv')">${ico('descarga', '#34C759')}<span class="tx">Exportar a Excel (CSV)</span>${CHEV}</button><button class="row" onclick="copiaSalida()">${ico('descarga', '#007AFF')}<span class="tx">Guardar copia de seguridad</span>${CHEV}</button><label class="row fl">${ico('subir', '#FF9500')}<span class="tx">Recuperar una copia</span>${CHEV}<input type="file" accept=".json,application/json" onchange="copiaEntrada(this)"></label>`, `La copia va cifrada e incluye todo menos los documentos adjuntos.${tam ? ` Los documentos ocupan ${fmtNum(Math.max(.1, tam / 1e6), 1)} MB.` : ''}`);
  h += seccion('Otras apps del hogar', `<a class="row" href="../gastos/">${ico('gasto', '#34C759')}<span class="tx">Gastos</span>${CHEV}</a><a class="row" href="../tareas/">${ico('casa', '#30B0C7')}<span class="tx">Tareas de casa</span>${CHEV}</a>`, 'Misma cuenta, mismo hogar y misma contraseña del hogar.');
  h += seccion('', `<button class="row" onclick="abrir('seguridad')">${ico('candado', '#FF3B30')}<span class="tx">Seguridad y sincronización</span><span class="mu">${esc(SINC_TXT())}</span>${CHEV}</button>`);
  h += seccion('', `<button class="row" onclick="verNotas()">${ico('estrella', '#FF2D55')}<span class="tx">Notas de la versión</span><span class="mu">${VERSION_APP}</span>${CHEV}</button>`);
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

/* ───── Notas de la versión: salen solas la primera vez que se abre la app con cada versión ─────
 * Al publicar: añade la nueva al principio y cambia VERSION_APP y VERSION en sw.js. */
const NOTAS = [
  { v: '1.0', d: '2026-12-27', items: [
    ['🚗', 'Un panel para cada coche', 'Garaje recuerda el último que abriste. Con «Vehículos», arriba a la izquierda, vuelves a la lista.'],
    ['🔧', 'Visitas al taller completas', 'Los neumáticos se apuntan dentro de la visita. En el panel puedes deslizar la lista para ver todo el historial.'],
    ['🧰', 'Tus propias revisiones', 'Añade las que quieras, en casa o en el taller, cada X meses o kilómetros. Con todos los vehículos a la vez solo ves lo vencido.'],
    ['📈', 'Kilometraje y gastos', 'Cada apunte con kilómetros añade un punto a la gráfica. Historial y Gastos se filtran por coche.'],
    ['🎨', 'A tu gusto', 'Elige tema, color, pestaña inicial y qué se ve en el panel en Ajustes › Personalización.'],
    ['🔒', 'Tus datos se conservan', 'Actualizar la app no borra nada de lo que has apuntado.'],
  ] },
];
function verNotas(auto) {
  const vistas = () => pref.set('notas', VERSION_APP);
  const w = modal(`<div class="news"><div class="nh"><div class="nico">🚗</div><h2>${auto ? 'Novedades' : 'Notas de la versión'}</h2></div>${(auto ? NOTAS.slice(0, 1) : NOTAS).map(n => `<p class="nv">Versión ${n.v} · ${fmtFecha(n.d)}</p>${n.items.map(([e, t, x]) => `<div class="ni"><span class="ne">${e}</span><span><b>${esc(t)}</b><small>${esc(x)}</small></span></div>`).join('')}`).join('')}<button class="bt big w" id="nok">${auto ? 'Continuar' : 'Cerrar'}</button></div>`, vistas);
  w.querySelector('.md').classList.add('wide', 'newsmd'); w.querySelector('#nok').onclick = () => { vistas(); closeModal(); };
}
/* Se dan por vistas al cerrarlas, no al mostrarlas: la app puede recargarse sola justo después de actualizarse */
function notasSiToca() { if (pref0('notas') !== VERSION_APP) setTimeout(() => { if (!$('#app').hidden && !$('#mdw')) verNotas(true); }, 450); }
