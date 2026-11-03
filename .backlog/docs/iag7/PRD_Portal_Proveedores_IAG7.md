---
id: doc-8
title: PRD — Portal de Proveedores y Lectura de Facturas (IAG7)
type: specification
created_date: '2026-09-19 09:12'
---
# PRD — Portal de Proveedores y Lectura de Facturas

**Cliente:** IAG7  
**Plataforma base:** Aurora Catalyst (Node + PostgreSQL · Angular 22)  
**Versión:** 2.0 · 8 de septiembre de 2026  
*Documento de requerimientos, desglose de tareas y estimación*

---

## 1. Introducción y contexto

Este documento define los requerimientos de producto (PRD) para el desarrollo de un portal de proveedores con lectura y procesamiento automático de facturas para IAG7. Es la versión 2.0: incorpora el contraste sistemático con la transcripción de la reunión de requisitos y con la propuesta comercial, y las decisiones de alcance tomadas a partir de ese contraste.

El sistema recibe facturas desde el buzón de correo de cada sociedad y por carga manual, las clasifica y extrae su contenido con inteligencia artificial —cabecera, líneas e impuestos—, identifica proveedor y sociedad, controla duplicados, aplica un motor de reglas configurable y una máquina de estados también configurable, permite la revisión y corrección humana, envía cada factura a la app de BTP del cliente, que la valida y la vuelca en SAP; el portal registra el acuse de BTP, no el resultado en SAP y la archiva en un repositorio externo. Todo el desarrollo se realiza sobre Aurora Catalyst.

### 1.1. Alcance del documento

El PRD cubre la totalidad del alcance funcional del proyecto principal, organizado en dos fases (Fase 1 y Fase 2), e incluye la estimación de esfuerzo por perfil. El flujo de aprobación de facturas previo al envío a SAP queda fuera del alcance y se documenta en un PRD independiente; este documento sí define la cimentación necesaria para incorporarlo después con el mínimo esfuerzo (ver sección 3 y 6).

### 1.2. Supuestos y decisiones cerradas

- **Plataforma base:** Aurora Catalyst (Node.js + PostgreSQL, Angular 22) aporta generación de CRUD, IAM, Queue Manager, Storage, Mailer y utilidades de integración. La estimación clasifica cada pieza en generado / plataforma / custom. La autenticación la cubre la plataforma.
- **Extracción IA:** Azure Document Intelligence (paso 1) + un modelo de Anthropic (paso 2, opcional). La extracción estándar (cabecera, líneas, impuestos) es producto, en dos pasos: OCR y, si el perfil del proveedor lo pide o si un campo leído tiene confianza baja, un modelo de IA (F5). El localizador y el código de agencia son datos de perfil, sin código específico del cliente.
- **Ingesta:** tres canales: buzón de correo por sociedad (el portal se conecta al buzón y procesa los adjuntos de los correos nuevos), carga manual en back office y carga por el propio proveedor (canal portal). Se aceptan PDF, JPG y PNG; lo que no es factura se aparta como descartado: el documento queda en estado Descartado en Documentos de proveedor y no se mueve a ninguna carpeta del buzón. El SFTP se usa únicamente para el archivado.
- **Envío a SAP:** por API de SAP BTP mediante un conector propio. Resuelto por el spike: POST JSON a una app propia del cliente en BTP, OAuth2 client credentials; el acuse es el id de la factura en BTP.
- **Sincronización de proveedores:** desde SAP por OData con extracción periódica por delta (fechas de creación y modificación; intervalo configurable por fuente, 15 min por defecto), incluyendo la asignación de cada Business Partner a sus sociedades.
- **Sociedades:** tabla de configuración (no tenant ni sincronización): CIF, código de sociedad en SAP, país, buzón de correo de recepción (una entrada del catálogo de buzones de tools vinculada a la sociedad; las credenciales viven allí), SFTP de archivado (lo aporta la extensión del cliente como campos personalizados de la sociedad), tolerancias de importes y la opción «enviar con impuestos sin casar», contactos y suscripción a avisos. Una única instalación para todo el holding; sin aislamiento de datos entre sociedades: el mismo fichero (misma huella) recibido por dos sociedades solo crea el primer documento.
- **Motor de reglas:** acumulativo con orden de ejecución configurable y corte opcional por fila («Para aquí»): la regla marcada que se cumple ejecuta sus acciones y termina la evaluación. Tras una corrección manual la factura se re-evalúa y las acciones se re-ejecutan (incluido el reenvío por correo).
- **Configuración de reglas:** las reglas genéricas (validación proveedor–sociedad y las plantillas de equivalencia de CIF, reparto por código y retención) no vienen sembradas en el producto: las carga como datos la instalación del cliente (T-311.3); el producto solo ofrece el vocabulario y las acciones. Las reglas concretas por proveedor las configura IAG7 desde los módulos de gestión tras una sesión de formación incluida en la partida de UAT.
- **Máquina de estados:** configurable (estados y transiciones en tablas) sobre un conjunto fijo de categorías de sistema. La configuración inicial tiene diez estados; el estado dice dónde está la factura y una lista de motivos («issues») dice por qué está ahí (sección 3). Ninguna transición manual lleva roles de serie: hasta asignar roles nadie puede reprocesar, aceptar duplicada ni liberar retención.
- **Impuestos multi-país:** catálogo configurable de impuestos por país (IVA, retenciones, otros) y posiciones fiscales, en el BC `fiscal`. Las facturas pueden venir en otras monedas: se representa la moneda leída, sin conversión de divisas.
- **Despliegue:** Coolify con contenedores en una máquina virtual del tenant Azure del cliente, ejecutado por nuestro equipo, con consideraciones de cumplimiento (Esquema Nacional de Seguridad). No incluye certificación ENS formal. Pendiente: la instalación en la VM del cliente (T-341).
- **Equipo:** 1 perfil senior + 1 perfil junior trabajando con Claude Code (Opus); las horas de calibración ya lo incorporan.

## 2. Funcionalidades del sistema

Se describe cada funcionalidad del portal. La asignación a fase se detalla en la sección 4.

#### F1. Ingesta desde buzón de correo por sociedad

Punto de entrada del flujo automático. Un proceso programado revisa el buzón de correo de cada sociedad, toma los correos nuevos y sus adjuntos y los incorpora como facturas a procesar.

