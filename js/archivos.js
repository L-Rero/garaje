/* Adjuntos (fotos y PDF). Cada archivo se cifra en el dispositivo con su propia clave aleatoria (AES-256-GCM).
 * La clave se guarda en S.files, dentro de los datos cifrados del hogar; el contenido cifrado, en la tabla garaje_files
 * y en este dispositivo («gf-<id>») para verlo sin conexión. «gf-index» lista lo que hay guardado aquí. */
const ARCH = (() => {
  const MAX = 8e6, MIMES = ['image/jpeg', 'application/pdf'];
  let sucio = true, ultima = 0, ocupado = false, avisado = false;
  const nube = () => DEV.d && DEV.d.mode === 'sync' && SYNC.client();
  // Los cambios del índice van en cola para que no se pisen
  let cola = Promise.resolve();
  const indice = fn => cola = cola.then(async () => { const a = new Set(await IDB.get('gf-index') || []); fn(a); await IDB.set('gf-index', [...a]); }).catch(e => console.warn('índice', e));
  const guardarLocal = async (id, e) => { await IDB.set('gf-' + id, e); await indice(a => a.add(id)); };
  const quitarLocal = async id => { await IDB.del('gf-' + id); await indice(a => a.delete(id)); };
  const clave = k => crypto.subtle.importKey('raw', CR.unb64(k), 'AES-GCM', false, ['encrypt', 'decrypt']);

  /* Lienzo con la imagen reducida (lado mayor ≤ max) */
  function lienzo(file, max) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c); };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('No se pudo leer la imagen.')); }; img.src = url;
    });
  }
  /* Prepara un archivo elegido: las fotos se pasan a JPEG de 2000 px como mucho; los PDF se dejan igual */
  async function preparar(file) {
    if (/^image\//.test(file.type)) {
      const c = await lienzo(file, 2000), b = await new Promise(r => c.toBlob(r, 'image/jpeg', .82)); if (!b) throw new Error('No se pudo leer la imagen.');
      return { name: (file.name || 'Foto').replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', bytes: await b.arrayBuffer() };
    }
    const bytes = await file.arrayBuffer(), cab = new TextDecoder('latin1').decode(bytes.slice(0, 1024));
    if (!cab.includes('%PDF-')) throw new Error('Solo se pueden adjuntar fotos y PDF.');
    if (bytes.byteLength > MAX) throw new Error('El PDF ocupa más de 8 MB.');
    return { name: file.name || 'Documento.pdf', mime: 'application/pdf', bytes };
  }
  /* Cifra y guarda. Devuelve los datos para S.files (sin añadirlos todavía) */
  async function guardar(p, extra) {
    const id = uid() + uid(), k = CR.b64(CR.rand(32)), iv = CR.rand(12);
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await clave(k), p.bytes);
    await guardarLocal(id, { iv: CR.b64(iv), data: CR.b64(ct) }); sucio = true;
    return Object.assign({ id, k, name: p.name.slice(0, 120), mime: p.mime, size: p.bytes.byteLength, date: Fechas.hoy() }, extra);
  }
  async function abrir(f) {
    let e = await IDB.get('gf-' + f.id);
    if (!e) {
      if (!nube()) throw new Error('Este archivo no está en el dispositivo.');
      const { data, error } = await SYNC.client().from('garaje_files').select('iv,data').eq('household_id', DEV.d.hh.id).eq('file_id', f.id).maybeSingle();
      if (error) throw new Error(ERR(error)); if (!data) throw new Error('Aún no se ha subido desde el otro dispositivo.');
      e = data; await guardarLocal(f.id, e).catch(() => {});
    }
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: CR.unb64(e.iv) }, await clave(f.k), CR.unb64(e.data));
    return new Blob([pt], { type: MIMES.includes(f.mime) ? f.mime : 'application/octet-stream' });
  }
  function olvidar(ids) { ids.forEach(id => quitarLocal(id).catch(() => {})); sucio = true; }
  /* Tras cada sincronización correcta: sube lo que falte y borra lo que se haya borrado */
  async function sincronizar() {
    if (!nube() || ocupado || (!sucio && Date.now() - ultima < 6e5)) return;
    ocupado = true; sucio = false; ultima = Date.now();
    try {
      const sb = SYNC.client(), hh = DEV.d.hh.id;
      const { data, error } = await sb.from('garaje_files').select('file_id').eq('household_id', hh); if (error) throw error;
      const hay = new Set(data.map(x => x.file_id)), quiero = new Set(S.files.map(f => f.id));
      for (const f of S.files) {
        if (hay.has(f.id)) continue; const e = await IDB.get('gf-' + f.id); if (!e) continue;
        const { error: e1 } = await sb.from('garaje_files').insert({ household_id: hh, file_id: f.id, iv: e.iv, data: e.data });
        if (e1 && e1.code !== '23505') {
          if (/files_quota/.test(e1.message)) { if (!avisado) { avisado = true; toast('El hogar ha llegado al límite de 150 MB en documentos. Los nuevos se quedan solo en este dispositivo.', 8000); } break; }
          throw e1;
        }
      }
      const fuera = [...hay].filter(id => !quiero.has(id) && S.del[id]);
      if (fuera.length) { const { error: e2 } = await sb.from('garaje_files').delete().eq('household_id', hh).in('file_id', fuera); if (e2) throw e2; }
      for (const id of await IDB.get('gf-index') || []) if (S.del[id] && !S.files.some(f => f.id === id)) await quitarLocal(id);
    } catch (e) { console.warn('archivos', e); sucio = true; }
    ocupado = false;
  }
  return { preparar, guardar, abrir, olvidar, sincronizar, lienzo };
})();
