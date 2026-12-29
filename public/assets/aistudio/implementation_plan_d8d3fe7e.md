# Plan por Fases: Evolución de Robetbot (Mascota Lobo Azul)

Este plan organiza en **4 fases claras y verificables** las mejoras de tu mascota lobo azul (**Robetbot**), partiendo de la base elegante que ya existe en la app para añadir acceso directo a su configuración, todas tus frases exactas adaptadas a **él/ella**, y **expresiones visuales animadas** (lentes al estudiar, triste, sarcástico, detective, feliz y dormilón).

---

### Revisión del Usuario y Decisiones Clave

> [!IMPORTANT]
> Confirma si deseas avanzar **fase por fase** (empezando por la Fase 1 al aprobar este plan) o si prefieres ajustar algún detalle antes de empezar.

- **Nombre e identidad visual (confirmado por el estado actual)**: Se mantiene a **Robetbot** como lobo azul vectorial pequeño, ligero, 100% offline y movible libremente por la pantalla (arrastrar en móvil/PC o mover con flechas/esquinas seguras).
- **Alcance de la estructura por fases (propuesta recomendada)**: 4 fases incrementales; cada fase deja la app funcionando y compilando sin romper nada de lo que ya existe.
- **Almacenamiento recomendado**: Mantener la configuración en guardado local del navegador (`localStorage`) e incluirla en el **respaldo JSON existente** para conservar perfil, tono, posición y preferencias sin obligar a iniciar sesión. *(Si en el futuro deseas sincronizar la mascota en la nube entre dispositivos, puede conectarse opcionalmente a tu espacio de Firebase en una fase adicional).*
- **Acceso a configuraciones (mejora clave)**: Además de la pestaña *Mascota* en Ajustes, añadimos un botón directo **Configurar** en la propia burbuja flotante del lobo y la opción de volver a abrir la pantalla inicial de elección *Hombre / Mujer*.

---

## 1. Visión General y Estado Actual

- **Qué ya existe**: Una base sólida con pantalla inicial de elección (`Hombre` / `Mujer` y tono inicial), un lobo azul SVG pequeño con animación suave de flotación/cola/parpadeo, movimiento libre sin tapar la barra ni el botón del agente, burbuja básica, panel en *Ajustes → 2. Mascota*, y una primera lista de frases (incluyendo las 5 frases de humor ácido base).
- **Qué falta y resuelve este plan**:
  1. Hacer mucho más evidente y directo el acceso a la configuración (perfil `hombre`/`mujer`, tono, posición, visibilidad y volver a mostrar la bienvenida).
  2. Enriquecer las expresiones del lobo según lo que estás haciendo y lo que dice (**lentes al estudiar**, **triste** en frases de soledad/desamor, **detective/atento** en revisiones de seguridad/legal, **sarcástico** en humor ácido, **feliz** al avanzar y **dormilón** en la madrugada).
  3. Ampliar y refinar el catálogo de frases (todas tus frases pedidas, más saludos por día/hora y frases situacionales) corrigiendo pequeños detalles de redacción.
  4. Mejorar la burbuja interactiva con controles claros para cambiar entre *Día*, *Consejo*, *Trivial* y abrir ajustes al instante.
- **Público y valor**: Pensado para cualquier usuario de la app (móvil y escritorio) que quiera una compañía pequeña, elegante y con personalidad sin distraer ni consumir batería o red.

---

## 2. Experiencia de Usuario, Fases y Diseño Visual

### Hoja de Ruta en 4 Fases

```text
┌──────────────────────────────────────────────────────────────────────┐
│ FASE 1 · Configuración Clara, Bienvenida y Respaldo                  │
│ Acceso directo desde la burbuja · reabrir selector Hombre/Mujer ·    │
│ presets de posición · respaldo/restauración JSON de la mascota.      │
└───────────────────────────────┬──────────────────────────────────────┘
                                ▼
┌──────────────────────────────────────────────────────────────────────┐
│ FASE 2 · Motor de Expresiones Visuales del Lobo (SVG Animado)        │
│ Estados visuales reales: normal, amable, ácido, estudiando (lentes), │
│ triste (orejas caídas + lágrima), alerta (lupa/visor), feliz y        │
│ dormilón (noche). Probador interactivo en Ajustes → Mascota.         │
└───────────────────────────────┬──────────────────────────────────────┘
                                ▼
┌──────────────────────────────────────────────────────────────────────┐
│ FASE 3 · Biblioteca Ampliada de Frases y Reglas Contextuales         │
│ Tus frases exactas con género (él/ella), más frases triviales,       │
│ humor ácido, consejos por herramienta, día/hora y asociación directa │
│ de cada frase con su estado de ánimo (mood) automático.              │
└───────────────────────────────┬──────────────────────────────────────┘
                                ▼
┌──────────────────────────────────────────────────────────────────────┐
│ FASE 4 · Burbuja Interactiva, Reacciones y Pulido Final              │
│ Controles rápidos en burbuja (Día/Consejo/Otra/Configurar), selector │
│ de tono ágil, aviso opcional de descanso, accesibilidad y respeto a  │
│ movimiento reducido en móvil, escritorio y modo oscuro/claro.        │
└──────────────────────────────────────────────────────────────────────┘
```