- Conexión al buzón de cada sociedad (Microsoft 365, IMAP o Google; la conexión se define una vez en el catálogo de buzones), lectura de los correos nuevos y extracción de sus adjuntos; el correo se mueve a la subcarpeta Processed de la bandeja de entrada, solo cuando todos sus adjuntos se han guardado; los adjuntos que no son PDF/JPG/PNG y las imágenes incrustadas se ignoran.
- Formatos aceptados: PDF, JPG y PNG. Credenciales del buzón cifradas en el catálogo de buzones (tools).
- Tras procesarse, el correo se mueve a Processed; lo que la clasificación determina que no es una factura queda como documento Descartado en el portal.
- Comprobación de salud: si el buzón de una sociedad no responde o sus credenciales no son válidas, el proceso la salta y emite el aviso «configuración de sociedad incompleta». El aviso se envía una sola vez, en la transición del buzón a error de conexión; el proceso programado está apagado por defecto y se activa por configuración del despliegue (intervalo por defecto 15 min).
- Pieza estandarizada del producto: la conexión a buzón se define una vez y se reutiliza en otros clientes.

#### F2. Ingesta manual de facturas

Carga múltiple mediante arrastre (drag & drop) como canal alternativo al correo. Permite subir una o varias facturas indicando la sociedad receptora. Solo se aceptan PDF, JPG y PNG y el diálogo rechaza el resto; el proveedor puede cargar desde su propio acceso, y la sociedad es obligatoria.

#### F3. Listado de facturas recepcionadas

Vista consolidada de todas las facturas de cualquier canal, filtrable por columnas (estado, categoría del estado, sociedad, proveedor, fechas, importes) con filtro de texto y operadores; no hay filtro por rangos, ni acceso directo a «en revisión», ni widget en el dashboard (pendiente T-255, T-256). Muestra el estado actual de cada factura, sus campos principales y el acceso a la pantalla de detalle. Actúa también como cola de revisión: los estados de la categoría «revisión» son los que requieren intervención humana.

#### F4. Extracción automática con IA (cabecera, líneas e impuestos)

Cada documento se analiza con Azure Document Intelligence (la IA generativa solo interviene en el paso 2, F5). La extracción estándar devuelve la cabecera, las líneas y el desglose de impuestos, y se valida antes de continuar.

- Clasificación previa factura / no factura con umbral de confianza: lo que no es factura va a descartados; lo dudoso, a revisión. Los dos umbrales (descarte y duda) son configuración editable sin despliegue.
- Cabecera: proveedor (CIF/NIF, nombre), cliente (CIF de la sociedad), número, fechas, forma de pago, moneda, base, impuestos y total.
- Líneas: descripción, cantidad, precio unitario, importe y tipos de impuesto aplicables por línea.
- Casado de impuestos con el catálogo (F6) por porcentaje, territorio y posición fiscal; una cuota de signo contrario a la base solo casa con retenciones; si la sociedad tiene activada «enviar con impuestos sin casar», un impuesto sin casar no manda la factura a revisión; si hay ambigüedad, la factura pasa a revisión.
- Validación aritmética: suma de líneas = base; base + IVA − retenciones + suplidos = total, con tolerancias por sociedad (por fila y por total) para absorber redondeos. Si falla, la factura pasa a revisión.
- Se conserva la extracción original (JSON) inmutable a efectos de trazabilidad, además de la copia estructurada editable.
- Construido: los campos personalizados de cabecera y línea de tools alimentan el diccionario de extracción; la configuración «desde el portal» (T-152) sigue pendiente.

#### F5. Extracción en dos pasos: localizador y código de agencia como datos de perfil

La extracción tiene dos pasos, descritos en el PRD de extracción en dos pasos ([doc-12](<../doc-12 - PRD-—-Extracción-de-facturas-en-dos-pasos-portal-de-proveedores.md>)). El paso 1 es el OCR especializado de F4: obligatorio, devuelve una confianza por campo. Después se identifica el proveedor. El paso 2 es opcional: un modelo de IA lee los campos del perfil de extracción del proveedor y los campos con una confianza poco fiable. Al final, el procesamiento comprueba los campos obligatorios (F7) y evalúa el motor de reglas (F8).

**Perfiles de extracción.** Hay una plantilla global, una plantilla por sociedad y un perfil por proveedor. Cada nivel declara campos (obligatorios o no), un texto de contexto para el modelo y valores admitidos; manda el nivel más concreto, campo a campo. El diccionario de campos, fijos y personalizados, se siembra y se reconcilia solo; el usuario solo edita el texto de contexto de cada campo; no hay alta ni baja manual. El núcleo del producto no tiene código específico de IAG7: el localizador y el código de agencia son campos personalizados que siembra la extensión del cliente y que los perfiles declaran.

El localizador es un dato de IAG7 que aparece en cada línea de la factura, en un campo personalizado de línea.

- El localizador es optativo: si no se detecta en una línea, la línea queda sin él y la factura sigue el proceso sin pasar a revisión.
- Requiere afinado iterativo con facturas reales del cliente: el texto de contexto del perfil dice al modelo dónde está en cada proveedor.

El código de agencia (también llamado código de reparto) es otro dato de IAG7, en un campo personalizado de cabecera.

- Solo es obligatorio para ciertos proveedores. Para el resto es optativo.
- El perfil de extracción de cada proveedor obligado declara el código de agencia como campo obligatorio. Si el campo sigue vacío tras el paso 2, el procesamiento pone el motivo «faltan campos obligatorios» y la factura pasa a «En revisión» para que el administrador lo complete a mano.
- La lista de proveedores obligados se mantiene desde los perfiles de extracción, sin despliegue. La carga de los datos iniciales del cliente sigue pendiente (T-311.4).

**Paso 2 asíncrono.** Un cliente sin paso 2 conecta en el punto de composición un adaptador que no hace nada. Por defecto el producto cablea el modelo de Anthropic y exige su clave al arrancar.

- Al terminar la extracción estándar, con la factura en «Recibida», se identifica el proveedor solo para elegir el perfil de extracción del paso 2 (esa identificación no pone motivos ni mueve la factura) y se decide si hace falta el paso 2: el perfil del proveedor tiene algún campo, o un campo leído tiene una confianza menor que el umbral configurable. Si no hace falta, la factura pasa directamente a «Extraída», sin estado intermedio ni llamada al modelo.
- Si hace falta, la factura pasa a «Extendiendo» y el paso 2 se ejecuta en un trabajo de cola. Los controles y el motor de reglas esperan a que termine, porque las reglas pueden depender de los datos que rellena (por ejemplo, el código de agencia).
- Si el modelo no está disponible, el trabajo se reintenta varias veces con una espera creciente entre intentos. Que el modelo responda sin el dato no es un fallo: la factura sigue sin él.
- Si el trabajo termina, la factura pasa a «Extraída». Guarda en la factura la lista de campos cuyo valor leído por el modelo difiere del del OCR (discrepancias); no mueve la factura por sí misma: el cliente decide con reglas del motor (F8) qué implica cada discrepancia, y una discrepancia que ninguna regla usa se ignora.
- Si se agotan los intentos, el fallo queda en la trazabilidad (F14) y la factura pasa a «En revisión» con el motivo «paso 2 fallido», que avisa a los contactos suscritos de la sociedad (F13).
- Con el paso 2 fallido, reprocesar devuelve la factura a «Extendiendo» y repite solo el paso del modelo (no el OCR); siempre repite el modelo. La salida «completar a mano y enviar a Extraída» es la transición manual En revisión → Extraída, que existe en la API pero la pantalla no ofrece botón para ella.
- En los campos que lee, el valor del paso 2 sustituye al del OCR, y en la traza (F14) queda el detalle de campos leídos; en la factura, solo la lista de campos discrepantes (sin valores). El paso 2 nunca sobrescribe un valor que corrigió una persona, y una respuesta vacía no borra ningún dato.

