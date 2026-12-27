## 7. DISEÑO VISUAL [TODOS]

### 7.1 Evitar el aspecto genérico de "hecho con IA"
Síntomas: degradado morado/azul (#667EEA -> #764BA2), título "Transforma tu negocio con IA", tres tarjetas Rápido/Seguro/Escalable, mismo diseño para cualquier proyecto.
- [D1] Un prompt de una línea produce lo genérico. Definir antes: público, sensación, paleta (con hex), tipografías, referencias visuales y un elemento memorable. Si el usuario no los dio, proponer 2 direcciones y construir con la recomendada (B-2, ST1), listándolo en "Supuestos".
- [D2] Herramientas de apoyo si están disponibles: Taste Skill, Impeccable, Emil Kowalski (tiempos de animación), Scroll Craft, Playwright MCP.
- [D3] **Si esas herramientas NO están disponibles, aplicar los principios a mano:** (a) paleta y tipografías antes de escribir CSS; (b) sistema de variables CSS para color, espaciado y radios; (c) jerarquía tipográfica clara; (d) 3 referencias del sector como inspiración, no para copiar; (e) revisión en móvil y escritorio. Un agente sin plugins NUNCA se bloquea por esto.
- [D4] Sistema de diseño mínimo definido una vez y reutilizado.
- [D5] Textos específicos del negocio, no frases de relleno.
- [D6] Verificar visualmente en escritorio y móvil antes de entregar.
- [D7] Usar solo imágenes, fuentes e iconos con licencia que permita su uso comercial (DEP6). Las referencias son inspiración; el diseño y el contenido entregados deben ser originales.
- [D8] **Libertad creativa con criterio.** La IA tiene libertad total sobre la dirección visual, pero cada decisión debe poder explicarse en una línea: por qué esa paleta, por qué esa tipografía, por qué ese movimiento. Si no hay una razón ligada al público o al objetivo, se elimina (B-25, EST1–EST5).
- [D9] **La creatividad no es excusa para sobrecargar.** Máximo 2 familias tipográficas, máximo 3 niveles de énfasis visual, un solo llamado a la acción principal por vista (EST3, EST4). Más no es más llamativo: es más ruidoso (AP3, AP8).

### 7.2 Librerías de animación y movimiento [SI APLICA: el diseño lo justifica]
Ejemplos de referencia: **GSAP** (animación), **Lenis** (desplazamiento suave), **React Bits** (biblioteca de componentes animados).
- [AN1] Usarlas con un propósito de diseño claro, no por defecto. Una página sin movimiento innecesario es más rápida y accesible.
- [AN2] Verificar licencia vigente, compatibilidad con el stack y versión fija (DEP5, DEP6) antes de instalar.
- [AN3] Medir su costo en peso y rendimiento (§6.4 y PERF1–PERF3); cargarlas solo en las páginas donde se usan.
- [AN4] **Accesibilidad:** bajo `prefers-reduced-motion: reduce`, desactivar el desplazamiento suave y las animaciones de scroll. Comprobar que el teclado, los anclajes (`#seccion`) y la barra de espacio siguen funcionando con el desplazamiento suave.
- [AN5] Nunca ocultar contenido esencial detrás de una animación que podría no ejecutarse.

### 7.3 Responsive (mobile-first)
- [RS1] Diseñar primero para móvil y ampliar con `min-width`.
- [RS2] `<meta name="viewport" content="width=device-width, initial-scale=1">`.
- [RS3] Unidades relativas (`rem`, `%`, `clamp()`), flexbox y grid. Sin desplazamiento horizontal.
- [RS4] Objetivos táctiles de al menos 44x44 px.
- [RS5] Probar en ~375, ~768 y ~1280 px y, si es posible, en un dispositivo real.

### 7.4 Animación (tiempos)

| Elemento | Duración de referencia |
|---|---|
| Botón al pulsar | 100–160 ms |
| Popover | 125–200 ms |
| Modal | 200–500 ms |

- [A1] Rango general de interfaz: 0–500 ms.
- [A2] Animar solo `transform` y `opacity` cuando sea posible.
- [A3] SIEMPRE `@media (prefers-reduced-motion: reduce)` que quite o reduzca el movimiento.

### 7.5 Ejemplos de CSS puro
Tarjetas 3D:
```css
.cards { display: flex; justify-content: center; gap: 24px; flex-wrap: wrap; perspective: 900px; }
.card  { width: 220px; padding: 20px; background: #fff; border-radius: 16px; transition: transform .3s ease; }
.card:hover { transform: rotateY(12deg) rotateX(8deg) translateZ(20px); }
@media (prefers-reduced-motion: reduce) { .card { transition: none; } .card:hover { transform: none; } }
```
`perspective` (propiedad, en el contenedor) = un solo punto de vista; `perspective()` (función en `transform`) = uno por elemento; menos px = efecto más fuerte.

Texto mezclado con la foto:
```css
.poster { position: relative; }
.poster img { display: block; width: 100%; }
.poster h1 {
  position: absolute; inset: 50% auto auto 50%;
  transform: translate(-50%, -50%);
  font-size: clamp(3rem, 12vw, 7rem);
  color: #f2c14e; white-space: nowrap;
  mix-blend-mode: difference;
}
```
`multiply` oscurece, `screen` aclara, `overlay` da contraste, `difference` invierte. Cuidado: `mix-blend-mode` hace el contraste impredecible; si el texto es esencial, verificar el contraste (AC9b) o preferir un panel sólido.

### 7.6 Catálogo de animaciones de scroll [SI APLICA: el diseño pide una página que reaccione al desplazamiento]

Cinco tipos de animación ligada al scroll, tomados de un video de TikTok de @jokia.agency sobre animaciones para web. Son opciones de diseño, no requisitos (AP8).

| Tipo | Qué hace | Úsalo para |
|---|---|---|
| **Parallax** | Las capas se mueven a distinto ritmo y dan profundidad. | Portada o cabecera con ilustración o fotografía. |
| **Reveal** | El texto o los elementos aparecen mientras se leen. | Mensajes clave y textos cortos, no párrafos largos. |
| **Pinned** | Un lado queda fijo y el otro fluye. | Explicar un producto: imagen fija, pasos que cambian. |
| **Expand** | La imagen crece hasta ocupar toda la pantalla. | Un momento de impacto: producto, lugar, resultado. |
| **Horizontal** | Con scroll vertical, el contenido se mueve de lado. | Galerías, pasos o servicios en secuencia. |

**Reglas generales**
- [SCR1] Elegir un tipo solo si ayuda a contar el contenido (B-25). Máximo dos tipos por página: más produce cansancio y lentitud.
- [SCR2] Primero se construye la página estática y legible. La animación se añade encima como mejora progresiva: sin ella, todo el contenido se ve y se puede usar (AN5).
- [SCR3] Preferir CSS puro: `position: sticky` y animaciones ligadas al scroll (`animation-timeline: scroll()` o `view()`), dentro de `@supports`. Verificar la compatibilidad actual de los navegadores antes de usarlas. GSAP u otra librería solo si el CSS no alcanza (AN1–AN3).
- [SCR4] Bajo `prefers-reduced-motion: reduce` se muestra el estado final, sin movimiento (A3, AN4, AC12). Se aplica a los cinco tipos.
- [SCR5] Animar solo `transform`, `opacity` y `clip-path` (A2). No animar `width`, `height`, `top` ni `left`.
- [SCR6] No secuestrar el scroll: la persona controla la velocidad y la dirección. No bloquear la rueda ni el gesto táctil, ni cambiar su ritmo.
- [SCR7] El teclado, el lector de pantalla y los anclajes siguen funcionando. El orden del DOM es el orden de lectura, y el foco nunca queda oculto ni atrapado dentro de una sección animada (§9.2).
- [SCR8] En móvil se prueba siempre en un dispositivo real (RS5). Si el efecto no se ve bien en pantalla pequeña, se reemplaza por una versión simple.
- [SCR9] Reservar el espacio de lo que se anima, para no causar saltos de diseño (F9, PERF1: CLS <= 0.1). Las imágenes grandes van optimizadas y con carga diferida.
- [SCR10] Una animación de scroll no depende de ningún servicio externo. En el perfil OFFLINE, las librerías, las fuentes y los recursos van locales (OFF2).

**Parallax**
- [SCR11] Máximo 2 o 3 capas con velocidades distintas. El texto importante nunca viaja con una capa que lo tape o lo aleje del contraste mínimo (AC9).
- [SCR12] Es el efecto que más molesta a quien tiene mareos o sensibilidad al movimiento: debe desactivarse por completo bajo `prefers-reduced-motion`.

**Reveal**
- [SCR13] El texto es real y está completo en el DOM, aunque empiece difuminado. No se divide en letras o palabras sueltas sin conservar el texto completo para lectores de pantalla.
- [SCR14] El estado final cumple el contraste. El estado inicial no puede dejar el texto ilegible por mucho tiempo: debe aclararse con un avance corto de scroll.

**Pinned**
- [SCR15] El panel fijo se desactiva en pantallas estrechas: pasa a flujo normal en una columna (RS1).
- [SCR16] La altura del panel fijo cabe en pantallas bajas; si no cabe, se usa flujo normal. No dejar contenido cortado sin forma de llegar a él.

**Expand**
- [SCR17] La imagen tiene texto alternativo y una versión estática sin animación. El texto que va encima mantiene el contraste en todo momento (AC9).

**Horizontal**
- [SCR18] El comportamiento por defecto es un carrusel nativo con `overflow-x: auto` y `scroll-snap`. El movimiento ligado al scroll vertical se añade solo en pantallas grandes, con `@supports` y sin reducir el movimiento.
- [SCR19] Cada elemento del recorrido es accesible con teclado y se puede llegar a todos sin depender del gesto. Se indica con claridad que hay más contenido a los lados (por ejemplo, una barra de progreso).
- [SCR20] El recorrido horizontal tiene una duración razonable: pocos elementos, pocas pantallas de scroll vertical. Más largo cansa y se pierde la persona.

**Verificación**
- [SCR21] Se prueba con y sin `prefers-reduced-motion`, sin JavaScript, en navegador sin soporte de animaciones de scroll y en móvil. Se comprueba el rendimiento (PERF1) y, si el diseño importa, se hace regresión visual (T16).
- [SCR22] Las decisiones se listan en "Supuestos / Para corregir": qué tipo se usó, dónde y cómo se ve en móvil y con movimiento reducido (B-33).

**Ejemplos de CSS (referencia; verificar compatibilidad actual)**

```css
/* Parallax: capas con velocidades distintas */
@supports (animation-timeline: scroll()) {
  @media (prefers-reduced-motion: no-preference) {
    .capa-fondo  { animation: lento  linear both; animation-timeline: scroll(root); }
    .capa-frente { animation: rapido linear both; animation-timeline: scroll(root); }
  }
}
@keyframes lento  { to { transform: translateY(-8vh); } }
@keyframes rapido { to { transform: translateY(-24vh); } }

/* Reveal: el elemento se aclara al entrar en pantalla */
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .reveal { animation: revela linear both; animation-timeline: view(); animation-range: entry 10% cover 40%; }
  }
}
@keyframes revela { from { opacity: .2; filter: blur(6px); transform: translateY(1.5rem); } to { opacity: 1; filter: none; transform: none; } }
```

```css
/* Pinned: un lado fijo, el otro fluye (solo en pantallas anchas) */
@media (min-width: 768px) {
  .pinned { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; }
  .pinned-fijo { position: sticky; top: 4rem; align-self: start; max-height: calc(100vh - 8rem); }
}

/* Expand: la imagen crece hasta ocupar la pantalla */
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .expand img { animation: expande linear both; animation-timeline: view(); animation-range: entry 0% cover 50%; }
  }
}
@keyframes expande { from { clip-path: inset(12% round 1.5rem); } to { clip-path: inset(0 round 0); } }
```

```css
/* Horizontal: por defecto, carrusel nativo; el efecto es una mejora */
.h-pista { display: flex; gap: 1.5rem; overflow-x: auto; scroll-snap-type: x mandatory; }
.h-pista > * { flex: 0 0 min(80vw, 22rem); scroll-snap-align: start; }

@supports (animation-timeline: view()) {
  @media (min-width: 768px) and (prefers-reduced-motion: no-preference) {
    .hscroll { height: 300vh; view-timeline-name: --h; }
    .h-marco { position: sticky; top: 0; height: 100vh; overflow: hidden; display: flex; align-items: center; }
    .h-pista { width: max-content; overflow: visible; animation: lateral linear both; animation-timeline: --h; animation-range: contain 0% contain 100%; }
  }
}
@keyframes lateral { to { transform: translateX(calc(-100% + 100vw)); } }
```

---

## 8. INTERFAZ: ESTADOS Y ERRORES [TODOS]

- [E1] Toda pantalla que carga datos define 4 estados: cargando, vacío, error y éxito.
- [E2] Mensajes de error comprensibles: qué pasó y qué puede hacer la persona.
- [E3] Nunca mostrar trazas, códigos internos ni rutas del servidor.
- [E4] Formularios: validar en el cliente para ayudar y en el servidor para proteger. Errores junto al campo con `aria-describedby`, sin borrar lo escrito.
- [E5] Botones que envían datos: deshabilitarlos mientras se procesa y mostrar progreso.
- [E6] Acciones destructivas: confirmación dentro de la interfaz y deshacer cuando sea posible.
- [E7] Fallo de red: aviso, reintento y conservar el trabajo del usuario.
- [E8] Página 404 y de error diseñadas, con camino de regreso.
- [E9] Registro de errores del navegador y servidor con una herramienta de monitoreo cuando el proyecto lo justifique. NUNCA registrar contraseñas, tokens ni datos personales.

---

## 9. ACCESIBILIDAD [TODOS] (nivel mínimo: WCAG 2.2 AA)

### 9.1 Estructura
- [AC1] HTML semántico: `header`, `nav`, `main` (uno por página), `section`, `article`, `footer`. Un `h1` por página y encabezados sin saltos.
- [AC2] `button` para acciones y `a` para navegación. NUNCA `div` con `onclick` como botón.
- [AC3] `lang` en `<html>` con la variante regional cuando se conozca: `es-CO`, `es-MX`, `es-ES`. Cambiar `lang` en los fragmentos en otro idioma (`<span lang="en">`).
- [AC4] Enlace "Saltar al contenido" al inicio en sitios con navegación extensa.
- [AC4b] **Navegación activa:** el enlace de la página actual lleva `aria-current="page"` (y un estilo visual que no dependa solo del color).

### 9.2 Teclado y foco
- [AC5] Todo se usa con teclado (Tab, Shift+Tab, Enter, Espacio, Escape).
- [AC6] Foco visible SIEMPRE. NUNCA `outline: none` sin alternativa (usar `:focus-visible`).
- [AC7] Orden de tabulación lógico; evitar `tabindex` positivo.
- [AC7b] **Foco en elementos no interactivos:** el destino del enlace "Saltar al contenido" (`<main id="main" tabindex="-1">`) y los encabezados a los que se lleva el foco por código (por ejemplo, al cambiar de página en una aplicación de una sola página o al mostrar un error) llevan `tabindex="-1"`, no `0`. Al cambiar de ruta en una SPA: mover el foco al `h1` o al contenedor principal y anunciar el cambio.
- [AC8] Modales: atrapar el foco, cerrar con Escape y devolver el foco al elemento que lo abrió.

### 9.3 Contraste y apariencia
- [AC9] Contraste mínimo: 4.5:1 en texto normal y 3:1 en texto grande y componentes de interfaz.
- [AC9b] **Texto sobre imágenes (el fallo de contraste más frecuente).** El contraste se mide contra la zona MÁS clara u oscura de la imagen bajo el texto, no contra un promedio. Soluciones, de más a menos fiable:
  1. Panel sólido o semitransparente detrás del texto (por ejemplo `background: rgb(0 0 0 / .6)`).
  2. Capa de superposición (overlay) o degradado sobre la imagen, más oscuro donde está el texto.
  3. Imagen de fondo ya oscurecida o desenfocada en esa zona.
  4. `text-shadow` solo como refuerzo, nunca como única solución.
  5. Colocar el texto fuera de la imagen.
  - Verificar con la imagen real (y con las imágenes que sustituirán a la del diseño, p. ej. un carrusel) en móvil y escritorio, ya que el recorte cambia qué parte de la foto queda bajo el texto.
- [AC10] La información no depende solo del color.
- [AC11] Respetar `prefers-color-scheme` cuando el diseño lo contemple, con variables CSS y contraste verificado en ambos modos.
- [AC12] Respetar `prefers-reduced-motion` y permitir ampliar el texto al 200% sin perder contenido.

### 9.4 ARIA y semántica
- [AC13] Primero HTML nativo; ARIA solo cuando el HTML no basta.
- [AC14] `aria-label` en botones de solo ícono; `aria-expanded` y `aria-controls` en menús y acordeones; `role="dialog"` con `aria-modal="true"` en modales; `aria-live="polite"` en avisos dinámicos.
- [AC15] Imágenes con `alt` descriptivo; `alt=""` si son decorativas.
- [AC16] Formularios con `label` asociado, tipo de input correcto y `autocomplete`.
- [AC17] Vídeo y audio con subtítulos o transcripción.
- [AC18] [SI APLICA: ahorro de datos] La versión ligera mantiene el mismo contenido y accesibilidad (F10).

### 9.5 Lectores de pantalla (revisión humana)
- [AC19] Las herramientas automáticas no detectan todo (T7). Una IA normalmente NO puede ejecutar un lector de pantalla: no afirmar que se hizo.
- [AC20] Entregar un guion de prueba para una persona: abrir el flujo crítico (navegación principal, formulario de contacto, compra) con NVDA o JAWS (Windows), VoiceOver (macOS/iOS) o TalkBack (Android), y comprobar que: se anuncia el título de la página, los encabezados y regiones permiten saltar, cada campo anuncia su etiqueta, los errores se anuncian, los botones tienen nombre y el orden de lectura tiene sentido.
- [AC21] Marcar este punto en la lista de entrega como PENDIENTE (REVISIÓN HUMANA), nunca como HECHO, si solo se hicieron pruebas automáticas.

---

## 10. SEO Y CONTENIDO [SI APLICA: el sitio debe encontrarse en buscadores]

- [SEO1] `<title>` único por página y `<meta name="description">`.
- [SEO2] Un `h1` por página con el tema principal.
- [SEO3] URLs legibles; `sitemap.xml` y `robots.txt`.
- [SEO4] Etiquetas Open Graph (título, descripción, imagen).
- [SEO5] Datos estructurados (schema.org) cuando haya negocio local, productos o eventos.
- [SEO6] Favicon e iconos.
- [SEO7] Contenido importante en el HTML inicial (estático o renderizado en servidor).
- [SEO8] **Canonical:** `<link rel="canonical" href="URL-preferida">` en cada página; obligatorio con parámetros en la URL, con/sin `www` o contenido accesible por varias direcciones; coherente con DP4.
- [SEO9] No prometer posiciones en buscadores.
- [SEO10] **Staging y pruebas NO se indexan:** todo entorno que no sea producción lleva (a) autenticación básica o acceso restringido, (b) `<meta name="robots" content="noindex, nofollow">` y cabecera `X-Robots-Tag: noindex`. `robots.txt` con `Disallow` por sí solo no garantiza que no se indexe. Al pasar a producción, verificar que el `noindex` ya NO está.
- [SEO11] **Canibalización:** una intención de búsqueda principal por página. Mantener una tabla "página -> intención/palabra clave principal"; si dos páginas compiten por lo mismo, fusionarlas, diferenciarlas o poner canonical hacia la principal.
- [SEO12] **Redirecciones 301 al cambiar URLs:** conservar un mapa URL antigua -> URL nueva, redirigir cada una con 301 directamente al destino final (sin cadenas), actualizar sitemap, canonical y enlaces internos, y comprobar que no queden enlaces rotos (404).

---

## 11. PRUEBAS (TESTING) [TODOS, la escala depende del proyecto]

### 11.1 Qué probar
- [T1] Toda función con lógica de negocio crítica (precios, descuentos, permisos, validaciones, cálculos) -> al menos un test del caso feliz y uno de un caso borde.
- [T2] Pirámide: muchos tests unitarios, algunos de integración y pocos end-to-end (E2E) de los flujos críticos.
- [T3] E2E mínimos en sitios con transacciones: registro/login, compra o envío de formulario, pago. Herramienta de referencia: Playwright.
- [T4] Cada error corregido deja un test que lo reproduce.
- [T5] Casos borde: vacío, nulo, negativos, valores enormes, texto con caracteres especiales o scripts, doble envío.
- [T6] Pruebas de seguridad: los ataques de §5.2 y la auditoría de §5.5 contra la propia app, con evidencia.
- [T7] Accesibilidad: pruebas automáticas (axe, Lighthouse) más revisión manual con teclado; lector de pantalla según AC19–AC21.
- [T8] [SI APLICA: sitio estático simple sin lógica] Basta revisión manual de enlaces, formularios y diseño. No inventar tests sin valor.
- [T9] Reportar qué se probó, qué no y los resultados reales. NUNCA afirmar "todo probado" sin haberlo ejecutado.
- [T10] Los tests se ejecutan automáticamente antes de desplegar (CI) cuando el proyecto lo justifique.

### 11.2 Datos de prueba, cobertura y tipos adicionales
- [T13] **Fixtures y factories:** los datos de prueba se crean con funciones generadoras (`makeUser()`, `makeOrder({ total: 0 })`) con valores por defecto válidos y la posibilidad de sobrescribir lo que importa; así cada test declara solo lo que le interesa. Nada de datos reales de personas (T11). Cada test crea y limpia sus datos y no depende de otros tests.
- [T14] **Cobertura:** cubrir el 100% de las ramas críticas (cálculo de precios, permisos, validaciones, pagos, autenticación). Como referencia general, 70–80% de cobertura global es un punto de partida razonable; la cifra es una guía, no el objetivo: un test sin comprobaciones no cuenta. Si se fija un mínimo, el CI falla por debajo.
- [T15] **Tests de contrato** [SI APLICA: hay una API propia consumida por el frontend u otros clientes]: definir el contrato (por ejemplo, un esquema OpenAPI) y comprobar que las respuestas reales lo cumplen (campos, tipos, códigos de estado), y que un cambio que rompe el contrato hace fallar el test. Si hay clientes externos, no romper versiones publicadas.
- [T16] **Regresión visual** [SI APLICA: el diseño importa y hay cambios frecuentes]: capturas de pantalla de páginas y componentes clave (por ejemplo con Playwright `toHaveScreenshot`) en 2–3 anchos; comparar contra una captura aprobada; revisar y aprobar los cambios a mano. Fijar fuentes, datos y animaciones (desactivarlas) para evitar falsos positivos, y generar las capturas siempre en el mismo entorno (por ejemplo, en un contenedor).

### 11.3 Entorno de pruebas (cómo crearlo si no existe)
- [T11] **NUNCA probar contra producción.** Las pruebas usan un entorno de pruebas separado, con base de datos de prueba, claves de prueba del proveedor de pagos y datos ficticios. Nunca ejecutar pruebas que borren, modifiquen o cobren sobre datos reales.
- [T17] Si no existe un entorno de pruebas, crearlo ANTES de probar. Opciones, de más simple a más completa:
  1. **Local con contenedores:** `docker-compose.yml` que levanta la base de datos (misma tecnología y versión que producción) con datos de ejemplo; el comando de pruebas la crea limpia en cada ejecución.
  2. **Base de datos efímera por ejecución** (CI): un contenedor temporal que se crea al iniciar las pruebas y se destruye al terminar; o una rama de base de datos del proveedor si la ofrece (verificar disponibilidad).
  3. **Entorno de vista previa (preview) por rama:** el proveedor de hosting despliega cada rama con su propia base de datos de pruebas y variables propias.
  4. **Entorno de staging fijo:** copia de producción con datos anonimizados o ficticios; `noindex` obligatorio (SEO10).
  - Cada entorno con claves y variables propias (DP2); el proveedor de pagos en modo de pruebas.
- [T18] Si por una restricción real solo se puede probar contra producción: limitar a acciones de solo lectura, con una cuenta de prueba claramente identificada, sin cobros reales, y declararlo en el informe.

---

## 12. VISTA PREVIA Y PRUEBAS EN OTROS DISPOSITIVOS [SI APLICA: se desarrolla con un servidor local]

Para ver el proyecto en otro celular o red, o compartir una demo, VS Code puede exponer el puerto local con un túnel de desarrollo (Dev Tunnels).

1. Ejecutar el servidor de desarrollo (por ejemplo `npm run dev`).
2. En VS Code, pestaña **Ports** -> **Forward a Port** y el puerto (por ejemplo 5173).
3. Copiar el enlace público.
4. Abrirlo desde el otro dispositivo.

Cómo funciona: el enlace público pasa por un servicio intermedio (Microsoft Dev Tunnels) que conecta con el servidor local por un túnel seguro; el equipo debe tener VS Code abierto y el túnel activo.

- [DT1] **Cuidado con `Public`:** cualquiera con el enlace puede acceder. Solo con contenido que se pueda mostrar.
- [DT2] **Al terminar: Stop Forwarding Port.**
- [DT3] NUNCA exponer por túnel un entorno con datos reales, claves de producción o paneles de administración sin protección.
- [DT4] Con Vite, si el servidor rechaza el host: `server: { allowedHosts: ['.devtunnels.ms'] }` en `vite.config.js`. Verificar la sintaxis vigente.
- [DT5] Solo para desarrollo; no sustituye a un despliegue.

---

## 13. DESPLIEGUE E INFRAESTRUCTURA

### 13.1 Elegir según el caso
- [SRV0] Si el usuario usa un proveedor gestionado (Vercel, Netlify, Render, Railway, Fly, Cloudflare Pages u otro) -> la sección 13.4 (servidor Linux propio) NO APLICA. Sustituirla por la configuración de ese proveedor, según su documentación vigente.
- [SRV0b] Si el usuario no especifica -> proponer 2 opciones con ventajas, costo y mantenimiento, y recomendar una (ST1).
- [SRV0c] Un VPS conviene con tráfico estable y costo fijo mensual; exige administración propia.

### 13.2 Reglas de despliegue [TODOS]
- [DP1] Entorno de pruebas separado del de producción cuando el proyecto lo justifique (T11).
- [DP2] Variables de entorno distintas por entorno; nunca reutilizar claves de producción en pruebas.
- [DP3] **Copias de seguridad** [SI APLICA: hay datos que importan]:
  - Frecuencia: diaria como mínimo para datos de negocio; más frecuente (o recuperación a un punto en el tiempo) si hay transacciones constantes.
  - Retención: entre 7 y 30 días de copias diarias (según el negocio), más una semanal/mensual si hace falta histórico.
  - **Ubicación: fuera del servidor y de la cuenta/región de producción** (una copia en el mismo servidor no es una copia de seguridad).
  - Cifradas, con acceso restringido y secretos de acceso distintos a los de producción.
  - **Prueba de restauración:** antes del lanzamiento y luego de forma periódica (por ejemplo, cada trimestre). Una copia que nunca se restauró no está comprobada.
  - Documentar: qué se copia, cada cuánto, dónde y cómo se restaura.
- [DP4] Dominio con HTTPS válido y redirección de `www`/sin `www` a una sola versión (SEO8).
- [DP5] **Plan de reversión (rollback) concreto:** conservar la versión anterior desplegable. Mecanismos válidos: etiqueta de Git (`git tag v1.4.2`) y redespliegue de esa versión; imagen de contenedor anterior con su etiqueta inmutable; "volver a un despliegue anterior" del proveedor; o blue-green (dos entornos y se cambia el tráfico). Definir quién y cómo se ejecuta, y probarlo al menos una vez en pruebas.
- [DP6] **Orden del despliegue (cuando hay base de datos):** 1) copia de seguridad; 2) migración compatible hacia atrás (MIG4); 3) despliegue de la nueva versión; 4) verificación (healthcheck + prueba de humo); 5) si algo falla -> rollback del código (y, si la migración lo permite, de la migración; por eso las migraciones deben ser compatibles con la versión anterior).
- [DP7] **Healthcheck:** endpoint `/health` (o equivalente) que responde 200 si la aplicación está viva y, en una versión de "preparada" (readiness), comprueba la conexión a la base de datos y dependencias críticas. Sin datos sensibles en la respuesta. El despliegue no pasa tráfico a la versión nueva hasta que responde bien.
- [DP8] **Prueba de humo (smoke test) tras desplegar:** abrir la página principal, iniciar sesión con una cuenta de prueba, ejecutar la acción más importante del negocio y confirmar que no hay errores nuevos en el monitoreo.
- [DP9] **Cero tiempo de inactividad (zero-downtime)** [SI APLICA: el sitio es crítico o con tráfico constante]: despliegue gradual (rolling) o blue-green, healthchecks antes de recibir tráfico, migraciones compatibles hacia atrás (expandir/contraer) y conexiones existentes cerradas con gracia. Si el proyecto no lo justifica, aceptar una ventana breve de mantenimiento y avisarla.
- [DP10] Monitoreo básico de disponibilidad (por ejemplo Uptime Kuma) y alertas al responsable en sitios críticos; si hay inicio de sesión o formularios abiertos, avisos ante actividad anormal (muchos intentos de acceso fallidos, picos de errores o de tráfico).

