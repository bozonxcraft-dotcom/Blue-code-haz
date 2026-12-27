# GUÍA DE DESARROLLO WEB PROFESIONAL v7.5 · BLOQUE 5/5 · Legal y anexos: anti-patrones, fuentes, legal Colombia, integridad y anexo A

> Este bloque contiene: §17 anti-patrones, §18 fuentes y límites, §19 legal Colombia, §20 control de integridad, Anexo A.
> Depende de los bloques: 1, 2, 3, 4. Las reglas citan identificadores (SEC2, MODE7, LEGCO16...) que pueden estar en otros bloques: el índice de prefijos está en el Bloque 0.
> Si no tienes algún bloque, dilo (IGR8) y no inventes su contenido (IGR9). Este bloque termina con su marcador final; si no lo ves, está cortado.

---

## 17. ANTI-PATRONES DE ESTA GUÍA (cómo NO aplicarla)

Una guía madura también dice dónde su uso puede perjudicar.

- [AP1] **No convertir la guía en burocracia.** Un sitio de una página con un formulario de contacto no necesita cola de tareas, migraciones, contratos de API, blue-green ni regresión visual. Aplicar solo lo etiquetado [TODOS] y lo que [SI APLICA] marque. Escalar con el proyecto.
- [AP2] **No añadir backend "por si acaso".** Si es estático, que sea estático (ST2).
- [AP3] **No instalar una dependencia por cada regla.** Cada herramienta mencionada es un ejemplo (CO5); a veces la solución es una línea de CSS.
- [AP4] **No preguntar más de lo permitido** por querer ser exhaustivo (B-1 a B-4). La exhaustividad se logra con supuestos explícitos, no con interrogatorios.
- [AP5] **No tratar los números como leyes.** 1000 líneas, 150–200 KB, 5 intentos, 90 días, 70–80% de cobertura, 1 segundo son referencias. Ajustarlas al proyecto, decir que se ajustaron y verificar las cifras vigentes de estándares (Core Web Vitals, WCAG) en fuentes oficiales.
- [AP6] **No sustituir criterio por la lista.** Cumplir todas las casillas no garantiza un buen producto; las casillas son el mínimo. Si algo razonable no está en la guía, se razona y se explica (CO3).
- [AP7] **No afirmar lo que no se ejecutó.** Una "auditoría" o "prueba" sin ejecución real es una revisión de código (AUD4, T9). La honesta frase "No pude comprobar X" vale más que un falso "todo correcto".
- [AP8] **No usar animación, librerías ni efectos solo porque la guía los menciona.** Son opciones de diseño (§7.2), no requisitos.
- [AP9] **No aplicar al pie de la letra reglas de otro entorno.** Las secciones de servidor Linux propio, túneles de desarrollo, múltiples proveedores o seguimiento de cotizaciones son específicas; si el proyecto no las necesita, se marcan `na` con motivo.
- [AP10] **No duplicar la seguridad en la interfaz y creer que basta.** Validar en el cliente ayuda; solo el servidor protege (SEC4).
- [AP11] **No sobrecargar de documentación.** README, `.env.example` y un runbook corto son suficientes; la documentación que nadie mantiene se vuelve falsa.
- [AP12] **No ocultar riesgos para evitar fricción.** Menos preguntas no significa menos seguridad (B-11, CO2).
- [AP13] **No tratar §19 como asesoría legal.** Son plantillas y criterios de referencia. No inventar datos de la empresa, no copiar textos legales de otro negocio sin adaptarlos y no afirmar "cumple la ley": decir "cumple los puntos de la lista; falta revisión de un abogado".
- [AP14] **No aplicar §19 fuera de Colombia** ni olvidar la norma local si el negocio opera en otro país (LEG4).
- [AP15] **No aplicar la guía completa a una página personal.** Una app de un solo usuario no necesita cuentas multiusuario, paneles de admin, blue-green, feature flags ni §19 completo si no recoge datos de terceros (MODE4–MODE9, AP1, AP9). Aplicar la guía completa "por si acaso" es la sobreingeniería que AP1 prohíbe.
- [AP16] **No aplicar el modo personal a una página pública.** Un negocio abierto al público no puede saltarse §5.2, §5.5, §11.3, §13.2 ni §19 "porque es pequeño" (MODE10). El modo personal no es un atajo para evitar las obligaciones del modo público; y ante la duda se asume la opción que protege más (MODE2).
- [AP17] **No duplicar el tratamiento de cookies.** Un solo banner, una sola política, un solo texto de consentimiento (LEG1, LEGCO0g, PLT4b). Tener dos banners o dos políticas no es "más cumplimiento": es contradicción y confusión para el visitante (CO1).
- [AP18] **No usar los Markdown como excusa para no preguntar lo que bloquea.** Si `PROJECT.md` no dice si hay pagos y el proyecto los necesita, se pregunta (B-2, B-3). Los Markdown reducen preguntas, no eliminan las bloqueantes (AP4).
- [AP19] **No usar `LEARNINGS.md` para contradecir la guía.** Registra aprendizajes del proyecto; las lecciones globales se elevan al usuario (SL16–SL19). La guía no se reescribe sola (CO1, AP7).
- [AP20] **No inflar el sistema de Markdown.** Siete archivos para una landing de una página son sobreingeniería: un solo `PROJECT.md` basta (MD21, AP1).

---

## 18. FUENTES Y LÍMITES

- Fuentes: proyecto openclaude-android (`python/smart_router.py`, `src/services/api/withRetry.ts`) y videos de TikTok de @cami.el.abogado (consentimientos separados), @dey.dev.ts, @alunateks.a.s, @revolutia.ai, @carlos_vaquero25, @sebas.soto222, @rayocode.com, @jaimeherrera.ia, @danielbrown.ia, @veradev_, @alienagencia, @emidiaz.ia (contexto), @white.fox.studio (checklist de seguridad, parte 1 de 3: pasos 01–11), @coding3058 (12 chequeos de seguridad) y @enrivasgarc.ia (animación).
- Los videos se analizaron por sus imágenes, sin audio. Lo dicho solo en voz y no mostrado en pantalla no está incluido. De la serie de 25 pasos de seguridad solo se vio la parte 1 (pasos 01–11).
- Un video recibido que no aportaba al objetivo de la guía se ignoró por completo.
- Las prácticas añadidas en revisiones (testing ampliado, accesibilidad ampliada, seguridad web, webhooks, migraciones, despliegue, SEO operativo, definición de terminado, checklist ejecutable) son prácticas estándar de la industria, no provienen de los videos.
- Umbrales y valores (1000 líneas, 1 segundo, 150–200 KB, 5 intentos, 90 días, 70–80%, duraciones de animación, Core Web Vitals, WCAG) son referencias. Verificar en fuentes oficiales antes de tratarlos como requisito.
- Nombres de herramientas, planes, precios y licencias pueden cambiar. Verificarlos en la documentación oficial antes de recomendar.
- Esta guía no sustituye asesoría legal, de seguridad ni de cumplimiento normativo profesional.
- La v7.5 incorpora solo los huecos reales detectados en videos recientes: variables públicas y archivos expuestos (SEC16, SEC17), avisos ante actividad anormal (DP10) y consentimientos separados (LEGCO1). Se descartó material para apps (no es el alcance), repetido (ya cubierto) o que enredaba la guía.
- La edición por bloques (Bloque 0 y Bloques 1–5) no cambia reglas: reparte las secciones para que cada bloque quepa en el contexto de una IA, añade la regla IGR11 y el índice de prefijos del Bloque 0.
- La v7.4 amplía el control de integridad de §20: además de encabezados, marcador final y número de reglas, el script comprueba que no haya referencias a reglas inexistentes, que la versión coincida en todos los lugares y que los id legales coincidan entre §16.2, §16.3 y §19.8. No cambia ninguna regla de las demás secciones.
- La v7.3 solo añade el control de integridad (§20) y el marcador final, porque las copias de la guía se truncaban al pegarse en otros chats y los revisores evaluaban un documento incompleto. No cambia ninguna regla.
- La v7.2 integra cuatro directrices del usuario: (1) proporción de la legalidad en la interfaz (CO6, LEGCO0e, INT7), (2) modo de alcance público/personal (§3.3), (3) libertad creativa y briefing adaptativo (§1.11), y (4) personalización por Markdown y registro de aprendizajes (§1.12, §1.13), más cookies con fuente única (LEG1, LEGCO0g, PLT4b), el Anexo A y la uniformidad del estado de las normas (§19.1).
- Decisiones de integración de la v7.2 (para que no haya contradicciones): la detección de modo va dentro de la pregunta 1 y no añade una quinta pregunta (B-37); ante la duda sobre terceros se asume público y no personal (MODE2); el banner de cookies es discreto y no modal (PLT4); en el ejemplo de personalización la IA decide el tono y no pregunta (MD18); los apartados del Anexo A se numeran AX.0–AX.2 para no chocar con §A.1–A.3; las plantillas legales pasaron de T1–T4 a PLT1–PLT4 para no chocar con las reglas de pruebas T1–T4; el nombre del YAML se mantiene como `delivery-checklist.yml` y la versión va dentro del archivo; no se cita un artículo de la Ley 2300 distinto de los verificados.
- La v7.1 afina la v7: lista de entrega legal granular (§16.2), IDs trazables entre §16.2, §19.8 y el YAML (§16.3) y evidencia obligatoria en el validador.
- La v7 corrige las incoherencias de la v6 (referencias cruzadas, regla F8 faltante, legalidad ausente en el orden de prioridad, la lista de entrega y el YAML) e incorpora §5.8, §15.3 y §19.
- Las secciones §5.8 y §15.3 se redactaron al ensamblar la v7 con prácticas estándar; el texto de una versión previa que incluía una "guía de enlace seguro" y puntos E/P/I no se pudo recuperar completo, así que se reescribieron.
- §19 se contrastó en diciembre de 2026 con fuentes públicas colombianas (ver LEGCO0b y LEGCO0f). La normativa cambia: verificar vigencia antes de publicar.