#### F6. Modelo de factura: líneas, impuestos y catálogos

La factura se modela como cabecera, líneas y desglose de impuestos, apoyada en catálogos configurables que permiten operar con varios países.

- Entidades: Factura (cabecera), Línea de factura, Impuesto por línea (relación n:m; conserva texto, porcentaje e importe tal como constan en el papel, y el vínculo al catálogo (`taxId`) puede quedar vacío), Desglose de impuestos por tipo, y Extracción original (el JSON inmutable del documento más una instantánea estructurada de la factura).
- Catálogo de impuestos (maestro, BC `fiscal`): código, nombre, porcentaje, grupo (maestro), categoría funcional (14 valores), ámbito (compras o ventas), país, territorio opcional, código de impuesto SAP y posiciones fiscales elegibles. Cada país tiene sus impuestos asociados. Sin campo de deducibilidad: lo decide SAP.
- Posiciones fiscales (maestro, BC `fiscal`): la relación fiscal con la otra parte (empresa nacional, intracomunitaria, extracomunitaria, inversión del sujeto pasivo, profesional con retención…). Determinan qué impuestos son elegibles; se preselecciona la posición fiscal de compras del proveedor; editable.
- Signo: el IVA suma, las retenciones (IRPF, alquiler urbano) restan, los suplidos van fuera de la base.
- Moneda: se guarda el código de la divisa leída; no hay conversión.

#### F7. Identificación de proveedor y sociedad, y control de duplicados

Pasos programáticos que se ejecutan en el procesamiento de la factura (estado «Procesando») y antes del motor de reglas. Cada control es dueño de sus motivos: los pone cuando encuentra el problema y los quita cuando ya no lo encuentra, de modo que reprocesar limpia lo que una persona ya corrigió.

- Identificación de proveedor por CIF/NIF (comparado por dos claves normalizadas: completa y sin prefijo de país) contra el maestro sincronizado desde SAP. Si no existe, la factura queda «En revisión» con el motivo «sin proveedor»; se puede asignar manualmente o esperar a la sincronización, cuya alta del proveedor libera automáticamente las facturas que lo esperan. Si un proveedor sube la factura por el portal y el CIF leído no coincide con el suyo, no se le asigna: se busca el CIF leído entre los proveedores (uno solo lo asigna; ninguno deja el motivo «CIF distinto del proveedor»; varios añaden «varios proveedores»).
- Identificación de la sociedad receptora por el CIF del cliente que figura en la factura contra la tabla de sociedades; si no casa, motivo «CIF de cliente sin sociedad».
- Comprobación de los campos obligatorios del perfil de extracción y validación de impuestos (motivos «faltan campos obligatorios» y «error de impuestos»).
- Control de duplicados por NIF del proveedor + número de factura (el número se normaliza; se compara con cualquier factura recibida antes, sea cual sea su estado): si coincide, la factura queda «En revisión» con el motivo «duplicada» y se avisa a los contactos suscritos. La persona elige entre reprocesar (tras corregir el número o el proveedor) y «Aceptar duplicada», que fuerza su continuación y devuelve la factura a «Extraída».

#### F8. Motor de reglas genérico

Evalúa cada factura contra un conjunto de reglas configurables y ejecuta todas las acciones cuyas condiciones se cumplen (acumulativo), hasta la primera regla que se cumple con la marca «Para aquí», respetando un orden de ejecución definido para resolver dependencias entre reglas.

- Elementos a comparar: campos de la factura, campos del proveedor, existencia o no del proveedor, y pertenencia del proveedor a la sociedad de la factura.
- Operadores: existe / no existe / igual / distinto / es uno de / no es ninguno de; cada operador solo admite ciertos tipos de campo (un booleano solo admite igual y distinto).
- Acciones: reenviar el PDF a uno o varios buzones, borrar, aprobar, enviar a revisión, asociar a proveedor (equivalencias de CIF, p. ej. CIF extranjero → proveedor español), retener N días (configurable por proveedor).
- Orden de ejecución: se deriva de la posición de la tabla de decisión y de la fila, y se cambia arrastrando, no escribiendo un número; las filas de una tabla se ejecutan todas antes que las de la siguiente; la asociación a proveedor se ejecuta antes que las reglas que dependen del proveedor.
- Posición en el flujo: la tabla de reglas de negocio se evalúa la última, en el procesamiento, y solo si la factura no tiene ningún motivo de revisión; así ninguna regla puede aprobar o retener un duplicado, una factura con error de impuestos o sin proveedor. Que toda factura sin problemas se apruebe es una regla final sin condiciones, configurada por el equipo.
- Discrepancias del paso 2: cada campo extraíble tiene un campo del motor que indica si el paso 2 lo leyó distinto del OCR, para que el cliente decida (revisar, retener o ignorar) por campo.
- Re-evaluación: tras una corrección manual y «Reprocesar» la factura vuelve a procesarse, la tabla se evalúa de nuevo y las acciones se re-ejecutan (incluido el reenvío por correo). Guardar no evalúa el motor. El motor no guarda historial: devuelve el resultado de cada evaluación y el portal lo registra en la trazabilidad (F14).
- Ejemplos: reenviar a 1@ y 2@contoso.com si «operador» = 1; reenviar a 2@ y 3@ si no existe «registro cod»; reenviar a 4@ y 5@ si «operador» ≠ 5; si CIF = X asociar al proveedor Y; retener 7 días las facturas del proveedor Z.

#### F9. Máquina de estados configurable

El ciclo de vida de la factura se define en tablas, no en código, para que el cliente pueda añadir o retirar estados sin despliegue. Solo se puede retirar un estado que no es mínimo, que no es el inicial y que no aparece en el historial. El código razona sobre categorías de sistema fijas; los estados concretos y sus transiciones son configurables.

- Categorías de sistema: entrada, revisión, espera, listo_envío, enviado, error, archivado.
- Estados: nombre, categoría, color, inicial. Transiciones: origen → destino, automática o manual, rol autorizado; el rol solo cuenta en las manuales, y una manual sin roles no la ejecuta nadie.
- Conjunto mínimo no eliminable: un estado de entrada, uno de listo_envío, enviado, error y archivado.
- La vista de listado se alimenta de esta misma configuración. El motor de reglas no mueve libremente la factura entre estados: sus acciones de estado son revisar, retener y aprobar, y solo actúan desde el procesamiento.
- La sección 3 describe el flujo y muestra el diagrama de estados propuesto.

