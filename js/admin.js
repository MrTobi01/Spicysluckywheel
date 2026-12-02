/**
 * Spicy's Lucky Wheel — admin.js
 * Panel de administración (se abre con PIN desde el botón de engranaje).
 *  - Premios: crear, editar, eliminar, ordenar, activar, pesos, cantidades, colores, imagen y encuadre.
 *  - Apariencia, giro, celebración, sonido y modo público (campos con data-bind).
 *  - Biblioteca de imágenes (IndexedDB): cargar, reemplazar, eliminar.
 *  - Estadísticas: conteos, registro con fecha y hora, CSV, reinicio.
 *  - Datos: guardar, exportar/importar JSON, PIN, restaurar.
 * Cada cambio se aplica en vivo a la ruleta y se guarda automáticamente.
 */
(function () {
  'use strict';
  const SW = window.SW;
  const S = SW.storage;
  const esc = SW.escapeHTML;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  let app = null;
  let root = null;
  let tab = 'prizes';
  let pickCb = null;
  let pickCurrent = '';

  const A = (SW.admin = {});

  /* ======================= Ciclo de vida ======================= */

  A.init = function (appApi) {
    app = appApi;
    root = $('#admin');

    $$('.admin-tabs [data-tab]', root).forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
    $('#adminClose').addEventListener('click', () => A.close());
    $('#adminSave').addEventListener('click', () => {
      app.saveNow(true);
    });

    fillFontSelects();
    bindFields();
    bindImageFields();
    bindPrizes();
    bindLibrary();
    bindStats();
    bindData();
    bindPicker();
    $('#appVersion').textContent = SW.VERSION;
  };

  A.open = function () {
    root.hidden = false;
    document.body.classList.add('admin-open');
    A.refresh();
    showTab(tab);
  };

  A.close = function () {
    app.saveNow();
    root.hidden = true;
    closePicker();
    document.body.classList.remove('admin-open');
  };

  A.isOpen = () => root && !root.hidden;

  A.refresh = function () {
    if (!A.isOpen()) return;
    fillFields();
    renderImageFields();
    renderPrizes();
    if (tab === 'images') renderLibrary();
    if (tab === 'stats') renderStats();
  };

  A.setSaveState = function (dirty) {
    const el = $('#saveState');
    if (!el) return;
    el.textContent = dirty ? 'Cambios sin guardar…' : 'Guardado';
    el.classList.toggle('is-dirty', !!dirty);
  };

  A.onStatsChange = function () {
    if (A.isOpen() && tab === 'stats') renderStats();
    if (A.isOpen() && tab === 'prizes') renderPrizes(); // las cantidades pueden haber cambiado
  };

  function showTab(name) {
    tab = name;
    $$('.admin-tabs [data-tab]', root).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
    $$('[data-panel]', root).forEach((p) => (p.hidden = p.dataset.panel !== name));
    $('.admin-body', root).scrollTop = 0;
    if (name === 'images') renderLibrary();
    if (name === 'stats') renderStats();
  }

  /* ======================= Campos genéricos ======================= */

  function fillFontSelects() {
    $('#fontDisplay').innerHTML = SW.FONTS.display.map((f) => `<option value="${esc(f)}" style="font-family:'${esc(f)}'">${esc(f)}</option>`).join('');
    $('#fontBody').innerHTML = SW.FONTS.body.map((f) => `<option value="${esc(f)}" style="font-family:'${esc(f)}'">${esc(f)}</option>`).join('');
  }

  function bindFields() {
    $$('[data-bind]', root).forEach((el) => {
      const path = el.dataset.bind;
      const evt = el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(evt, () => {
        let v;
        if (el.type === 'checkbox') v = el.checked;
        else if (el.type === 'range' || el.type === 'number') v = Number(el.value);
        else v = el.value;
        const rebuild = /^(wheel|colors|fonts)\./.test(path);
        app.update((cfg) => SW.setPath(cfg, path, v), { rebuild });
        updateOutput(path);
        if (path.startsWith('fonts.')) app.fontChanged();
        if (path === 'colors.primary' || path === 'colors.ink') renderPrizes();
      });
    });
  }

  function fillFields() {
    const cfg = app.config;
    $$('[data-bind]', root).forEach((el) => {
      const v = SW.getPath(cfg, el.dataset.bind);
      if (el.type === 'checkbox') el.checked = !!v;
      else el.value = v ?? '';
      updateOutput(el.dataset.bind);
    });
  }

  function updateOutput(path) {
    const out = $(`output[data-out="${path}"]`, root);
    if (!out) return;
    const v = Number(SW.getPath(app.config, path));
    if (v === 0 && out.dataset.zero) {
      out.textContent = out.dataset.zero;
      return;
    }
    const scaled = out.dataset.scale ? Math.round(v * Number(out.dataset.scale)) : v;
    out.textContent = scaled + (out.dataset.unit || '');
  }

  /* ======================= Campos de imagen (logo, personajes) ======================= */

  function bindImageFields() {
    $$('[data-image]', root).forEach((box) => {
      const path = box.dataset.image;
      box.addEventListener('click', (e) => {
        const act = e.target.closest('[data-act]')?.dataset.act;
        if (act === 'pick') {
          openPicker(SW.getPath(app.config, path), (ref) => {
            app.update((cfg) => SW.setPath(cfg, path, ref), { rebuild: false });
            renderImageFields();
          });
        } else if (act === 'clear') {
          app.update((cfg) => SW.setPath(cfg, path, ''), { rebuild: false });
          renderImageFields();
        }
      });
    });
  }

  function renderImageFields() {
    $$('[data-image]', root).forEach((box) => setThumb($('.img-thumb', box), SW.getPath(app.config, box.dataset.image), box.dataset.empty || 'Sin imagen'));
  }

  async function setThumb(el, ref, emptyText = 'Sin imagen') {
    if (!el) return;
    el.dataset.ref = ref || '';
    const url = ref ? await S.resolve(ref) : null;
    if (el.dataset.ref !== (ref || '')) return; // otra carga más reciente
    el.innerHTML = url ? `<img src="${esc(url)}" alt="" draggable="false">` : `<span>${esc(ref ? 'No disponible' : emptyText)}</span>`;
  }

  /* ======================= Premios ======================= */

  const NEW_COLORS = ['#E8262D', '#FFC72C', '#FF4F9A', '#9BD43A', '#1FB5A8', '#FF8A1F', '#7A2BD1', '#2A6FDB'];

  function bindPrizes() {
    const list = $('#prizeList');

    const onField = (e) => {
      const el = e.target;
      const f = el.dataset.f;
      if (!f) return;
      const card = el.closest('.prize-card');
      const id = card.dataset.id;
      app.update((cfg) => {
        const p = cfg.prizes.find((x) => x.id === id);
        if (!p) return;
        switch (f) {
          case 'name': p.name = el.value.slice(0, 48); break;
          case 'winTitle': p.winTitle = el.value.slice(0, 24); break;
          case 'weight': p.weight = Math.max(0, Number(el.value) || 0); break;
          case 'stock': p.stock = el.value === '' ? null : Math.max(0, Math.floor(Number(el.value) || 0)); break;
          case 'active': p.active = el.checked; break;
          case 'color':
            p.color = el.value;
                        $('.prize-thumb', card).style.background = el.value;
            break;
          case 'textAuto': {
            const tc = $('[data-f="textColor"]', card);
            p.textColor = el.checked ? '' : tc.value;
            tc.disabled = el.checked;
            break;
          }
          case 'textColor': p.textColor = el.value; break;
          case 'imgScale': p.imgScale = Number(el.value); break;
          case 'imgX': p.imgX = Number(el.value); break;
          case 'imgY': p.imgY = Number(el.value); break;
        }
      });
      if (['name', 'weight', 'stock', 'active', 'color'].includes(f)) updateProb();
    };
    list.addEventListener('input', onField);
    list.addEventListener('change', (e) => {
      if (e.target.type === 'checkbox') onField(e);
    });

    list.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const card = btn.closest('.prize-card');
      const id = card.dataset.id;
      const cfg = app.config;
      const idx = cfg.prizes.findIndex((p) => p.id === id);
      if (idx < 0) return;
      const act = btn.dataset.act;
      if (act === 'image') {
        openPicker(cfg.prizes[idx].image, (ref) => {
          app.update((c) => { const p = c.prizes.find((x) => x.id === id); if (p) p.image = ref; });
          renderPrizes();
        });
      } else if (act === 'up' || act === 'down') {
        const j = act === 'up' ? idx - 1 : idx + 1;
        if (j < 0 || j >= cfg.prizes.length) return;
        app.update((c) => { const [p] = c.prizes.splice(idx, 1); c.prizes.splice(j, 0, p); });
        renderPrizes();
        $(`.prize-card[data-id="${id}"] [data-act="${act}"]`)?.focus();
      } else if (act === 'delete') {
        const name = cfg.prizes[idx].name || 'este premio';
        if (!(await SW.ui.confirm(`¿Eliminar «${name}»? Esta acción no se puede deshacer.`, 'Eliminar'))) return;
        app.update((c) => { c.prizes.splice(c.prizes.findIndex((p) => p.id === id), 1); });
        renderPrizes();
        SW.ui.toast('Premio eliminado');
      } else if (act === 'duplicate') {
        app.update((c) => {
          const src = c.prizes[idx];
          const copy = Object.assign(SW.clone(src), { id: SW.uid('p'), name: (src.name + ' (copia)').slice(0, 48) });
          c.prizes.splice(idx + 1, 0, copy);
        });
        renderPrizes();
      } else if (act === 'clearImage') {
        app.update((c) => { const p = c.prizes.find((x) => x.id === id); if (p) p.image = ''; });
        renderPrizes();
      } else if (act === 'resetFrame') {
        app.update((c) => { const p = c.prizes.find((x) => x.id === id); if (p) Object.assign(p, { imgScale: 1, imgX: 0, imgY: 0 }); });
        renderPrizes();
      }
    });

    $('#addPrize').addEventListener('click', () => {
      if (app.config.prizes.length >= 40) return SW.ui.toast('Máximo 40 premios.', { error: true });
      const id = SW.uid('p');
      app.update((c) => {
        c.prizes.push(S.normalizePrize({ id, name: 'Nuevo premio', color: NEW_COLORS[c.prizes.length % NEW_COLORS.length], weight: 10, image: '' }));
      });
      renderPrizes();
      const input = $(`.prize-card[data-id="${id}"] [data-f="name"]`);
      if (input) {
        input.scrollIntoView({ block: 'center', behavior: 'smooth' });
        input.focus({ preventScroll: true });
        input.select();
      }
    });

    $('#applyPalette').addEventListener('click', async () => {
      if (!(await SW.ui.confirm('¿Pintar los segmentos alternando los colores principal, secundario, acento y tarjetas?', 'Aplicar'))) return;
      app.update((c) => {
        const pal = [c.colors.primary, c.colors.secondary, c.colors.accent, c.colors.surface];
        c.prizes.forEach((p, i) => { p.color = pal[i % pal.length]; p.textColor = ''; });
      });
      renderPrizes();
    });
  }

  function statusOf(p) {
    if (!p.active) return 'Inactivo';
    if (!String(p.name || '').trim()) return 'Sin nombre';
    if (!(p.weight > 0)) return 'Peso 0';
    if (p.stock === 0) return 'Agotado';
    return '';
  }

  function prizeCardHTML(p, i, n) {
    const tc = p.textColor || SW.color.onColor(p.color, app.config.colors.ink);
    const st = statusOf(p);
    return `
<article class="prize-card${st ? ' is-off' : ''}" data-id="${esc(p.id)}">
  <button type="button" class="prize-thumb" data-act="image" style="background:${esc(p.color)}" aria-label="Cambiar imagen de ${esc(p.name)}">
    <span class="img-slot" data-thumb="${esc(p.image)}"><svg class="i"><use href="#i-image"/></svg></span>
  </button>
  <div class="prize-main">
    <div class="prize-top">
      <label class="field grow"><span>Nombre del premio</span><input type="text" data-f="name" value="${esc(p.name)}" maxlength="48"></label>
      <label class="switch" title="Activo"><input type="checkbox" data-f="active" ${p.active ? 'checked' : ''}><span class="switch-ui"></span></label>
    </div>
    <div class="prize-grid">
      <label class="field"><span>Peso</span><input type="number" data-f="weight" min="0" step="1" inputmode="numeric" value="${p.weight}"></label>
      <div class="pct-box"><b data-pct>—</b><small>Probabilidad</small></div>
      <label class="field"><span>Cantidad</span><input type="number" data-f="stock" min="0" step="1" inputmode="numeric" placeholder="∞ ilimitada" value="${p.stock === null ? '' : p.stock}"></label>
      <label class="field"><span>Color</span><input type="color" data-f="color" value="${esc(p.color)}"></label>
    </div>
    <details class="prize-more">
      <summary>Texto, imagen y encuadre</summary>
      <div class="inner">
        <label class="field"><span>Mensaje al ganar</span><input type="text" data-f="winTitle" value="${esc(p.winTitle)}" maxlength="24" placeholder="¡GANASTE!"></label>
        <div class="row">
          <label class="switch"><input type="checkbox" data-f="textAuto" ${p.textColor ? '' : 'checked'}><span class="switch-ui"></span><span>Color de texto automático</span></label>
          <input type="color" data-f="textColor" value="${esc(tc)}" ${p.textColor ? '' : 'disabled'} aria-label="Color del texto">
        </div>
        <label class="range"><span>Tamaño de la imagen <output>${Math.round(p.imgScale * 100)}%</output></span><input type="range" data-f="imgScale" min="0.3" max="2" step="0.05" value="${p.imgScale}" oninput="this.previousElementSibling.querySelector('output').textContent=Math.round(this.value*100)+'%'"></label>
        <label class="range"><span>Encuadre horizontal</span><input type="range" data-f="imgX" min="-0.5" max="0.5" step="0.02" value="${p.imgX}"></label>
        <label class="range"><span>Encuadre vertical</span><input type="range" data-f="imgY" min="-0.5" max="0.5" step="0.02" value="${p.imgY}"></label>
        <div class="row wrap">
          <button type="button" class="btn btn-small" data-act="image">Cambiar imagen</button>
          <button type="button" class="btn btn-small btn-ghost" data-act="clearImage">Quitar imagen</button>
          <button type="button" class="btn btn-small btn-ghost" data-act="resetFrame">Restablecer encuadre</button>
        </div>
      </div>
    </details>
  </div>
  <div class="prize-foot">
    <span data-status>${st ? `<span class="badge${st === 'Agotado' ? ' warn-b' : ''}">${st}</span>` : ''}</span>
    <div class="row">
      <button type="button" class="mini-btn" data-act="up" aria-label="Subir" ${i === 0 ? 'disabled' : ''}><svg class="i"><use href="#i-up"/></svg></button>
      <button type="button" class="mini-btn" data-act="down" aria-label="Bajar" ${i === n - 1 ? 'disabled' : ''}><svg class="i"><use href="#i-down"/></svg></button>
      <button type="button" class="btn btn-small btn-ghost" data-act="duplicate">Duplicar</button>
      <button type="button" class="mini-btn danger" data-act="delete" aria-label="Eliminar premio"><svg class="i"><use href="#i-trash"/></svg></button>
    </div>
  </div>
</article>`;
  }

  function renderPrizes() {
    const list = $('#prizeList');
    if (!list) return;
    const prizes = app.config.prizes;
    list.innerHTML = prizes.length ? prizes.map((p, i) => prizeCardHTML(p, i, prizes.length)).join('') : '<p class="muted">No hay premios. Agrega el primero.</p>';
    $$('.img-slot', list).forEach(async (slot) => {
      const ref = slot.dataset.thumb;
      if (!ref) return;
      const url = await S.resolve(ref);
      if (url) slot.outerHTML = `<img src="${esc(url)}" alt="" draggable="false">`;
    });
    updateProb();
  }

  function updateProb() {
    const prizes = app.config.prizes;
    const elig = prizes.filter(SW.isEligible);
    const total = elig.reduce((s, p) => s + p.weight, 0);
    const pct = (p) => (total > 0 && SW.isEligible(p) ? (p.weight / total) * 100 : 0);
    const fmt = (v) => (v === 0 ? '0%' : v < 1 ? v.toFixed(2) + '%' : v.toFixed(1).replace(/\.0$/, '') + '%');

    $('#probBar').innerHTML = elig.map((p) => `<span style="flex:0 0 ${pct(p)}%;background:${esc(p.color)}" title="${esc(p.name)}: ${fmt(pct(p))}"></span>`).join('');
    $('#probLegend').innerHTML = prizes
      .map((p) => {
        const st = statusOf(p);
        return `<li class="${st ? 'off' : ''}"><i class="sw" style="background:${esc(p.color)}"></i><span class="nm">${esc(p.name || '(sin nombre)')}</span><b>${st ? esc(st) : fmt(pct(p))}</b></li>`;
      })
      .join('');
    $('#probTotal').textContent = elig.length ? `${elig.length} activos · suma de pesos ${+total.toFixed(2)}` : '';
    $('#probWarn').hidden = elig.length > 0;

    $$('.prize-card', $('#prizeList')).forEach((card) => {
      const p = prizes.find((x) => x.id === card.dataset.id);
      if (!p) return;
      const st = statusOf(p);
      $('[data-pct]', card).textContent = st ? '—' : fmt(pct(p));
      card.classList.toggle('is-off', !!st);
      $('[data-status]', card).innerHTML = st ? `<span class="badge${st === 'Agotado' ? ' warn-b' : ''}">${esc(st)}</span>` : '';
    });
  }

  /* ======================= Selector de imágenes ======================= */

  function bindPicker() {
    const picker = $('#picker');
    picker.addEventListener('click', (e) => {
      if (e.target === picker || e.target.closest('[data-close]')) return closePicker();
      const pick = e.target.closest('.pick');
      if (pick) choose(pick.dataset.ref);
    });
    $('#pickerNone').addEventListener('click', () => choose(''));
    $('#pickerUpload').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        const ref = await S.images.add(file);
        SW.ui.toast('Imagen cargada');
        choose(ref);
      } catch (err) {
        SW.ui.toast(err.message || 'No se pudo cargar la imagen', { error: true });
      }
    });
    $('#pickerPathUse').addEventListener('click', async () => {
      const v = $('#pickerPath').value.trim().replace(/^\.\//, '');
      let ref = '';
      if (/^https:\/\//i.test(v) && S.isSafeRef(v)) ref = v;
      else if (S.isSafeAssetPath(v)) ref = 'asset:' + v;
      if (!ref) return SW.ui.toast('Ruta no válida. Ejemplo: assets/products/foto.png', { error: true });
      const img = await SW.loadImage(ref);
      if (!img) return SW.ui.toast('No se encontró la imagen en esa ruta.', { error: true });
      choose(ref);
    });
  }

  async function openPicker(current, cb) {
    pickCb = cb;
    pickCurrent = current || '';
    $('#picker').hidden = false;
    $('#pickerPath').value = pickCurrent.startsWith('asset:') ? pickCurrent.slice(6) : '';
    $('#pickerBuiltin').innerHTML = SW.BUILTIN_IMAGES.map((b) => pickHTML(b.ref, b.name)).join('');
    $$('#pickerBuiltin .img-thumb').forEach((t) => setThumb(t, t.dataset.src));
    let recs = [];
    try { recs = await S.images.list(); } catch (e) { SW.ui.toast(e.message, { error: true }); }
    $('#pickerUploaded').innerHTML = recs.map((r) => pickHTML('idb:' + r.id, r.name)).join('');
    $$('#pickerUploaded .img-thumb').forEach((t) => setThumb(t, t.dataset.src));
  }

  function pickHTML(ref, name) {
    return `<button type="button" class="pick${ref === pickCurrent ? ' is-current' : ''}" data-ref="${esc(ref)}" title="${esc(name)}"><div class="img-thumb" data-src="${esc(ref)}"></div><span>${esc(name)}</span></button>`;
  }

  function choose(ref) {
    const cb = pickCb;
    closePicker();
    if (cb) cb(ref || '');
  }

  function closePicker() {
    pickCb = null;
    const p = $('#picker');
    if (p) p.hidden = true;
  }
  A.closePicker = closePicker;
  A.isPickerOpen = () => !$('#picker').hidden;

  /* ======================= Biblioteca ======================= */

  function usageOf(ref) {
    const cfg = app.config;
    const used = cfg.prizes.filter((p) => p.image === ref).map((p) => p.name || '(premio sin nombre)');
    if (cfg.brand.logo === ref) used.push('Logotipo');
    for (const [k, v] of Object.entries(cfg.brand.characters)) if (v === ref) used.push('Personaje ' + k);
    return used;
  }

  const fmtSize = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
  const typeLabel = (t) => ({ 'image/png': 'PNG', 'image/jpeg': 'JPG', 'image/webp': 'WEBP', 'image/svg+xml': 'SVG' })[t] || t;

  function bindLibrary() {
    $('#libUpload').addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      e.target.value = '';
      let ok = 0;
      for (const f of files) {
        try {
          await S.images.add(f);
          ok++;
        } catch (err) {
          SW.ui.toast(`${f.name}: ${err.message}`, { error: true });
        }
      }
      if (ok) SW.ui.toast(ok === 1 ? 'Imagen cargada' : `${ok} imágenes cargadas`);
      renderLibrary();
    });

    const grid = $('#libGrid');
    grid.addEventListener('change', async (e) => {
      if (e.target.type !== 'file') return;
      const id = e.target.closest('.lib-item').dataset.id;
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        await S.images.replace(id, file);
        app.imagesChanged();
        SW.ui.toast('Imagen reemplazada en todos sus usos');
        renderLibrary();
        renderPrizes();
        renderImageFields();
      } catch (err) {
        SW.ui.toast(err.message, { error: true });
      }
    });
    grid.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-act="del"]');
      if (!btn) return;
      const id = btn.closest('.lib-item').dataset.id;
      const ref = 'idb:' + id;
      const used = usageOf(ref);
      const msg = used.length
        ? `Esta imagen se usa en: ${used.join(', ')}. Si la eliminas, esos elementos quedarán sin imagen. ¿Continuar?`
        : '¿Eliminar esta imagen del dispositivo?';
      if (!(await SW.ui.confirm(msg, 'Eliminar'))) return;
      try {
        await S.images.remove(id);
        app.update((cfg) => {
          cfg.prizes.forEach((p) => { if (p.image === ref) p.image = ''; });
          if (cfg.brand.logo === ref) cfg.brand.logo = '';
          for (const k of Object.keys(cfg.brand.characters)) if (cfg.brand.characters[k] === ref) cfg.brand.characters[k] = '';
        });
        SW.ui.toast('Imagen eliminada');
        renderLibrary();
      } catch (err) {
        SW.ui.toast(err.message, { error: true });
      }
    });
  }

  async function renderLibrary() {
    let recs = [];
    try {
      recs = await S.images.list();
    } catch (e) {
      SW.ui.toast(e.message, { error: true });
    }
    const grid = $('#libGrid');
    grid.innerHTML = recs
      .map((r) => {
        const used = usageOf('idb:' + r.id);
        return `<div class="lib-item" data-id="${esc(r.id)}">
  <div class="img-thumb" data-src="idb:${esc(r.id)}"></div>
  <div class="lib-name" title="${esc(r.name)}">${esc(r.name)}</div>
  <div class="lib-meta">${typeLabel(r.type)} · ${fmtSize(r.size)}<br>${used.length ? 'En uso: ' + esc(used.join(', ')) : 'Sin usar'}</div>
  <div class="lib-actions">
    <label class="btn btn-small file-btn">Reemplazar<input type="file" accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"></label>
    <button type="button" class="btn btn-small btn-danger" data-act="del">Eliminar</button>
  </div>
</div>`;
      })
      .join('');
    $$('.img-thumb', grid).forEach((t) => setThumb(t, t.dataset.src));
    $('#libEmpty').hidden = recs.length > 0;
  }

  /* ======================= Estadísticas ======================= */

  const dfDate = new Intl.DateTimeFormat('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const dfTime = new Intl.DateTimeFormat('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

  function bindStats() {
    $('#resetStats').addEventListener('click', async () => {
      if (!(await SW.ui.confirm('¿Reiniciar el contador de giros y borrar todo el historial? No se puede deshacer.', 'Reiniciar'))) return;
      app.resetStats();
      renderStats();
      SW.ui.toast('Estadísticas reiniciadas');
    });
    $('#exportCSV').addEventListener('click', () => {
      const h = app.stats.history;
      if (!h.length) return SW.ui.toast('No hay resultados para exportar.');
      const rows = [['#', 'Fecha', 'Hora', 'Premio', 'ID premio']];
      h.forEach((r, i) => {
        const d = new Date(r.t);
        rows.push([i + 1, dfDate.format(d), dfTime.format(d), r.name, r.id]);
      });
      const csv = rows.map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n');
      download(`spicys-historial-${stamp()}.csv`, '﻿' + csv, 'text/csv;charset=utf-8');
    });
  }

  function renderStats() {
    const st = app.stats;
    const h = st.history;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    $('#stSpins').textContent = st.spins;
    $('#stToday').textContent = h.filter((r) => r.t >= today.getTime()).length;
    $('#stLast').textContent = h.length ? h[h.length - 1].name : '—';
    const counts = S.countByPrize(st);
    const max = counts[0]?.count || 1;
    $('#stCounts').innerHTML = counts.length
      ? counts.map((c) => `<li><span>${esc(c.name)}</span><span class="n">${c.count}</span><span class="bar"><i style="width:${(c.count / max) * 100}%"></i></span></li>`).join('')
      : '<li class="empty-note">Aún no hay giros registrados.</li>';
    const LIMIT = 300;
    const recent = h.slice(-LIMIT).reverse();
    $('#stTable').innerHTML = recent
      .map((r, i) => {
        const d = new Date(r.t);
        return `<tr><td>${h.length - i}</td><td>${dfDate.format(d)}</td><td>${dfTime.format(d)}</td><td>${esc(r.name)}</td></tr>`;
      })
      .join('') || '<tr><td colspan="4" class="empty-note">Sin resultados.</td></tr>';
    $('#stMore').textContent = h.length > LIMIT ? `Mostrando los ${LIMIT} más recientes de ${h.length}. Exporta el CSV para verlos todos.` : '';
  }

  /* ======================= Datos ======================= */

  function bindData() {
    $('#dataSave').addEventListener('click', () => app.saveNow(true));

    $('#dataExport').addEventListener('click', async () => {
      try {
        app.saveNow();
        const json = await S.exportData(app.config, { includeStats: $('#exportStats').checked });
        download(`spicys-lucky-wheel-config-${stamp()}.json`, json, 'application/json');
        SW.ui.toast('Configuración exportada');
      } catch (e) {
        SW.ui.toast('No se pudo exportar: ' + e.message, { error: true });
      }
    });

    $('#dataImport').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      if (!(await SW.ui.confirm('Importar reemplazará los premios, textos y colores actuales por los del archivo. ¿Continuar?', 'Importar'))) return;
      try {
        const res = await S.importData(await file.text());
        app.replaceConfig(res.config);
        if (res.stats) app.reloadStats();
        A.refresh();
        SW.ui.toast(`Configuración importada${res.images ? ` (${res.images} imágenes)` : ''}`);
      } catch (err) {
        SW.ui.toast(err.message, { error: true });
      }
    });

    $('#savePin').addEventListener('click', () => {
      const v = $('#newPin').value.trim();
      if (!/^\d{4,8}$/.test(v)) return SW.ui.toast('El PIN debe tener entre 4 y 8 dígitos.', { error: true });
      app.update((cfg) => { cfg.admin.pin = v; }, { rebuild: false });
      app.saveNow();
      $('#newPin').value = '';
      SW.ui.toast('PIN actualizado');
    });

    $('#resetWheel').addEventListener('click', () => {
      app.resetWheel();
      SW.ui.toast('Ruleta reiniciada');
    });

    $('#dataReset').addEventListener('click', async () => {
      if (!(await SW.ui.confirm('¿Restaurar la configuración predeterminada? Se perderán los premios, textos y colores actuales, y el PIN volverá a 1234. Las imágenes cargadas se conservan en la biblioteca.', 'Restaurar'))) return;
      app.replaceConfig(S.resetConfig());
      A.refresh();
      SW.ui.toast('Configuración predeterminada restaurada');
    });

    $('#testCelebration').addEventListener('click', () => app.testCelebration());
  }

  /* ======================= Utilidades ======================= */

  function stamp() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`;
  }

  function download(name, text, type) {
    const blob = new Blob([text], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 1500);
  }
})();
