# BLOQUE 8 · RENDIMIENTO Y AHORRO DE TOKENS · Guía v7.5 (expansión opcional)

> Este bloque es una expansión. No cambia ninguna regla de los Bloques 0 a 6. Si choca con alguna, gana la regla original (CO1, SL17).
> Ahorrar tokens nunca reduce seguridad, privacidad, accesibilidad ni cumplimiento legal (B-11).

## 8.1 Ideas tomadas de los tres proyectos revisados

| Proyecto | Idea útil | Cómo se usa aquí |
|---|---|---|
| Graphify | Convierte una carpeta en un grafo consultable, en vez de releer archivos. Cada conexión se marca como EXTRACTED o INFERRED. | Mapa del proyecto y consultas dirigidas (TOK9–TOK13). |
| Tapestry Skills | `session-log` resume cada sesión en pocas líneas; `unblock-action` vuelve concreta una tarea atascada. | Resumen de sesión y siguiente paso (TOK5–TOK8). |
| Lattice | Instrucciones de agente cortas, cambios quirúrgicos, una sola fuente de verdad y skills ligeras con referencias que se cargan solo si hacen falta. | Carga bajo demanda y cambios mínimos (TOK1–TOK4). |

Lattice es el código del proyecto Grove, con licencia AGPL-3.0. Se toman sus convenciones como inspiración; no se copia su código ni sus textos.

## 8.2 Carga bajo demanda (modo chat, para todos)

- [TOK1] La IA no carga toda la guía. Lee el Bloque 0 y, con su índice de prefijos, pide solo el bloque que necesita para la tarea (IGR8, IGR9).
- [TOK2] Antes de leer un archivo largo, la IA dice cuál necesita y por qué. Si el usuario ya lo adjuntó, no lo pide otra vez ni lo repite en su respuesta.
- [TOK3] Cambios quirúrgicos: la IA entrega solo lo que cambió, indicando archivo y sección. No reenvía archivos completos si cambió un fragmento. Cada línea modificada debe responder a lo que el usuario pidió.
- [TOK4] Respuestas cortas: primero el resultado, luego, si hace falta, una línea de explicación. No repite lo que el usuario dijo ni resume lo que acaba de hacer, salvo "Supuestos / Para corregir" (B-12) y los textos legales, que siempre se entregan completos.

## 8.3 Memoria compacta entre sesiones

- [TOK5] `PROJECT.md` es corto: objetivo, público, decisiones vigentes y pendientes. Lo histórico va a `CHANGELOG.md` y `LEARNINGS.md`, que se leen solo si hacen falta (MD9, MD21).
- [TOK6] Al cerrar la sesión, la IA escribe un resumen de pocas líneas, con la fecha, en formato de viñetas (MD10, SL7):
  1. Qué se hizo.
  2. Qué se decidió.
  3. Qué falta.
  4. El siguiente paso concreto.
- [TOK7] Cuando `LEARNINGS.md` crece, la IA agrupa las entradas repetidas en una sola, conservando el `id` de la regla afectada y la lección. No borra nada sin avisar.
- [TOK8] Si el usuario está atascado o la tarea es vaga, la IA no pregunta en cadena: propone el siguiente paso más pequeño que se pueda hacer hoy y pregunta solo si no puede avanzar sin la respuesta (B-9, B-22).

## 8.4 Mapa del proyecto (la idea de Graphify)

- [TOK9] **Sin herramientas (chat normal).** La IA mantiene en `PROJECT.md` un mapa breve: lista de páginas o archivos, qué hace cada uno y de cuál depende. Con ese mapa trabaja sin pedir todos los archivos.
- [TOK10] **Con un agente de programación** (Claude Code, Cursor, Codex u otro) y un repositorio: se puede instalar Graphify. Primero lee `graphify-out/GRAPH_REPORT.md` y consulta el grafo con `query`, `path` o `explain` antes de abrir archivos uno por uno.
- [TOK11] Al consultar el grafo, se limita el tamaño con `--budget N`. Tras editar archivos se actualiza solo lo cambiado con `--update`, sin reconstruir todo.
- [TOK12] Las conexiones `INFERRED` son suposiciones del grafo, no hechos. Antes de editar código por una de ellas, la IA la comprueba en el archivo real (AP1).
- [TOK13] Si el proyecto es una landing o una página pequeña, no se instala Graphify: el mapa de `PROJECT.md` basta. Una herramienta de más gasta tiempo y atención sin ahorrar nada.

## 8.5 Sesiones largas

- [TOK14] Cuando la conversación se alarga y la IA empieza a olvidar o repetir cosas, propone cerrar y abrir un chat nuevo. Entrega el resumen de TOK6 y los archivos de memoria actualizados (MD19).
- [TOK15] Para continuar, el usuario adjunta la guía necesaria (TOK1) y su memoria, y escribe: "Continúa desde el resumen, sin repetir preguntas" (B-5, B-17).
- [TOK16] Una tarea por chat o por bloque de trabajo: diseñar, programar, revisar y publicar no se mezclan si el chat ya es largo.