---

## 19. LEGAL COLOMBIA [SI APLICA: el negocio, el responsable o los usuarios están en Colombia]

### 19.0 Alcance, estado y fuentes
- [LEGCO0] Esta sección es una guía técnica de cumplimiento mínimo para páginas web. NO es asesoría legal. Las plantillas son un punto de partida que un abogado debe revisar (§19.9).
- [LEGCO0b] Contrastada en diciembre de 2026 con fuentes públicas: Ley Estatutaria 1581 de 2012 (texto oficial), Decreto 886 de 2014 (Registro Nacional de Bases de Datos), Ley 1480 de 2011 arts. 47, 50 y 51, Ley 2439 de 2024, Sentencia C-192 de 2026 de la Corte Constitucional, Decreto 587 de 2016 y Ley 2300 de 2023 (texto íntegro, incluidos arts. 3 y 5, revisado el 13 de diciembre de 2026). Otras normas del mapa (19.1) están citadas por conocimiento general y marcadas.
- [LEGCO0c] Antes de publicar: verificar vigencia en el sitio oficial de la SIC (sic.gov.co), el Diario Oficial o el Gestor Normativo de la Función Pública. Los plazos y montos cambian.
- [LEGCO0d] Si el negocio opera también fuera de Colombia, aplicar además la norma local (LEG4).
- [LEGCO0e] **§19 es un piso, no un techo.** Estas reglas definen el mínimo legal para que la página no nazca incompleta. NO son una invitación a saturar la interfaz con avisos legales. La IA aplica §19 con proporción (CO6): el contenido y la llamada a la acción son el centro; la legalidad va en el pie de página, en la casilla del formulario y en el enlace de la política, sin competir visualmente. Un exceso de avisos legales también es un fallo de diseño (EST4, INT5, INT7) y puede reducir la conversión sin mejorar el cumplimiento.
- [LEGCO0f] **Fechas de contraste.** La contrastación inicial de §19 se hizo en diciembre de 2026 (la fecha exacta del primer contraste no quedó registrada) y el 13 de diciembre de 2026 se volvió a verificar el texto íntegro de la Ley 2300. Quien publique textos legales debe confirmar la vigencia el día de la publicación y anotar la fecha en el registro de versiones legales (LEGCO45).
- [LEGCO0g] **Fuente única de cookies.** Todo lo relativo a cookies no esenciales vive en LEGCO16 y en la plantilla PLT4. Ninguna otra sección de la guía define comportamiento de cookies por su cuenta; las demás solo la referencian (LEG1, TP4, INT5). Si se detecta una contradicción entre esta sección y otra, gana esta sección y se corrige la otra en la siguiente revisión (CO1).

### 19.1 Mapa de normas (qué cubre cada una)

Estado: **verificada** = contrastada con una fuente pública (ver LEGCO0b y LEGCO0f); **por verificar** = conocimiento general, confirmar antes de citarla como requisito; **no aplica** = no corresponde al caso concreto del proyecto (se usa al completar la lista para cada proyecto).

| Tema | Norma | Idea clave para una web | Estado |
|---|---|---|---|
| Datos personales | Ley 1581 de 2012 | Autorización previa, expresa e informada; finalidad informada; derechos del titular; deberes de seguridad; autoridad: SIC | verificada |
| Registro de bases de datos | Decreto 886 de 2014 (compilado en el Decreto Único 1074 de 2015) | El responsable debe inscribir cada base de datos en el RNBD cuando esté obligado; algunas empresas no lo están según su tamaño | verificada |
| Reglamentación de la autorización, política y aviso | Decreto 1377 de 2013 (compilado en el Decreto Único 1074 de 2015) | Contenido mínimo de política de tratamiento y aviso de privacidad | por verificar |
| Datos financieros y crediticios | Ley 1266 de 2008 | Régimen especial; la 1581 no aplica a esas bases | verificada |
| Consumidor y comercio electrónico | Ley 1480 de 2011 (arts. 47, 50, 51) | Información clara, retracto, reversión del pago | verificada |
| Protección al consumidor en comercio electrónico | Ley 2439 de 2024 | Modifica arts. 47 y 50; devolución del dinero por retracto en máximo 15 días calendario; define "portal de contacto" | verificada |
| Retracto, devolución uniforme | Sentencia C-192 de 2026 | El plazo de 15 días calendario para devolver el dinero aplica a todas las modalidades del art. 47 | verificada |
| Reversión del pago | Decreto 587 de 2016 | Pagos con tarjeta o instrumento electrónico en comercio electrónico; queja en 5 días hábiles | verificada |
| Comunicaciones comerciales y cobranza | Ley 2300 de 2023 (arts. 2, 3, 5 y 9) | Canales autorizados, horarios, mensajes publicitarios y baja; Registro de Números Excluidos (RNE); sanción por la SIC y la Superintendencia Financiera | verificada |
| Mensajes de datos y comercio electrónico | Ley 527 de 1999 | Validez de mensajes de datos y firmas electrónicas | por verificar |
| Delitos informáticos | Ley 1273 de 2009 | Contexto de responsabilidad penal por accesos y daños informáticos | por verificar |
| Facturación electrónica | Normativa de la DIAN | Obligación según el tipo de contribuyente | por verificar |

