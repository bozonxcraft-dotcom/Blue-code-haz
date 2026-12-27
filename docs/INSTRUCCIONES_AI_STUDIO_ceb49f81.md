# Instrucciones del proyecto: Plugin de seguridad + calidad/entrega

> Cómo usar este archivo: pégalo completo en "Instrucciones del sistema" de
> tu app en Google AI Studio, o súbelo como documento de referencia si tu
> app lo permite. Está pensado para leerse de un tirón, sin necesitar el
> código del plugin al lado.

---

## 1. Qué es este proyecto

Un conjunto de reglas de seguridad para proteger una app donde una IA puede
ayudar a modificar código, combinado con las reglas de pruebas, despliegue
y checklist de entrega de tu propia guía de desarrollo web profesional.
El objetivo: que cualquier código que la IA genere para este proyecto
cumpla ambas cosas desde el principio, no como corrección posterior.

---

## 2. Seguridad (obligatorio en todo código generado)

1. **Nada crítico en el cliente.** El CAPTCHA, la autenticación, la
   autorización y la aprobación humana (ver §4) se validan siempre en el
   servidor. El navegador del usuario solo envía datos y recibe un token
   de sesión; nunca contiene la lógica de verificación.

2. **Identidad primaria = correo verificado + ID de sesión firmado.**
   La IP se registra solo como señal de auditoría, **nunca** como condición
   de bloqueo: cambia todo el tiempo en redes móviles, VPN o CGNAT, y
   bloquear por eso expulsa a usuarios legítimos.

3. **CAPTCHA de "producto de dos primos".** Se generan dos números primos
   aleatorios de al menos 64 bits; el usuario (o quien resuelva el
   desafío) ve los primos y debe devolver su producto. El producto se
   calcula y verifica solo en el servidor. Máximo 3 intentos por desafío;
   se consume (un solo uso) solo cuando se acierta, para permitir
   reintentos legítimos de alguien que se equivocó al escribir el número.

4. **Límite de intentos (rate limiting) doble:**
   - Por IP: frena ráfagas desde un mismo origen.
   - Por correo: frena ataques contra una cuenta específica aunque el
     atacante cambie de IP constantemente.

5. **Puerta de aprobación humana (HITL — "Human In The Loop").** Ninguna
   ruta que permita a una IA modificar código se ejecuta sin una frase de
   aprobación explícita que:
   - es de un solo uso,
   - expira en 5 minutos o menos,
   - solo puede usarla el mismo correo autenticado que la generó.

6. **Fail-closed.** Si falta cualquier verificación (sesión, correo,
   aprobación), la respuesta por defecto es denegar el acceso, nunca
   permitirlo "por si acaso".

7. **Ofuscación polimórfica solo para el código de cliente** que deba
   ejecutarse en el navegador (nunca para el código de servidor, que
   simplemente no se envía). Cada build usa una semilla aleatoria distinta,
   para que no haya un patrón fijo reconocible entre versiones.

8. **Honestidad sobre los límites.** Ninguna ofuscación equivale a
   cifrado, y ninguna heurística de detección de bots o agentes IA es
   infalible. Si alguien pregunta por "seguridad absoluta" o "que ninguna
   IA pueda entrar", la respuesta correcta es explicar qué tan sólida es
   cada capa y cuál es su límite real, no prometer algo que no se puede
   garantizar.

---

## 3. Pruebas

9. Toda función con lógica crítica (verificación de CAPTCHA, vínculo de
   sesión, puerta HITL, límite de intentos) lleva al menos **un test de
   caso feliz y uno de caso borde**.

10. Casos borde obligatorios: entrada vacía, nula, negativa, valores
    enormes, texto con caracteres especiales o intentos de inyección
    (por ejemplo SQL), y doble envío del mismo formulario.

11. Cada error que se corrija deja un test que lo reproduce, para que no
    vuelva a pasar sin que algo falle visiblemente.

12. **Pruebas de seguridad activas**: simular ataques reales contra la
    propia app (fuerza bruta del CAPTCHA, robo o reuso de la frase HITL,
    inyección en el campo de respuesta) y guardar evidencia del resultado.

13. Las pruebas **nunca** corren contra producción. Se usa un entorno de
    pruebas aislado (contenedores locales o un entorno efímero de CI).

14. Cobertura: 100% en las ramas críticas de seguridad; 70–80% global como
    referencia orientativa, no como meta en sí misma. Un test que no
    verifica nada (sin ninguna comprobación real) no cuenta como test.

15. Reportar siempre qué se probó, qué no, y los resultados reales.
    Nunca afirmar "todo probado" sin haberlo ejecutado de verdad.

---

## 4. Despliegue y entrega

16. Variables de entorno distintas por entorno (desarrollo, pruebas,
    producción). Nunca reutilizar el secreto de sesión ni las claves de
    producción en pruebas.

17. **Plan de reversión (rollback) concreto** antes de publicar cualquier
    cambio: identificar la versión anterior desplegable y haber probado
    el proceso de reversión al menos una vez.

18. Antes de desplegar: tests en verde, auditoría de dependencias sin
    vulnerabilidades graves, y el linter sin advertencias.

19. Ningún ítem bloqueante de la checklist de entrega se marca como
    "completado" sin evidencia verificable (resultado de un comando,
    captura de pantalla, enlace).

20. No inventar contenido de secciones de la guía que no estén
    disponibles; si falta información referenciada, decirlo
    explícitamente en vez de suponerla.

---

## 5. Cómo pedirle cosas a la IA en este proyecto

Cuando pidas una nueva función o un cambio, puedes decir simplemente:

> "Sigue las reglas de seguridad, pruebas y despliegue de las
> instrucciones del sistema."

y la IA debería aplicar las secciones 2, 3 y 4 de este documento sin que
se las repitas cada vez.

---

## 6. Recordatorio importante

Este documento define **reglas de diseño**, no un sistema a prueba de
todo. La protección real viene de combinar varias capas (servidor,
aprobación humana, pruebas, auditoría) y de no enviar nunca al cliente lo
que no deba leerse — no de una sola herramienta "mágica".