#### F10. Pantalla de detalle y edición de factura

Permite revisar y corregir una factura leída incorrectamente: cabecera, líneas, impuestos y proveedor, con el documento original al lado. Es la herramienta de la revisión humana.

- Modo lectura y modo edición. Solo se edita una factura «En revisión» o en «Error»; en cualquier otro estado, incluido tras el envío a SAP, la pantalla es de solo lectura.
- Cabecera editable: proveedor (selector filtrado: solo ofrece los proveedores asignados a la sociedad de la factura), número de documento, fecha de registro, fecha de factura, vencimiento, forma de pago, posición fiscal, notas. Tarjeta «Datos fiscales» en solo lectura, con la copia congelada de proveedor y sociedad que quedó en la factura; un cambio posterior del maestro no la toca.
- Líneas: grid editable (añadir, modificar, borrar) con descripción, cantidad, precio, importe, localizador e impuestos por línea mediante selector múltiple alimentado por el catálogo, con secciones por grupo de impuesto (IVA nacional, retenciones, otros).
- Totales: subtotal, tabla de impuestos (base imponible y cuota por tipo) y total. Los importes los calcula el servidor en una vista previa que la pantalla pide al editar; la pantalla no calcula importes.
- Visor del PDF/imagen con miniaturas y paginación junto al formulario.
- Guardar solo guarda: no cambia el estado ni los motivos de la factura y no evalúa el motor de reglas. La pantalla muestra los motivos de la factura y ofrece, según el caso, «Reprocesar» (la factura vuelve a pasar por el flujo; el sistema elige si repite el paso 2), «Aceptar duplicada» y «Liberar retención». Los conceptos de pago del ERP (registrar pago, vencimientos, cuotas) no forman parte del alcance; la forma de pago sí. «Reprocesar» pide confirmación porque puede sobrescribir lo leído; hay línea de tiempo con estados y acciones de reglas.

#### F11. Sincronización de proveedores desde SAP

Mantiene actualizado el maestro de proveedores del portal desde SAP mediante consulta OData incremental y periódica (intervalo configurable por fuente, 15 min por defecto).

- Estrategia delta: filtro por CreationDate, CreationTime, LastChangeDate y LastChangeTime; se persiste una marca de agua (fecha y hora) por pasada, una para los registros modificados y otra para los nunca modificados, con un solape de ventana.
- Asignación a sociedades: se sincroniza a qué sociedades (company codes) está asignado cada Business Partner, casando el código de sociedad SAP con la tabla de sociedades. Alimenta la relación Proveedor–Sociedad.
- Escalabilidad: los jobs se encolan en el Queue Manager de la plataforma (cola `sap-pull`), con un candado por fuente que impide dos extracciones simultáneas.
- Latencia de hasta el intervalo configurado de la fuente (15 min por defecto).

#### F12. Envío de facturas a SAP (API BTP)

Paso final del flujo: cuando una factura alcanza el estado «Aprobada» (categoría listo_envío), el producto encola el envío; el conector real es de la extensión del cliente y el producto sin extensión simula el envío.

- Spike de descubrimiento (hecho, T-158; ver [contrato](Contrato_App_BTP_Envio_Facturas_IAG7.md)): sesión acotada para identificar la API disponible (OData u otra), la entidad destino, el formato de acuse y la autenticación. El resultado fija el diseño del conector.
- Payload: cabecera, líneas e impuestos de la factura corregida. El payload usa el proveedor asignado a la factura (la regla de asociación lo reasigna antes); se conserva el número original de proveedor.
- Acuse: el identificador devuelto por la app de BTP se guarda en la factura y en la trazabilidad.
- Errores: la factura pasa a «Error» con el motivo «error de envío» (código interno `SEND_ERP_ERROR`; el aviso a los contactos sí se llama «error de envío a SAP») y el detalle en la trazabilidad; el reintento es reprocesar la factura entera, de modo que los controles se ejecutan otra vez antes de volver a «Aprobada». La confirmación de envío emite el evento que dispara el archivado. Un barrido horario pasa a «Error» («tiempo agotado», sin aviso) las facturas atascadas en «Recibida», «Extendiendo» o «Procesando» más de 60 minutos por defecto.

#### F13. Configuración de sociedades, contactos y avisos

Cada sociedad del holding se configura una vez en el portal.

- Sociedad: nombre, CIF (para identificar la sociedad receptora en la factura), código de sociedad en SAP, país, buzón de correo de recepción y SFTP de archivado (sus datos son campos personalizados de la sociedad, sembrados por la extensión del cliente; sin extensión no hay archivado), con credenciales cifradas (secretos de plataforma).
- Validación de configuración: dos botones en el detalle de la sociedad (probar buzón, probar archivado) que prueban la configuración guardada y se desactivan con el formulario modificado (el de archivado solo existe si hay adaptador de archivado); el indicador de «configuración incompleta» lo calcula la pantalla (falta código SAP, buzón sin vincular, en error o sin configurar) y no es un campo guardado; los procesos de ingesta y archivado avisan y saltan la sociedad si sus credenciales faltan o fallan.
- Contactos: N contactos por sociedad, cada uno suscrito a los tipos de aviso que desee.
- Catálogo de avisos (siete): duplicidad, sin proveedor, en revisión, error de envío a SAP, retención liberada, configuración de sociedad incompleta y CIF de proveedor distinto. El aviso de paso 2 fallido sale como «en revisión». Envío por correo mediante el Mailer de la plataforma.
- Relación Proveedor–Sociedad: qué proveedores están asignados a cada sociedad (alimentada por la sincronización SAP, F11).

#### F14. Registro de trazabilidad

Registro en base de datos, consultable desde la factura, de todo lo relevante que le ha ocurrido: cambios de estado (quién, cuándo, manual o automático), reglas evaluadas y acciones ejecutadas con sus parámetros (p. ej. a qué buzones se reenvió y con qué importe), envíos a SAP con su acuse o error, y archivado. En la pantalla solo se ve la línea de tiempo de cambios de estado (historial de la máquina, con autor) y las acciones de reglas; envíos, archivado y controles se guardan en la traza pero no se muestran. Sustituye a un panel de observabilidad: el estado global (enviadas, bloqueadas, por procesar) se obtiene del listado y de este registro.

#### F15. Archivado en SFTP por sociedad

Tras la confirmación del envío a SAP, la factura se archiva en el SFTP de archivado de su sociedad y pasa a «Archivada»; no se borra nada y la factura conserva sus filas. Una subida fallida la deja en «Enviada» con el motivo «archivado fallido»; una prueba correcta de conexión reencola las pendientes.