### 19.2 Datos personales (Ley 1581 de 2012)
Reglas de implementación en la web:
- [LEGCO1] **Autorización previa, expresa e informada** antes de recoger o usar datos personales. NUNCA casilla premarcada ni consentimiento "por seguir navegando" para datos personales. La autorización se pide con la finalidad a la vista. Nunca una única casilla "acepto todo" que junte términos, política de datos y marketing: cada consentimiento va en su propia casilla (LEGCO2, LEGCO29, PLT1).
- [LEGCO2] **Finalidad informada y limitada:** decir para qué se usan los datos y usarlos solo para eso. Si se quiere usar los datos para marketing, pedir una autorización separada y opcional.
- [LEGCO3] **Poder demostrar la autorización:** guardar, por cada consentimiento, la fecha y hora, el texto o versión de la autorización aceptada, el medio (formulario, URL) y el identificador del titular (por ejemplo, correo). Sin datos de más (LEG2).
- [LEGCO4] **Política de tratamiento publicada:** enlace visible en el pie de página de todas las páginas y junto a cada formulario. La SIC ha sancionado a organizaciones que no la tenían publicada o con enlaces rotos: comprobar que el enlace funciona.
- [LEGCO5] **Aviso de privacidad** al momento de recoger los datos (plantilla PLT1): identidad y contacto del responsable, tratamiento y finalidad, derechos del titular, dónde ver la política completa y, si se piden datos sensibles, que responderlos es facultativo.
- [LEGCO6] **Responsable identificado:** razón social, NIT, domicilio, correo y teléfono (§19.6). Canal de atención de consultas y reclamos disponible y vigilado.
- [LEGCO7] **Derechos del titular (resumen):** conocer, actualizar y rectificar sus datos; pedir prueba de la autorización; ser informado del uso; presentar quejas ante la SIC; revocar la autorización y pedir la supresión; y acceder gratis a sus datos. La web debe ofrecer un medio sencillo para ejercerlos.
- [LEGCO8] **Plazos de respuesta (referencia de la Ley 1581, verificar):** consultas, 10 días hábiles prorrogables por 5; reclamos, 15 días hábiles prorrogables por 8. Dejar el procedimiento documentado en la política.
- [LEGCO8b] La plantilla PLT2 escribe los plazos de LEGCO8 en el texto (en vez de dejar un marcador vacío) para que el documento no quede con un `[[...]]` sin sentido. Antes de publicar, confirmar su vigencia (LEGCO0c, LEGCO0f).
- [LEGCO9] **Datos sensibles** (salud, origen racial o étnico, orientación política, religiosa o sexual, datos biométricos y similares): evitar pedirlos. Si son indispensables, pedir autorización explícita, informar que es facultativa y aplicar medidas reforzadas. La SIC ha sancionado el uso de biometría sin autorización reforzada y ha dicho que el consentimiento no puede condicionarse a incentivos que afecten la voluntad.
- [LEGCO10] **Niñas, niños y adolescentes:** evitar recoger sus datos. Si es necesario, solo con autorización de su representante legal y respetando el interés superior del menor. Si el sitio puede atraer a menores, no usar publicidad dirigida ni mecanismos de seguimiento sin base legal.
- [LEGCO11] **Terceros y encargados:** si los datos se entregan a terceros (proveedor de correo, pasarela de pagos, analítica, alojamiento), informar al titular y tener un contrato o términos que obliguen al tercero a proteger los datos. Listar los encargados y las finalidades en la política.
- [LEGCO12] **Transferencia internacional** (por ejemplo, servidores o servicios fuera de Colombia): informarlo en la política y verificar los requisitos de la Ley 1581 para transferencias y transmisiones antes de elegir el proveedor.
- [LEGCO13] **Seguridad (deber del responsable):** aplicar medidas técnicas, humanas y administrativas adecuadas y exigirlas a quienes traten datos por su cuenta: todo §5 de esta guía. Tener un procedimiento para incidentes y reportarlos a la SIC en los términos vigentes (consultar plazo actual con la SIC o un abogado).
- [LEGCO14] **RNBD:** preguntar al usuario si su empresa está obligada a inscribir las bases de datos en el Registro Nacional de Bases de Datos de la SIC (depende del tamaño de la empresa; verificar el umbral vigente). Anotar la respuesta en "Supuestos" y marcar el trámite como pendiente de revisión humana.
- [LEGCO15] **Sanciones:** la SIC puede multar hasta 2.000 salarios mínimos mensuales y ordenar la suspensión del tratamiento. Es un argumento para explicar al usuario por qué esto no es opcional.
- [LEGCO16] **Cookies y seguimiento (fuente única, LEGCO0g)** (criterio prudente derivado de la Ley 1581; verificar las guías vigentes de la SIC): las cookies no esenciales que recogen o permiten identificar datos personales (analítica, publicidad, píxeles) se activan solo después de informar y obtener autorización. Las esenciales (sesión, seguridad, carrito) no la necesitan, pero se informan. Si no hay cookies no esenciales, no hay banner (LEG1). Plantilla PLT4.
- [LEGCO17] **Bajas y revocación:** todo correo comercial lleva un enlace de baja funcional que se procesa de inmediato. La revocación no puede ser más difícil que la autorización (INT6).
- [LEGCO18] **No comprar ni usar listas de contactos** sin autorización de los titulares.
- [LEGCO19] **Doble confirmación (double opt-in)** recomendada para boletines: el suscriptor confirma por correo antes de recibir comunicaciones. Sirve además como prueba de autorización.

### 19.3 Comercio electrónico y consumidor (Ley 1480 de 2011 y Ley 2439 de 2024) [SI APLICA: se vende o se contratan servicios en línea]
- [LEGCO20] **Información clara y completa:** descripción veraz del producto o servicio, con una representación lo más aproximada posible a la realidad (imágenes fieles, características reales). Para servicios, describir las prestaciones incluidas.
- [LEGCO21] **Precio final visible antes del pago:** con impuestos, costos de envío y cualquier cargo adicional, para que no haya sorpresas al final del proceso. Evitar cobros ocultos.
- [LEGCO22] **Identificación del proveedor:** razón social, NIT, domicilio, correo y teléfono de atención, visibles en el sitio (§19.6).
- [LEGCO23] **Condiciones de entrega:** plazos, costos y zonas, antes de pagar.
- [LEGCO24] **Derecho de retracto:** el consumidor puede arrepentirse en las compras a distancia, sin dar explicaciones, dentro de los 5 días hábiles siguientes a la entrega del bien (o a la celebración del contrato en el caso de servicios). Debe informarse en el sitio y poder ejercerse con un canal fácil.
  - Excepciones previstas en el art. 47 (verificar el texto vigente): por ejemplo bienes confeccionados o personalizados según especificaciones del consumidor, bienes perecederos, bienes de uso personal y servicios cuya prestación ya comenzó con el acuerdo del consumidor.
  - NO ampliar las excepciones por cuenta propia en los términos y condiciones: las cláusulas que limiten derechos del consumidor pueden ser ineficaces o abusivas.
