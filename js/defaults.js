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

  SW.VERSION = '1.2.1';

  /**
   * Revisión de la configuración predeterminada. Al subirla, los dispositivos con una
   * configuración guardada de una revisión anterior adoptan la nueva predeterminada
   * (las estadísticas se conservan).
   */
  SW.PRESET_REV = 3;

  /** Tipografías disponibles (cargadas desde Google Fonts en index.html). */
  SW.FONTS = {
    display: ['Bowlby One', 'Bungee', 'Lilita One', 'Titan One', 'Rubik Mono One'],
    body: ['Rubik', 'Nunito', 'Space Grotesk'],
  };

  /** Imágenes incluidas en el repositorio (rutas relativas, funcionan en GitHub Pages). */
  SW.BUILTIN_IMAGES = [
    // Imágenes de marca (configuración oficial del stand)
    { ref: "asset:assets/brand/spark-y-sparkies.webp", name: "Spark y sparkies" },
    { ref: "asset:assets/brand/bono-de-6k.png", name: "bono de 6k" },
    { ref: "asset:assets/brand/recurso-249.png", name: "Recurso 249" },
    { ref: "asset:assets/brand/ast-sparkies-bolsa.png", name: "Ast Sparkies bolsa" },
    { ref: "asset:assets/brand/chileta.png", name: "Chileta" },
    { ref: "asset:assets/brand/logo-spicys.webp", name: "Logo spicys" },
    { ref: "asset:assets/brand/spark.webp", name: "Spark" },
    { ref: "asset:assets/brand/gummi-sentada.webp", name: "Gummi sentada" },
    { ref: "asset:assets/brand/sour.webp", name: "Sour" },
    { ref: "asset:assets/brand/chillli-sentado.webp", name: "Chillli sentado" },
    { ref: "asset:assets/brand/gummi.webp", name: "Gummi" },
    { ref: "asset:assets/brand/recurso-269.webp", name: "Recurso 269" },
    // Ilustraciones provisionales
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

  /** Configuración oficial del stand (exportada desde el panel el 2026-12-01). */
  SW.DEFAULT_CONFIG = {
    "version": 1,
    "brand": {
      "logo": "asset:assets/brand/logo-spicys.webp",
      "wordmark": "Spicy's",
      "title": "¡GIRA Y GANA!",
      "subtitle": "Spicy's rueda de la fortuna",
      "invite": "Toca GIRAR y descubre tu premio.",
      "welcomeTitle": "¿LIST@ PARA PROBAR SUERTE?",
      "welcomeText": "Toca la pantalla para jugar",
      "showCharacters": true,
      "characters": {
        "gummi": "asset:assets/brand/gummi-sentada.webp",
        "chilli": "asset:assets/characters/chilli.png",
        "sour": "asset:assets/brand/sour.webp",
        "spark": "asset:assets/characters/spark.png"
      }
    },
    "colors": {
      "background": "#ba1a1a",
      "primary": "#ba1a1a",
      "secondary": "#ffffff",
      "accent": "#FF4F9A",
      "ink": "#2A1033",
      "surface": "#FFFAF2",
      "rim": "#E8262D",
      "pointer": "#fdd5e8",
      "bulbs": "#FFF4B8"
    },
    "fonts": {
      "display": "Titan One",
      "body": "Space Grotesk"
    },
    "wheel": {
      "size": 111,
      "spinDuration": 6,
      "turns": 6,
      "minSegments": 6,
      "showImages": true,
      "showLabels": true,
      "idleDrift": true
    },
    "celebration": {
      "rainIntensity": 10,
      "duration": 5,
      "confetti": true
    },
    "sound": {
      "enabled": true,
      "volume": 0.7
    },
    "ui": {
      "welcome": true,
      "showHistory": true,
      "showCounter": true,
      "idleSeconds": 90
    },
    "admin": {
      "pin": "1234"
    },
    "prizes": [
      {
        "id": "p-bolsa",
        "name": "Chileta",
        "image": "asset:assets/brand/chileta.png",
        "color": "#fadeea",
        "textColor": "",
        "weight": 20,
        "active": true,
        "stock": 13,
        "imgScale": 1.5,
        "imgX": 0,
        "imgY": 0,
        "winTitle": "¡GANASTE!"
      },
      {
        "id": "p-mini",
        "name": "Sparkies",
        "image": "asset:assets/brand/spark-y-sparkies.webp",
        "color": "#ba1a1a",
        "textColor": "",
        "weight": 12,
        "active": true,
        "stock": null,
        "imgScale": 1.6,
        "imgX": -0.18,
        "imgY": 0,
        "winTitle": "¡GANASTE!"
      },
      {
        "id": "p-10",
        "name": "10% OFF",
        "image": "asset:assets/products/descuento-10.svg",
        "color": "#ba1a1a",
        "textColor": "",
        "weight": 4,
        "active": true,
        "stock": null,
        "imgScale": 1,
        "imgX": 0,
        "imgY": 0,
        "winTitle": "¡GANASTE!"
      },
      {
        "id": "p-sour",
        "name": "Mix spicys",
        "image": "asset:assets/brand/logo-spicys.webp",
        "color": "#fadeea",
        "textColor": "",
        "weight": 3,
        "active": true,
        "stock": 2,
        "imgScale": 1,
        "imgX": 0,
        "imgY": 0,
        "winTitle": "¡GANASTE!"
      },
      {
        "id": "p-stickers",
        "name": "6k EN TU PROXIMA COMPRA",
        "image": "asset:assets/brand/bono-de-6k.png",
        "color": "#ba1a1a",
        "textColor": "",
        "weight": 0.5,
        "active": true,
        "stock": 2,
        "imgScale": 1,
        "imgX": 0,
        "imgY": 0,
        "winTitle": "¡GANASTE!"
      },
      {
        "id": "p-khtaoj8ela",
        "name": "¡GRACIAS POR INTENTAR! ",
        "image": "asset:assets/brand/gummi-sentada.webp",
        "color": "#E8262D",
        "textColor": "",
        "weight": 52,
        "active": true,
        "stock": null,
        "imgScale": 1.3,
        "imgX": 0,
        "imgY": 0,
        "winTitle": "Será en otra ocasión..."
      },
      {
        "id": "p-20",
        "name": "10% OFF",
        "image": "asset:assets/products/descuento-10.svg",
        "color": "#FF8A1F",
        "textColor": "",
        "weight": 8,
        "active": true,
        "stock": 5,
        "imgScale": 1,
        "imgX": 0,
        "imgY": 0,
        "winTitle": "¡GANASTE!"
      },
      {
        "id": "p-vo7bhk48zd",
        "name": "¡GRACIAS POR INTENTAR!",
        "image": "asset:assets/brand/chillli-sentado.webp",
        "color": "#E8262D",
        "textColor": "",
        "weight": 50,
        "active": true,
        "stock": null,
        "imgScale": 1,
        "imgX": 0,
        "imgY": 0,
        "winTitle": "Será en otra ocasión..."
      },
      {
        "id": "p-combo",
        "name": "¡COMBO LOVE IS SPICE!",
        "image": "asset:assets/brand/recurso-249.png",
        "color": "#fbe5ee",
        "textColor": "",
        "weight": 3,
        "active": true,
        "stock": 4,
        "imgScale": 1.7,
        "imgX": 0,
        "imgY": 0,
        "winTitle": "¡FELICIDADES!"
      },
      {
        "id": "p-hu8qkba1bn",
        "name": "Chileta",
        "image": "asset:assets/brand/chileta.png",
        "color": "#fadeea",
        "textColor": "",
        "weight": 20,
        "active": true,
        "stock": 7,
        "imgScale": 1.5,
        "imgX": 0,
        "imgY": 0,
        "winTitle": "¡GANASTE!"
      },
      {
        "id": "p-1xpl0055z9",
        "name": "¡GRACIAS POR INTENTAR!",
        "image": "asset:assets/brand/gummi-sentada.webp",
        "color": "#E8262D",
        "textColor": "",
        "weight": 52,
        "active": true,
        "stock": null,
        "imgScale": 0.85,
        "imgX": 0,
        "imgY": 0,
        "winTitle": "Será en otra ocasión..."
      },
      {
        "id": "p-72x2d574vj",
        "name": "6k EN TU PROXIMA COMPRA (copia)",
        "image": "asset:assets/brand/bono-de-6k.png",
        "color": "#ba1a1a",
        "textColor": "",
        "weight": 0.3,
        "active": true,
        "stock": 2,
        "imgScale": 1,
        "imgX": 0,
        "imgY": 0,
        "winTitle": "¡GANASTE!"
      },
      {
        "id": "p-otra",
        "name": "¡Gira otra vez!",
        "image": "asset:assets/products/gira-otra-vez.svg",
        "color": "#FFF1DC",
        "textColor": "",
        "weight": 35,
        "active": true,
        "stock": null,
        "imgScale": 0.75,
        "imgX": 0,
        "imgY": 0,
        "winTitle": "¡CASI!"
      }
    ],
    "presetRev": 2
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