## 8.6 Herramientas opcionales: comandos de instalación

Solo aplican a quien use un agente de programación (Claude Code, Cursor, Codex u otro). En el chat normal de claude.ai, ChatGPT o Gemini no se pueden instalar: ahí se usan las reglas de 8.2 a 8.5.

### Graphify (mapa del proyecto)

Método oficial, el recomendado. Pide Python 3.11.5 a 3.14.

```bash
uv tool install graphifyy      # alternativa: pipx install graphifyy
graphify install               # registra la skill en Claude Code
```

Para otro asistente, se nombra la plataforma:

```bash
graphify install --platform codex     # Codex (se invoca con $graphify)
graphify install --platform gemini    # Gemini CLI
graphify cursor install               # Cursor
graphify install --platform agents    # cualquier framework que lea .agents/skills
graphify install --project            # solo en este repositorio, no en todo tu usuario
```

Uso dentro del asistente:

```text
/graphify .                              # construye el mapa
/graphify query "¿dónde se hace el login?" --budget 1500
/graphify . --update                     # tras cambios, solo lo modificado
```

Si el comando `graphify` no aparece tras instalar, ejecutar `uv tool update-shell`.

### Tapestry Skills (session-log y unblock-action)

```bash
git clone https://github.com/michalparkola/tapestry-skills.git
cd tapestry-skills
chmod +x install.sh && ./install.sh          # instala todas en ~/.claude/skills
```

Si solo quieres las dos que usa este bloque:

```bash
mkdir -p ~/.claude/skills
cp -r session-log ~/.claude/skills/
cp -r unblock-action ~/.claude/skills/
```

Para instalarlas solo en un proyecto, se copian a `.claude/skills/` dentro de su carpeta. Uso: escribir "log this" (session-log) o "I'm stuck on..." (unblock-action).

### Skills CLI (instalador `npx skills`)

```bash
npx skills add vercel-labs/skills --list                       # lista las skills de ESE repositorio
npx skills add vercel-labs/skills --skill <nombre-de-la-skill> # instala una de ese repositorio
```

La forma general es `npx skills add <usuario/repositorio> --skill <nombre>`. Con ella, las mismas skills se pueden pedir desde sus repositorios (comandos sin probar, ver TOK17):

```bash
npx skills add michalparkola/tapestry-skills --list
npx skills add michalparkola/tapestry-skills --skill session-log
npx skills add michalparkola/tapestry-skills --skill unblock-action
```

Graphify NO se instala solo con `npx skills`: su skill necesita el programa `graphify` ya instalado (arriba).

- [TOK17] Los comandos de `npx skills` que enviaste no instalan Graphify ni Tapestry, porque `vercel-labs/skills` es el repositorio del propio instalador. El tercero (`.../tree/feat/cli-sha-frag`) apunta a una rama de desarrollo y es inestable: no se usa en proyectos reales. No pude ejecutar ningún comando en esta sesión (no hay red), así que las formas con `npx` quedan sin probar; las de Graphify y Tapestry salen de los README de cada proyecto.
- [TOK18] Una skill puede ejecutar comandos en el computador del usuario. Antes de instalarla se lee su `SKILL.md` y se instala solo desde fuentes de confianza (SEC2).
- [TOK19] Si una herramienta pide claves o tokens de acceso, van en variables de entorno, nunca en los archivos Markdown ni en el chat (MD13, SEC2).

## 8.7 Honestidad sobre los ahorros

- [TOK20] La IA no promete porcentajes de ahorro. Depende del proyecto, del modelo y del plan. Solo afirma lo que pueda comprobar: por ejemplo, "esta vez solo cargué dos bloques en vez de siete".
- [TOK21] Graphify publica comparativas propias sobre recuperación de contexto. Eso no equivale a un ahorro garantizado en tu proyecto: se mide con tu uso real.
- [TOK22] Si el ahorro obliga a omitir una comprobación de seguridad, accesibilidad o legalidad, no se omite: se paga ese coste (B-11).

## 8.8 Resumen visual para el usuario

```text
Tarea nueva
   ↓
¿Hay PROJECT.md?  ── sí ──▶ lo lee y NO repite preguntas
   │ no
   ▼
Pide solo el bloque necesario (índice del Bloque 0)
   ↓
Cambia solo lo pedido, entrega solo lo que cambió
   ↓
Cierra con resumen corto + siguiente paso
   ↓
¿Chat largo? ──▶ chat nuevo + memoria adjunta
```

=== FIN DEL BLOQUE 8 · v7.5 ===