- Estructura de carpetas: año / mes / proveedor / sociedad, con un nivel opcional adicional por forma de pago cuando el dato existe. La ruta es `base/AAAA/MM/proveedor/sociedad[/forma de pago]/<número>_<id>.<ext>`; un reintento reescribe el mismo fichero.
- Implementado como manejador enganchado al evento de confirmación de envío, desacoplado del estándar del producto.

#### F16. Panel de administración del motor de reglas

Construido: la pantalla «Reglas» permite a IAG7 gestionar de forma autónoma las tablas de decisión (condiciones, acciones, orden de ejecución y la marca «Para aquí»), sin depender del equipo de desarrollo. Los correos y los códigos no forman parte del motor.

#### F17. Despliegue y aprovisionamiento

Despliegue en una máquina virtual del tenant Azure del cliente con Coolify y contenedores (frontend, backend, PostgreSQL, Redis), gestión de secretos y consideraciones de cumplimiento del Esquema Nacional de Seguridad. Incluye el setup inicial del proyecto (monorepo, IAM base). Estado: setup y paquetización hechos (T-170, T-225); despliegue en la VM del cliente pendiente (T-341).

## 3. Flujo de proceso y máquina de estados

El flujo de una factura es: ingesta (correo, manual o subida del propio proveedor desde el portal) → clasificación y extracción IA → identificación del proveedor para elegir su perfil de extracción y, solo si hace falta, paso 2 con un modelo de IA (F5, [doc-12](<../doc-12 - PRD-—-Extracción-de-facturas-en-dos-pasos-portal-de-proveedores.md>)) → procesamiento: identificación de proveedor y sociedad, campos obligatorios, duplicados e impuestos → motor de reglas, que solo se evalúa si la factura no tiene ningún motivo de revisión → aprobada, retenida o en revisión → envío a SAP a través de la app BTP del cliente → archivado. La máquina de estados gobierna ese recorrido.

**Estado y motivos.** El estado dice dónde está la factura; una lista de motivos («issues») dice por qué está ahí. Un motivo es siempre una razón, nunca una fase, y pertenece a un solo estado. Cada control pone y quita los suyos cada vez que se ejecuta. Solo el procesamiento mueve la factura según el resultado de los controles: con algún motivo va a «En revisión» sin pasar por el motor de reglas; sin motivos se evalúa el motor, que es lo último que se ejecuta.

| Estado | Categoría | Cómo se entra | Cómo se sale |
| --- | --- | --- | --- |
| Recibida | entrada | Ingesta por correo, manual o por el portal del proveedor (estado inicial) | Extracción IA completada → Extendiendo (el perfil de extracción efectivo tiene algún campo, o un campo leído tiene confianza inferior al umbral configurable; sin umbral solo cuenta el perfil) o Extraída; documento dudoso o fallo al guardar → En revisión; atascada → Error |
| Extendiendo | entrada | Desde Recibida cuando el perfil pide el paso 2; o reprocesar | Paso 2 terminado → Extraída; intentos agotados → En revisión (paso 2 fallido); atascada → Error |
| Extraída | entrada | Extracción sin paso 2, paso 2 terminado, reprocesar o corrección manual | Un trabajo de procesamiento la toma → Procesando; si el trabajo se pierde, el barrido horario lo vuelve a encolar |
| Procesando | entrada | Toma atómica desde Extraída | Con algún motivo → En revisión; sin motivos, el motor de reglas → En revisión (regla «Revisar»), Bloqueada (regla «Retener») o Aprobada (regla «Aprobar»); si ninguna regla la mueve, atascada → Error |
| En revisión | revisión (editable) | Procesamiento con motivos, regla «Revisar», documento dudoso, fallo de extracción o paso 2 fallido | Reprocesar → Extendiendo (paso 2 fallido o paso 2 necesario) o Extraída; Aceptar duplicada → Extraída; Reprocesar con «Paso 2 fallido» repite solo el paso 2 (→ Extendiendo); Reprocesar vuelve a identificar proveedor y sociedad antes de decidir el destino; Reprocesar y Aceptar duplicada exigen permiso propio y rol en la arista; el alta o la edición de un proveedor en el maestro (a mano o por la sincronización) libera las facturas en revisión con «Sin proveedor» o «CIF distinto del proveedor» cuyo CIF coincide (las que tienen «Varios proveedores» no se liberan) → Extendiendo o Extraída |
| Bloqueada | espera | Regla «Retener»: los N días son un parámetro de la regla (entero mayor que 0), no un dato del proveedor; una regla con condición de proveedor da N distinto por proveedor; solo admite el motivo «retenida» | Vence el plazo o Liberar retención → Aprobada |
| Aprobada | listo_envío | Regla «Aprobar» o fin de la retención | Envío al ERP del cliente (adaptador): acuse → Enviada; rechazo, intentos agotados o fallo al encolar → Error. Sin adaptador, el producto simula el envío. |
| Enviada | enviado | Acuse de SAP recibido | Hook de archivado → Archivada |
| Archivada | archivado | Archivado en SFTP confirmado (lo hace el adaptador del cliente; sin adaptador la factura se queda en Enviada) | Estado final |
| Error (editable) | error | Fallo del envío a SAP o factura atascada en Recibida, Extendiendo o Procesando (en Extraída solo se vuelve a encolar el trabajo; plazo en minutos configurable, 60 por defecto) | Reprocesar → Extendiendo o Extraída |

Los nombres de los estados son datos del cliente; la configuración inicial los siembra en inglés (Received, Extending, Extracted, Processing, In review, Blocked, Approved, Sent, Archived, Error) y se pueden renombrar.

Ninguna transición manual se entrega con roles: hasta que un administrador asigne roles a las aristas manuales (En revisión a Extraída/Extendiendo, Error a Extraída/Extendiendo, Bloqueada a Aprobada), nadie puede reprocesar, aceptar una duplicada ni liberar una retención. Las automáticas ignoran los roles.

Los 15 motivos, por estado:

| Estado | Motivo | Significado |
| --- | --- | --- |
| En revisión | Sin proveedor | El CIF no casa con ningún proveedor del maestro o falta |
| En revisión | Varios proveedores | El CIF casa con más de un proveedor |
| En revisión | El NIF del proveedor no coincide | El CIF leído contradice al del proveedor que subió la factura por el portal y no se asigna ese proveedor; se busca el CIF leído en el maestro y, si ninguno coincide, la factura queda con este motivo (y no con «Sin proveedor») |
| En revisión | NIF del cliente sin sociedad | El CIF del cliente no casa con ninguna sociedad o falta |
| En revisión | Faltan campos obligatorios | Falta un campo obligatorio del perfil de extracción |
| En revisión | Error de impuestos | Impuesto sin casar (salvo que la sociedad envíe impuestos sin casar), ambiguo o con importes fuera de la tolerancia de la sociedad (por fila y de totales) |
| En revisión | Duplicada | NIF del proveedor + número de factura ya existentes |
| En revisión | Revisión por regla | La regla «Revisar» envió la factura a revisión |
| En revisión | Documento dudoso | La clasificación dudó de que fuera una factura |
| En revisión | Extracción fallida | Falló el guardado de los campos personalizados o un manejador de la extracción |
| En revisión | Paso 2 fallido | El modelo del paso 2 agotó sus intentos o rechazó la escritura |
| Bloqueada | Retenida | La regla «Retener» la mantiene N días (parámetro de la regla) |
| Enviada | Archivado fallido | El archivado en SFTP falló; la factura sigue «Enviada» y el archivado se reintenta tras una prueba de conexión correcta |
| Error | Tiempo de espera agotado | El barrido horario la encontró atascada |
| Error | Error al enviar al ERP | El conector rechazó el envío o agotó los intentos |

