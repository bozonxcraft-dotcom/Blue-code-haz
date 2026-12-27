# Marco de cuatro roles de seguridad: Blanco, Gris, Rojo y Azul

> Cómo leer este documento: define cómo coexisten y se coordinan cuatro
> roles de seguridad para identificar, evaluar y proponer mejoras a tu
> aplicación (HTML, JavaScript, C++), sin que ningún rol necesite llamar a
> una API externa entre sí. La coordinación se hace con archivos
> compartidos (texto/YAML) que cada rol lee y escribe, no con llamadas de
> red entre ellos.

---

## 1. Mapeo de tu definición a un marco de trabajo estándar

| Rol | Tu definición | Función real |
|---|---|---|
| **Blanco** | Protege la app, define el período de prueba, ejecuta los sistemas de seguridad | **Gobierno y defensa oficial.** Decide qué se prueba, cuándo, y qué cambios se aplican. Es quien aprueba cambios (igual que la puerta HITL del plugin que ya armamos). |
| **Gris** | Identifica problemas, ataca con la intención de dar la solución o avisar a Blanco | **Investigación de vulnerabilidades.** Analiza el código de forma proactiva (estática y dinámica), prueba fallas para demostrarlas, pero **no aplica cambios por su cuenta**: reporta a Blanco con una propuesta de solución. |
| **Rojo** | Ataca el sistema | **Ejecución ofensiva.** Dentro de un ejercicio controlado y con alcance definido por Blanco/Gris, intenta comprometer la app en vivo. |
| **Azul** | Protege el sistema, compite contra Rojo | **Ejecución defensiva en vivo.** Durante el mismo ejercicio, detecta y responde a lo que hace Rojo, en tiempo real. |

Punto clave que ya describiste correctamente: **Blanco y Gris deciden y supervisan** (son roles de dirección); **Rojo y Azul ejecutan** (son roles operativos, de un ejercicio puntual, no toman decisiones permanentes sobre el código).

---

## 2. Coordinación sin API: archivos compartidos

En vez de que los cuatro "sistemas" se llamen entre sí por API, todos leen
y escriben en una carpeta compartida del propio proyecto. Esto funciona
igual si cada rol es una persona, un proceso automatizado local, o un
agente de IA distinto (por ejemplo, cuatro instancias separadas en AI
Studio, cada una con sus propias instrucciones de la sección 4).

```
/seguridad
  reglas-de-enganche.md       <- escribe BLANCO, leen todos
  hallazgos-gris.yml          <- escribe GRIS, lee BLANCO
  cambios-aprobados.yml       <- escribe BLANCO (requiere frase HITL)
  ejercicio-rojo-azul.yml     <- escriben ROJO y AZUL durante el ejercicio
  postmortem.md               <- escriben GRIS + BLANCO después
```

Nadie necesita "llamar" a otro: cada rol revisa la carpeta al empezar su
turno de trabajo y escribe ahí sus resultados. Esto también deja un
historial completo y auditable (coincide con tu checklist de entrega:
nada se marca "resuelto" sin evidencia).

---

## 3. Ciclo de trabajo completo

```
FASE 0 — Preparación (BLANCO)
   |
   v
FASE 1 — Reconocimiento y análisis estático (GRIS, continuo)
   | hallazgos-gris.yml
   v
FASE 2 — Triage y aprobación de cambios (BLANCO)
   | cambios-aprobados.yml (frase HITL de un solo uso)
   v
FASE 3 — Ejercicio en vivo ROJO vs AZUL (programado, acotado en tiempo)
   | ejercicio-rojo-azul.yml
   v
FASE 4 — Postmortem (GRIS analiza, BLANCO decide qué queda permanente)
   |
   └──> vuelve a FASE 1 con los nuevos hallazgos
```

---

## 4. Instrucciones por rol

### 4.1 BLANCO — Gobierno y defensa oficial

**Responsabilidades**
- Escribir y mantener `reglas-de-enganche.md`: qué se puede probar, en qué
  entorno (siempre aislado, nunca producción), qué está prohibido (dañar
  datos reales, probar contra usuarios reales, usar la app de otra
  persona sin permiso), y quién tiene autoridad para detener un ejercicio.
- Desplegar y mantener las protecciones de base (el plugin de CAPTCHA +
  sesión por correo + HITL + rate limiting + ofuscación que ya se armó).
- Revisar `hallazgos-gris.yml`, decidir prioridad, y **aprobar cada cambio
  de código con una frase de un solo uso** (igual que la puerta HITL:
  nadie, ni Gris, ni Rojo, ni Azul, ni una IA, modifica código de
  producción sin esa aprobación explícita).
- Programar los ejercicios Rojo vs Azul (frecuencia sugerida: mensual, o
  después de cada cambio grande).
- Firmar el postmortem y decidir qué se vuelve permanente.

**Nunca hace**
- Atacar el sistema él mismo (eso es trabajo de Gris/Rojo).
- Aprobar un cambio sin evidencia de que el hallazgo es real.

---

### 4.2 GRIS — Investigación de vulnerabilidades

