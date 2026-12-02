/**
 * Spicy's Lucky Wheel — defaults.js
 * Configuración predeterminada, catálogo de imágenes incluidas y utilidades
 * compartidas. Se carga primero; expone todo bajo el espacio de nombres global `SW`.
 *
 * Nota: los colores son una propuesta editable, NO los códigos oficiales de la marca.
 */
(function () {
  'use strict';
  const SW = (window.SW = window.SW || {});

  SW.VERSION = '1.1.0';

  /** Tipografías disponibles (cargadas desde Google Fonts en index.html). */
  SW.FONTS = {
    display: ['Bowlby One', 'Bungee', 'Lilita One', 'Titan One', 'Rubik Mono One'],
    body: ['Rubik', 'Nunito', 'Space Grotesk'],
  };

  /** Imágenes incluidas en el repositorio (rutas relativas, funcionan en GitHub Pages). */
  SW.BUILTIN_IMAGES = [
    { ref: 'asset:assets/products/bolsa-gomitas.svg', name: 'Bolsa de gomitas' },
    { ref: 'asset:assets/products/mini-bolsa.svg', name: 'Mini bolsa' },
    { ref: 'asset:assets/products/sour-pack.svg', name: 'Sour pack' },
    { ref: 'asset:assets/products/combo.svg', name: 'Combo picante' },
    { ref: 'asset:assets/products/descuento-10.svg', name: '10% OFF' },
    { ref: 'asset:assets/products/descuento-20.svg', name: '20% OFF' },
    { ref: 'asset:assets/products/stickers.svg', name: 'Stickers' },
    { ref: 'asset:assets/products/gira-otra-vez.svg', name: 'Gira otra vez' },
    // Personajes oficiales de Spicy's
    { ref: 'asset:assets/characters/gummi.png', name: 'Gummi' },
    { ref: 'asset:assets/characters/gummi-sentada.png', name: 'Gummi sentada' },
    { ref: 'asset:assets/characters/gummi-sentada-2.png', name: 'Gummi sentada 2' },
    { ref: 'asset:assets/characters/chilli.png', name: 'Chilli sentado' },
    { ref: 'asset:assets/characters/chilli-sentado.png', name: 'Chilli sentado 2' },
    { ref: 'asset:assets/characters/sour.png', name: 'Sour' },
    { ref: 'asset:assets/characters/sour-2.png', name: 'Sour 2' },
    { ref: 'asset:assets/characters/spark.png', name: 'Spark' },
    { ref: 'asset:assets/characters/love-is-spice.png', name: 'Love is spice' },
  ];

  const prize = (id, name, image, color, weight, extra) =>
    Object.assign(
      {
        id,
        name,
        image,
        color,
        textColor: '', // '' = contraste automático
        weight,
        active: true,
        stock: null, // null = ilimitado
        imgScale: 1,
        imgX: 0,
        imgY: 0,
        winTitle: '¡GANASTE!',
      },
      extra || {}
    );

  const A = 'asset:assets/products/';

  SW.DEFAULT_CONFIG = {
    version: 1,
    brand: {
      logo: '', // '' = logotipo tipográfico
      wordmark: "Spicy's",
      title: '¡GIRA Y GANA!',
      subtitle: "Spicy's Lucky Wheel",
      invite: 'Dulce, ácido o enchilado: toca GIRAR y descubre tu premio.',
      welcomeTitle: '¿TE LE MIDES AL PICANTE?',
      welcomeText: 'Toca la pantalla para jugar',
      showCharacters: true,
      characters: {
        gummi: 'asset:assets/characters/gummi.png',
        chilli: 'asset:assets/characters/chilli.png',
        sour: 'asset:assets/characters/sour.png',
        spark: 'asset:assets/characters/spark.png',
      },
    },
    colors: {
      background: '#FFF1DC',
      primary: '#E8262D',
      secondary: '#FFC72C',
      accent: '#FF4F9A',
      ink: '#2A1033',
      surface: '#FFFAF2',
      rim: '#E8262D',
      pointer: '#FFC72C',
      bulbs: '#FFF4B8',
    },
    fonts: { display: 'Bowlby One', body: 'Rubik' },
    wheel: {
      size: 100, // % del espacio disponible
      spinDuration: 6, // segundos
      turns: 6, // vueltas completas mínimas
      minSegments: 6, // repite premios si hay pocos
      showImages: true,
      showLabels: true,
      idleDrift: true, // la ruleta rota lento en reposo
    },
    celebration: {
      rainIntensity: 6, // 1–10
      duration: 4.5, // segundos de lluvia
      confetti: true,
    },
    sound: { enabled: true, volume: 0.7 },
    ui: {
      welcome: true,
      showHistory: true,
      showCounter: true,
      idleSeconds: 90, // 0 = nunca volver solo a la bienvenida
    },
    admin: { pin: '1234' },
    prizes: [
      prize('p-bolsa', "Bolsa Spicy's", A + 'bolsa-gomitas.svg', '#E8262D', 10),
      prize('p-mini', 'Mini Spicy’s', A + 'mini-bolsa.svg', '#FFC72C', 22),
      prize('p-10', '10% OFF', A + 'descuento-10.svg', '#FF4F9A', 18),
      prize('p-sour', 'Sour Pack', A + 'sour-pack.svg', '#9BD43A', 10),
      prize('p-stickers', 'Stickers', A + 'stickers.svg', '#1FB5A8', 16),
      prize('p-20', '20% OFF', A + 'descuento-20.svg', '#FF8A1F', 8),
      prize('p-combo', 'Combo Picante', A + 'combo.svg', '#7A2BD1', 4),
      prize('p-otra', '¡Gira otra vez!', A + 'gira-otra-vez.svg', '#FFF1DC', 12, { winTitle: '¡CASI!' }),
    ],
  };

  /* ---------------- Utilidades compartidas ---------------- */

  SW.clone = (o) => JSON.parse(JSON.stringify(o));
  SW.uid = (p = 'id') => `${p}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
  SW.clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /** Aleatorio criptográfico en [0, 1). */
  SW.random = function () {
    if (window.crypto && crypto.getRandomValues) {
      const a = new Uint32Array(1);
      crypto.getRandomValues(a);
      return a[0] / 4294967296;
    }
    return Math.random();
  };

  SW.getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
  SW.setPath = (obj, path, value) => {
    const keys = path.split('.');
    let o = obj;
    for (let i = 0; i < keys.length - 1; i++) {
      if (o[keys[i]] == null || typeof o[keys[i]] !== 'object') o[keys[i]] = {};
      o = o[keys[i]];
    }
    o[keys[keys.length - 1]] = value;
  };

  SW.escapeHTML = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  /* Color */
  SW.color = {
    isHex: (h) => /^#[0-9a-f]{6}$/i.test(h || ''),
    rgb(hex) {
      const n = parseInt(hex.slice(1), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    },
    hex(r, g, b) {
      return '#' + [r, g, b].map((v) => Math.round(SW.clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
    },
    mix(a, b, t) {
      const A = this.rgb(a), B = this.rgb(b);
      return this.hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
    },
    luminance(hex) {
      const c = this.rgb(hex).map((v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    },
    /** Devuelve tinta o blanco según contraste con el fondo. */
    onColor(bg, ink = '#2A1033') {
      const L = this.luminance(bg);
      const Li = this.luminance(ink);
      const cInk = (Math.max(L, Li) + 0.05) / (Math.min(L, Li) + 0.05);
      const cWhite = 1.05 / (L + 0.05);
      return cInk >= cWhite ? ink : '#FFFFFF';
    },
  };

  /** Premio elegible para girar: activo, con nombre, peso > 0 y existencias. */
  SW.isEligible = (p) =>
    !!p && p.active && String(p.name || '').trim() !== '' && Number(p.weight) > 0 && (p.stock === null || p.stock > 0);

  /** Selección aleatoria ponderada. Los pesos son relativos, no porcentajes. */
  SW.weightedPick = function (items, weightOf = (x) => x.weight) {
    const total = items.reduce((s, it) => s + Math.max(0, Number(weightOf(it)) || 0), 0);
    if (!(total > 0)) return null;
    let r = SW.random() * total;
    for (const it of items) {
      r -= Math.max(0, Number(weightOf(it)) || 0);
      if (r < 0) return it;
    }
    return items[items.length - 1];
  };
})();