### 13.3 Día 2: operación y mantenimiento [TODOS]
- [OP1] Documentar cómo desplegar, revertir y restaurar (README o runbook corto).
- [OP2] Calendario de mantenimiento: actualizar dependencias y sistema con revisión de vulnerabilidades, rotar secretos (SEC3b), renovar certificados/dominio, probar la restauración de copias.
- [OP3] Entregar al usuario una lista simple de "qué debes revisar cada mes".

### 13.4 Servidor Linux propio [SI APLICA: el usuario aloja en su propio equipo o VPS]
Caso de origen: laptop vieja convertida en servidor, sin suscripciones ni telemetría.

Sistema base:
- [SRV1] Ubuntu Server LTS o Debian Stable sin entorno gráfico (un escritorio usa ~2.5–4 GB de RAM en reposo; el modo consola menos de 300 MB).
- [SRV2] Instalación: ISO -> USB booteable (Ventoy o Rufus) -> marcar "Install OpenSSH server" -> cable Ethernet + IP fija en el router.
- [SRV3] [SI APLICA: es una laptop] Que no suspenda al cerrar la tapa:
```bash
sudo nano /etc/systemd/logind.conf     # fijar: HandleLidSwitch=ignore
sudo systemctl restart systemd-logind
free -h
```

Endurecimiento:
- [SRV4] Si el servidor acepta contraseñas por SSH, está expuesto a fuerza bruta.
- [SRV5] Llaves Ed25519:
```bash
ssh-keygen -t ed25519                    # en tu PC principal
ssh-copy-id usuario@IP_SERVIDOR
ssh usuario@IP_SERVIDOR                  # probar sin contraseña

sudo nano /etc/ssh/sshd_config           # en el servidor
#   PermitRootLogin no
#   PasswordAuthentication no
sudo systemctl restart ssh
```
- [SRV6] Probar el acceso con llave en una SEGUNDA terminal antes de cerrar la sesión actual.
- [SRV7] Firewall:
```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH      # permitir SSH ANTES de activar
sudo ufw enable
sudo ufw status verbose
```
- [SRV7b] `ufw allow OpenSSH` asume el puerto 22. Si el puerto de SSH se cambió, permitir ese puerto (`sudo ufw allow NUEVO_PUERTO/tcp`) ANTES de activar el firewall y probar en una segunda terminal; si no, se pierde el acceso remoto.