**Responsabilidades**
- Analizar el código de forma proactiva, por lenguaje, **sin herramientas
  que dependan de una API externa** (todo corre local):

  | Lenguaje | Qué revisa | Herramientas locales |
  |---|---|---|
  | HTML | Scripts inline, falta de cabeceras de seguridad (CSP), formularios sin validación visible, datos sensibles en el DOM | Revisión manual + `html-validate` (local) |
  | JavaScript | Inyección, uso inseguro de `eval`/`innerHTML`, dependencias con vulnerabilidades conocidas, lógica de negocio mal validada | `eslint` con `eslint-plugin-security` y `eslint-plugin-no-unsanitized` (corren localmente, sin red) |
  | C++ | Desbordamientos de buffer, uso de memoria liberada, punteros nulos, entradas no validadas | `cppcheck`, `clang-tidy`, compilar con `-fsanitize=address,undefined -Wall -Wextra` |

- Cuando encuentra algo, lo **reproduce en el entorno de pruebas aislado**
  (nunca en producción) para confirmar que es real, no una falsa alarma.
- Registra cada hallazgo en `hallazgos-gris.yml` con: qué es, cómo
  reproducirlo, qué tan grave es, y una propuesta de solución.
- Entrega la propuesta a Blanco. **No aplica el cambio directamente.**

**Nunca hace**
- Modificar el código de producción por su cuenta.
- Probar contra datos reales de usuarios.

---

### 4.3 ROJO — Ejecución ofensiva (ejercicio en vivo)

**Responsabilidades**
- Actuar **solo dentro del alcance y la ventana de tiempo que definió
  Blanco** en `reglas-de-enganche.md`.
- Intentar comprometer la app corriendo en el entorno de pruebas aislado
  (nunca producción, nunca con datos reales):
  - Fuerza bruta contra el CAPTCHA (para confirmar que el límite de
    intentos funciona).
  - Intentar robar o reusar una frase de aprobación HITL.
  - Probar entradas maliciosas en formularios HTML/JS (inyección, XSS).
  - Para el componente en C++: fuzzing con entradas inválidas o extremas
    (por ejemplo con `AFL++` en el entorno aislado) para forzar fallos de
    memoria.
- Registrar cada intento en `ejercicio-rojo-azul.yml`: qué se intentó, si
  funcionó, y a qué hora.

**Nunca hace**
- Decidir si un hallazgo se corrige o no (eso es de Blanco/Gris).
- Salirse del alcance aprobado, aunque vea "algo más interesante" al lado.

---

### 4.4 AZUL — Ejecución defensiva (ejercicio en vivo)

**Responsabilidades**
- Monitorear en tiempo real mientras Rojo ataca: registros del rate
  limiter, intentos de CAPTCHA, uso de frases HITL, errores inusuales.
- Responder dentro del ejercicio: por ejemplo, invalidar una sesión
  sospechosa, bloquear temporalmente un patrón de tráfico — siempre
  **medidas reversibles y temporales del ejercicio**, no cambios
  permanentes de código (eso, de nuevo, pasa por Blanco).
- Registrar en `ejercicio-rojo-azul.yml` qué detectó, cuándo, y qué hizo.

**Nunca hace**
- Modificar el código fuente de forma permanente durante el ejercicio.
- Decidir las reglas del ejercicio (las pone Blanco).

---

## 5. Plantillas de los archivos compartidos

`hallazgos-gris.yml`
```yaml
- id: hallazgo-001
  fecha: 2026-12-23
  componente: "formulario de contacto (HTML/JS)"
  descripcion: "Campo de mensaje no sanitiza etiquetas HTML antes de mostrarlo"
  severidad: alta
  reproducido_en: entorno-pruebas
  propuesta_solucion: "Escapar HTML en el servidor antes de renderizar"
  estado: pendiente_revision_blanco
```

`cambios-aprobados.yml`
```yaml
- id: hallazgo-001
  aprobado_por: "correo-de-blanco@tuapp.test"
  frase_hitl: "APROBAR-CAMBIO-hallazgo-001-9f3a"
  fecha_aprobacion: 2026-12-24
  evidencia: "enlace al commit o captura del test que ya pasa"
```

`ejercicio-rojo-azul.yml`
```yaml
ejercicio: 2026-12-30
alcance: "entorno de pruebas, módulo de login y CAPTCHA"
eventos:
  - hora: "10:03"
    rol: rojo
    accion: "20 intentos de CAPTCHA seguidos con la misma sesión"
    resultado: "bloqueado al intento 4 (límite por correo funcionó)"
  - hora: "10:05"
    rol: azul
    accion: "revisó logs, confirmó bloqueo, sin acción adicional necesaria"
```

---

## 6. Reglas de enganche mínimas (ajusta y completa en `reglas-de-enganche.md`)

- Todo ejercicio ocurre en el entorno de pruebas aislado, nunca en
  producción ni con datos reales de usuarios.
- Blanco puede detener cualquier ejercicio en cualquier momento.
- Rojo y Azul no modifican código de forma permanente; solo observan,
  atacan o responden dentro del ejercicio.
- Todo hallazgo y todo cambio queda registrado con evidencia, siguiendo tu
  checklist de entrega (nada se marca "resuelto" sin prueba).

---

## 7. Cómo esto conecta con el plugin que ya tienes

- El CAPTCHA de primos, el rate limiting y la puerta HITL son las
  protecciones que **Blanco** ya desplegó.
- **Gris** revisa ese mismo código buscando fallas antes de que lo haga
  alguien con mala intención.
- **Rojo** intenta romper exactamente esas protecciones en el ejercicio
  en vivo (por ejemplo, forzar el límite de intentos).
- **Azul** observa si el sistema reacciona como se diseñó.
- Los tests de `tests/` que ya armamos (caso feliz + casos borde) son, en
  el fondo, la primera línea de lo que Gris debería automatizar y correr
  antes de cada ejercicio.
