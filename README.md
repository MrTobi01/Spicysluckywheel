# SPICY'S LUCKY WHEEL 🌶️

Ruleta de premios interactiva para los stands y activaciones de **Spicy's**, gomitas enchiladas de Cartagena, Colombia.
Está hecha con HTML, CSS y JavaScript puros: no usa servidor, ni base de datos, ni servicios de pago. Se publica gratis con **GitHub Pages**.

---

## Qué incluye

**Modo público (para los participantes)**
- Ruleta grande con imágenes y nombres, puntero animado y bombillos tipo concurso de TV.
- Botón **GIRAR** en el centro. También se puede girar **deslizando el dedo** sobre la ruleta, o con la barra espaciadora.
- El giro acelera, llega a su máxima velocidad y frena de forma progresiva. El puntero termina exactamente en el premio calculado.
- Celebración: destello, «¡GANASTE!», imagen y nombre del premio, y **lluvia de la imagen del premio ganado** con confeti y estrellas.
- Pantalla de bienvenida (se puede desactivar). Si nadie toca la pantalla durante un tiempo, la app vuelve sola a la bienvenida (configurable).
- Barra de controles: contador de giros, historial, sonido, pantalla completa e inicio.
- Respeta `prefers-reduced-motion`: si el dispositivo pide menos movimiento, no hay lluvia ni confeti y el giro es corto.
- No pide ningún dato personal a los participantes.

**Panel de administración (protegido con PIN)**
- **Premios**: crear, editar, duplicar, ordenar, activar/desactivar y eliminar. Para cada premio se configura nombre, imagen, color, color del texto, peso de probabilidad, cantidad disponible, mensaje al ganar, y tamaño y encuadre de la imagen.
- **Probabilidades**: barra y tabla con el porcentaje equivalente de cada peso.
- **Apariencia**: logotipo, título, subtítulo, mensajes, personajes, 9 colores editables, tipografías, tamaño de la ruleta y segmentos mínimos.
- **Giro y fiesta**: duración del giro, número de vueltas, intensidad y duración de la lluvia, confeti, sonido y volumen, bienvenida, regreso por inactividad, y mostrar u ocultar al público el historial y el contador.
- **Imágenes**: biblioteca local (IndexedDB). Permite cargar, ver la vista previa, **reemplazar** (se actualiza en todos los lugares donde se usa) y eliminar.
- **Estadísticas**: giros totales, giros de hoy, conteo por premio y registro con fecha y hora. Se puede exportar en CSV o reiniciar.
- **Datos**: guardar, exportar e importar en JSON (incluye las imágenes), cambiar el PIN, reiniciar la ruleta y restaurar la configuración predeterminada.

---

## 1. Descargar o clonar el proyecto

**Opción A, con Git:**
```bash
git clone https://github.com/TU-USUARIO/spicys-lucky-wheel.git
```

**Opción B, sin Git:** en GitHub, pulsa **Code → Download ZIP** y descomprime el archivo.

## 2. Abrirlo localmente

- **Lo más fácil:** haz doble clic en `index.html` y se abrirá en Chrome. Todo funciona sin instalar nada.
- **Recomendado para pruebas**, porque se comporta igual que en GitHub Pages: abre un servidor local dentro de la carpeta.
  ```bash
  # con Python
  python -m http.server 8080
  # o con Node
  npx serve .
  ```
  Luego abre `http://localhost:8080`.

> La configuración que guardes en `file://` es distinta de la que guardes en `localhost` o en GitHub Pages. Cada dirección tiene su propio almacenamiento.

## 3. Subirlo a GitHub

1. Crea una cuenta en <https://github.com> si no la tienes.
2. Pulsa **New repository**, ponle un nombre (por ejemplo `spicys-lucky-wheel`), márcalo como **Public** y créalo.
3. Sube los archivos:
   - **Desde la web:** en el repositorio vacío pulsa **uploading an existing file**, arrastra **todo el contenido** de esta carpeta (`index.html`, `css/`, `js/`, `assets/`, `README.md`, `.nojekyll`) y pulsa **Commit changes**.
   - **Con Git:**
     ```bash
     cd spicys-lucky-wheel
     git init
     git add .
     git commit -m "Spicy's Lucky Wheel"
     git branch -M main
     git remote add origin https://github.com/TU-USUARIO/spicys-lucky-wheel.git
     git push -u origin main
     ```