Docker:
- [SRV8] Un servicio por contenedor: sin conflictos de versiones, sistema limpio, infraestructura declarada en YAML y recuperación automática tras cortes de luz.
```yaml
services:
  monitor:
    image: louislam/uptime-kuma:1
    container_name: uptime-kuma
    restart: unless-stopped
    ports:
      - "3001:3001"
    volumes:
      - ./data:/app/data
```
```bash
docker compose up -d
docker ps
sudo ufw allow 3001/tcp     # solo si hace falta acceso
```
- [SRV9] Los comandos vienen de diapositivas: verificarlos contra la documentación oficial antes de producción.

---

## 14. CALIDAD DE CÓDIGO (ANTI-BASURA DE IA) [TODOS]

Síntomas: parches "por si acaso", comentarios que repiten el código, `// TODO: arreglar luego`, texto genérico, revisiones ruidosas.
- [Q1] Prohibido: comentarios que describen lo obvio, parches defensivos sin motivo, `TODO` sin dueño y código muerto.
- [Q2] Un cambio muy grande exige revisión y división en partes.
- [Q3] Eliminar duplicación y capas innecesarias (AR5).
- [Q4] Textos de interfaz específicos del proyecto (D5).
- [Q5] Herramientas de apoyo si están disponibles: skill `/antislop` y Thermos. **Si no están, aplicar Q1–Q4 y AR4 manualmente** con una revisión propia antes de entregar.
- [Q6] Linter y formateador funcionando y sin advertencias al entregar.