- [LEGCO25] **Devolución del dinero por retracto:** máximo 15 días calendario desde que el consumidor ejerció el derecho y cumplió las condiciones (Ley 2439 de 2024; la Sentencia C-192 de 2026 lo extendió a todas las modalidades del art. 47). El proveedor devuelve el dinero sin descuentos ni retenciones, salvo lo que la ley permita.
- [LEGCO26] **Reversión del pago (art. 51 y Decreto 587 de 2016):** en pagos electrónicos (tarjeta de crédito, débito, PSE u otro instrumento electrónico) el consumidor puede pedir revertir el pago si fue fraude u operación no solicitada, si el producto no llegó, si llegó distinto a lo solicitado o defectuoso. Hay que presentar la queja dentro de los 5 días hábiles siguientes a que el consumidor supo de la operación o a la fecha en que debió recibir el producto. El sitio debe tener un canal para atender estos casos y los procesos internos deben poder cooperar con el emisor del medio de pago.
- [LEGCO27] **Garantía legal, quejas y reclamos (PQRS):** canal visible y funcional para peticiones, quejas, reclamos y sugerencias, con respuesta en los plazos legales. Registrar cada solicitud con fecha.
- [LEGCO28] **Portal de contacto** (concepto introducido por la Ley 2439 de 2024): verificar con un abogado qué obligaciones concretas aplican al tipo de negocio y dejar un canal único y claro de contacto con el consumidor.
- [LEGCO29] **Términos y condiciones aceptados de forma expresa** antes de pagar: casilla no premarcada y enlace al texto (plantilla PLT3). Guardar la fecha y la versión aceptada.
- [LEGCO30] **Confirmación de compra:** enviar al consumidor un resumen (productos, precio total, datos del proveedor, condiciones de retracto y garantía).
- [LEGCO31] **Medidas de la SIC:** ante incumplimientos graves del Estatuto del Consumidor la SIC puede imponer multas y, como medida cautelar, el bloqueo temporal del acceso al medio de comercio electrónico. Es otra razón para cumplir.
- [LEGCO32] **Facturación electrónica y obligaciones tributarias:** pueden aplicar según el tipo de contribuyente. No inventar: preguntar al usuario si tiene contador y marcar como "pendiente de revisión humana".
- [LEGCO33] **Datos de pago:** NUNCA almacenar el número completo de tarjeta ni el código de seguridad en servidores propios. Usar una pasarela de pagos certificada que los trate (§5.3, WH1–WH6).

### 19.4 Comunicaciones comerciales (Ley 2300 de 2023) [SI APLICA: se envía publicidad, mensajes o se hace cobranza]
- [LEGCO34] Antes de enviar publicidad por SMS, WhatsApp, correo u otros canales, tener autorización del titular (§19.2) y, cuando aplique, consultar el **Registro de Números Excluidos (RNE)** administrado por la CRC. Si el titular está registrado, abstenerse de contactarlo por los canales restringidos.
- [LEGCO35] **Horarios (verificado en el texto de la Ley 2300 de 2023, arts. 3 y 5):** el contacto de cobranza, y en los mismos términos el envío de mensajes publicitarios por SMS, mensajería por aplicaciones o web, correo electrónico y llamadas comerciales (art. 5 y su parágrafo 3), solo puede hacerse de lunes a viernes de 7:00 a. m. a 7:00 p. m. y los sábados de 8:00 a. m. a 3:00 p. m.; nunca domingos ni festivos. El consumidor puede pedir otros horarios mediante una manifestación expresa en un instrumento distinto al contrato y posterior a este (art. 3, parágrafo).
- [LEGCO35b] **Frecuencia y canales (art. 3, inciso 1, para cobranza):** una vez establecido el contacto directo, no se puede contactar al consumidor por varios canales dentro de una misma semana ni más de una vez el mismo día. Para mensajes publicitarios la ley remite expresamente a los horarios; confirmar con un abogado si aplican otras restricciones de frecuencia al caso.
- [LEGCO35c] **No condicionar ni sorprender (art. 5, parágrafo 2):** al comprar o ingresar a un local no se puede obligar al consumidor a aceptar mensajes comerciales, salvo los estrictamente relacionados con el bien o servicio adquirido. Si una promoción sirve para alimentar bases de datos, el consumidor debe saberlo y aceptarlo de forma explícita, y debe existir un mecanismo ágil, sencillo y eficiente para cancelar la recepción en cualquier momento.
- [LEGCO36] Cuando se hace cobranza, los canales deben ser los que el consumidor autorizó y se informan de antemano.
- [LEGCO37] Programar los envíos automáticos (cola, §6.1) con estas restricciones de horario incorporadas, no como un detalle manual.
- [LEGCO38] La SIC y, en su ámbito, la Superintendencia Financiera vigilan el cumplimiento y pueden sancionar (art. 9).

### 19.5 Contenido, propiedad intelectual y términos de uso
- [LEGCO39] Usar solo imágenes, fuentes, iconos, música y código con licencia que permita el uso comercial (DEP6, D7). Guardar las licencias o enlaces de respaldo.
- [LEGCO40] Los términos de uso deben decir quién es dueño del contenido, qué pueden hacer los usuarios con el contenido que publican y cómo se retiran contenidos ilegales.
- [LEGCO41] Reseñas, comentarios y contenido de usuarios: moderación y mecanismo para reportar contenido; no publicar datos personales de terceros.
- [LEGCO42] No usar marcas, logos o testimonios de terceros sin autorización.

### 19.6 Datos legales que SOLO puede dar el usuario (y marcadores)
- [LEGCO43] La IA NUNCA inventa estos datos. Los pide en la ronda de preguntas solo si el sitio recoge datos personales o vende (B-2, pregunta 2), o los deja como marcadores y los lista en "Supuestos / Para corregir":

| Marcador | Qué es |
|---|---|
| `[[RAZON_SOCIAL]]` | Nombre legal del negocio o de la persona natural |
| `[[NIT]]` | NIT o documento de identificación tributaria |
| `[[DIRECCION]]` y `[[CIUDAD]]` | Domicilio |
| `[[CORREO_HABEAS_DATA]]` | Correo para consultas y reclamos sobre datos personales |
| `[[TELEFONO]]` | Teléfono de atención |
| `[[SITIO_WEB]]` | Dirección del sitio |
| `[[REPRESENTANTE_LEGAL]]` | Persona que responde legalmente |
| `[[FECHA_VIGENCIA]]` | Fecha de entrada en vigor del texto |
| `[[FINALIDADES]]` | Para qué se usan los datos (lista concreta) |
| `[[ENCARGADOS]]` | Terceros que tratan datos (correo, pagos, hosting, analítica) |

- [LEGCO44] Un texto legal con un marcador `[[...]]` visible NO está listo para publicar (LEG5, DOD14, DOD15).
- [LEGCO45] **Registro de versiones legales.** Cada texto legal (PLT1–PLT4) lleva versión y fecha de vigencia (`[[VERSION]]`, `[[FECHA_VIGENCIA]]`). Al cambiarlo se conserva la versión anterior, se anota qué cambió y por qué (en `LEGAL.md` o `CHANGELOG.md`, MD5, MD7) y se guarda con cada consentimiento qué versión aceptó la persona (LEGCO3, LEGCO29).

### 19.7 Plantillas (punto de partida; revisar con un abogado)

#### PLT1. Casilla de autorización y aviso de privacidad (para formularios)
```html
<form>
  <!-- campos del formulario -->
  <p class="legal-note">
    <strong>[[RAZON_SOCIAL]]</strong> (NIT [[NIT]]) es el responsable del tratamiento de tus datos.
    Los usaremos para: [[FINALIDADES]]. Puedes conocer, actualizar, rectificar o suprimir tus datos y
    revocar esta autorización escribiendo a [[CORREO_HABEAS_DATA]]. Consulta nuestra
    <a href="/politica-de-tratamiento-de-datos">política de tratamiento de datos personales</a>.
  </p>
  <label>
    <input type="checkbox" name="autorizacion_datos" required>
    Autorizo de forma previa, expresa e informada el tratamiento de mis datos personales para las finalidades indicadas.
  </label>
  <label>
    <input type="checkbox" name="autorizacion_marketing">
    (Opcional) Autorizo recibir comunicaciones comerciales de [[RAZON_SOCIAL]].
  </label>
  <button type="submit">Enviar mensaje</button>
</form>
```
- Ninguna casilla viene premarcada.
- La segunda casilla (marketing) es opcional y separada de la primera (LEGCO2).
- Si se piden datos sensibles, añadir: "Responder esta pregunta es facultativo".
- En el servidor, guardar el registro de la autorización (LEGCO3) y rechazar el envío si falta la primera casilla.

