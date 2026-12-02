/**
 * Spicy's Lucky Wheel — storage.js
 * Persistencia local en el navegador:
 *  - localStorage → configuración y estadísticas (JSON pequeño).
 *  - IndexedDB    → imágenes cargadas (Blobs), sin el límite de ~5 MB de localStorage.
 *
 * Referencias de imagen usadas en la configuración:
 *  - "asset:ruta/relativa.svg" → archivo del repositorio (funciona en GitHub Pages).
 *  - "idb:<id>"                → imagen cargada y guardada en IndexedDB de ESTE navegador.
 *  - "https://…"               → imagen remota (opcional).
 *
 * Importante: todo vive en el navegador/dispositivo donde se guardó. No se sincroniza
 * entre dispositivos ni se sube al repositorio. Usa Exportar/Importar JSON para moverlo.
 */
(function () {
  'use strict';
  const SW = window.SW;

  const CONFIG_KEY = 'spicys-wheel:config:v1';
  const STATS_KEY = 'spicys-wheel:stats:v1';
  const DB_NAME = 'spicys-wheel';
  const DB_STORE = 'images';
  const ALLOWED = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
  const MAX_BYTES = 10 * 1024 * 1024;
  const MAX_SIDE = 1400; // px — las imágenes más grandes se reducen
  const HISTORY_CAP = 10000;

  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

  function deepMerge(base, over) {
    const out = Object.assign({}, base);
    if (!isObj(over)) return out;
    for (const k of Object.keys(over)) {
      if (isObj(base[k]) && isObj(over[k])) out[k] = deepMerge(base[k], over[k]);
      else if (over[k] !== undefined) out[k] = over[k];
    }
    return out;
  }

  /* ---------------- Normalización ---------------- */

  /** v1.0 usaba personajes provisionales en SVG; v1.1 usa los oficiales en PNG. */
  const migrateRef = (ref) =>
    typeof ref === 'string' ? ref.replace(/^asset:assets\/characters\/(gummi|chilli|sour)\.svg$/, 'asset:assets/characters/$1.png') : ref;

  function normalizePrize(p) {
    const o = Object.assign(
      { id: '', name: 'Premio', image: '', color: '#FFC72C', textColor: '', weight: 1, active: true, stock: null, imgScale: 1, imgX: 0, imgY: 0, winTitle: '¡GANASTE!' },
      isObj(p) ? p : {}
    );
    o.id = typeof o.id === 'string' && /^[\w-]{1,40}$/.test(o.id) ? o.id : SW.uid('p');
    o.name = String(o.name ?? '').slice(0, 48);
    o.winTitle = String(o.winTitle ?? '').slice(0, 24);
    o.image = migrateRef(o.image);
    o.image = isSafeRef(o.image) ? o.image : '';
    o.weight = Math.max(0, Math.min(100000, Number(o.weight) || 0));
    o.stock = o.stock === null || o.stock === '' || o.stock === undefined ? null : Math.max(0, Math.floor(Number(o.stock) || 0));
    o.active = !!o.active;
    o.imgScale = SW.clamp(Number(o.imgScale) || 1, 0.3, 2);
    o.imgX = SW.clamp(Number(o.imgX) || 0, -0.5, 0.5);
    o.imgY = SW.clamp(Number(o.imgY) || 0, -0.5, 0.5);
    if (!SW.color.isHex(o.color)) o.color = '#FFC72C';
    if (o.textColor && !SW.color.isHex(o.textColor)) o.textColor = '';
    return o;
  }

  function normalizeConfig(raw) {
    const base = SW.clone(SW.DEFAULT_CONFIG);
    const cfg = deepMerge(base, isObj(raw) ? raw : {});
    const list = isObj(raw) && Array.isArray(raw.prizes) ? raw.prizes : base.prizes;
    const seen = new Set();
    cfg.prizes = list.slice(0, 40).map(normalizePrize).map((p) => {
      while (seen.has(p.id)) p.id = SW.uid('p');
      seen.add(p.id);
      return p;
    });
    for (const k of Object.keys(base.colors)) if (!SW.color.isHex(cfg.colors[k])) cfg.colors[k] = base.colors[k];
    if (!SW.FONTS.display.includes(cfg.fonts.display)) cfg.fonts.display = base.fonts.display;
    if (!SW.FONTS.body.includes(cfg.fonts.body)) cfg.fonts.body = base.fonts.body;
    const w = cfg.wheel;
    w.size = SW.clamp(Number(w.size) || 100, 50, 115);
    w.spinDuration = SW.clamp(Number(w.spinDuration) || 6, 2, 15);
    w.turns = Math.round(SW.clamp(Number(w.turns) || 6, 2, 20));
    w.minSegments = Math.round(SW.clamp(Number(w.minSegments) || 1, 1, 16));
    const c = cfg.celebration;
    c.rainIntensity = SW.clamp(Number(c.rainIntensity) || 6, 1, 10);
    c.duration = SW.clamp(Number(c.duration) || 4.5, 2, 10);
    cfg.sound.volume = SW.clamp(Number(cfg.sound.volume), 0, 1);
    if (Number.isNaN(cfg.sound.volume)) cfg.sound.volume = 0.7;
    cfg.ui.idleSeconds = Math.round(SW.clamp(Number(cfg.ui.idleSeconds) || 0, 0, 3600));
    if (!/^\d{4,8}$/.test(String(cfg.admin.pin))) cfg.admin.pin = base.admin.pin;
    cfg.brand.logo = migrateRef(cfg.brand.logo);
    if (!isSafeRef(cfg.brand.logo)) cfg.brand.logo = '';
    for (const k of Object.keys(base.brand.characters)) {
      cfg.brand.characters[k] = migrateRef(cfg.brand.characters[k]);
      if (!isSafeRef(cfg.brand.characters[k])) cfg.brand.characters[k] = '';
    }
    for (const k of ['wordmark', 'title', 'subtitle', 'invite', 'welcomeTitle', 'welcomeText'])
      cfg.brand[k] = String(cfg.brand[k] ?? '').slice(0, 140);
    cfg.version = 1;
    cfg.presetRev = SW.PRESET_REV;
    return cfg;
  }

  /** Solo se aceptan referencias conocidas (evita javascript:, rutas absolutas raras, etc.). */
  function isSafeRef(ref) {
    if (!ref) return true;
    if (typeof ref !== 'string') return false;
    if (ref.startsWith('idb:')) return /^idb:[\w-]{1,60}$/.test(ref);
    if (ref.startsWith('asset:')) return isSafeAssetPath(ref.slice(6));
    if (ref.startsWith('https://')) return /^https:\/\/[^\s"'<>]+$/i.test(ref);
    return false;
  }
  function isSafeAssetPath(p) {
    return /^[\w\-./ %]+\.(png|jpe?g|webp|svg|gif)$/i.test(p) && !p.startsWith('/') && !p.includes('..') && !p.includes('//');
  }

  /* ---------------- localStorage ---------------- */

  function readLS(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.warn('[storage] No se pudo leer', key, e);
      return null;
    }
  }
  function writeLS(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('[storage] No se pudo guardar', key, e);
      return false;
    }
  }

  function loadConfig() {
    let raw = readLS(CONFIG_KEY);
    // Configuración guardada de una predeterminada anterior → usar la nueva oficial.
    if (raw && (Number(raw.presetRev) || 0) < SW.PRESET_REV) {
      console.info('[storage] Nueva configuración predeterminada (rev ' + SW.PRESET_REV + '): se reemplaza la guardada.');
      raw = null;
    }
    const cfg = normalizeConfig(raw);
    if (!raw) saveConfig(cfg);
    return cfg;
  }
  const saveConfig = (cfg) => writeLS(CONFIG_KEY, cfg);
  function resetConfig() {
    try { localStorage.removeItem(CONFIG_KEY); } catch (e) { /* ignore */ }
    return normalizeConfig(null);
  }

  function normalizeStats(raw) {
    const s = isObj(raw) ? raw : {};
    const history = Array.isArray(s.history)
      ? s.history
          .filter((h) => isObj(h) && Number.isFinite(h.t))
          .map((h) => ({ t: h.t, id: String(h.id || ''), name: String(h.name || '').slice(0, 48) }))
      : [];
    return { spins: Math.max(Number(s.spins) || 0, history.length), history: history.slice(-HISTORY_CAP) };
  }
  const loadStats = () => normalizeStats(readLS(STATS_KEY));
  const saveStats = (st) => writeLS(STATS_KEY, st);
  function recordResult(stats, prize) {
    stats.spins += 1;
    stats.history.push({ t: Date.now(), id: prize.id, name: prize.name });
    if (stats.history.length > HISTORY_CAP) stats.history.splice(0, stats.history.length - HISTORY_CAP);
    saveStats(stats);
    return stats;
  }
  function resetStats() {
    const s = { spins: 0, history: [] };
    saveStats(s);
    return s;
  }
  /** Conteo por premio (agrupa por nombre para que sea legible en el historial). */
  function countByPrize(stats) {
    const map = new Map();
    for (const h of stats.history) {
      const key = h.id + '|' + h.name;
      const e = map.get(key) || { id: h.id, name: h.name, count: 0 };
      e.count++;
      map.set(key, e);
    }
    return [...map.values()].sort((a, b) => b.count - a.count);
  }

  /* ---------------- IndexedDB (imágenes) ---------------- */

  let dbPromise = null;
  function db() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('IndexedDB no está disponible en este navegador.'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(DB_STORE)) req.result.createObjectStore(DB_STORE, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    dbPromise.catch(() => (dbPromise = null));
    return dbPromise;
  }
  function run(mode, fn) {
    return db().then(
      (d) =>
        new Promise((resolve, reject) => {
          const tx = d.transaction(DB_STORE, mode);
          const req = fn(tx.objectStore(DB_STORE));
          let result;
          if (req) req.onsuccess = () => (result = req.result);
          tx.oncomplete = () => resolve(result);
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error || new Error('Transacción cancelada (¿espacio insuficiente?)'));
        })
    );
  }

  const urlCache = new Map(); // id → objectURL
  const imgCache = new Map(); // ref → Promise<HTMLImageElement|null>

  function invalidate(id) {
    if (urlCache.has(id)) {
      URL.revokeObjectURL(urlCache.get(id));
      urlCache.delete(id);
    }
    imgCache.delete('idb:' + id);
  }

  function guessType(name) {
    const ext = (name.split('.').pop() || '').toLowerCase();
    return { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml' }[ext] || '';
  }

  /**
   * Limpia un SVG: elimina scripts, foreignObject, manejadores on*, enlaces externos
   * y @import. Además garantiza width/height para que se dibuje bien en canvas.
   */
  function sanitizeSVG(text) {
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    const svg = doc.documentElement;
    if (!svg || svg.localName !== 'svg' || doc.getElementsByTagName('parsererror').length) {
      throw new Error('El archivo SVG no es válido.');
    }
    const banned = new Set(['script', 'foreignobject', 'iframe', 'object', 'embed', 'link', 'meta', 'audio', 'video', 'canvas', 'animate', 'set', 'handler', 'listener']);
    const safeHref = (v) => v.startsWith('#') || /^data:image\/(png|jpe?g|webp|gif);/.test(v);
    const badUrl = /url\(\s*['"]?\s*(?!#|data:image\/(png|jpe?g|webp|gif);)[^)]*\)/gi;
    for (const el of Array.from(doc.querySelectorAll('*'))) {
      const name = el.localName.toLowerCase();
      if (banned.has(name)) {
        el.remove();
        continue;
      }
      for (const a of Array.from(el.attributes)) {
        const an = a.name.toLowerCase();
        const v = a.value.trim().toLowerCase();
        if (an.startsWith('on')) el.removeAttribute(a.name);
        else if ((an === 'href' || an.endsWith(':href') || an === 'src') && !safeHref(v)) el.removeAttribute(a.name);
        else if (/javascript:|vbscript:/i.test(v)) el.removeAttribute(a.name);
        else if (badUrl.test(a.value)) el.setAttribute(a.name, a.value.replace(badUrl, 'none'));
        badUrl.lastIndex = 0;
      }
      if (name === 'style') el.textContent = el.textContent.replace(/@import[^;]*;?/gi, '').replace(badUrl, 'none');
    }
    const w = svg.getAttribute('width'), h = svg.getAttribute('height');
    if (!w || !h || /%/.test(w) || /%/.test(h)) {
      const vb = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
      const ok = vb.length === 4 && vb[2] > 0 && vb[3] > 0;
      svg.setAttribute('width', ok ? String(vb[2]) : '512');
      svg.setAttribute('height', ok ? String(vb[3]) : '512');
    }
    return new XMLSerializer().serializeToString(doc);
  }

  async function downscale(blob, type) {
    let bmp;
    try {
      bmp = await createImageBitmap(blob);
    } catch (e) {
      throw new Error('No se pudo leer la imagen. ¿El archivo está dañado?');
    }
    const max = Math.max(bmp.width, bmp.height);
    if (max <= MAX_SIDE) {
      bmp.close && bmp.close();
      return { blob, type };
    }
    const k = MAX_SIDE / max;
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close && bmp.close();
    const outType = type === 'image/jpeg' ? 'image/jpeg' : 'image/webp';
    const out = await new Promise((res) => c.toBlob(res, outType, 0.9));
    if (!out) return { blob, type };
    return { blob: out, type: out.type || outType };
  }

  async function processFile(file) {
    const type = (file.type || guessType(file.name)).toLowerCase();
    if (!ALLOWED.includes(type)) throw new Error('Formato no permitido. Usa PNG, JPG, WEBP o SVG.');
    if (file.size > MAX_BYTES) throw new Error('La imagen supera 10 MB. Usa una versión más liviana.');
    if (type === 'image/svg+xml') {
      const clean = sanitizeSVG(await file.text());
      return { blob: new Blob([clean], { type }), type };
    }
    return downscale(file, type);
  }

  const images = {
    async add(file) {
      const { blob, type } = await processFile(file);
      const rec = { id: SW.uid('img'), name: String(file.name || 'imagen').slice(0, 80), type, size: blob.size, blob, created: Date.now() };
      await run('readwrite', (s) => s.put(rec));
      return 'idb:' + rec.id;
    },
    /** Reemplaza el archivo conservando el id: todos los usos se actualizan solos. */
    async replace(id, file) {
      const old = await images.get(id);
      if (!old) throw new Error('La imagen ya no existe.');
      const { blob, type } = await processFile(file);
      await run('readwrite', (s) => s.put(Object.assign({}, old, { name: String(file.name || old.name).slice(0, 80), type, size: blob.size, blob, created: Date.now() })));
      invalidate(id);
    },
    get: (id) => run('readonly', (s) => s.get(id)),
    list: () => run('readonly', (s) => s.getAll()).then((l) => (l || []).sort((a, b) => b.created - a.created)),
    async remove(id) {
      await run('readwrite', (s) => s.delete(id));
      invalidate(id);
    },
    put: (rec) => run('readwrite', (s) => s.put(rec)).then(() => invalidate(rec.id)),
  };

  /** Convierte una referencia en URL utilizable por <img> o canvas. */
  async function resolve(ref) {
    if (!ref || !isSafeRef(ref)) return null;
    if (ref.startsWith('asset:')) return encodeURI(ref.slice(6));
    if (ref.startsWith('https://')) return ref;
    const id = ref.slice(4);
    if (urlCache.has(id)) return urlCache.get(id);
    try {
      const rec = await images.get(id);
      if (!rec || !rec.blob) return null;
      const url = URL.createObjectURL(rec.blob);
      urlCache.set(id, url);
      return url;
    } catch (e) {
      console.warn('[storage] No se pudo leer la imagen', id, e);
      return null;
    }
  }

  /** Carga (y cachea) un HTMLImageElement a partir de una referencia. */
  function loadImage(ref) {
    if (!ref) return Promise.resolve(null);
    if (imgCache.has(ref)) return imgCache.get(ref);
    const p = resolve(ref).then((url) =>
      url
        ? new Promise((res) => {
            const im = new Image();
            im.decoding = 'async';
            if (ref.startsWith('https://')) im.crossOrigin = 'anonymous';
            im.onload = () => res(im);
            im.onerror = () => {
              imgCache.delete(ref);
              res(null);
            };
            im.src = url;
          })
        : null
    );
    imgCache.set(ref, p);
    return p;
  }

  /* ---------------- Exportar / Importar ---------------- */

  const blobToDataURL = (blob) =>
    new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = () => rej(r.error);
      r.readAsDataURL(blob);
    });

  function dataURLToBlob(url) {
    const m = /^data:(image\/(?:png|jpeg|webp|svg\+xml));base64,([A-Za-z0-9+/=\s]+)$/.exec(url || '');
    if (!m) return null;
    const bin = atob(m[2].replace(/\s/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: m[1] });
  }

  async function exportData(cfg, { includeStats = false } = {}) {
    let recs = [];
    try { recs = await images.list(); } catch (e) { console.warn(e); }
    const imgs = [];
    for (const r of recs) imgs.push({ id: r.id, name: r.name, type: r.type, data: await blobToDataURL(r.blob) });
    const payload = {
      format: 'spicys-lucky-wheel',
      version: 1,
      exportedAt: new Date().toISOString(),
      config: cfg,
      images: imgs,
    };
    if (includeStats) payload.stats = loadStats();
    return JSON.stringify(payload, null, 2);
  }

  async function importData(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      throw new Error('El archivo no es un JSON válido.');
    }
    if (!isObj(data) || data.format !== 'spicys-lucky-wheel' || !isObj(data.config)) {
      throw new Error("Este archivo no es una configuración de Spicy's Lucky Wheel.");
    }
    let imported = 0;
    for (const im of Array.isArray(data.images) ? data.images : []) {
      if (!isObj(im) || !/^[\w-]{1,60}$/.test(im.id || '')) continue;
      let blob = dataURLToBlob(im.data);
      if (!blob) continue;
      if (blob.type === 'image/svg+xml') {
        try {
          blob = new Blob([sanitizeSVG(await blob.text())], { type: 'image/svg+xml' });
        } catch (e) {
          continue;
        }
      }
      await images.put({ id: im.id, name: String(im.name || 'imagen').slice(0, 80), type: blob.type, size: blob.size, blob, created: Date.now() });
      imported++;
    }
    const cfg = normalizeConfig(data.config);
    saveConfig(cfg);
    if (isObj(data.stats)) saveStats(normalizeStats(data.stats));
    return { config: cfg, images: imported, stats: isObj(data.stats) };
  }

  SW.storage = {
    loadConfig, saveConfig, resetConfig, normalizeConfig, normalizePrize,
    loadStats, saveStats, recordResult, resetStats, countByPrize,
    images, resolve, loadImage, invalidate, sanitizeSVG,
    exportData, importData, isSafeRef, isSafeAssetPath,
    ALLOWED,
  };
  SW.loadImage = loadImage;
})();