---

## 15. EXTRAS OPCIONALES

### 15.1 Herramientas gratis o de código abierto [SI APLICA: reducir costos o alojar por cuenta propia]

| Herramienta | Reemplaza | Función |
|---|---|---|
| Chatwoot | bandejas separadas de WhatsApp, Instagram y Messenger | bandeja multicanal única |
| VoiceStudio | texto a voz de pago | voz y doblaje, local |
| Metabase | Power BI | tableros e informes |
| n8n | Zapier / Make | automatizaciones |
| LiveKit | servicios de agentes de voz | llamadas atendidas por agentes de IA |

### 15.2 Seguimiento de negocio sin errores [SI APLICA: la página/app gestiona cotizaciones, pedidos o clientes]
Todo registro tiene: **tarea**, **responsable**, **información** (a quién y en qué estado) y **métrica** (cuántas quedaron sin seguimiento a tiempo, antes y después).
- [N1] Campos mínimos: `status`, `owner`, `client`, `due_date`.
- [N2] Todo registro nuevo nace con responsable y fecha límite.
- [N3] Los seguimientos lentos (recordatorios, correos) van a la cola (§6.1 regla 3).

### 15.3 Refinamientos profesionales: estética (EST), ingeniería (ING) e interacción (INT)
Nota de origen: redactados al ensamblar la v7 con prácticas estándar de la industria.