#### PLT2. Política de tratamiento de datos personales (estructura)
```markdown
# Política de tratamiento de datos personales

Versión: [[VERSION]]  |  Vigente desde: [[FECHA_VIGENCIA]]

## 1. Responsable del tratamiento
[[RAZON_SOCIAL]], NIT [[NIT]], domicilio en [[DIRECCION]], [[CIUDAD]], Colombia.
Correo: [[CORREO_HABEAS_DATA]]. Teléfono: [[TELEFONO]]. Sitio web: [[SITIO_WEB]].

## 2. Marco legal
Esta política se rige por la Ley 1581 de 2012 y sus decretos reglamentarios.

## 3. Datos que recogemos
[[LISTA DE DATOS: nombre, correo, teléfono, datos de facturación, datos de navegación]].
No solicitamos datos sensibles, salvo que se indique expresamente y siempre de forma facultativa.

## 4. Finalidades del tratamiento
[[FINALIDADES]] (una por línea; separar las obligatorias de las opcionales como marketing).

## 5. Encargados y terceros
Compartimos datos con: [[ENCARGADOS]], únicamente para las finalidades anteriores y con obligaciones de confidencialidad y seguridad.
Si algún proveedor está fuera de Colombia: [[PAÍS Y GARANTÍAS]].

## 6. Derechos de los titulares
Conocer, actualizar y rectificar tus datos; solicitar prueba de la autorización; ser informado sobre el uso de tus datos; presentar quejas ante la Superintendencia de Industria y Comercio; revocar la autorización y solicitar la supresión; y acceder gratuitamente a tus datos.

## 7. Cómo ejercer tus derechos
Escribe a [[CORREO_HABEAS_DATA]] indicando tu nombre, documento, descripción de la solicitud y datos de contacto.
Responderemos las consultas en un máximo de diez (10) días hábiles, prorrogables por cinco (5) días hábiles más, y los reclamos en un máximo de quince (15) días hábiles, prorrogables por ocho (8) días hábiles más, informándote siempre el motivo de la prórroga.
Si no estás conforme, puedes acudir a la Superintendencia de Industria y Comercio.

## 8. Menores de edad
No recogemos datos de menores de edad sin autorización de su representante legal [[AJUSTAR SEGÚN EL NEGOCIO]].

## 9. Seguridad
Aplicamos medidas técnicas, humanas y administrativas razonables para proteger los datos. [[DESCRIPCIÓN BREVE]].

## 10. Conservación
Conservamos los datos mientras exista la finalidad o una obligación legal: [[PLAZOS]].

## 11. Cambios
Publicaremos cualquier cambio en esta página con la nueva fecha de vigencia.

## 12. Registro Nacional de Bases de Datos
[[INDICAR SI SE REGISTRARON LAS BASES DE DATOS O QUE NO ESTÁ OBLIGADO]].
```

#### PLT3. Términos y condiciones (tienda o servicios en línea)
```markdown
# Términos y condiciones

Versión: [[VERSION]]  |  Vigente desde: [[FECHA_VIGENCIA]]

## 1. Quiénes somos
[[RAZON_SOCIAL]], NIT [[NIT]], [[DIRECCION]], [[CIUDAD]]. Contacto: [[CORREO_HABEAS_DATA]], [[TELEFONO]].

## 2. Uso del sitio
El uso del sitio implica la aceptación de estos términos. [[REGLAS DE USO, CUENTAS, CONTENIDO DE USUARIOS]].

## 3. Productos y servicios
Describimos los productos y servicios con la mayor precisión posible. Las imágenes son ilustrativas dentro de lo razonable [[AJUSTAR]].

## 4. Precios y pago
Los precios incluyen impuestos y se muestran en pesos colombianos (COP). Los costos de envío se muestran antes del pago.
Los pagos se procesan a través de [[PASARELA DE PAGOS]]. No almacenamos los datos completos de tu tarjeta.

## 5. Entrega
[[PLAZOS, ZONAS Y COSTOS DE ENTREGA]].

## 6. Derecho de retracto
Si compras a distancia puedes ejercer el derecho de retracto dentro de los cinco (5) días hábiles siguientes a la entrega del producto
(o a la celebración del contrato, en el caso de servicios), sin necesidad de explicar tus motivos, escribiendo a [[CORREO_HABEAS_DATA]].
Devolveremos el dinero dentro de los plazos legales vigentes, que no superarán quince (15) días calendario desde que ejerzas el derecho
y cumplas las condiciones de devolución.
El derecho de retracto no aplica a las excepciones previstas en la ley [[LISTAR ÚNICAMENTE LAS EXCEPCIONES LEGALES QUE APLIQUEN]].

## 7. Reversión del pago
Si pagaste con tarjeta u otro instrumento de pago electrónico y fuiste víctima de fraude, no solicitaste la operación, no recibiste el producto,
o este llegó distinto o defectuoso, puedes solicitar la reversión del pago presentando tu queja ante nosotros y ante tu entidad emisora
dentro de los cinco (5) días hábiles siguientes a que conociste la operación o a la fecha en que debías recibir el producto.

## 8. Garantía
[[GARANTÍA LEGAL Y COMERCIAL APLICABLE]].

## 9. Peticiones, quejas, reclamos y sugerencias
Escríbenos a [[CORREO_HABEAS_DATA]] o llama al [[TELEFONO]]. Registraremos tu solicitud y la responderemos en los plazos legales.

## 10. Propiedad intelectual
Los contenidos del sitio son de [[RAZON_SOCIAL]] o de sus licenciantes. No puedes usarlos sin autorización.

## 11. Datos personales
El tratamiento de datos se rige por nuestra Política de tratamiento de datos personales: [[ENLACE]].

## 12. Ley aplicable y autoridad
Estos términos se rigen por las leyes de Colombia. Puedes acudir a la Superintendencia de Industria y Comercio.

## 13. Cambios
Podemos actualizar estos términos; la versión vigente es la publicada en esta página.
```
- Antes de pagar, mostrar una casilla NO premarcada: "He leído y acepto los términos y condiciones", con enlace. Guardar la versión aceptada (LEGCO29).
- No ampliar las excepciones del retracto ni recortar derechos del consumidor (LEGCO24).

#### PLT4. Política de cookies y banner
Esta es la ÚNICA plantilla de cookies de la guía (LEGCO0g). Se usa solo si el sitio tiene cookies no esenciales (LEG1).
```markdown
# Política de cookies
Versión: [[VERSION]]  |  Vigente desde: [[FECHA_VIGENCIA]]

Usamos cookies para que el sitio funcione y, con tu autorización, para medir el uso y mejorar el servicio.

| Tipo | Para qué | ¿Necesita tu autorización? | Ejemplos |
|---|---|---|---|
| Esenciales | Sesión, seguridad, carrito | No | [[LISTA]] |
| Analítica | Medir visitas y uso | Sí | [[HERRAMIENTA]] |
| Publicidad | Mostrar y medir anuncios | Sí | [[HERRAMIENTA]] |

Puedes cambiar tu elección en cualquier momento en "Preferencias de cookies" (pie de página).
Responsable: [[RAZON_SOCIAL]], [[CORREO_HABEAS_DATA]]. Más información: [[ENLACE A LA POLÍTICA DE DATOS]].
```
Banner discreto y NO modal (barra inferior compacta que no tapa el contenido ni la llamada a la acción):
```html
<section id="cookie-banner" role="region" aria-labelledby="cookie-title" class="cookie-bar">
  <p id="cookie-title" class="cookie-text">
    Usamos cookies esenciales para que el sitio funcione. Con tu autorización, también de analítica y publicidad.
    <a href="/politica-de-cookies">Más información</a>
  </p>
  <div class="cookie-actions">
    <button type="button" id="cookies-accept">Aceptar</button>
    <button type="button" id="cookies-reject">Rechazar</button>
    <button type="button" id="cookies-config">Configurar</button>
  </div>
</section>
```
- Aceptar y Rechazar tienen la misma prominencia visual (INT6).
- El banner no bloquea la página: no es una ventana modal, no impide leer ni usar el contenido y no queda como el elemento principal (CO6, INT5). Es navegable con teclado, con foco visible y texto legible (§9).
- Los scripts de analítica y publicidad NO se cargan hasta que el usuario acepta (TP4).
- La elección se guarda y se puede cambiar desde el pie de página.
- Si la herramienta de configuración abre un panel con más opciones, ese panel sí puede ser un diálogo accesible, pero solo después de que la persona lo pida.
- [PLT4b] **PLT4 es la única plantilla de cookies.** No crear variantes de banner, de política ni de texto de consentimiento en otras secciones. Si un proyecto necesita un banner distinto, se modifica PLT4 y se anota el cambio en el registro de versiones legales (LEGCO45); nunca se duplica en otro lugar (CO1, AP17).

