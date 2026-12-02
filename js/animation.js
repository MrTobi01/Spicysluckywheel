/**
 * Spicy's Lucky Wheel — animation.js
 *  - SW.FX: lluvia del premio ganador + confeti + estrellas en un <canvas>.
 *    Las imágenes que caen son SIEMPRE la imagen del premio ganado (se pre-renderiza
 *    a un sprite pequeño para que el dibujo por cuadro sea barato).
 *  - SW.sound: efectos sintetizados con Web Audio (sin archivos de audio).
 *
 * Respeta prefers-reduced-motion: no hay lluvia ni confeti, solo la tarjeta de premio.
 */
(function () {
  'use strict';
  const SW = window.SW;
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + SW.random() * (b - a);

  class FX {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.parts = [];
      this.spawns = [];
      this.raf = 0;
      this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      this._loop = this._loop.bind(this);
      window.addEventListener('resize', () => this.resize());
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75); // límite para rendimiento
      this.dpr = dpr;
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      this.canvas.width = Math.round(this.w * dpr);
      this.canvas.height = Math.round(this.h * dpr);
    }

    /** Pre-renderiza la imagen del premio a un sprite cuadrado. */
    static sprite(img, px = 200) {
      if (!img) return null;
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      if (!iw || !ih) return null;
      const c = document.createElement('canvas');
      c.width = c.height = px;
      const g = c.getContext('2d');
      const k = Math.min(px / iw, px / ih) * 0.94;
      try {
        g.drawImage(img, (px - iw * k) / 2, (px - ih * k) / 2, iw * k, ih * k);
      } catch (e) {
        return null;
      }
      return c;
    }

    static starSprite(color, ink, px = 160) {
      const c = document.createElement('canvas');
      c.width = c.height = px;
      const g = c.getContext('2d');
      g.translate(px / 2, px / 2);
      starPath(g, px * 0.44, px * 0.2, 5);
      g.fillStyle = color;
      g.fill();
      g.lineWidth = px * 0.06;
      g.lineJoin = 'round';
      g.strokeStyle = ink;
      g.stroke();
      return c;
    }

    /**
     * @param {object} o
     * @param {HTMLImageElement|null} o.img  imagen del premio GANADO
     * @param {string[]} o.colors           paleta para confeti
     * @param {string} o.ink
     * @param {number} o.intensity          1–10
     * @param {number} o.duration           segundos
     * @param {boolean} o.confetti
     */
    celebrate(o) {
      this.stop();
      if (this.reduced.matches) return;
      this.resize();
      const intensity = SW.clamp(o.intensity || 6, 1, 10);
      const dur = SW.clamp(o.duration || 4.5, 2, 10) * 1000;
      const base = Math.min(this.w, this.h);
      this.colors = o.colors;
      this.ink = o.ink || '#2A1033';
      // Premio sin imagen → estrella con el color del premio (nunca otra imagen de producto).
      this.sprite = FX.sprite(o.img) || FX.starSprite(o.fallbackColor || this.colors[0], this.ink);
      this.dur = dur;
      this.t0 = performance.now();
      this.last = this.t0;
      this.parts = [];
      this.spawns = [];

      // Lluvia del producto ganador (escalonada durante ~65% de la duración)
      if (this.sprite) {
        const count = Math.round(6 + intensity * 6.4); // 12 … 70
        for (let i = 0; i < count; i++) {
          const at = i < 6 ? rand(0, 250) : rand(0, dur * 0.66);
          this.spawns.push({ at, make: () => this._sprite(base) });
        }
      }
      if (o.confetti !== false) {
        // cañones de confeti desde las esquinas inferiores
        const n = Math.round(intensity * 9);
        for (let i = 0; i < n; i++) {
          this.parts.push(this._confetti(true, i % 2 === 0));
        }
        // lluvia ligera de confeti
        const m = Math.round(intensity * 8);
        for (let i = 0; i < m; i++) this.spawns.push({ at: rand(200, dur * 0.7), make: () => this._confetti(false) });
        // estallido de estrellas desde el centro
        for (let i = 0; i < 10 + intensity; i++) this.parts.push(this._star(base));
      }
      this.spawns.sort((a, b) => a.at - b.at);
      this.canvas.style.opacity = '1';
      this.raf = requestAnimationFrame(this._loop);
    }

    _sprite(base) {
      const size = rand(0.085, 0.2) * base;
      return {
        kind: 'sprite',
        x: rand(-0.05, 1.05) * this.w,
        y: -size,
        size,
        vx: rand(-40, 40),
        vy: rand(120, 300),
        g: rand(320, 520),
        rot: rand(0, TAU),
        vr: rand(-3.2, 3.2),
        sway: rand(14, 60),
        freq: rand(1, 2.4),
        ph: rand(0, TAU),
        age: 0,
      };
    }

    _confetti(cannon, left) {
      const c = this.colors[Math.floor(SW.random() * this.colors.length)];
      const p = {
        kind: 'confetti',
        color: c,
        w: rand(7, 13),
        h: rand(11, 20),
        rot: rand(0, TAU),
        vr: rand(-8, 8),
        flip: rand(0, TAU),
        vflip: rand(6, 14),
        drag: rand(1.4, 2.4),
        g: 900,
        age: 0,
      };
      if (cannon) {
        p.x = left ? -10 : this.w + 10;
        p.y = this.h * rand(0.75, 1);
        const sp = rand(900, 1500) * Math.sqrt(this.h / 800);
        // izquierda: arriba-derecha · derecha: arriba-izquierda
        const a = left ? rand(-1.35, -0.75) : Math.PI + rand(0.75, 1.35);
        p.vx = Math.cos(a) * sp;
        p.vy = Math.sin(a) * sp;
      } else {
        p.x = rand(0, this.w);
        p.y = -20;
        p.vx = rand(-60, 60);
        p.vy = rand(60, 200);
        p.g = 260;
      }
      return p;
    }

    _star(base) {
      const a = rand(0, TAU);
      const sp = rand(280, 820) * (base / 800);
      return {
        kind: 'star',
        x: this.w / 2,
        y: this.h * 0.45,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 120,
        g: 380,
        size: rand(10, 26) * (base / 800),
        rot: rand(0, TAU),
        vr: rand(-5, 5),
        color: this.colors[Math.floor(SW.random() * this.colors.length)],
        life: rand(1.1, 1.8),
        age: 0,
      };
    }

    _loop(now) {
      const g = this.ctx;
      const dt = Math.min(0.04, (now - this.last) / 1000);
      this.last = now;
      const t = now - this.t0;

      while (this.spawns.length && this.spawns[0].at <= t) this.parts.push(this.spawns.shift().make());

      g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      g.clearRect(0, 0, this.w, this.h);

      const alive = [];
      for (const p of this.parts) {
        p.age += dt;
        if (p.kind === 'sprite') {
          p.vy = Math.min(p.vy + p.g * dt, 720);
          p.y += p.vy * dt;
          p.x += (p.vx + Math.cos(p.age * p.freq * TAU + p.ph) * p.sway) * dt;
          p.rot += p.vr * dt;
          if (p.y - p.size > this.h) continue;
          g.save();
          g.translate(p.x, p.y);
          g.rotate(p.rot);
          g.drawImage(this.sprite, -p.size / 2, -p.size / 2, p.size, p.size);
          g.restore();
        } else if (p.kind === 'confetti') {
          const k = Math.exp(-p.drag * dt);
          p.vx *= k;
          p.vy = p.vy * k + p.g * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vr * dt;
          p.flip += p.vflip * dt;
          if (p.y > this.h + 30 || p.age > 7) continue;
          g.save();
          g.translate(p.x, p.y);
          g.rotate(p.rot);
          g.scale(1, Math.cos(p.flip));
          g.fillStyle = p.color;
          g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          g.restore();
        } else if (p.kind === 'star') {
          p.vy += p.g * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vr * dt;
          if (p.age > p.life) continue;
          const a = 1 - Math.max(0, (p.age - p.life * 0.6) / (p.life * 0.4));
          g.save();
          g.globalAlpha = a;
          g.translate(p.x, p.y);
          g.rotate(p.rot);
          starPath(g, p.size, p.size * 0.45, 5);
          g.fillStyle = p.color;
          g.fill();
          g.lineWidth = Math.max(1.5, p.size * 0.16);
          g.strokeStyle = this.ink;
          g.lineJoin = 'round';
          g.stroke();
          g.restore();
        }
        alive.push(p);
      }
      this.parts = alive;

      const hardEnd = this.dur + 4000;
      if ((!this.parts.length && !this.spawns.length) || t > hardEnd) {
        this.stop();
        return;
      }
      this.raf = requestAnimationFrame(this._loop);
    }

    stop() {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.parts = [];
      this.spawns = [];
      if (this.ctx && this.w) {
        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
    }

    get running() {
      return !!this.raf;
    }
  }

  function starPath(g, ro, ri, n) {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 ? ri : ro;
      const a = (i * Math.PI) / n - Math.PI / 2;
      i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
  }

  /* ---------------- Sonido (Web Audio, sintetizado) ---------------- */

  const sound = {
    enabled: true,
    volume: 0.7,
    ctx: null,
    _lastTick: 0,

    /** Debe llamarse en un gesto del usuario (requisito de los navegadores). */
    unlock() {
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          this.ctx = new AC();
        }
        if (this.ctx.state === 'suspended') this.ctx.resume();
      } catch (e) {
        /* sin audio */
      }
    },

    tone(freq, dur, { type = 'square', vol = 0.2, when = 0, slideTo = 0 } = {}) {
      if (!this.enabled || !this.ctx || this.volume <= 0) return;
      const c = this.ctx;
      const t = c.currentTime + when;
      const o = c.createOscillator();
      const gn = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * this.volume), t + 0.012);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(gn).connect(c.destination);
      o.start(t);
      o.stop(t + dur + 0.03);
    },

    tick() {
      const now = performance.now();
      if (now - this._lastTick < 32) return;
      this._lastTick = now;
      this.tone(1500 + SW.random() * 200, 0.035, { type: 'square', vol: 0.06 });
    },
    start() {
      this.tone(180, 0.4, { type: 'sawtooth', vol: 0.07, slideTo: 720 });
    },
    click() {
      this.tone(700, 0.06, { type: 'triangle', vol: 0.12 });
    },
    win() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.2, { type: 'square', vol: 0.1, when: i * 0.09 }));
      this.tone(1318.5, 0.6, { type: 'triangle', vol: 0.16, when: 0.38 });
      this.tone(1046.5, 0.6, { type: 'triangle', vol: 0.1, when: 0.38 });
      for (let i = 0; i < 7; i++) this.tone(1800 + SW.random() * 2200, 0.07, { type: 'sine', vol: 0.05, when: 0.55 + i * 0.07 });
    },
    nope() {
      this.tone(330, 0.16, { type: 'square', vol: 0.08 });
      this.tone(247, 0.24, { type: 'square', vol: 0.08, when: 0.14 });
    },
  };

  SW.FX = FX;
  SW.sound = sound;
})();