Los tres motivos que fija un suceso único que el sistema no puede volver a comprobar (documento dudoso, extracción fallida y paso 2 fallido) solo los quita una persona: al reprocesar, con la transición manual a Extraída (y por tanto al aceptar una duplicada); «Paso 2 fallido» también con la repetición manual a Extendiendo.

## 4. Organización por fases

La Fase 1 entrega el sistema funcional de extremo a extremo, incluido el envío a SAP y la revisión humana; la Fase 2 aporta la autonomía de administración del motor de reglas y ampliaciones de robustez.

| Ref. | Funcionalidad | Fase |
| --- | --- | --- |
| F1 | Ingesta desde buzón de correo por sociedad | Fase 1 |
| F2 | Ingesta manual (drag & drop) | Fase 1 |
| F3 | Listado de facturas recepcionadas (listado construido; la cola de revisión, con filtros por categoría, sociedad, fechas e importes desde el panel principal, no está construida) | Fase 1 |
| F4 | Extracción IA: cabecera, líneas e impuestos | Fase 1 |
| F5 | Extracción en dos pasos (paso 2 genérico; localizador y código de agencia no los nombra el producto: los define la extensión del cliente como campos personalizados) | Fase 1 |
| F6 | Modelo de factura, impuestos y catálogos | Fase 1 |
| F7 | Identificación de proveedor y sociedad; duplicados | Fase 1 |
| F8 | Motor de reglas genérico (núcleo) | Fase 1 |
| F9 | Máquina de estados configurable | Fase 1 |
| F10 | Pantalla de detalle y edición | Fase 1 |
| F11 | Sincronización de proveedores desde SAP | Fase 1 |
| F12 | Envío a SAP (API BTP) + spike (spike hecho, T-158: el envío no va a la API OData de S/4 sino a una app BTP del cliente; conector construido, T-159) | Fase 1 |
| F13 | Configuración de sociedades, contactos y avisos | Fase 1 |
| F14 | Registro de trazabilidad | Fase 1 |
| F15 | Archivado en SFTP por sociedad | Fase 1 |
| F17 | Despliegue (Coolify en VM) (paquetización e instalación con `catalyst new` + `catalyst add` hechas, T-170 y T-225; despliegue en la VM del cliente pendiente, T-341) | Fase 1 |
| F16 | Panel de administración del motor de reglas | Fase 2 |
| F8+ | Motor de reglas: acciones avanzadas (el encadenado no se construye: la evaluación es de una sola pasada y una acción no dispara otra evaluación) | Fase 2 |
| F4+ | Extracción IA: campos personalizados avanzados (resuelto con la capacidad de campos personalizados de tools: un administrador define un campo de cabecera o línea y la siguiente extracción lo pide al OCR; no hay pantalla propia del portal) | Fase 2 |
| — | Hardening y optimización de volumen (hecho) | Fase 2 |

## 5. Estimación de esfuerzo

### 5.1. Metodología

La estimación se apoya en el modelo de tres buckets de Aurora Catalyst. Cada pieza se clasifica según su coste real: generada por el CLI, resuelta por un módulo de plataforma o desarrollo a medida.

- **Bucket A — Generado:** entidades y pantallas que emite el generador desde el YAML (listado + detalle + API CRUD). Coste en horas según la escala T1–T6.
- **Bucket B — Plataforma:** funcionalidad ya construida (IAM, Queue Manager, Storage, Mailer). Coste marginal de configuración; no se cotiza como desarrollo.
- **Bucket C — Custom:** lógica de negocio, procesadores de jobs, integraciones externas, pantallas fuera del patrón. Es el esfuerzo real del proyecto.

Las horas provienen de la calibración del equipo e incluyen implementación, ajuste y revisión con Claude Code sobre la plataforma. Sobre el desarrollo se aplican dos partidas adicionales. Referencia: 1 JT = 8 h.

#### Coeficiente de gestión (25 %)

La calibración mide solo el tiempo de construir cada pieza. Sobre el total de desarrollo se aplica un 25 % que cubre la gestión y dirección del proyecto (planificación, seguimiento, control de alcance y riesgos), las reuniones internas y con el cliente, y la coordinación técnica y los traspasos entre perfiles y con terceros. El margen comercial no está incluido en este coeficiente ni en esta estimación: se aplica aparte, en la propuesta económica, igual que el coste de la plataforma.

#### UAT — pruebas de aceptación con el usuario

Partida específica de acompañamiento al cliente en la validación funcional, resolución de incidencias y ajustes finales: 4 jornadas de perfil junior y 1 de perfil senior (40 h). Dado que el alcance se ha ampliado respecto a la versión anterior, se recomienda valorar su ampliación a 6 + 2 jornadas.

*Supuestos aplicados (ajustables): F12 estimada en el punto medio de un rango de 32–56 h que fijará el spike; UAT mantenida en 5 JT; coeficiente de gestión del 25 %. El margen comercial y el coste de plataforma se aplican aparte.*

#### Escala de complejidad de módulos (T1–T6)

Las piezas CRUD (bucket A) se clasifican en seis niveles. El número de campos fija el punto de partida; las relaciones con proceso, la personalización de pantallas y salirse del código generado escalan el nivel. Ante la duda, el superior.

| Nivel | Criterios | Esfuerzo |
| --- | --- | --- |
| T1 | CRUD simple: 2–5 campos, sin relaciones relevantes, pantallas generadas tal cual. | 4 h |
| T2 | CRUD medio: 6–10 campos. | 8 h |
| T3 | CRUD complejo: 10–20 campos. | 16 h |
| T4 | CRUD con relaciones y pantallas personalizadas: ≥15 campos, many-to-many con proceso, personalización de pantallas. | 24 h |
| T5 | CRUD con procesos complejos fuera del codegen: relaciones + pantallas personalizadas + flujos fuera del patrón. | 40 h |
| T6 | Pantalla extremadamente compleja: editores, wizards o pantallas a medida. | 56 h |