### 19.8 Lista de verificación legal (resumen operativo, con id de trazabilidad)
Cada ítem tiene un `id` idéntico al de `delivery-checklist.yml` (§16.3) y a §16.2. Reportar `done` (con evidencia), `na` (con motivo) o `pending` (con motivo). La evidencia esperada es concreta: ruta del archivo, URL publicada, captura o resultado de un comando.

| id | Qué se comprueba | Evidencia esperada |
|---|---|---|
| `legal_co_policy` | Política de tratamiento (PLT2) publicada y enlazada en el pie de página de todas las páginas | URL de la política y comprobación de que el enlace del pie funciona |
| `legal_co_notice` | Aviso de privacidad (PLT1) con casilla NO premarcada y finalidad a la vista, junto a cada formulario | Archivo del formulario y captura de la casilla sin marcar |
| `legal_co_consent_log` | Registro de autorizaciones: fecha, versión del texto, medio, titular | Tabla o archivo del servidor y una prueba que muestre un registro creado y que rechace el envío sin la casilla |
| `legal_co_cookies` | Banner (PLT4); scripts no esenciales bloqueados hasta aceptar; elección guardada y modificable | Captura del banner y de la pestaña de red sin peticiones de analítica antes de aceptar |
| `legal_co_cookies_unique` | Una sola fuente de cookies: LEGCO16 y PLT4, sin banners, políticas ni textos de consentimiento duplicados; sin banner si no hay cookies no esenciales | Captura del único banner (o constancia de que no hay cookies no esenciales) y búsqueda en el código sin segundos textos de consentimiento |
| `legal_co_terms` | Términos (PLT3) publicados y aceptados con casilla NO premarcada antes de pagar; se guarda la versión aceptada | URL de los términos y registro de aceptación |
| `legal_co_retract` | Retracto informado en el sitio y con canal para ejercerlo (5 días hábiles; devolución en máximo 15 días calendario) | Texto publicado y canal operativo |
| `legal_co_payment_reversal` | Reversión del pago informada y proceso interno para atenderla (5 días hábiles) | Texto publicado y procedimiento documentado |
| `legal_co_pqrs` | Canal de peticiones, quejas, reclamos y sugerencias con registro y plazos | Canal operativo y registro de una solicitud de prueba |
| `legal_co_commercial_comm` | Autorización, baja funcional, RNE y horarios para publicidad y cobranza | Configuración de envíos y prueba del enlace de baja (o `na` si no hay envíos) |
| `legal_co_licenses` | Licencias de imágenes, fuentes y código guardadas | Archivo o carpeta de licencias con enlaces |
| `legal_co_owner_data` | Razón social, NIT, dirección, correo de habeas data y teléfono visibles en el sitio | Captura del pie de página o de la página de contacto |
| `legal_co_placeholders` | Sin marcadores `[[...]]` en lo publicado; datos reales aportados por el usuario | Resultado vacío del comando de DOD15 |
| `legal_co_sensitive_minors` | Datos sensibles y de menores evitados o con autorización reforzada | Lista de campos del formulario revisada, o `na` justificado |
| `legal_co_third_parties` | Terceros y encargados listados en la política; transferencia internacional informada si aplica | Sección correspondiente de la política |
| `legal_co_rnbd` | Pregunta hecha al usuario sobre la obligación de inscribir bases de datos en el RNBD y resultado anotado | Línea en "Supuestos" y estado `pending` (REVISIÓN HUMANA) si no hay respuesta |
| `legal_co_lawyer_review` | Revisión de los textos legales por un abogado | Confirmación del usuario; si no hay, `pending` (REVISIÓN HUMANA) |
| `legal_co_billing` | Facturación electrónica y obligaciones tributarias consultadas con un contador | Confirmación del usuario; si no hay, `pending` (REVISIÓN HUMANA) |

- [LEGCO13b] `legal_co_rnbd`, `legal_co_lawyer_review` y `legal_co_billing` son `blocking: false` porque son revisiones humanas (de la SIC, un abogado o un contador) que una IA no puede completar, NO porque sean opcionales. Se reportan siempre como `pending` con el motivo "REVISIÓN HUMANA" hasta que alguien las confirme.

### 19.9 Límites de esta sección
Las plantillas y reglas de §19 son un punto de partida técnico para que una página web nazca con los elementos legales mínimos más frecuentes en Colombia: autorización informada, política de datos, información al consumidor, retracto, reversión del pago, cookies y comunicaciones comerciales. No reemplazan la revisión de un abogado, no cubren sectores regulados (salud, finanzas, educación, juegos de azar, entre otros) ni situaciones particulares, y se redactaron con base en normas y fuentes públicas consultadas en diciembre de 2026 (LEGCO0f). Los plazos, montos y obligaciones cambian, y algunos puntos aquí están marcados para verificación expresa. Una IA que use esta guía nunca debe afirmar que un sitio "cumple la ley": solo puede decir qué puntos de la lista cumple y qué queda pendiente de revisión humana.

### 19.10 Cierre de la guía
Esta es la versión final de la guía: reúne en un solo sistema coherente el briefing con mínima fricción, la arquitectura, la seguridad, los datos, el diseño, la accesibilidad, el SEO, las pruebas, el despliegue, la definición de terminado y el cumplimiento legal, con un orden de prioridad que evita contradicciones y con ejemplos de cómo resolver los choques entre reglas. Cuando una regla no encaje con un proyecto, se anota como no aplicable con su motivo y se sigue razonando para mejorar la página; cuando cambie una norma o una herramienta, se actualizan los puntos afectados y se verifican en su fuente oficial, sin reescribir el resto. Una página profesional y seria es la que entrega lo prometido, protege a las personas que la usan, dice con honestidad lo que no pudo comprobar y deja al usuario con un registro claro de lo que se hizo y de lo que falta.

---

## 20. CONTROL DE INTEGRIDAD DEL DOCUMENTO

Esta guía es larga (más de 150.000 caracteres). Al pegarla en un chat o copiarla entre aplicaciones se puede cortar sin aviso, y quien la revise acabaría "encontrando" secciones que no faltan, solo que no llegaron. Este control permite demostrar si una copia está completa y coherente.

