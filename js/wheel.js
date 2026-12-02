/**
 * Spicy's Lucky Wheel — wheel.js
 * Ruleta dibujada en <canvas>.
 *
 * Geometría: el puntero está ARRIBA (ángulo canvas −90°). El segmento i ocupa,
 * en coordenadas locales de la ruleta, el arco [i·s, (i+1)·s] medido en sentido
 * horario desde arriba (s = 2π/n). Con una rotación R (horaria), el punto local que
 * queda bajo el puntero es  mod(−R, 2π)  →  índice = floor(mod(−R, 2π) / s).
 *
 * El giro se calcula AL REVÉS: primero se elige el premio (ponderado) y luego se
 * calcula la rotación final exacta para que ese segmento termine bajo el puntero.
 * Al terminar, el índice se vuelve a leer desde la geometría (fuente de verdad).
 */
(function () {
  'use strict';
  const SW = window.SW;
  const TAU = Math.PI * 2;
  const mod = (a, n) => ((a % n) + n) % n;

  /**
   * Curva de giro: aceleración cuadrática corta + desaceleración larga (ease-out),
   * con velocidad continua en la unión. Devuelve progreso [0..1] para u ∈ [0..1].
   */
  function spinCurve(u, a = 0.1, p = 3.4) {
    const b = 1 - a;
    const v = 1 / (a / 2 + b / p); // velocidad máxima normalizada
    if (u <= a) return (v * u * u) / (2 * a);
    const d1 = (v * a) / 2;
    const k = (u - a) / b;
    return d1 + (1 - d1) * (1 - Math.pow(1 - k, p));
  }

  class Wheel {
    constructor(canvas, opts = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.segments = [];
      this.rotation = 0;
      this.size = 0;
      this.dpr = 1;
      this.face = document.createElement('canvas');
      this.style = { ink: '#2A1033', rim: '#E8262D', bulbs: '#FFF4B8', font: 'Bowlby One', emptyText: 'Sin premios activos', showImages: true, showLabels: true };
      this.bulbMode = 'idle';
      this.bulbPhase = 0;
      this.drift = true;
      this.paused = false;
      this.onTick = opts.onTick || null;
      this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      this._spin = null;
      this._raf = 0;
      this._last = 0;
      this._lastIndex = -1;
      this._loop = this._loop.bind(this);
    }

    /* ---------- Configuración ---------- */

    setStyle(style) {
      Object.assign(this.style, style);
      this.renderFace();
    }

    /** segments: [{ prize, img (HTMLImageElement|null) }] */
    setSegments(segments) {
      if (this._spin) throw new Error('No se pueden cambiar los segmentos durante un giro.');
      this.segments = segments.slice();
      this.renderFace();
    }

    resize(cssSize) {
      cssSize = Math.max(120, Math.floor(cssSize));
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      if (cssSize === this.size && dpr === this.dpr) return;
      this.size = cssSize;
      this.dpr = dpr;
      this.canvas.width = Math.round(cssSize * dpr);
      this.canvas.height = Math.round(cssSize * dpr);
      this.canvas.style.width = cssSize + 'px';
      this.canvas.style.height = cssSize + 'px';
      this.renderFace();
      this.draw();
    }

    get geometry() {
      const S = this.size;
      const R = (S / 2) * 0.93; // radio exterior (aro)
      const rimW = R * 0.09;
      const r = R - rimW; // radio de la cara con segmentos
      return { S, cx: S / 2, cy: S / 2, R, rimW, r };
    }

    indexAt(rotation = this.rotation) {
      const n = this.segments.length;
      if (!n) return -1;
      return Math.floor(mod(-rotation, TAU) / (TAU / n)) % n;
    }

    get isSpinning() {
      return !!this._spin;
    }

    /* ---------- Dibujo estático de la cara (se cachea en un canvas) ---------- */

    renderFace() {
      if (!this.size) return;
      const { r } = this.geometry;
      const dpr = this.dpr;
      const D = Math.ceil(r * 2 * dpr);
      const c = this.face;
      c.width = D;
      c.height = D;
      const g = c.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, r * 2, r * 2);
      g.translate(r, r);
      const st = this.style;
      const n = this.segments.length;

      if (!n) {
        g.beginPath();
        g.arc(0, 0, r, 0, TAU);
        g.fillStyle = SW.color.mix(st.rim, '#ffffff', 0.85);
        g.fill();
        this._dots(g, r, 0, TAU, st.ink, 0.12);
        g.fillStyle = st.ink;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = `${Math.round(r * 0.075)}px "${st.font}", sans-serif`;
        g.fillText(st.emptyText, 0, -r * 0.5);
        return;
      }

      const seg = TAU / n;
      const lineW = Math.max(2, r * 0.016);

      for (let i = 0; i < n; i++) {
        const s = this.segments[i];
        const a0 = -Math.PI / 2 + i * seg;
        const a1 = a0 + seg;
        g.save();
        g.beginPath();
        g.moveTo(0, 0);
        g.arc(0, 0, r, a0, a1);
        g.closePath();
        g.fillStyle = s.prize.color;
        g.fill();
        g.clip();
        // banda luminosa exterior + trama de semitonos (textura retro)
        g.beginPath();
        g.arc(0, 0, r, a0, a1);
        g.arc(0, 0, r * 0.9, a1, a0, true);
        g.closePath();
        g.fillStyle = 'rgba(255,255,255,0.2)';
        g.fill();
        this._dots(g, r, a0, a1, SW.color.luminance(s.prize.color) > 0.5 ? st.ink : '#ffffff', 0.1);
        this._content(g, s, a0, seg, r);
        g.restore();
      }

      // separadores
      g.strokeStyle = st.ink;
      g.lineWidth = lineW;
      g.lineCap = 'round';
      if (n > 1) {
        for (let i = 0; i < n; i++) {
          const a = -Math.PI / 2 + i * seg;
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          g.stroke();
          // remache en el borde
          g.beginPath();
          g.arc(Math.cos(a) * r * 0.955, Math.sin(a) * r * 0.955, r * 0.018, 0, TAU);
          g.fillStyle = st.bulbs;
          g.fill();
          g.lineWidth = Math.max(1, r * 0.006);
          g.stroke();
          g.lineWidth = lineW;
        }
      }
      // anillo interior del cubo
      g.beginPath();
      g.arc(0, 0, r * 0.29, 0, TAU);
      g.fillStyle = st.ink;
      g.fill();
    }

    /** Trama de puntos sutil dentro del arco [a0, a1]. */
    _dots(g, r, a0, a1, color, alpha) {
      g.save();
      g.globalAlpha = alpha;
      g.fillStyle = color;
      const step = Math.max(7, r * 0.035);
      const dot = step * 0.16;
      for (let y = -r; y <= r; y += step) {
        for (let x = -r; x <= r; x += step) {
          const d = Math.hypot(x, y);
          if (d < r * 0.32 || d > r * 0.68) continue; // fuera de la zona del texto
          const ang = Math.atan2(y, x);
          // filtra por arco (normalizado)
          const rel = mod(ang - a0, TAU);
          if (rel > a1 - a0) continue;
          g.beginPath();
          g.arc(x, y, dot, 0, TAU);
          g.fill();
        }
      }
      g.restore();
    }

    /** Imagen + nombre del premio, centrados en el segmento y legibles bajo el puntero. */
    _content(g, s, a0, seg, r) {
      const st = this.style;
      const p = s.prize;
      const mid = a0 + seg / 2;
      const half = Math.min(seg / 2, Math.PI / 2);
      const chord = (rho) => 2 * rho * Math.sin(half);
      g.save();
      g.rotate(mid + Math.PI / 2); // "arriba" apunta hacia el borde exterior

      const showImg = st.showImages && s.img;
      const showLbl = st.showLabels;

      // Imagen (hacia el centro) — el nombre va cerca del borde, donde el segmento es más ancho
      if (showImg) {
        const rho = showLbl ? r * 0.535 : r * 0.62;
        const box = Math.min(r * (showLbl ? 0.29 : 0.42), chord(rho) * 0.8);
        const iw = s.img.naturalWidth || s.img.width;
        const ih = s.img.naturalHeight || s.img.height;
        if (iw && ih && box > 4) {
          const k = Math.min(box / iw, box / ih) * p.imgScale;
          const w = iw * k;
          const h = ih * k;
          try {
            g.drawImage(s.img, -w / 2 + p.imgX * box, -rho - h / 2 + p.imgY * box, w, h);
          } catch (e) {
            /* imagen no decodificable: se omite */
          }
        }
      }

      // Nombre
      if (showLbl && p.name) {
        const rho = showImg ? r * 0.8 : r * 0.62;
        const maxW = chord(rho - r * 0.06) * 0.86;
        const textColor = p.textColor || SW.color.onColor(p.color, st.ink);
        const maxFs = r * (showImg ? 0.078 : 0.095);
        const minFs = Math.max(9, r * 0.034);
        const { lines, fs } = this._fitText(g, p.name.toUpperCase(), maxW, maxFs, minFs, showImg ? r * 0.17 : r * 0.34);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = `${fs}px "${st.font}", sans-serif`;
        g.lineJoin = 'round';
        const lh = fs * 1.02;
        const y0 = -rho - ((lines.length - 1) * lh) / 2;
        const outline = textColor.toUpperCase() === '#FFFFFF';
        lines.forEach((ln, i) => {
          const y = y0 + i * lh;
          if (outline) {
            g.strokeStyle = st.ink;
            g.lineWidth = Math.max(2, fs * 0.22);
            g.strokeText(ln, 0, y);
          }
          g.fillStyle = textColor;
          g.fillText(ln, 0, y);
        });
      }
      g.restore();
    }

    /** Ajusta tamaño y divide en 1–2 líneas para que el nombre nunca se corte. */
    _fitText(g, text, maxW, maxFs, minFs, maxH) {
      const font = this.style.font;
      const words = text.split(/\s+/).filter(Boolean);
      const measure = (s, fs) => {
        g.font = `${fs}px "${font}", sans-serif`;
        return g.measureText(s).width;
      };
      for (let fs = maxFs; fs >= minFs; fs -= Math.max(0.5, fs * 0.06)) {
        if (measure(text, fs) <= maxW) return { lines: [text], fs };
        if (words.length > 1 && fs * 2.04 <= maxH) {
          let best = null;
          for (let i = 1; i < words.length; i++) {
            const l1 = words.slice(0, i).join(' ');
            const l2 = words.slice(i).join(' ');
            const w = Math.max(measure(l1, fs), measure(l2, fs));
            if (!best || w < best.w) best = { w, lines: [l1, l2] };
          }
          if (best && best.w <= maxW) return { lines: best.lines, fs };
        }
      }
      // Último recurso: recortar con elipsis al tamaño mínimo
      let s = text;
      while (s.length > 1 && measure(s + '…', minFs) > maxW) s = s.slice(0, -1);
      return { lines: [s.length < text.length ? s.trimEnd() + '…' : s], fs: minFs };
    }

    /* ---------- Dibujo por cuadro ---------- */

    draw() {
      const g = this.ctx;
      const { S, cx, cy, R, rimW, r } = this.geometry;
      if (!S) return;
      const st = this.style;
      g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      g.clearRect(0, 0, S, S);

      // sombra dura desplazada (look sticker)
      g.beginPath();
      g.arc(cx + R * 0.035, cy + R * 0.05, R, 0, TAU);
      g.fillStyle = st.ink;
      g.fill();

      // aro
      g.beginPath();
      g.arc(cx, cy, R, 0, TAU);
      g.fillStyle = st.rim;
      g.fill();
      g.lineWidth = Math.max(2, R * 0.02);
      g.strokeStyle = st.ink;
      g.stroke();
      // brillo del aro
      g.beginPath();
      g.arc(cx, cy, R - rimW * 0.5, Math.PI * 1.08, Math.PI * 1.42);
      g.strokeStyle = 'rgba(255,255,255,0.35)';
      g.lineWidth = rimW * 0.18;
      g.lineCap = 'round';
      g.stroke();

      // cara giratoria
      g.save();
      g.translate(cx, cy);
      g.rotate(this.rotation);
      g.drawImage(this.face, -r, -r, r * 2, r * 2);
      g.restore();

      // borde interior
      g.beginPath();
      g.arc(cx, cy, r, 0, TAU);
      g.lineWidth = Math.max(2, R * 0.022);
      g.strokeStyle = st.ink;
      g.stroke();

      // bombillos
      const N = 24;
      const br = rimW * 0.24;
      const rr = R - rimW / 2;
      const off = SW.color.mix(st.bulbs, st.ink, 0.55);
      for (let k = 0; k < N; k++) {
        const a = -Math.PI / 2 + (k + 0.5) * (TAU / N);
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr;
        const lit = this._bulbLit(k);
        g.beginPath();
        g.arc(x, y, br, 0, TAU);
        g.fillStyle = lit ? st.bulbs : off;
        g.fill();
        g.lineWidth = Math.max(1, br * 0.32);
        g.strokeStyle = st.ink;
        g.stroke();
        if (lit) {
          g.beginPath();
          g.arc(x - br * 0.3, y - br * 0.3, br * 0.3, 0, TAU);
          g.fillStyle = 'rgba(255,255,255,0.9)';
          g.fill();
        }
      }
    }

    _bulbLit(k) {
      if (this.reduced.matches) return k % 2 === 0;
      const p = this.bulbPhase;
      switch (this.bulbMode) {
        case 'spin':
          return (k + Math.floor(p * 18)) % 3 === 0;
        case 'win':
          return Math.floor(p * 7) % 2 === 0 ? true : k % 2 === 0;
        default:
          return (k + Math.floor(p * 1.6)) % 2 === 0;
      }
    }

    /* ---------- Bucle de animación ---------- */

    start() {
      if (!this._raf) this._raf = requestAnimationFrame(this._loop);
    }
    stop() {
      cancelAnimationFrame(this._raf);
      this._raf = 0;
      this._last = 0;
    }

    _loop(t) {
      this._raf = requestAnimationFrame(this._loop);
      const dt = this._last ? Math.min(0.05, (t - this._last) / 1000) : 0;
      this._last = t;
      const reduced = this.reduced.matches;
      if (this._spin) this._stepSpin(t);
      else if (this.drift && !reduced && !this.paused && this.segments.length) this.rotation = mod(this.rotation + dt * 0.1, TAU);
      if (!reduced) this.bulbPhase += dt;
      this.draw();
    }

    /**
     * Gira hasta que el segmento `index` quede bajo el puntero.
     * Resuelve con el índice leído de la geometría final.
     */
    spinTo(index, { duration = 6, turns = 6 } = {}) {
      const n = this.segments.length;
      if (this._spin) return Promise.reject(new Error('Ya hay un giro en curso.'));
      if (!n || index < 0 || index >= n) return Promise.reject(new Error('Segmento inválido.'));
      const seg = TAU / n;
      // posición aleatoria dentro del segmento, lejos de los bordes (±35% desde el centro)
      const jitter = (SW.random() * 2 - 1) * 0.35;
      const desired = -((index + 0.5 + jitter) * seg);
      const start = this.rotation;
      const delta = mod(desired - start, TAU);
      const reduced = this.reduced.matches;
      const fullTurns = reduced ? 1 : Math.max(1, Math.round(turns));
      const dur = (reduced ? Math.min(1.5, duration) : duration) * 1000;
      const target = start + fullTurns * TAU + delta;
      this._lastIndex = this.indexAt(start);
      this.bulbMode = 'spin';
      return new Promise((resolve) => {
        this._spin = { start, target, t0: performance.now(), dur, resolve };
        this.start();
      });
    }

    _stepSpin(now) {
      const s = this._spin;
      const u = Math.min(1, (now - s.t0) / s.dur);
      this.rotation = s.start + (s.target - s.start) * spinCurve(u);
      const idx = this.indexAt(this.rotation);
      if (idx !== this._lastIndex) {
        this._lastIndex = idx;
        if (this.onTick) this.onTick(u);
      }
      if (u >= 1) {
        this.rotation = mod(s.target, TAU);
        this._spin = null;
        this.bulbMode = 'win';
        s.resolve(this.indexAt(this.rotation));
      }
    }

    reset() {
      if (this._spin) return;
      this.rotation = 0;
      this.bulbMode = 'idle';
      this.draw();
    }
  }

  SW.Wheel = Wheel;
  SW.spinCurve = spinCurve;
})();