### Detalle de Cada Fase

1. **Fase 1 — Configuración clara, bienvenida y respaldo**
   - Botón directo **Configurar** dentro de la burbuja flotante que lleva de inmediato a la sección *Mascota* dentro de Ajustes (funciona igual con el agente dormido o activo).
   - Dentro del panel *Mascota*, botón **Repetir bienvenida** para volver a ver la pantalla limpia de elección *Hombre / Mujer* y tono inicial antes de activar el lobo.
   - Selector visual de **4 posiciones rápidas** (inferior izquierda, superior izquierda, superior derecha, centro izquierda) además del arrastre libre y las flechas del teclado.
   - Inclusión del estado de la mascota al **exportar e importar el respaldo JSON** local.

2. **Fase 2 — Expresiones visuales y accesorios del lobo**
   - El lobo vectorial pequeño mantiene su estilo azul elegante y suma **7 estados visuales (moods)** animados con GPU (solo `transform`/`opacity`):
     - `amable` — Ojos cálidos brillantes y orejas relajadas.
     - `normal` — Expresión clásica atenta y simpática.
     - `acido` — Cejas inclinadas, mirada pícara, sonrisa torcida y destello ámbar.
     - `estudiando` — **Lentes** azules oscuros de lectura con reflejo sutil y postura concentrada (se activa al entrar a *Aprende*, al abrir retos/repasos o con consejos de estudio).
     - `triste` — Orejas caídas, cejas decaídas, boca hacia abajo y pequeña **lágrima azul** animada (se activa con frases de soledad/desamor/ex o contención).
     - `alerta` — Mirada enfocada con brillo cian/esmeralda y pequeño indicador de enfoque (para *Doctor de Seguridad* y *Doctor Legal*).
     - `feliz` — Ojos en arco alegre, mejillas iluminadas y cola moviéndose más rápido (al completar un reto, saludo positivo o modo amable especial).
     - `dormilon` — Ojos entrecerrados y pequeñas `z` discretas (de madrugada o en *Modo Calma*).
   - En *Ajustes → Mascota* se añade un **probador compacto de expresiones** para previsualizar en vivo cómo se ve el lobo con lentes, triste, ácido, feliz, alerta o dormilón.

3. **Fase 3 — Biblioteca ampliada de frases + género automático + humor por estado**
   - Cada frase pasa a ser una **ficha estructurada**: `{ texto, mood, categoria }` para que el texto y la cara del lobo siempre coincidan (ej.: cuando dice *"no tienes ningún proyecto en mente, pues ella tampoco ve futuro contigo"* se pone **triste** o **ácido** automáticamente; cuando te aconseja estudiar se pone **lentes**).
   - Se verifican e integran con exactitud tus frases pedidas, intercambiando `él`/`ella`, `solo`/`sola`, `el mejor`/`la mejor`, etc.:
     - *"Vaya... por eso es que andas solo/sola."* (`triste`)
     - *"Aunque nadie te quiera, yo sí te amo. No eres el mejor / la mejor, pero qué más da."* (`triste` / tierno)
     - *"Si no sabes qué hacer con esta app, imagínate qué puede hacer ella/él contigo."* (`acido`)
     - *"No tienes ningún proyecto en mente, pues ella/él tampoco ve futuro contigo."* (`triste`)
     - *"¿Quién eres? Ah, de nuevo eres tú molestando."* (`acido`)
   - Se amplía el repertorio con nuevas frases **por día y franja horaria** (mañana, tarde, noche, madrugada), **triviales**, **de estudio**, **de ánimo**, **sarcásticas** y **consejos contextuales** para las 12 secciones de la app.
   - Se corrige la concordancia en la línea del enlace con el agente local (`Blogguer últimax`).
   - Opcional en configuración: **Interruptor de humor sobre ex/soledad** (activo por defecto en tono ácido, desactivable si algún día quieres humor ácido sin tocar temas de ex).