- [IGR1] **Antes de evaluar o aplicar la guía, comprobar que está completa:** termina con la línea `=== FIN DE LA GUÍA v7.5 ===`, contiene los 22 encabezados principales del script, tiene al menos 514 reglas con identificador y pasa las comprobaciones IGR5–IGR7. Si falla algo, el documento está TRUNCADO o incoherente: no se evalúa, no se "corrigen" secciones que solo faltan por el corte y se pide el archivo completo (P2).
- [IGR2] **Para pasar la guía a otro chat o IA, adjuntar el archivo `.md` en lugar de pegar el texto.** Si hay que pegarla, hacerlo en partes numeradas y comprobar al final con el script.
- [IGR3] **Al publicar una versión nueva** se actualizan juntos: la cabecera, el marcador final, la versión del YAML de §16.3, la versión citada en el prompt del Anexo A, la línea de cambios de §18 y el número mínimo de reglas del script.
- [IGR4] El script detecta cortes, referencias rotas y desajustes de versión o de ids. No demuestra que el contenido sea correcto ni que nadie lo haya editado: para eso están los controles de §16.
- [IGR5] **Referencias que existen.** Toda regla citada (por ejemplo LEGCO0e, LEGCO45 o PLT4b) debe estar definida en algún lugar de la guía. Una referencia sin definición indica un archivo cortado o un error de ensamblaje: se avisa (P2) y no se aplica esa regla como si existiera.
- [IGR6] **Una sola versión.** La cabecera, el YAML de §16.3, el prompt del Anexo A y el marcador final declaran la misma versión. Si no coinciden, se avisa (P2).
- [IGR7] **Id legales coherentes.** Los `id` `legal_co_*` coinciden uno a uno entre §16.2, §16.3 y §19.8 (CK3). Un renombrado (por ejemplo T1–T4 a PLT1–PLT4) se hace en todas las secciones afectadas o no se hace (CO1).
- [IGR8] **Informe de apertura.** Al comenzar a trabajar con la guía, la IA declara en una línea: "Guía verificada: completa" o "Guía incompleta: faltan [secciones]; referencias rotas [ids]". Si no puede ejecutar el script, hace la comprobación leyendo: la última línea, los encabezados y una muestra de referencias.
- [IGR9] **No inventar lo que falta.** Si falta una sección (por ejemplo §19), la IA NO inventa textos legales ni reglas: avisa y pide el archivo completo (P2, AP7, AP13).
- [IGR10] **Reglas cortadas a mitad.** Si una regla termina de forma abrupta (frase sin cerrar, paréntesis abierto), no se aplica como si estuviera completa; se avisa (P2, P3).
- [IGR11] **Modo por bloques.** Si la guía se entrega partida (Bloque 0 de instrucciones y Bloques 1 a 5), cada bloque termina con `=== FIN DEL BLOQUE n/5 · v7.5 ===` y el Bloque 5 cierra además con el marcador final de la guía. Para comprobar un conjunto de bloques: unirlos en orden (1 a 5) y ejecutar el script de arriba sobre el resultado, o usar `check_blocks.py` sobre la carpeta. Si solo se tiene una parte, las referencias a reglas de otros bloques se resuelven con el índice del Bloque 0; un bloque ausente se declara (IGR8) y su contenido no se inventa (IGR9).

```python
# check_integrity.py  ->  python check_integrity.py guia.md
import re
import sys

REQUIRED_HEADINGS = [
    "## A. CÓMO LEER",
    "## 1. BRIEFING",
    "## 2. PROTOCOLO",
    "## 3. DECISIÓN",
    "## 4. ARQUITECTURA",
    "## 5. SEGURIDAD",
    "## 6. DATOS",
    "## 7. DISEÑO",
    "## 8. INTERFAZ",
    "## 9. ACCESIBILIDAD",
    "## 10. SEO",
    "## 11. PRUEBAS",
    "## 12. VISTA PREVIA",
    "## 13. DESPLIEGUE",
    "## 14. CALIDAD",
    "## 15. EXTRAS",
    "## 16. DEFINICIÓN",
    "## 17. ANTI-PATRONES",
    "## 18. FUENTES",
    "## 19. LEGAL COLOMBIA",
    "## 20. CONTROL DE INTEGRIDAD",
    "## ANEXO A."
]
MIN_RULES = 514
PREFIXES = ("LEGCO|LEG|SEC|AUD|WH|SQL|DEP|PERF|TP|CA|AC|SEO|DT|SRV|DP|OP|LNK|EST|ING|INT|"
            "MIG|MD|SL|MODE|AP|DOD|CK|ANX|PLT|CO|ST|AR|AN|RS|IGR|B-")

with open(sys.argv[1], encoding="utf-8") as f:
    text = f.read()
problems = []

# 1. Encabezados y marcador final (detecta documentos cortados)
for heading in REQUIRED_HEADINGS:
    if ("\n" + heading) not in ("\n" + text):
        problems.append("falta el encabezado: " + heading)
end = re.search(r"=== FIN DE LA GUÍA v([\d.]+) ===\s*$", text)
if not end:
    problems.append("no termina con el marcador final (documento truncado)")

# 2. Reglas definidas y referencias rotas
defined = set(re.findall(r"^\s*- \[([A-Za-z]+-?\d+[a-z]?)\]", text, re.M))
defined |= set(re.findall(r"^#### (PLT\d)\.", text, re.M))
if len(defined) < MIN_RULES:
    problems.append("solo %d reglas con identificador (se esperaban al menos %d)" % (len(defined), MIN_RULES))
used = set(re.findall(r"\b((?:" + PREFIXES + r")\d+[a-z]?)\b", text))
broken = sorted(i for i in used if i not in defined)
if broken:
    problems.append("referencias a reglas que no existen: " + ", ".join(broken))

# 3. La versión debe ser la misma en todos los lugares
patterns = {
    "cabecera": r"PROFESIONAL \(v([\d.]+)",
    "YAML de §16.3": r"^version: ([\d.]+)",
    "prompt del Anexo A": r"Profesional v([\d.]+), que será",
}
versions = {}
for name, pattern in patterns.items():
    m = re.search(pattern, text, re.M)
    if m:
        versions[name] = m.group(1)
    else:
        problems.append("no se encontró la versión en: " + name)
if end:
    versions["marcador final"] = end.group(1)
if len(set(versions.values())) > 1:
    problems.append("versiones distintas: " + str(versions))

# 4. Los id legales deben coincidir entre §16.2, §16.3 y §19.8
def block(start, stop):
    a, b = text.find(start), text.find(stop)
    return text[a:b] if a != -1 and b != -1 else ""

yaml_ids = set(re.findall(r"id: (legal_co_[a-z_]+)", text))
table_ids = set(re.findall(r"^\| `(legal_co_[a-z_]+)`", block("### 19.8", "### 19.9"), re.M))
list_ids = set(re.findall(r"`(legal_co_[a-z_]+)`", block("### 16.2", "### 16.3")))
if not (yaml_ids and yaml_ids == table_ids == list_ids):
    problems.append("los id legal_co_* no coinciden entre §16.2, §16.3 y §19.8")

# 5. Renombrados completos (plantillas legales PLT1-PLT4)
if re.search(r"#### T[1-4]\.|[Pp]lantilla T[1-4]\b", text):
    problems.append("quedan plantillas con el nombre antiguo T1-T4 (deben ser PLT1-PLT4)")

if problems:
    print("Documento INCOMPLETO o INCOHERENTE:")
    for p in problems:
        print(" -", p)
    sys.exit(1)
print("Documento completo y coherente: %d reglas, %d encabezados, versión %s." %
      (len(defined), len(REQUIRED_HEADINGS), end.group(1)))
```

---

## ANEXO A. PLANTILLA PARA PÁGINAS INTERACTIVAS DE ORIENTACIÓN PASO A PASO

Nota de numeración: las subsecciones de este anexo se llaman AX.0, AX.1 y AX.2 para no confundirse con §A.1–§A.3 del comienzo de la guía.