- **T1 —** Buzones/Códigos (los buzones son un catálogo de tools referenciado por la sociedad; no existe módulo de códigos de destino), Posiciones fiscales.
- **T2 —** Contactos de sociedad, relación Proveedor–Sociedad.
- **T3 —** Proveedores, Sociedades, catálogo de Impuestos, Estados y Transiciones.
- **T4 —** Líneas de factura (maestro-detalle con impuestos), Reglas (con orden y buzones).
- **T5 —** Facturas (cabecera rica) y, en Fase 2, el panel de administración de reglas.
- **T6 —** la pantalla de detalle y edición: grid de líneas, selector de impuestos, totales y visor, fuera del patrón generado.

*Las piezas no CRUD (motor de reglas, extracción IA, integraciones, máquina de estados) se estiman como bucket C por complejidad relativa, tomando los niveles T como referencia de magnitud.*

### 5.2. Fase 1 — Sistema base

| Pieza | Bucket | Perfil | Horas |
| --- | --- | --- | --- |
| Setup del proyecto (new + provision + IAM base) | A/B | Senior | 16 h |
| Módulo Facturas — cabecera (estado, sociedad, proveedor, forma de pago, moneda, flags) | A · T5 | Junior | 32 h |
| Módulo Líneas de factura + Impuesto por línea (maestro-detalle) | A · T4 | Junior | 24 h |
| Módulo Reglas (condiciones, acciones, orden de ejecución, buzones) | A · T4 | Junior | 24 h |
| Módulo Proveedores (réplica local del Business Partner) | A · T3 | Junior | 16 h |
| Relación Proveedor–Sociedad (pivote generada + UI) | A · T2 | Junior | 8 h |
| Módulo Sociedades (CIF, código SAP, país, referencia al buzón del catálogo de tools, tolerancias y política de impuestos sin casar; el SFTP de archivado son campos personalizados de la sociedad que siembra el adaptador del cliente; las credenciales viven en el buzón del catálogo o en esos campos cifrados, no en la sociedad) | A · T3 | Junior | 16 h |
| Módulo Contactos de sociedad + suscripción a avisos | A · T2 | Junior | 8 h |
| BC fiscal: grupos de impuesto, impuestos y pivote de posiciones (catálogo por país, categoría, ámbito; ES/PT/IT sembrado al arrancar) | A · T3 | Junior | 16 h |
| Módulo Posiciones fiscales (sustituye a Tipos de operación) | A · T1 | Junior | 4 h |
| Módulo Estados y Transiciones (configuración de la máquina) | A · T3 | Junior | 16 h |
| Buzones: catálogo de plataforma (tools), no módulo del portal. Códigos de destino: no hay módulo; el reparto por código es una regla «`agencyCode` igual a X → reenviar PDF a estos buzones» | A · T1 | Junior | 4 h |
| Motor de reglas — evaluación con orden y acciones (asociar proveedor es la única acción de una tabla de identificación de proveedor, separada de la tabla de negocio (reenviar, borrar, aprobar, revisar, retener); la de identificación se evalúa antes y la de negocio solo si la factura no tiene motivos) | C | Senior | 40 h |
| Condición de motor «proveedor pertenece a la sociedad de la factura» | C | Senior | 4 h |
| Acción de retención temporal — job diferido, liberación automática y manual | C | Senior | 16 h |
| Máquina de estados configurable — lógica por categorías, transiciones | C | Senior | 24 h |
| Extracción IA estándar — clasificación, cabecera, líneas, impuestos (la extracción copia lo leído; el casado de impuestos con el catálogo y la validación aritmética corren en Procesando) | C | Senior | 56 h |
| Paso 2 de extracción — modelo de IA que contrasta los campos del perfil de extracción (global, por sociedad y por proveedor, con herencia) y los de baja confianza; localizador y código de agencia no los nombra el producto: los define la extensión del cliente como campos personalizados | C | Senior | 24 h |
| Identificación programática de proveedor (CIF) y sociedad (CIF cliente) | C | Senior | 8 h |
| Control de duplicados NIF + nº — motivo «Duplicada» (pasa a En revisión), aviso a los contactos de la sociedad y acción «Aceptar duplicada»; no hay bloqueo duro | C | Junior | 8 h |
| Ingesta desde buzón de correo por sociedad — Graph API/IMAP, adjuntos PDF/JPG/PNG, marcado de procesados, salud de credenciales | C | Senior | 24 h |
| Pantalla de detalle y edición — cabecera, grid de líneas, selector de impuestos, totales, visor, bloqueo tras envío | C · T6 | Senior | 56 h |
| Sincronización proveedores SAP — OData, cron, delta, asignación a sociedades | C | Senior | 32 h |
| Spike de descubrimiento de API SAP/BTP | C | Senior | 16 h |
| F12 · Envío a SAP — conector, payload cabecera+líneas+impuestos, acuse, reintentos, consolidación CIF | C | Senior | 40 h |
| Registro de trazabilidad — estados, acciones ejecutadas, envíos SAP | C | Junior | 8 h |
| Notificaciones por sociedad — catálogo de avisos vía Mailer | C | Junior | 8 h |
| Reenvío de PDF por correo (acción del motor, sobre Mailer) | C | Junior | 4 h |
| Archivado a SFTP por sociedad — manejador del evento de envío; el portal publica el archivado como puerto neutro (códigos de proveedor y sociedad, código de forma de pago, fichero) y el adaptador SFTP del cliente decide la estructura de carpetas | C | Junior | 16 h |
| Subtotal Fase 1 (desarrollo) |  | 71 JT | 568 h |

### 5.3. Fase 2 — Administración y ampliaciones

| Pieza | Bucket | Perfil | Horas |
| --- | --- | --- | --- |
| Panel de administración del motor de reglas (composición visual) | C · T5 | Senior | 40 h |
| APIs adicionales de gestión de reglas | A+C | Junior | 8 h |
| Motor de reglas — acciones avanzadas y encadenado | C | Senior | 16 h |
| Extracción IA — campos personalizados avanzados (configuración) | C | Junior | 16 h |
| Hardening y optimización de volumen | C | Senior | 16 h |
| Subtotal Fase 2 (desarrollo) |  | 12 JT | 96 h |

### 5.4. Resumen del proyecto

Los subtotales por fase son esfuerzo de desarrollo. Sobre ese desarrollo se añaden el coeficiente de gestión del 25 % y la partida de UAT. El margen comercial y el coste de plataforma se aplican aparte, en la propuesta económica.

| Concepto | Horas | JT aprox. |
| --- | --- | --- |
| Fase 1 — desarrollo | 568 h | ≈ 71 JT |
| Fase 2 — desarrollo | 96 h | 12 JT |
| Subtotal desarrollo | 664 h | 83 JT |
| Coeficiente de gestión (25 %) | 166 h | ≈ 20,8 JT |
| UAT (4 JT junior + 1 JT senior) | 40 h | 5 JT |
| TOTAL PROYECTO PRINCIPAL | 870 h | ≈ 108,8 JT |