> `index.html` debe quedar en la **raíz** del repositorio, no dentro de otra carpeta.

## 4. Activar GitHub Pages

1. En el repositorio, entra a **Settings → Pages**.
2. En **Build and deployment → Source** elige **Deploy from a branch**.
3. En **Branch** elige `main`, carpeta `/ (root)`, y pulsa **Save**.
4. Espera uno o dos minutos. La página quedará en:
   `https://TU-USUARIO.github.io/spicys-lucky-wheel/`

## 5. Abrirlo desde una tableta

1. Abre la dirección de GitHub Pages en **Chrome**.
2. Opcional: en el menú ⋮ elige **Agregar a la pantalla principal** para abrirla como una app.
3. Pulsa el botón ⛶ de **pantalla completa** (arriba a la derecha).
4. Recomendado para el stand: brillo alto, desactivar el bloqueo automático de pantalla y dejar la tableta conectada a la corriente.
5. Las tipografías se cargan desde Google Fonts. Abre la página una vez con internet antes del evento. Si no hay conexión, se usan fuentes de respaldo y todo sigue funcionando.

## 6. Entrar al panel de administración

1. Toca el **engranaje** semitransparente de la esquina inferior izquierda.
2. Escribe el PIN. **PIN predeterminado: `1234`**.
3. **Cámbialo** de inmediato en **Datos → PIN de administración**.

> El PIN evita que el público cambie la configuración por accidente. No es una medida de seguridad fuerte, porque todo vive en el navegador.

## 7. Modificar premios y cargar imágenes

- En la pestaña **Premios**:
  - Edita el nombre, el **peso**, la **cantidad** (vacío significa ilimitada) y el color.
  - Toca la imagen del premio para **cambiarla**: elige una incluida, una ya cargada o **Subir desde el dispositivo** (PNG, JPG, WEBP o SVG).
  - En **Texto, imagen y encuadre** ajusta el tamaño y la posición de la imagen dentro del segmento, el color del texto y el mensaje al ganar (por ejemplo «¡CASI!» para «Gira otra vez»).
  - El interruptor activa o desactiva el premio. Las flechas cambian el orden en la ruleta.
- Los cambios se ven **en vivo** en la ruleta y se guardan solos. El botón **Guardar** fuerza el guardado.
- Para el logotipo y los personajes (Gummi, Chilli, Sour y Spark), ve a **Apariencia**.
- Sin un logotipo cargado se muestra un **logotipo tipográfico** editable. Sube el logotipo oficial desde **Apariencia → Logotipo**.
- Los colores predeterminados son una propuesta. Configura los **colores oficiales de la marca** en **Apariencia → Colores**. El botón «Aplicar colores de marca a los segmentos» los aplica a toda la ruleta.

### Cómo funcionan los pesos

Los pesos son **relativos**, no porcentajes. Por ejemplo:

| Premio | Peso | Probabilidad |
|---|---|---|
| A | 50 | 50 % |
| B | 30 | 30 % |
| C | 15 | 15 % |
| D | 5 | 5 % |

Si la suma no da 100, la app calcula el porcentaje equivalente y lo muestra en el panel. Solo participan los premios **activos**, con nombre, peso mayor que 0 y cantidad disponible. Si no queda ninguno, la ruleta no deja girar y muestra un aviso.

Cuando un premio tiene cantidad limitada, cada vez que sale se descuenta una unidad. Al llegar a 0 sale de la ruleta (después de la celebración).

---

## ⚠️ Dónde se guarda la información

