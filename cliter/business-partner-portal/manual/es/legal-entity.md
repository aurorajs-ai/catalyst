---
route: /business-partner-portal/legal-entity
---

# Sociedades

Una sociedad es una compañía del grupo que recibe facturas de proveedor. Esta pantalla guarda su identidad fiscal, su dirección, el buzón de correo por el que llegan las facturas, las tolerancias de redondeo de sus controles el perfil de extracción propio de la sociedad, sus partners y los contactos que reciben los avisos. La usan las personas que administran el portal.

## Consultar las sociedades

Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

Además de los datos de la sociedad, la lista muestra el **Buzón** vinculado y la columna **Configuración completa**, que indica si la sociedad tiene todo lo necesario para recibir facturas por correo. Esa columna no se puede ordenar ni filtrar. Si no hay resultados, aparece «No se encontraron sociedades.»

## Crear y editar una sociedad

Para abrir el formulario y guardarlo, consulta [Formularios](/manual/general.03-formularios).

El formulario de una sociedad ya creada tiene cuatro pestañas, en este orden: **Detalle de la sociedad**, **Contactos**, **Partners** y **Campos de extracción de la sociedad**. Al crear una sociedad solo aparece **Detalle de la sociedad**; las otras tres se abren al editar una sociedad ya creada.

**Detalle de la sociedad** reúne los campos en tres grupos. Los marcados con asterisco son obligatorios.

### Identificación

| Campo | Qué escribir |
| --- | --- |
| **Código** * | Código propio de la sociedad. Máximo 64 caracteres. No puede repetirse. |
| **Código de sociedad SAP** | El código de la sociedad en el ERP. Máximo 64 caracteres. Sin él, la sociedad no recibe facturas por correo. |
| **NIF/CIF** * | Identificación fiscal. Máximo 64 caracteres. |
| **Nombre** * | Nombre corto. Máximo 128 caracteres. |
| **Número de registro** | Registro mercantil. Máximo 64 caracteres. |
| **Razón social** | Nombre legal completo. Máximo 255 caracteres. |

### Dirección

| Campo | Qué escribir |
| --- | --- |
| **Dirección (línea 1)**, **Dirección (línea 2)**, **Ciudad**, **Código postal** | Dirección legal. |
| **País** * | Se elige de la lista. |
| **Provincia / Estado**, **Comarca / Distrito**, **Municipio** | Divisiones administrativas, opcionales. |

### Configuración