**Estética**
- [EST1] Escala tipográfica definida (4 a 6 tamaños), interlineado de 1.4–1.6 en texto corrido y líneas de 45–75 caracteres.
- [EST2] Espaciado en múltiplos de una base (4 u 8 px, o `rem`), aplicado de forma consistente.
- [EST3] Paleta: un color principal, uno de acento, neutros y colores semánticos (éxito, error, aviso) con contraste verificado. Máximo 2 familias tipográficas.
- [EST4] Un solo llamado a la acción principal por vista.
- [EST5] Imágenes con tratamiento consistente (luz, color, encuadre). Preferir fotos propias del negocio frente a imágenes genéricas de stock.

**Ingeniería**
- [ING1] Integración continua mínima: lint, tests y build en cada envío al repositorio.
- [ING2] Validar las variables de entorno al arrancar y fallar de inmediato, con mensaje claro, si falta alguna.
- [ING3] Registros (logs) estructurados, sin datos personales, con un identificador de correlación por petición.
- [ING4] Actualizaciones de dependencias automatizadas o calendarizadas, siempre con revisión y tests (DEP2).
- [ING5] Versionado semántico y un registro de cambios cuando el usuario vea diferencias entre versiones.

**Interacción**
- [INT1] Todo elemento interactivo tiene estados visibles: normal, hover, foco, activo, deshabilitado y cargando.
- [INT2] Microtexto con verbos claros ("Enviar mensaje", no "Enviar"); errores que dicen cómo corregir.
- [INT3] Formularios móviles: `type` e `inputmode` correctos, etiquetas visibles (no solo `placeholder`) y sin autoenfoque que mueva la pantalla.
- [INT4] Navegación predecible: lo importante a 3 clics o menos, migas de pan en sitios profundos y el botón "atrás" siempre funcional.
- [INT5] Sin ventanas emergentes al entrar. La única excepción admitida es el aviso de cookies cuando haya cookies no esenciales, y en su formato discreto y no modal (PLT4, LEGCO16). Boletines y ofertas solo tras intención del usuario. Los modales se cierran con Escape y con un botón visible.
- [INT6] **Sin patrones oscuros:** nada de casillas premarcadas, cancelar más difícil que suscribirse, falsa urgencia o contadores falsos. Además de poco éticos, pueden vulnerar el deber de información y la autorización libre (§19).
- [INT7] **La legalidad no es un patrón oscuro ni un muro.** No usar avisos legales como excusa para interrumpir la navegación, ocultar la llamada a la acción u obligar a leer textos largos antes de usar la página. La legalidad se cumple con claridad y proporción (CO6, LEGCO0e): el visitante debe poder entender qué acepta sin que la página se convierta en un contrato.

---

=== FIN DEL BLOQUE 3/6 · v7.5 ===