4. **Fase 4 — Burbuja interactiva, ergonomía móvil y pulido final**
   - Burbuja compacta y elegante con una sola jerarquía limpia:
     - Cabecera: nombre *Robetbot*, tono actual en texto plano separado por `·` (sin cápsulas/pills saturadas) y botones táctiles de mover, configurar, ocultar y cerrar.
     - Mensaje con etiqueta discreta del estado (`Estudiando`, `Triste`, `Ácido`, `Consejo`, etc.).
     - Fila inferior de acciones rápidas: **Día**, **Consejo**, **Otra frase** (con áreas táctiles cómodas $\ge 44\text{px}$ en móvil) y selector rápido de tono dentro de la propia burbuja (desplegable compacto sin recargar la pantalla).
   - Reacción automática discreta al navegar (si entras a *Aprende* se pone lentes aunque la burbuja esté cerrada; al cerrar la noche se ve dormilón).
   - Auditoría de contraste en tema claro/oscuro, teclado (`Escape`, flechas, foco visible) y respeto total a `prefers-reduced-motion`.

### Identidad Visual y Tema

- **Dirección estética**: Compañero minimalista y limpio integrado al sistema actual de Blue Codet (`calm-surface`, bordes hairline sutiles, sin ruido visual ni cápsulas innecesarias).
- **Paleta y contraste (60-30-10)**: Respeta los tokens semánticos existentes (`--bg-surface`, `--bg-subtle`, `--text-primary`, `--text-secondary`, `--accent`, `--border-hairline`) en modo claro y oscuro, manteniendo al lobo en gama azul celeste/zafiro con acentos ámbar solo para humor ácido y esmeralda para modo administrador.
- **Tipografía y espaciado**: Jerarquía limpia (título compacto, texto de frase cómodo de leer con buen interlineado, metadatos sutiles con separador `·`), botones de una sola línea y targets táctiles $\ge 44\text{px}$ en pantallas móviles.
- **Animación y movimiento**: Solo propiedades compositor (`transform`, `opacity`, `filter`), transiciones rápidas ($\le 200\text{ms}$) y apagado limpio cuando el usuario prefiere movimiento reducido.

---

## 3. Decisiones Clave de Producto y Compensaciones

- **Fichas de frase con `mood` asociado vs. cara fija por tono**
  - *Enfoque elegido*: Cada frase define explícitamente la expresión del lobo (`estudiando`, `triste`, `acido`, `alerta`, `feliz`, `dormilon`, `amable`, `normal`).
  - *Por qué*: Es lo que da vida real al personaje (que se ponga lentes al estudiar o se ponga triste con frases de soledad/desamor) en lugar de verse siempre igual.
  - *Alternativa descartada*: Cambiar la cara solo por pestaña o tono dejaba desconectado lo que dice de cómo se ve.
- **Gráficos vectoriales SVG en lugar de imágenes externas o GIFs**
  - *Enfoque elegido*: Extender el SVG del lobo azul con capas condicionales para lentes, lágrima, cejas, boca, lupa y `z` nocturnas.
  - *Por qué*: Nitidez perfecta en móvil/PC/TV, peso mínimo, cero descargas y 100% funcional offline.
  - *Alternativa descartada*: Varios archivos de imagen aumentan el peso, dificultan el modo oscuro y retrasan la carga.
- **Persistencia local + respaldo JSON**
  - *Enfoque elegido*: Guardar todo en `localStorage` sincronizado por eventos en vivo y añadirlo al respaldo JSON existente.
  - *Por qué*: Coherente con la privacidad offline-first de la app y no exige login.
  - *Alternativa descartada*: Requerir Firebase solo para preferencias del lobo complicaría el uso sin internet.
- **Interruptor opcional para frases de ex/soledad en humor ácido**
  - *Enfoque elegido*: Mantenerlas activas por defecto en modo ácido (tal como pediste), con un ajuste discreto para suavizarlas cuando el usuario quiera.
  - *Por qué*: Respeta tu idea original pero da control total al usuario en días sensibles.