| Campo | Qué escribir |
| --- | --- |
| **Buzón** | Buzón de recepción de facturas. Consulta [Vincular un buzón de recepción](/manual/business-partner-portal.legal-entity#business-partner-portal.legal-entity.vincular-un-buzon-de-recepcion). |
| **Enviar con impuestos sin casar** | Interruptor. Por defecto una factura con una fila de impuesto que no coincide con ningún impuesto del catálogo del país del proveedor va a revisión manual. Actívalo si el ERP de destino calcula el indicador de impuesto por sí mismo y no necesita esa coincidencia: las facturas de esta sociedad se enviarán igualmente. Está pensada para proveedores cuyos datos no son lo bastante precisos para situarlos fiscalmente (por ejemplo, sin dirección de facturación activa o sin región), de modo que sus impuestos no encuentran coincidencia en el catálogo. Cubre solo las filas sin ningún candidato; las que coinciden con varios impuestos las rige la opción siguiente. El icono «i» junto al nombre resume qué cubre. Una diferencia en las cuotas o en las sumas del documento manda la factura a revisión siempre. |
| **Enviar con impuestos ambiguos** | Interruptor. Por defecto una factura con una fila de impuesto que coincide con dos o más impuestos del catálogo del país del proveedor va a revisión manual. Actívalo si el ERP de destino calcula el indicador de impuesto por sí mismo: las facturas de esta sociedad se enviarán igualmente, y la fila llega al ERP sin código de impuesto. Es independiente de la opción anterior: ninguna cubre el caso de la otra. El icono «i» junto al nombre resume qué cubre. Una diferencia en las cuotas o en las sumas del documento manda la factura a revisión siempre. |
| **Tolerancia por fila de impuesto** * | Diferencia de redondeo, en la moneda de la factura, que se acepta al comprobar cada fila de impuesto (cuota = base por tipo). Valor inicial: `0.02`. |
| **Tolerancia en las sumas del documento** * | Diferencia de redondeo, en la moneda de la factura, que se acepta al comprobar las sumas del documento. Es mayor que la anterior porque el redondeo se acumula entre líneas. Valor inicial: `0.10`. |
| **Activa** | Una sociedad inactiva no recibe facturas por correo. |

Si tu instalación define campos personalizados para las sociedades, aparecen en el mismo formulario, a veces en pestañas aparte. Consulta [Definiciones de campos personalizados](/manual/tools.custom-field-definition).

Al guardar, la sociedad aparece en la lista.

## Vincular un buzón de recepción

El campo **Buzón** elige, del catálogo de buzones de la plataforma, el que recibe las facturas de esta sociedad. Solo se ofrecen los buzones que tienen configurada una entrada de correo. Cada buzón sirve a una sola sociedad: la plataforma archiva todo el correo de la bandeja de entrada bajo la sociedad que lo lee, y compartirlo mezclaría las facturas. La sociedad no guarda contraseñas ni datos de conexión: se configuran en el buzón. Consulta [Buzones](/manual/tools.mailbox).

Una sociedad sin buzón no recibe facturas por correo.

## Entender si la configuración está completa

La plataforma lee el correo de una sociedad solo si está **Activa**, tiene **Código de sociedad SAP** y tiene un buzón vinculado con la entrada de correo configurada y sin error de conexión.

Si falta algo, al editar la sociedad aparece el aviso **Configuración incompleta**, con una línea por cada problema:

| Mensaje | Qué hacer |
| --- | --- |
| Falta el código de sociedad SAP. | Rellena **Código de sociedad SAP**. |
| No hay ningún buzón de recepción vinculado. | Elige un **Buzón**. |
| El buzón vinculado tiene un error de conexión: su proveedor rechazó las credenciales o su última prueba falló. | Corrige el buzón en el catálogo de buzones y vuelve a probarlo. |
| El buzón vinculado no tiene configurada la conexión de entrada. | Configura la entrada del buzón en el catálogo de buzones. |

Cuando el proveedor de correo rechaza las credenciales del buzón, la plataforma deja de leerlo y avisa por correo a los [contactos de la sociedad](/manual/business-partner-portal.legal-entity#business-partner-portal.legal-entity.gestionar-los-contactos-de-la-sociedad) suscritos al aviso **Incomplete Legal Entity Configuration**.

El aviso no aparece en una sociedad nueva, y desaparece al guardar los cambios que corrigen el problema o al corregir el buzón.

## Probar la conexión del buzón

Al editar una sociedad, el botón **Probar conexión del buzón** comprueba que la plataforma puede entrar en el buzón vinculado.

1. Guarda antes los cambios pendientes: la prueba usa lo guardado, y el botón se desactiva mientras haya cambios sin guardar.
2. Pulsa **Probar conexión del buzón**.

El resultado aparece como mensaje:

- «La conexión con el buzón funciona.» La conexión es correcta.
- «La conexión con el buzón funciona. La prueba ha creado la carpeta que faltaba: …» La prueba ha creado la carpeta de facturas procesadas dentro de la bandeja de entrada, que el flujo necesita.
- «La conexión con el buzón ha fallado: …», seguido del motivo: la sociedad no tiene buzón vinculado, el buzón no tiene entrada configurada o está en error de conexión (corrígelo en el catálogo de buzones), el proveedor ha rechazado las credenciales, no se ha podido alcanzar el buzón, falta la bandeja de entrada o no se ha podido crear la carpeta de procesados, o el proveedor no está disponible o ha dado una respuesta inesperada.

Esta prueba no cambia el estado del buzón en el catálogo; para eso está la prueba del propio buzón. Consulta [Buzones](/manual/tools.mailbox).

## Probar la conexión del archivo

El botón **Probar conexión del archivo** solo aparece al editar una sociedad, y solo si tu instalación archiva las facturas enviadas. Se usa igual que el anterior: guarda antes los cambios pendientes y pulsa el botón. El mensaje indica «La conexión con el archivo funciona.» o «La conexión con el archivo ha fallado: …» con su motivo (archivado no habilitado, configuración todavía incompleta, credenciales rechazadas, servidor inalcanzable, clave del servidor distinta de la guardada o no se ha podido guardar el fichero de prueba).

Si la prueba funciona, las facturas de la sociedad que quedaron sin archivar mientras la conexión fallaba se archivan de nuevo.

## Gestionar los contactos de la sociedad

<!-- nav: business-partner-portal.legal-entity.Contacts -->

Un contacto es una persona que recibe por correo los avisos del tratamiento de facturas de la sociedad. Cada contacto pertenece a una sola sociedad. Se gestionan desde la pestaña **Contactos** de la sociedad: no hay una pantalla aparte en el menú.

La pestaña muestra los contactos de la sociedad con su **Nombre**, su **Correo electrónico**, su **Idioma**, sus **Tipos de aviso** y si está **Activo**. Para buscar, filtrar y elegir columnas, consulta [Listados](/manual/general.02-listados). Si no hay resultados, aparece «No se encontraron contactos de sociedad.»

### Crear o editar un contacto

Para abrir el formulario de un contacto y guardarlo, consulta [Formularios](/manual/general.03-formularios). El formulario se abre en una ventana; el contacto queda en la sociedad que estás editando y no se cambia de sociedad desde el formulario. Los campos marcados con asterisco son obligatorios.

1. En la pestaña **Contactos**, pulsa **Nuevo Contacto de sociedad**, o abre uno existente desde su menú de fila con **Editar**.
2. Escribe el **Nombre** *. Máximo 128 caracteres.
3. Escribe el **Correo electrónico** *: la dirección donde llegan los avisos. Máximo 128 caracteres.
4. Elige el **Idioma** en que el contacto recibe los avisos. Si no eliges ninguno, se usa el idioma por defecto de la plataforma.
5. Elige los **Tipos de aviso** a los que se suscribe. Puedes elegir varios; la lista muestra el primero y cuántos más hay. Sin ningún tipo, el contacto no recibe avisos.
6. Activa o desactiva **Activo**.
7. Pulsa **Guardar**.

El contacto aparece en la pestaña.

## Elegir los tipos de aviso

Cada tipo de aviso se envía en un momento concreto del tratamiento de las facturas de la sociedad. Las etiquetas aparecen tal como las muestra la pantalla.

| Tipo de aviso | Cuándo se envía |
| --- | --- |
| Duplicate Invoice | Una factura pasa a revisión por estar duplicada. |
| Blocked Without Supplier | Una factura pasa a revisión porque no se ha podido asignar un proveedor. |
| Invoice In Review | Una factura pasa a revisión por un motivo que no tiene aviso propio. |
| Sap Send Error | Falla el envío de una factura al ERP. |
| Hold Released | Se libera la retención de una factura. |
| Incomplete Legal Entity Configuration | La plataforma no puede leer el buzón de la sociedad porque su proveedor de correo ha rechazado las credenciales, o no puede archivar las facturas de la sociedad por un problema de conexión con el archivo. No se repite por cada factura. Consulta [Probar la conexión del buzón](/manual/business-partner-portal.legal-entity#business-partner-portal.legal-entity.probar-la-conexion-del-buzon). |
| CIF de proveedor no coincide | Una factura pasa a revisión porque el CIF del proveedor leído en ella no coincide con el del proveedor asignado. |

Cuando se produce un hecho de estos, la plataforma envía un correo a cada contacto **Activo** de esa sociedad suscrito a ese tipo de aviso, uno por contacto y en su **Idioma**. Un contacto desactivado no recibe nada, pero se conserva. Si un correo no puede entregarse, el tratamiento de la factura continúa sin él.

## Desactivar un contacto

1. En la pestaña **Contactos**, abre el contacto y desactiva **Activo**.
2. Pulsa **Guardar**.

El contacto deja de recibir avisos y sigue en la pestaña, para que puedas reactivarlo. Para eliminar un contacto, consulta [Listados](/manual/general.02-listados).

## Configurar el perfil de extracción de la sociedad

La pestaña **Campos de extracción de la sociedad** es el nivel de sociedad del perfil de extracción: para cada campo del diccionario, la sociedad puede decidir si es obligatorio, añadir un contexto y fijar sus valores admitidos. Una fila de la sociedad sustituye entera a la fila global del mismo campo. Para entender qué nivel manda, consulta [Entender los tres niveles del perfil](/manual/business-partner-portal.extraction-template-field).

La tabla muestra **Campo de extracción**, **Obligatorio**, **Contexto** y **Valores admitidos**. Para buscar, filtrar y elegir columnas, consulta [Listados](/manual/general.02-listados).

1. Pulsa **Nuevo Campo de extracción de la sociedad**.
2. Elige el **Campo de extracción** *. Cada opción muestra su código y entre paréntesis su ámbito y su origen. Una sociedad solo puede tener una fila por campo.
3. El formulario se rellena con los valores de la configuración global de ese campo, como punto de partida. No queda enlazado a ella: cambia lo que necesites.
4. Activa **Obligatorio** si la factura no está completa sin este campo.
5. Escribe el **Contexto**: instrucciones adicionales para ayudar en la extracción de este campo en las facturas de esta sociedad.
6. Añade los **Valores admitidos**: los valores que el campo suele tomar. Cada valor admite hasta 128 caracteres.
7. Pulsa **Crear**.

La fila aparece en la tabla. Para cambiarla, ábrela desde su menú de fila con **Editar**: el **Campo de extracción** ya no se puede cambiar; si te equivocas, elimina la fila y crea otra. **Eliminar** devuelve el campo a la configuración global.

## Vincular partners a la sociedad

La pestaña **Partners** muestra los partners vinculados a la sociedad. Con **Vincular** eliges los que quieres añadir y con **Desvincular** o **Desvincular seleccionados** los retiras. Consulta [Partners](/manual/business-partner-portal.business-partner).

## Preparar una sociedad para recibir facturas

<!-- process: set-up-legal-entity -->

Este recorrido deja una sociedad lista para recibir facturas por correo y para avisar a sus contactos.

1. [Crea la sociedad](/manual/business-partner-portal.legal-entity#business-partner-portal.legal-entity.crear-y-editar-una-sociedad) con su identidad fiscal y su **Código de sociedad SAP**.
2. [Vincula un buzón](/manual/business-partner-portal.legal-entity#business-partner-portal.legal-entity.vincular-un-buzon-de-recepcion). El buzón se configura antes en [Buzones](/manual/tools.mailbox).
3. [Comprueba que la configuración está completa](/manual/business-partner-portal.legal-entity#business-partner-portal.legal-entity.entender-si-la-configuracion-esta-completa) y [prueba la conexión del buzón](/manual/business-partner-portal.legal-entity#business-partner-portal.legal-entity.probar-la-conexion-del-buzon).
4. Añade los contactos en la pestaña **Contactos** de la sociedad y [elige qué avisos recibe cada uno](/manual/business-partner-portal.legal-entity#business-partner-portal.legal-entity.elegir-los-tipos-de-aviso) (paso opcional).

Desde ese momento, los documentos que lleguen al buzón se convierten en facturas; el recorrido sigue en [Facturas de compra](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.revisar-una-factura-recibida-de-un-proveedor).