*Con un equipo de 1 senior + 1 junior en paralelo, ~108,8 JT equivalen aproximadamente a 11 semanas de calendario, sujeto a la disponibilidad de accesos de terceros (Azure, API de SAP/BTP, buzones de correo y SFTP de archivado de las sociedades). Respecto a la versión anterior del PRD (475 h), el alcance crece por la incorporación del envío a SAP, la pantalla de edición con impuestos multi-país, la extracción de líneas, la máquina de estados configurable y la configuración por sociedad.*

Reparto por bucket (desarrollo, sin coeficiente):

- **Bucket A (generado):** 184 h — módulos CRUD de Facturas, Líneas, Reglas, Proveedores, Sociedades, Contactos, Impuestos, Posiciones fiscales, Estados, Buzones, pivote Proveedor–Sociedad y setup.
- **Bucket B (plataforma):** coste marginal — IAM, Queue Manager, Storage, Mailer y utilidades de integración ya construidos.
- **Bucket C (custom):** ~480 h — motor de reglas, máquina de estados, extracción IA y localizador, ingesta por correo, pantalla de edición, sincronización y envío a SAP, trazabilidad, notificaciones, archivado y ampliaciones de Fase 2. Aquí está el verdadero coste del proyecto.

#### Reparto de horas por perfil

Distribución del esfuerzo total entre los dos perfiles, incluyendo desarrollo, coeficiente de gestión y UAT.

| Concepto | Senior | Junior | Total |
| --- | --- | --- | --- |
| Desarrollo | 428 h | 236 h | 664 h |
| Coeficiente de gestión (25 %) | 107 h | 59 h | 166 h |
| UAT | 8 h | 32 h | 40 h |
| TOTAL | 543 h | 327 h | 870 h |

*En jornadas: ~67,9 JT de senior y ~40,9 JT de junior. El reparto total es aproximadamente 62 % senior / 38 % junior.*

¿Por qué el senior soporta más carga que el junior? Aurora Catalyst genera automáticamente el CRUD —entidades, APIs y pantallas de listado y detalle—, que es el trabajo que tradicionalmente absorbe a un perfil junior. Al desaparecer ese volumen, el proyecto se concentra en lo que la plataforma no cubre: motor de reglas, máquina de estados, extracción con IA, integraciones con SAP, correo y SFTP y la pantalla de edición a medida. Ese trabajo es lógica de negocio, diseño e integración, y recae en el senior. Al junior le quedan la generación y ajuste de los módulos CRUD (que en esta versión son más numerosos), las piezas de menor complejidad y la mayor parte de las UAT. Sin una plataforma como Catalyst el reparto se acercaría al 50/50.

![Figura 2. Distribución de esfuerzo por perfil: evolución semanal aproximada (arriba) y reparto exacto por fase y partida (abajo).](esfuerzo_perfil_IAG7.png)

*Figura 2. Distribución de esfuerzo por perfil: evolución semanal aproximada (arriba) y reparto exacto por fase y partida (abajo).*

## 6. Preparación para el evolutivo de aprobación

El flujo de aprobación de facturas previo al envío a SAP no forma parte de este alcance, pero el diseño lo deja preparado para incorporarlo sin rehacer nada:

- La máquina de estados es configurable, pero un gate de aprobación no se añade solo con configuración: la configuración inicial ya declara un estado de la categoría espera («Bloqueada»), reservado a la retención; la tabla de negocio no ofrece «mover a estado» y la acción «Aprobar» solo mueve de Procesando a Aprobada, así que hace falta una acción nueva de motor o un cambio de código.
- El motor de reglas dispone de las acciones «aprobar», «retener» y «revisar», por lo que las políticas de qué facturas requieren aprobación podrán expresarse como reglas.
- El registro de trazabilidad recoge quién cambia cada estado y cuándo; la aprobación se apoyará en ese mismo registro. El historial de la máquina guarda cuenta, fecha y si el cambio fue automático; la línea de tiempo de la factura lo muestra junto con las acciones de reglas.
- Los contactos por sociedad y el catálogo de avisos permitirán notificar a los aprobadores sin nueva infraestructura de correo, pero el catálogo de avisos es cerrado (7 tipos): un aviso de aprobación exige añadir un tipo nuevo al catálogo.
- La pantalla de detalle será la misma que usará el aprobador para revisar la factura antes de validarla.

## 7. Riesgos y dependencias

- **API de SAP/BTP:** spike hecho: el envío va a una app BTP del cliente (POST de una factura por llamada, token OAuth2 de cliente). Conector construido.
- **Impuestos multi-país:** la corrección del casado automático depende de la calidad del catálogo inicial (países e impuestos). Un catálogo incompleto envía facturas a revisión de forma innecesaria.
- **Extracción de líneas y localizador:** requieren facturas reales representativas de cada proveedor relevante; la precisión se alcanza por iteración. El localizador y el código de agencia ya están definidos como campos personalizados del cliente.
- **Accesos de terceros:** credenciales de Azure, de la API de SAP/BTP, de los buzones de correo (permisos de aplicación en Microsoft 365) y del SFTP de archivado de cada sociedad condicionan el arranque y el calendario con independencia del esfuerzo.
- **Volumetría:** el alto volumen exige validar pronto colas, archivado y rendimiento del listado. Validación de volumen hecha.
- **Cumplimiento (ENS):** se incorporan consideraciones del Esquema Nacional de Seguridad; una certificación o auditoría formal no está incluida.
- **Webhooks salientes:** no implementados en la plataforma; cualquier integración que los exija sería desarrollo nuevo no contemplado.
- **Pantallas de producto a medida:** las pantallas generadas son de back-office; salvo la de detalle y edición, una experiencia con branding fuerte elevaría la estimación.
- **UAT:** la partida de 5 JT se mantiene de la versión anterior; con el alcance ampliado conviene valorar 6 + 2 JT.

## 8. Próximos pasos

- Validar este PRD con IAG7 y actualizar la propuesta económica al nuevo alcance.
- Ejecutar el spike de descubrimiento de la API de SAP/BTP para cerrar el diseño del conector (hecho, T-158).
- Catálogo inicial de países, impuestos y posiciones fiscales: acordado y sembrado (T-213, ES/PT/IT con 84 impuestos). Quedan fuera, por no estar validados: IPSI, IGIC 9,5/15/20, retención profesional de Portugal, reducido de Madeira, OSS, importación con DUA e intracomunitario sin VIES.
- Acordar los buzones de recepción y la estructura de carpetas del SFTP de archivado (estructura hecha: la implementa el adaptador SFTP del cliente, con año, mes, proveedor, sociedad y nivel opcional por forma de pago).
- Asegurar los accesos a Azure, SAP/BTP, buzones y SFTP de archivado de las sociedades antes del arranque.
- Revisar el PRD independiente del evolutivo de aprobación si se decide abordarlo.
