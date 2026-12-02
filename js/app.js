/**
 * Spicy's Lucky Wheel — app.js
 * Orquestador del modo público:
 *  tema y textos · construcción de la ruleta · giro ponderado · celebración ·
 *  bienvenida · historial · contador · sonido · pantalla completa · PIN · inactividad.
 */
(function () {
  'use strict';
  const SW = window.SW;
  const S = SW.storage;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const state = {
    config: null,
    stats: null,
    spinning: false,
    celebrating: false,
    pendingRebuild: false,
    rebuildTimer: 0,
    saveTimer: 0,
    idleTimer: 0,
    buildToken: 0,
    textsToken: 0,
    pointerAnim: null,
  };
  let wheel, fx;
  const el = {};

  /* ======================= UI helpers (toast / confirm) ======================= */

  SW.ui = {
    toast(msg, { error = false, ms = 2600 } = {}) {
      const t = el.toast;
      t.textContent = msg;
      t.classList.toggle('is-error', error);
      t.classList.add('is-on');
      clearTimeout(t._h);
      t._h = setTimeout(() => t.classList.remove('is-on'), error ? Math.max(ms, 4200) : ms);
    },
    confirm(message, yesLabel = 'Confirmar') {
      return new Promise((resolve) => {
        const m = el.confirm;
        $('#confirmText').textContent = message;
        const yes = $('#confirmYes');
        const no = $('#confirmNo');
        yes.textContent = yesLabel;
        m.hidden = false;
        const done = (v) => {
          m.hidden = true;
          yes.removeEventListener('click', onYes);
          no.removeEventListener('click', onNo);
          m.removeEventListener('click', onBack);
          SW.ui._cancelConfirm = null;
          resolve(v);
        };
        const onYes = () => done(true);
        const onNo = () => done(false);
        const onBack = (e) => { if (e.target === m) done(false); };
        yes.addEventListener('click', onYes);
        no.addEventListener('click', onNo);
        m.addEventListener('click', onBack);
        SW.ui._cancelConfirm = () => done(false);
        setTimeout(() => no.focus(), 30);
      });
    },
  };

  /* ======================= Inicio ======================= */

  function init() {
    Object.assign(el, {
      stage: $('#stage'),
      canvas: $('#wheelCanvas'),
      wheelWrap: $('#wheelWrap'),
      pointer: $('#pointer'),
      spinBtn: $('#spinBtn'),
      spinLabel: $('.spin-btn-label'),
      spinHint: $('#spinHint'),
      title: $('#title'),
      subtitle: $('#subtitle'),
      invite: $('#invite'),
      welcome: $('#welcome'),
      welcomeTitle: $('#welcomeTitle'),
      welcomeText: $('#welcomeText'),
      celebration: $('#celebration'),
      fxCanvas: $('#fxCanvas'),
      winTitle: $('#winTitle'),
      winName: $('#winName'),
      winImg: $('#winImg'),
      winFallback: $('#winFallback'),
      winBurst: $('.win-burst'),
      winAgain: $('#winAgain'),
      winClose: $('#winClose'),
      history: $('#historyPanel'),
      btnHistory: $('#btnHistory'),
      btnSound: $('#btnSound'),
      btnFullscreen: $('#btnFullscreen'),
      btnHome: $('#btnHome'),
      btnGear: $('#btnGear'),
      counterChip: $('#counterChip'),
      counterValue: $('#counterValue'),
      pin: $('#pinModal'),
      confirm: $('#confirmModal'),
      toast: $('#toast'),
    });

    state.config = S.loadConfig();
    state.stats = S.loadStats();

    wheel = new SW.Wheel(el.canvas, { onTick: onWheelTick });
    fx = new SW.FX(el.fxCanvas);

    applyTheme();
    applyTexts();
    applySound();
    updateCounters();

    const ro = new ResizeObserver(() => wheel.resize(el.wheelWrap.clientWidth));
    ro.observe(el.wheelWrap);
    wheel.resize(el.wheelWrap.clientWidth);
    rebuildWheel();
    wheel.start();

    // Las fuentes web cargan después: redibujar textos de la ruleta cuando estén listas.
    if (document.fonts) {
      document.fonts.ready.then(() => wheel.renderFace());
      fontChanged();
    }

    bindEvents();
    SW.admin.init(api);

    if (state.config.ui.welcome) showWelcome(true);
    resetIdle();
  }

  /* ======================= Tema y textos ======================= */

  function applyTheme() {
    const cfg = state.config;
    const c = cfg.colors;
    const r = document.documentElement.style;
    const map = { background: '--c-background', primary: '--c-primary', secondary: '--c-secondary', accent: '--c-accent', ink: '--c-ink', surface: '--c-surface', rim: '--c-rim', pointer: '--c-pointer', bulbs: '--c-bulbs' };
    for (const k of Object.keys(map)) r.setProperty(map[k], c[k]);
    r.setProperty('--c-on-primary', SW.color.onColor(c.primary, c.ink));
    r.setProperty('--c-on-secondary', SW.color.onColor(c.secondary, c.ink));
    r.setProperty('--c-on-accent', SW.color.onColor(c.accent, c.ink));
    r.setProperty('--font-display', `"${cfg.fonts.display}", "Arial Black", Impact, sans-serif`);
    r.setProperty('--font-body', `"${cfg.fonts.body}", system-ui, -apple-system, "Segoe UI", sans-serif`);
    r.setProperty('--wheel-scale', String(cfg.wheel.size / 100));
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', c.primary);
  }

  async function applyTexts() {
    const cfg = state.config;
    const b = cfg.brand;
    el.title.textContent = b.title;
    el.subtitle.textContent = b.subtitle;
    el.invite.textContent = b.invite;
    el.welcomeTitle.textContent = b.welcomeTitle;
    el.welcomeText.textContent = b.welcomeText;
    document.title = (b.subtitle || "Spicy's Lucky Wheel").trim();
    document.body.classList.toggle('no-chars', !b.showCharacters);

    const token = ++state.textsToken;
    const logoUrl = b.logo ? await S.resolve(b.logo) : null;
    const charUrls = {};
    for (const k of Object.keys(b.characters)) charUrls[k] = b.characters[k] ? await S.resolve(b.characters[k]) : null;
    if (token !== state.textsToken) return;

    $$('[data-logo]').forEach((slot) => {
      slot.innerHTML = '';
      if (logoUrl) {
        const img = new Image();
        img.src = logoUrl;
        img.alt = b.wordmark || "Spicy's";
        img.draggable = false;
        slot.appendChild(img);
      } else {
        const w = document.createElement('span');
        w.className = 'wordmark';
        w.textContent = b.wordmark || "Spicy's";
        slot.appendChild(w);
      }
    });
    $$('img[data-char]').forEach((img) => {
      const url = charUrls[img.dataset.char];
      if (url) {
        if (img.getAttribute('src') !== url) img.src = url;
        img.hidden = false;
      } else {
        img.hidden = true;
      }
    });
  }

  function fontChanged() {
    if (!document.fonts) return;
    const f = state.config.fonts.display;
    document.fonts.load(`64px "${f}"`).then(() => wheel.renderFace()).catch(() => {});
  }

  /* ======================= Ruleta ======================= */

  function buildPrizeList(cfg) {
    const elig = cfg.prizes.filter(SW.isEligible);
    if (!elig.length) return [];
    const reps = Math.max(1, Math.ceil(cfg.wheel.minSegments / elig.length));
    const out = [];
    for (let r = 0; r < reps; r++) out.push(...elig);
    return out;
  }

  function scheduleRebuild() {
    clearTimeout(state.rebuildTimer);
    state.rebuildTimer = setTimeout(() => {
      state.rebuildTimer = 0;
      rebuildWheel();
    }, 90);
  }

  /** @param {boolean} force  true solo desde spin(), antes de que la ruleta empiece a moverse. */
  async function rebuildWheel(force = false) {
    const blocked = () => wheel.isSpinning || state.celebrating || (state.spinning && !force);
    if (blocked()) {
      state.pendingRebuild = true;
      return;
    }
    const token = ++state.buildToken;
    const cfg = state.config;
    const prizes = buildPrizeList(cfg).map((p) => SW.clone(p));
    const imgs = await Promise.all(prizes.map((p) => SW.loadImage(p.image)));
    if (token !== state.buildToken && !force) return;
    if (blocked()) {
      state.pendingRebuild = true;
      return;
    }
    Object.assign(wheel.style, {
      ink: cfg.colors.ink,
      rim: cfg.colors.rim,
      bulbs: cfg.colors.bulbs,
      font: cfg.fonts.display,
      showImages: cfg.wheel.showImages,
      showLabels: cfg.wheel.showLabels,
      emptyText: 'Sin premios activos',
    });
    wheel.drift = cfg.wheel.idleDrift;
    wheel.setSegments(prizes.map((p, i) => ({ prize: p, img: imgs[i] })));
    state.pendingRebuild = false;
    updateSpinAvailability();
  }

  function updateSpinAvailability() {
    const ok = wheel.segments.length > 0;
    el.spinBtn.disabled = !ok || state.spinning;
    el.spinHint.classList.toggle('is-warning', !ok);
    el.spinHint.innerHTML = ok
      ? 'Toca <b>GIRAR</b> o desliza la ruleta'
      : 'No hay premios disponibles. Configúralos en el panel ⚙';
  }

  function onWheelTick() {
    SW.sound.tick();
    if (wheel.reduced.matches) return;
    if (state.pointerAnim) state.pointerAnim.cancel();
    state.pointerAnim = el.pointer.animate(
      [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-18deg)', offset: 0.25 }, { transform: 'rotate(0deg)' }],
      { duration: 160, easing: 'ease-out' }
    );
  }

  /* ======================= Giro ======================= */

  function canSpin() {
    return !state.spinning && !state.celebrating && el.welcome.hidden && el.pin.hidden && el.confirm.hidden && !(SW.admin.isPickerOpen && SW.admin.isPickerOpen());
  }

  async function spin() {
    if (!canSpin()) return;
    // Bloqueo inmediato: evita dobles toques mientras se prepara el giro.
    state.spinning = true;
    el.spinBtn.disabled = true;
    SW.sound.unlock();
    if (state.rebuildTimer || state.pendingRebuild) {
      clearTimeout(state.rebuildTimer);
      state.rebuildTimer = 0;
      await rebuildWheel(true);
    }
    const segs = wheel.segments;
    if (!segs.length) {
      state.spinning = false;
      updateSpinAvailability();
      SW.sound.nope();
      SW.ui.toast('No hay premios activos para girar.', { error: true });
      return;
    }
    // 1) Selección ponderada del PREMIO (los pesos son relativos).
    const unique = [...new Map(segs.map((s) => [s.prize.id, s.prize])).values()];
    const chosen = SW.weightedPick(unique);
    // 2) Si el premio aparece varias veces en la ruleta, elegir una de sus casillas al azar.
    const idxs = segs.map((s, i) => (s.prize.id === chosen.id ? i : -1)).filter((i) => i >= 0);
    const target = idxs[Math.floor(SW.random() * idxs.length)];

    el.spinBtn.classList.add('is-spinning');
    el.spinLabel.textContent = '¡SUERTE!';
    el.btnGear.disabled = true;
    closeHistory();
    SW.sound.start();
    resetIdle();

    let landed;
    try {
      landed = await wheel.spinTo(target, { duration: state.config.wheel.spinDuration, turns: state.config.wheel.turns });
    } catch (e) {
      console.error(e);
      state.spinning = false;
      finishSpinUI();
      return;
    }

    // 3) Fuente de verdad: el segmento que REALMENTE quedó bajo el puntero.
    const prize = wheel.segments[landed].prize;
    if (landed !== target) console.warn('[QA] El índice final difiere del objetivo', { target, landed });

    state.stats = S.recordResult(state.stats, prize);
    const live = state.config.prizes.find((p) => p.id === prize.id);
    if (live && live.stock !== null) {
      live.stock = Math.max(0, live.stock - 1);
      saveNow();
      state.pendingRebuild = true;
    }
    updateCounters();
    renderHistory();
    SW.admin.onStatsChange();

    state.spinning = false;
    el.wheelWrap.classList.remove('is-won');
    void el.wheelWrap.offsetWidth;
    el.wheelWrap.classList.add('is-won');
    finishSpinUI();
    await showCelebration(prize);
  }

  function finishSpinUI() {
    el.spinBtn.classList.remove('is-spinning');
    el.spinLabel.textContent = 'GIRAR';
    el.btnGear.disabled = false;
    updateSpinAvailability();
  }

  /* ======================= Celebración ======================= */

  async function showCelebration(prize) {
    state.celebrating = true;
    const cfg = state.config;
    const c = cfg.colors;
    const [img, url] = await Promise.all([SW.loadImage(prize.image), S.resolve(prize.image)]);

    el.winTitle.textContent = prize.winTitle || '¡GANASTE!';
    el.winName.textContent = prize.name;
    if (img && url) {
      el.winImg.src = url;
      el.winImg.alt = prize.name;
      el.winImg.hidden = false;
      el.winFallback.hidden = true;
    } else {
      el.winImg.hidden = true;
      el.winFallback.hidden = false;
    }
    // El estallido toma el color del premio (si es muy claro, el secundario).
    el.winBurst.style.color = SW.color.luminance(prize.color) > 0.75 ? c.secondary : prize.color;

    el.celebration.hidden = false;
    el.celebration.classList.remove('is-closing');
    void el.celebration.offsetWidth;
    el.celebration.classList.add('is-open');
    wheel.bulbMode = 'win';
    SW.sound.win();

    fx.celebrate({
      img, // ← imagen del premio GANADO: es la que llueve
      fallbackColor: prize.color,
      colors: [c.primary, c.secondary, c.accent, prize.color, '#FFFFFF', '#9BD43A'],
      ink: c.ink,
      intensity: cfg.celebration.rainIntensity,
      duration: cfg.celebration.duration,
      confetti: cfg.celebration.confetti,
    });
    setTimeout(() => el.winAgain.focus({ preventScroll: true }), 450);
  }

  function closeCelebration(again = false) {
    if (!state.celebrating || el.celebration.classList.contains('is-closing')) return;
    el.celebration.classList.add('is-closing');
    el.celebration.classList.remove('is-open');
    fx.stop();
    setTimeout(async () => {
      el.celebration.hidden = true;
      el.celebration.classList.remove('is-closing');
      state.celebrating = false;
      wheel.bulbMode = 'idle';
      if (state.pendingRebuild) await rebuildWheel();
      if (again) spin();
      else el.spinBtn.focus({ preventScroll: true });
    }, 260);
  }

  function testCelebration() {
    const p = state.config.prizes.find(SW.isEligible) || state.config.prizes[0];
    if (!p) return SW.ui.toast('Agrega un premio para probar la celebración.', { error: true });
    if (state.spinning || state.celebrating) return;
    SW.sound.unlock();
    showCelebration(SW.clone(p));
  }

  /* ======================= Bienvenida, historial, contador ======================= */

  function showWelcome(instant = false) {
    if (!state.config.ui.welcome) return;
    el.welcome.hidden = false;
    el.welcome.classList.toggle('is-leaving', false);
    if (instant) el.welcome.style.transition = 'none';
    requestAnimationFrame(() => (el.welcome.style.transition = ''));
    wheel.stop(); // ahorra batería mientras la ruleta no se ve
  }

  function hideWelcome() {
    if (el.welcome.hidden) return;
    SW.sound.unlock();
    SW.sound.click();
    el.welcome.classList.add('is-leaving');
    wheel.start();
    setTimeout(() => {
      el.welcome.hidden = true;
      el.welcome.classList.remove('is-leaving');
      el.spinBtn.focus({ preventScroll: true });
    }, 400);
    resetIdle();
  }

  const fmtDateTime = new Intl.DateTimeFormat('es-CO', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

  function renderHistory() {
    if (el.history.hidden) return;
    const st = state.stats;
    const h = st.history;
    $('#histSpins').textContent = st.spins;
    $('#histLast').textContent = h.length ? h[h.length - 1].name : '—';
    const counts = S.countByPrize(st);
    const max = counts[0]?.count || 1;
    $('#histCounts').innerHTML = counts.length
      ? counts.map((c) => `<li><span>${SW.escapeHTML(c.name)}</span><span class="n">${c.count}</span><span class="bar"><i style="width:${(c.count / max) * 100}%"></i></span></li>`).join('')
      : '<li class="empty-note">Aún no hay giros. ¡Sé el primero!</li>';
    $('#histList').innerHTML = h
      .slice(-30)
      .reverse()
      .map((r) => `<li><span>${SW.escapeHTML(r.name)}</span><time datetime="${new Date(r.t).toISOString()}">${fmtDateTime.format(new Date(r.t))}</time></li>`)
      .join('');
  }

  function openHistory() {
    if (!state.config.ui.showHistory || state.spinning) return;
    el.history.hidden = false;
    renderHistory();
  }
  function closeHistory() {
    el.history.hidden = true;
  }

  function updateCounters() {
    const ui = state.config.ui;
    el.counterValue.textContent = state.stats.spins;
    el.counterChip.hidden = !ui.showCounter;
    el.btnHistory.hidden = !ui.showHistory;
    if (!ui.showHistory) closeHistory();
  }

  /* ======================= Sonido y pantalla completa ======================= */

  function applySound() {
    const s = state.config.sound;
    SW.sound.enabled = !!s.enabled;
    SW.sound.volume = s.volume;
    el.btnSound.setAttribute('aria-pressed', String(!!s.enabled));
    el.btnSound.setAttribute('aria-label', s.enabled ? 'Silenciar' : 'Activar sonido');
    el.btnSound.querySelector('use').setAttribute('href', s.enabled ? '#i-sound' : '#i-mute');
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => SW.ui.toast('El navegador no permitió la pantalla completa.', { error: true }));
  }
  function syncFullscreenIcon() {
    const fs = !!document.fullscreenElement;
    el.btnFullscreen.querySelector('use').setAttribute('href', fs ? '#i-shrink' : '#i-expand');
    el.btnFullscreen.setAttribute('aria-label', fs ? 'Salir de pantalla completa' : 'Pantalla completa');
  }

  /* ======================= PIN ======================= */

  let pinEntry = '';
  function openPin() {
    if (state.spinning) return;
    closeCelebration();
    closeHistory();
    pinEntry = '';
    renderPin();
    el.pin.hidden = false;
  }
  function closePin() {
    el.pin.hidden = true;
    pinEntry = '';
  }
  function renderPin() {
    const len = Math.max(4, String(state.config.admin.pin).length, pinEntry.length);
    $('#pinDots').innerHTML = Array.from({ length: len }, (_, i) => `<i class="${i < pinEntry.length ? 'on' : ''}"></i>`).join('');
  }
  function pinKey(k) {
    const card = $('.pin-card');
    card.classList.remove('is-wrong');
    if (k === 'back') pinEntry = pinEntry.slice(0, -1);
    else if (k === 'ok') return checkPin(true);
    else if (/^\d$/.test(k) && pinEntry.length < 8) pinEntry += k;
    renderPin();
    if (pinEntry.length === String(state.config.admin.pin).length) checkPin(false);
  }
  function checkPin(explicit) {
    const card = $('.pin-card');
    if (pinEntry === String(state.config.admin.pin)) {
      closePin();
      SW.admin.open();
      return;
    }
    if (explicit || pinEntry.length >= String(state.config.admin.pin).length) {
      card.classList.remove('is-wrong');
      void card.offsetWidth;
      card.classList.add('is-wrong');
      SW.sound.nope();
      pinEntry = '';
      setTimeout(renderPin, 300);
    }
  }

  /* ======================= Inactividad ======================= */

  function resetIdle() {
    clearTimeout(state.idleTimer);
    const ui = state.config.ui;
    if (!ui.welcome || !ui.idleSeconds) return;
    state.idleTimer = setTimeout(goIdle, ui.idleSeconds * 1000);
  }
  function goIdle() {
    if (state.spinning || SW.admin.isOpen() || !el.pin.hidden || !el.confirm.hidden) return resetIdle();
    closeCelebration();
    closeHistory();
    showWelcome();
  }

  /* ======================= Eventos ======================= */

  function bindEvents() {
    el.spinBtn.addEventListener('click', spin);

    // Deslizar la ruleta (gesto táctil o con mouse) también inicia el giro.
    let swipe = null;
    el.wheelWrap.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.spin-btn')) return;
      swipe = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    });
    el.wheelWrap.addEventListener('pointerup', (e) => {
      if (!swipe || swipe.id !== e.pointerId) return;
      const d = Math.hypot(e.clientX - swipe.x, e.clientY - swipe.y);
      const dt = performance.now() - swipe.t;
      swipe = null;
      if (d > 50 && dt < 800) spin();
    });
    el.wheelWrap.addEventListener('pointercancel', () => (swipe = null));

    el.winAgain.addEventListener('click', () => closeCelebration(true));
    el.winClose.addEventListener('click', () => closeCelebration(false));
    $('.celebration-backdrop').addEventListener('click', () => closeCelebration(false));

    el.welcome.addEventListener('click', hideWelcome);

    el.btnHistory.addEventListener('click', () => (el.history.hidden ? openHistory() : closeHistory()));
    $('[data-close]', el.history).addEventListener('click', closeHistory);

    el.btnSound.addEventListener('click', () => {
      SW.sound.unlock();
      update((cfg) => { cfg.sound.enabled = !cfg.sound.enabled; }, { rebuild: false });
      saveNow();
      if (state.config.sound.enabled) SW.sound.click();
      SW.admin.refresh();
    });

    if (document.fullscreenEnabled) {
      el.btnFullscreen.addEventListener('click', toggleFullscreen);
      document.addEventListener('fullscreenchange', syncFullscreenIcon);
    } else {
      el.btnFullscreen.hidden = true; // p. ej. Safari en iPhone
    }

    el.btnHome.addEventListener('click', goHome);
    el.btnGear.addEventListener('click', openPin);

    $('#pinPad').addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]');
      if (b) pinKey(b.dataset.k);
    });
    $('[data-close]', el.pin).addEventListener('click', closePin);
    el.pin.addEventListener('click', (e) => { if (e.target === el.pin) closePin(); });

    document.addEventListener('keydown', (e) => {
      resetIdle();
      const tag = (e.target.tagName || '').toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select';
      if (!el.pin.hidden) {
        if (/^\d$/.test(e.key)) pinKey(e.key);
        else if (e.key === 'Backspace') pinKey('back');
        else if (e.key === 'Enter') pinKey('ok');
        else if (e.key === 'Escape') closePin();
        e.preventDefault();
        return;
      }
      if (e.key === 'Escape') {
        if (!el.confirm.hidden) return SW.ui._cancelConfirm && SW.ui._cancelConfirm();
        if (SW.admin.isPickerOpen()) return SW.admin.closePicker();
        if (state.celebrating) return closeCelebration();
        if (!el.history.hidden) return closeHistory();
        if (SW.admin.isOpen()) return SW.admin.close();
        return;
      }
      if (typing || SW.admin.isOpen()) return;
      if (!el.welcome.hidden && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        return hideWelcome();
      }
      if ((e.key === ' ' || e.key === 'Enter') && !(tag === 'button' && e.target !== el.spinBtn)) {
        e.preventDefault();
        spin();
      }
    });
    ['pointerdown', 'touchstart'].forEach((ev) => document.addEventListener(ev, resetIdle, { passive: true }));

    // Evita el menú contextual por pulsación larga en tabletas (modo público).
    document.addEventListener('contextmenu', (e) => {
      if (!e.target.closest('.admin, .modal')) e.preventDefault();
    });
    window.addEventListener('beforeunload', () => {
      if (state.saveTimer) saveNow();
    });
  }

  function goHome() {
    if (state.spinning) return;
    closeCelebration();
    closeHistory();
    if (state.config.ui.welcome) showWelcome();
    else wheel.reset();
  }

  /* ======================= Configuración (API para admin) ======================= */

  function update(mutator, { rebuild = true } = {}) {
    mutator(state.config);
    applyTheme();
    applyTexts();
    applySound();
    updateCounters();
    if (rebuild) scheduleRebuild();
    resetIdle();
    clearTimeout(state.saveTimer);
    SW.admin.setSaveState && SW.admin.setSaveState(true);
    state.saveTimer = setTimeout(() => saveNow(), 600);
  }

  function saveNow(announce = false) {
    clearTimeout(state.saveTimer);
    state.saveTimer = 0;
    const ok = S.saveConfig(state.config);
    SW.admin.setSaveState && SW.admin.setSaveState(!ok);
    if (announce) SW.ui.toast(ok ? 'Configuración guardada en este dispositivo' : 'No se pudo guardar (¿almacenamiento lleno o modo privado?)', { error: !ok });
    else if (!ok) SW.ui.toast('No se pudo guardar la configuración.', { error: true });
    return ok;
  }

  function replaceConfig(cfg) {
    state.config = S.normalizeConfig(cfg);
    saveNow();
    applyTheme();
    applyTexts();
    applySound();
    updateCounters();
    fontChanged();
    rebuildWheel();
    resetIdle();
  }

  function resetWheel() {
    if (state.spinning) return;
    closeCelebration();
    closeHistory();
    wheel.reset();
    rebuildWheel();
  }

  const api = {
    get config() { return state.config; },
    get stats() { return state.stats; },
    update,
    saveNow,
    replaceConfig,
    fontChanged,
    resetWheel,
    testCelebration,
    imagesChanged() {
      applyTexts();
      rebuildWheel();
    },
    resetStats() {
      state.stats = S.resetStats();
      updateCounters();
      renderHistory();
    },
    reloadStats() {
      state.stats = S.loadStats();
      updateCounters();
      renderHistory();
    },
  };
  SW.app = api;

  /* ======================= Herramientas de QA (consola) ======================= */

  SW.debug = {
    /** Simula N selecciones con los pesos actuales y compara con lo esperado. */
    simulate(n = 100000) {
      const elig = state.config.prizes.filter(SW.isEligible);
      const total = elig.reduce((s, p) => s + p.weight, 0);
      const counts = new Map(elig.map((p) => [p.id, 0]));
      for (let i = 0; i < n; i++) {
        const p = SW.weightedPick(elig);
        counts.set(p.id, counts.get(p.id) + 1);
      }
      return elig.map((p) => ({
        premio: p.name,
        peso: p.weight,
        esperado: +((p.weight / total) * 100).toFixed(2),
        observado: +((counts.get(p.id) / n) * 100).toFixed(2),
      }));
    },
    /** Verifica la geometría: para cada segmento y muchas rotaciones, el índice calculado coincide. */
    verifyGeometry(trials = 2000) {
      const n = wheel.segments.length;
      if (!n) return { ok: false, reason: 'sin segmentos' };
      const TAU = Math.PI * 2;
      const seg = TAU / n;
      let fails = 0;
      for (let t = 0; t < trials; t++) {
        const index = Math.floor(Math.random() * n);
        const start = Math.random() * 1000 - 500;
        const jitter = (Math.random() * 2 - 1) * 0.35;
        const desired = -((index + 0.5 + jitter) * seg);
        const delta = (((desired - start) % TAU) + TAU) % TAU;
        const target = start + 6 * TAU + delta;
        if (wheel.indexAt(target) !== index) fails++;
      }
      return { ok: fails === 0, trials, fails, segments: n };
    },
    spin,
    get wheel() { return wheel; },
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