---

## 4. Arquitectura Técnica y Estrategia de Datos *(Referencia)*

### Diagrama de Componentes y Flujo de Estado

```text
┌──────────────────────┐       ┌──────────────────────────────────┐
│ localStorage + JSON  │◄─────►│ Estado de Robetbot               │
│ Backup               │       │ (perfil, tono, mood, posición,   │
└──────────────────────┘       │  visibilidad, preferencias)      │
                               └────────────────┬─────────────────┘
                                                │
                  ┌─────────────────────────────┴────────────────────────────┐
                  ▼                                                          ▼
┌────────────────────────────────────┐                    ┌────────────────────────────────────┐
│ Motor de Frases y Expresiones      │                    │ Navegación y Contexto de la App    │
│ • Saludos por día y franja horaria │                    │ • Vista activa (Aprende, Doctor…)  │
│ • Consejos por herramienta         │───────────────────►│ • Hora local / Modo calma          │
│ • Frases triviales y humor ácido   │                    │ • Agente dormido / Admin activo    │
│ • Asignación automática de mood    │                    └────────────────┬───────────────────┘
└─────────────────┬──────────────────┘                                     │
                  │                                                        ▼
                  ▼                                       ┌────────────────────────────────────┐
┌────────────────────────────────────┐                    │ Avatar Vectorial (BlueWolfSvg)     │
│ Mascota Flotante + Burbuja         │◄───────────────────┤ normal · amable · acido · feliz    │
│ • Arrastrar / Posiciones rápidas   │                    │ estudiando (lentes) · triste       │
│ • Selector Hombre/Mujer inicial    │                    │ alerta · dormilon                  │
│ • Día / Consejo / Otra / Configurar│                    └────────────────────────────────────┘
└─────────────────┬──────────────────┘
                  │ (botón «Configurar» abre pestaña Mascota)
                  ▼
┌────────────────────────────────────┐
│ Panel Ajustes → Mascota            │
│ • Perfil (Hombre/Mujer) y Tono     │
│ • Probador visual de expresiones   │
│ • Filtro de chistes de ex/soledad  │
│ • Repetir bienvenida / Posiciones  │
└────────────────────────────────────┘
```

### Modelo de Datos (En Términos Simples)

- **Preferencias de la mascota**: `setupDone`, `dismissed`, `visible`, `gender` (`hombre` | `mujer`), `tone` (`amable` | `equilibrado` | `acido`), `allowExJokes` (booleano, `true` por defecto), `xPct`/`yPct` (porcentaje responsivo para móvil/PC/TV).
- **Expresión visual (`WolfMood`)**: `'normal' | 'amable' | 'acido' | 'estudiando' | 'triste' | 'alerta' | 'feliz' | 'dormilon'`.
- **Entrada de frase (`WolfPhrase`)**: `{ text: string; mood: WolfMood; kind: 'dia' | 'herramienta' | 'trivial'; tag?: string }`.

### Mapeo de Interacciones y Transiciones

- **Primera apertura o «Repetir bienvenida»**: Abre el diálogo *Hombre (`ella`) / Mujer (`él`)* + tono inicial; al pulsar **Activar**, guarda estado, muestra el lobo, abre su burbuja con el saludo del día y ajusta el `mood`.
- **Cambio de herramienta en la app**: Actualiza automáticamente el `mood` visual del lobo (ej. *Aprende* → `estudiando` con lentes; *Doctor/Legal* → `alerta`; *Contención* → `triste` o `amable` de calma; madrugada → `dormilon`) y refresca el consejo si la burbuja está abierta.
- **Acciones en la burbuja**: *Día*, *Consejo* y *Otra frase* eligen una nueva ficha sin repetir la anterior y sincronizan la expresión; *Configurar* navega a *Ajustes* abriendo directamente la pestaña *Mascota*; *Mover* rota por posiciones seguras; *Ocultar* deja un acceso discreto para volver a mostrarlo.
- **Probador en Ajustes → Mascota**: Seleccionar cualquier expresión cambia instantáneamente la vista previa del lobo para inspeccionar lentes, lágrima, cejas y animaciones; modificar perfil/tono/filtro actualiza en vivo tanto el panel como la mascota flotante.
- **Seguridad y límites existentes**: El acceso triple-toque al panel de administrador del servidor local se mantiene intacto, sin enviar ningún dato de la mascota a internet.