- La configuración (en **localStorage**) y las imágenes cargadas (en **IndexedDB**) quedan guardadas **solo en el navegador y el dispositivo donde se hicieron los cambios**.
- **No** se sincronizan entre tabletas, **no** se suben a GitHub y se pierden si se borran los datos del navegador.
- Para usar la misma configuración en otro dispositivo: **Datos → Exportar JSON** en el primero, y **Datos → Importar JSON** en el segundo. El JSON incluye las imágenes.
- **Alternativa permanente:** copia tus imágenes a `assets/products/` (o `assets/logo/`, `assets/characters/`) en el repositorio. Luego, en el selector de imágenes, usa **«Usar un archivo del repositorio (ruta)»**, por ejemplo `assets/products/bolsa-mango.png`. Así la imagen está disponible en cualquier dispositivo que abra la página publicada.

---

## Estructura del proyecto

```
spicys-lucky-wheel/
├── index.html            Estructura de pantallas: público, celebración, PIN y admin
├── .nojekyll             Le indica a GitHub Pages que publique los archivos tal cual
├── css/
│   └── styles.css        Identidad visual, layout responsive y animaciones CSS
├── js/
│   ├── defaults.js       Configuración predeterminada, premios iniciales y utilidades
│   ├── storage.js        localStorage, IndexedDB, limpieza de SVG y exportar/importar JSON
│   ├── wheel.js          Ruleta en <canvas>: dibujo, geometría y curva de giro
│   ├── animation.js      Lluvia del premio, confeti, estrellas y sonidos (Web Audio)
│   ├── admin.js          Panel de administración
│   └── app.js            Orquestación: giro, celebración, bienvenida, historial y PIN
└── assets/
    ├── logo/             Pon aquí el logotipo oficial si quieres versionarlo (ver LEEME.txt)
    ├── brand/            Logo e imágenes oficiales de premios usadas por la configuración predeterminada
    ├── characters/       Personajes oficiales: Gummi, Chilli, Sour, Spark y variantes (PNG optimizados)
    └── products/         Ilustraciones provisionales de productos y descuentos
```

Los personajes de `assets/characters/` son los **oficiales de Spicy's**. Las ilustraciones de productos en `assets/products/` son **provisionales**: reemplázalas por fotos reales desde el panel o desde esa carpeta.

## Notas técnicas

- **Exactitud del resultado:** primero se elige el premio con un sorteo ponderado (`crypto.getRandomValues`). Después se calcula la rotación final exacta para que ese segmento quede bajo el puntero, en una posición aleatoria lejos de los bordes. Al terminar, el premio mostrado se **lee de la geometría final**, de modo que la pantalla nunca muestra un premio distinto del que señala el puntero.
- **Rendimiento:** la cara de la ruleta se dibuja una sola vez en un canvas de caché y en cada cuadro solo se rota. Las imágenes de la lluvia se convierten antes en sprites pequeños, la densidad de píxeles se limita y el bucle de la ruleta se pausa mientras se ve la bienvenida.
- **SVG seguro:** a los SVG cargados se les eliminan `<script>`, `foreignObject`, atributos `on*`, enlaces externos y `@import` antes de guardarlos.
- **Caché:** los archivos CSS y JS llevan `?v=1.2.1`. Si modificas el código y lo publicas, cambia ese número en `index.html` para que las tabletas descarguen la versión nueva.

### Pruebas desde la consola del navegador

```js
SW.debug.simulate(100000)    // compara la probabilidad esperada con la observada
SW.debug.verifyGeometry()    // verifica que el segmento calculado coincida con el puntero
```

## Compatibilidad

Probado en Chrome de escritorio (1280×800), tableta horizontal (1024×768), tableta vertical (768×1024) y móvil (375×812). Usa funciones modernas de CSS (container queries, `color-mix`), compatibles con Chrome 111 o superior, Edge, y Safari 16.4 o superior.

## Cambiar la configuración predeterminada

La configuración predeterminada (la que ve cualquier dispositivo nuevo) vive en `js/defaults.js` → `SW.DEFAULT_CONFIG`, y sus imágenes en `assets/brand/`.
Para publicar una nueva: configúrala en el panel, exporta el JSON y pide que se convierta en predeterminada (o edita `defaults.js`).
Al cambiarla, sube `SW.PRESET_REV` en `defaults.js`: los dispositivos que tenían guardada una configuración anterior adoptarán la nueva automáticamente (las estadísticas se conservan).