### AX.0 Alcance y reglas de uso
- [ANX1] Esta plantilla se usa solo cuando el proyecto sea una página de orientación interactiva (el visitante responde preguntas y recibe una recomendación). No se aplica a landing pages, e-commerce, blogs ni apps con cuentas.
- [ANX2] Los 5 apartados de la plantilla son la estructura del CONTENIDO de la página entregada al visitante, no de esta guía. La guía sigue teniendo §A + §1–§19.
- [ANX3] Las 8 preguntas de la plantilla son las que la PÁGINA hace al VISITANTE FINAL. El briefing al usuario que solicita la página sigue §1.1–§1.2 y §1.11 (máximo 4 preguntas bloqueantes en total, B-2).
- [ANX4] El disparador de §19 es la pregunta 2 de §1.2: si la página recoge datos personales o vende, §19 aplica. Si es solo informativa y sin formulario, §19 se marca `na` con motivo (CO3).
- [ANX5] Esta plantilla cubre el diseño de contenido y flujo. Para implementación, seguridad, pruebas y despliegue, aplicar §4–§16.
- [ANX6] Proporción legal (CO6, LEGCO0e): la página aplica §19 con el mínimo visible. Los avisos van en el pie de página, en la casilla del formulario y en el enlace de la política, sin competir con el contenido ni con la llamada a la acción.
- [ANX7] Las preguntas del visitante nacen del tema y de las respuestas previas (B-26, B-29); no son una lista fija.
- [ANX8] La dirección visual de la página la decide la IA con libertad creativa (B-24–B-34), aplicando D8–D9 y evitando el aspecto genérico de IA (B-34). El modo de alcance (§3.3) se declara igualmente.
- [ANX9] **Notas para el responsable.** El texto copiable de la página contiene SOLO los cinco apartados. Los supuestos, pendientes, datos que faltan y revisiones humanas (§1.4, MD19, LEGCO43) se entregan en un bloque separado, claramente marcado "Notas para el responsable (no publicar)", después del contenido. Ese bloque no cuenta como sexto apartado de la página.

### AX.1 El PROMPT PRO (texto completo)

Actúa como diseñador de guías educativas, especialista en experiencia de usuario (UX) y creador de páginas web. Trabaja siguiendo los criterios aplicables de la Guía Definitiva de Desarrollo Web Profesional v7.5, que será tu referencia principal.

Crea una guía interactiva para una página web sobre: **[ESCRIBE AQUÍ TU TEMA]**.

La página debe orientar a la persona paso a paso, permitirle responder preguntas sencillas y ofrecerle una respuesta o recomendación coherente con sus elecciones.

#### ESTRUCTURA OBLIGATORIA

Desarrolla únicamente estos cinco apartados, en este orden y sin agregar otros:

**1. Objetivo de la página**
Explica qué busca conseguir la página, qué necesidad resuelve y qué resultado concreto debe obtener la persona al finalizar.

**2. A quién va dirigida**
Define el público al que está destinada. Utiliza un perfil claro y coherente con el tema, sin inventar características que no sean necesarias.

**3. Preguntas de la página**
Formula un máximo de 8 preguntas, cortas, claras y concretas. Las preguntas deben:
- Seguir un orden lógico, desde lo general hasta lo específico.
- Solicitar únicamente información que influya en el resultado.
- Utilizar lenguaje sencillo, sin tecnicismos innecesarios.
- Ofrecer opciones de respuesta cuando sea conveniente.
- Evitar repetir información que la persona ya haya proporcionado.
- Permitir respuestas como «No lo sé» o «No aplica» cuando tenga sentido.
- Evitar solicitar datos personales que no sean necesarios.

**4. Qué debe responder la página según cada respuesta**
Establece con precisión qué debe mostrar o responder la página dependiendo de las elecciones de la persona.
- Relaciona cada pregunta con sus posibles respuestas.
- Define las rutas de respuesta cuando varias elecciones deban combinarse.
- Evita respuestas genéricas que no tengan relación con lo seleccionado.
- Asegúrate de que todas las opciones tengan una respuesta o una orientación correspondiente.
- Cuando falte información indispensable, indica qué dato hace falta, sin inventarlo.
- Mantén la coherencia entre las preguntas, las respuestas y el resultado final.

**5. Resultado final o recomendación para la persona**
Define cómo debe presentar la página el resultado de acuerdo con las respuestas recibidas. La recomendación debe ser clara, útil, personalizada y explicar el siguiente paso que debería seguir la persona. Cuando corresponda, señala limitaciones, información pendiente o la necesidad de revisión humana, sin presentar como comprobado algo que no se haya verificado.
Al final de este mismo apartado, entrega el texto completo y definitivo listo para copiar en la página web, incluyendo las preguntas, sus opciones, los mensajes de orientación y los resultados correspondientes. No agregues un sexto apartado en el contenido de la página.

#### REGLAS OBLIGATORIAS DE CALIDAD

1. Coherencia con la guía v7.5: aplica sus criterios pertinentes y respeta sus prioridades: seguridad y privacidad, corrección funcional, accesibilidad, rendimiento y diseño. La legalidad aplicable es transversal y prevalece cuando exista un conflicto con otras decisiones, pero se aplica con proporción (CO6, ANX6).
2. Sin sobreingeniería: no agregues funciones, formularios, cuentas, pagos, bases de datos, servicios externos ni herramientas que el tema y el objetivo de la página no necesiten. Las reglas condicionadas de la guía solo se aplican cuando corresponda.
3. Seguridad y privacidad: solicita únicamente los datos necesarios. Cuando la página recoja información personal, contempla las medidas de privacidad y protección correspondientes.
4. Legalidad: cuando el proyecto esté relacionado con Colombia, aplica la sección 19 de la guía únicamente en los casos pertinentes. Verifica la normativa vigente en fuentes oficiales cuando sea posible. No inventes datos legales ni afirmes que existe cumplimiento jurídico total. Los aspectos que requieran revisión profesional deben identificarse como pendientes.
5. Accesibilidad y experiencia de usuario: utiliza lenguaje comprensible, estructura ordenada, navegación clara y criterios de accesibilidad. La página debe poder utilizarse correctamente desde dispositivos móviles y con tecnologías de asistencia.
6. Honestidad: no inventes hechos, cifras, requisitos, resultados ni funcionalidades. Distingue la información confirmada de los supuestos y señala lo que no se pudo verificar.
7. Precisión estructural: cada pregunta debe contribuir a una respuesta o decisión. No incluyas preguntas decorativas, repetidas o que no cambien el resultado.
8. Respeto por el alcance: no cambies el tema, no desvíes el objetivo y no agregues contenido que no aporte directamente a la finalidad de la página.
9. Presentación: utiliza un lenguaje elegante, profesional, conciso y natural. Evita explicaciones técnicas dirigidas al desarrollador cuando el contenido está destinado al visitante.
10. Entrega: no incluyas una introducción extensa, ejemplos adicionales ni comentarios sobre tu proceso, ni secciones diferentes de las cinco solicitadas dentro del contenido de la página. Entrega el contenido terminado y listo para utilizar. Después del contenido, y solo si hay algo que reportar, añade un bloque aparte titulado "Notas para el responsable (no publicar)" con supuestos, datos que faltan y revisiones humanas pendientes (ANX9).

### AX.2 Notas de integración con la guía
- [ANX10] El Anexo A no sustituye §1 (briefing) ni §16 (definición de terminado). Los complementa para el caso de uso específico de páginas interactivas de orientación.
- [ANX11] Si el proyecto no es una página de orientación interactiva, este Anexo se marca `na` con motivo (CO3, AP9) y se aplica solo la guía principal.
- [ANX12] Las notas ANX1–ANX9 (AX.0) y ANX10–ANX11 (AX.2) forman parte del Anexo A y se citan cuando se use la plantilla.

=== FIN DEL BLOQUE 5/5 · v7.5 ===
=== FIN DE LA GUÍA v7.5 ===
