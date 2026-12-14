---
route: /business-partner-portal/purchase-invoice-header
---

# Facturas de compra

Aquí se ven todas las facturas que reciben las sociedades, en cualquier fase del recorrido: desde que se leen del documento hasta que se envían al ERP y se archivan. La lista funciona además como cola de trabajo: las facturas que necesitan a una persona están en estado de revisión o de error, y desde la pantalla de revisión se corrigen, se reprocesan o se descartan. Las facturas no se crean a mano en esta pantalla: nacen de un [documento de proveedor](/manual/business-partner-portal.supplier-document) que se lee automáticamente.

## Consultar las facturas y sus estados

Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra una fila por factura. Estas son las columnas que más se usan:

| Columna | Qué muestra |
| --- | --- |
| **Número de factura** | El número interno que la aplicación asigna a la factura (año y correlativo). No se puede cambiar. |
| **Estado** | Una bolita del color del estado y su nombre. |
| **Estado en el ERP** | El estado contable que SAP informa de una factura enviada, con su color, también como etiqueta en la cabecera de la factura; no cambia el **Estado** y está vacío hasta que SAP informa de la factura. |
| **Categoría del estado** | El grupo al que pertenece el estado. |
| **Número de factura del proveedor** | El número que figura en el documento. |
| **Partner** y **Sociedad** | El proveedor y la sociedad a la que se factura. |
| **Documento origen** | El número del documento de proveedor del que sale la factura. |

El resto de columnas (fechas, importes, datos fiscales, notas) se activan desde el selector de columnas.

### Estados

El estado dice en qué fase está la factura. Los nombres y los colores los define quien administra el flujo de trabajo en [Estados](/manual/automation.state-machine-state), así que en tu aplicación pueden diferir de los que se indican aquí, que son los iniciales.

| Estado | Color inicial | Qué significa | Qué puedes hacer |
| --- | --- | --- | --- |
| Received | Gris | La factura acaba de entrar y se está leyendo. | Esperar. |
| Extending | Turquesa | Se está haciendo una segunda lectura del documento para completar datos y, en una factura dudosa, revisar la duda. | Esperar. |
| Extracted | Azul claro | La lectura ha terminado y la factura espera su turno para revisarse. | Esperar. |
| Processing | Índigo | La aplicación está comprobando proveedor, sociedad, campos obligatorios, duplicados e impuestos. | Esperar. |
| In review | Ámbar | Hay algo que una persona debe revisar. Las incidencias dicen qué. | Corregir, **Reprocesar** o **Aceptar duplicada**. |
| Blocked | Amarillo | La factura está retenida a propósito durante unos días. | **Liberar retención**. |
| Approved | Verde | La factura ha superado los controles y se enviará al ERP. | Esperar. |
| Sent | Azul | El ERP ha confirmado la recepción. | Solo consultar. |
| Archived | Gris oscuro | Enviada y con su documento archivado. | Solo consultar. |
| Error | Rojo | Algo falló al leer, procesar o enviar la factura. | Corregir o **Reprocesar**. |

Las categorías iniciales son **Entry**, **Review**, **Waiting**, **Ready to send**, **Sent**, **Error** y **Archived**. Sirven para agrupar: filtrar por **Categoría del estado** igual a «Review» muestra de una vez todas las facturas que esperan a una persona, aunque estén en estados distintos.

### Ver solo las facturas que necesitan atención

1. Pulsa **Filtros**.
2. Pulsa **Añadir filtro**, elige **Categoría del estado** y escribe `Review`.

La lista queda reducida a las facturas que esperan a una persona. Para ver las que fallaron, cambia el valor a `Error`: los filtros activos se combinan y deben cumplirse todos, así que dos filtros sobre la misma columna no suman resultados.

## Abrir la pantalla de revisión

1. En la fila de la factura, abre el menú de la fila (**Abrir menú**).
2. Pulsa **Editar**.

Se abre la pantalla **Factura de compra**, siempre en modo lectura. Arriba aparecen el número de la factura, su estado y, a la derecha, los botones de lo que puedes hacer con ella en ese estado. Debajo, la pantalla se divide en dos paneles que puedes ensanchar o estrechar arrastrando la barra del medio:

- A la izquierda, la factura: las **Incidencias** si las hay, la comprobación de los NIF, **Detalles de la factura de compra**, **Datos fiscales de la factura**, **Líneas**, **Desglose de impuestos y totales**, los **Campos personalizados** si existen y la **Traza**.
- A la derecha, el documento original, para comparar lo que se leyó con lo que dice el papel.

Los iconos de información junto a los títulos de cada sección explican su contenido al pasar el ratón por encima.

Con esta pantalla abierta, puedes preguntar al [asistente](/manual/general.04-asistente) por la factura: por qué no puedes aceptar la revisión, qué incidencias tiene o qué línea muestra un aviso. Responde con lo que la pantalla muestra, solo de esta factura; no pulsa ningún botón por ti.

## Entender las incidencias

El estado dice dónde está la factura y las **Incidencias** dicen por qué está ahí. Aparecen como etiquetas ámbar bajo la cabecera. Una factura puede tener varias a la vez, pero siempre del mismo estado: las de revisión no conviven con las de error.

| Incidencia | Qué significa | Qué hacer |
| --- | --- | --- |
| El NIF del proveedor no coincide | El NIF del proveedor leído en el documento no corresponde a ningún proveedor conocido, o no coincide con el del proveedor que subió la factura. La factura se queda sin proveedor. | Mira el aviso rojo de NIF (véase [Comprobar los NIF](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.comprobar-los-nif)). Si el NIF del documento es erróneo, corrígelo con **Modificar**. Si el proveedor aún no existe, da de alta un partner de tipo proveedor en [Partners](/manual/business-partner-portal.business-partner): al guardarlo con ese NIF, la factura vuelve sola al flujo. |
| NIF del cliente sin sociedad | El NIF del cliente leído en el documento no corresponde a ninguna sociedad. | En **Modificar**, elige la **Sociedad** correcta, guarda y pulsa **Reprocesar**. Si la sociedad no existe, revisa las [Sociedades](/manual/business-partner-portal.legal-entity). |
| Varios proveedores | El NIF leído coincide con más de un proveedor y la aplicación no puede decidir cuál es. | En **Modificar**, elige el **Proveedor** correcto, guarda y pulsa **Reprocesar**. |
| Sin proveedor | No se ha podido identificar al proveedor de la factura. | Elige el **Proveedor** en **Modificar**, guarda y pulsa **Reprocesar**. Si el proveedor se da de alta después con el mismo NIF, la factura se libera sola. |
| Faltan campos obligatorios | Falta algún campo que el perfil de extracción del proveedor exige (véase [plantilla de extracción](/manual/business-partner-portal.extraction-template-field)). | Revisa la **Traza**, completa el dato en **Modificar**, guarda y pulsa **Reprocesar**. |
| Error de impuestos | Algún impuesto leído no está en el catálogo del país del proveedor (el de su dirección de facturación), encaja con varios, o los importes no cuadran; los dos primeros casos no dan error si la sociedad tiene activa la opción de envío correspondiente. Si el proveedor no tiene dirección de facturación, o su país no tiene impuestos dados de alta, todos los impuestos de la factura quedan sin casar. | Revisa las líneas y el desglose: elige los impuestos correctos en **Seleccionar impuestos**, guarda y pulsa **Reprocesar**. Si falta el impuesto, créalo o corrígelo en el catálogo fiscal del país del proveedor; si el proveedor no tiene dirección de facturación (o le falta el país), complétala en los datos del proveedor. Después pulsa **Reprocesar**. |
| Duplicada | Ya existe otra factura anterior con el mismo NIF de proveedor y el mismo número de factura del proveedor. | Si el número o el proveedor están mal, corrígelos, guarda y pulsa **Reprocesar**. Si de verdad debe seguir adelante, pulsa **Aceptar duplicada**. |
| Documento dudoso | La aplicación dudó de la lectura: falta un dato clave (número, fecha o importe total), las cifras no cuadran o la lectura pidió revisión. Una segunda lectura propone correcciones y, si resuelve todos los motivos, la factura sigue sola sin esta incidencia. | Mira los motivos y los valores que ha cambiado la segunda lectura (véase [Revisar los motivos de la duda](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.revisar-los-motivos-de-la-duda)) y el documento. Si no es una factura, elimina la factura. Si lo es, corrige lo que haga falta y pulsa **Reprocesar**. Si ya has comprobado los datos clave contra el documento y la factura tiene proveedor, puedes pulsar **Aceptar revisión** (véase [Aceptar la revisión de un documento dudoso](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.aceptar-la-revision-de-un-documento-dudoso)). |
| Extracción fallida | Falló la lectura de la factura o el guardado de alguno de sus valores. | Revisa la **Traza**, corrige los datos y pulsa **Reprocesar**. |
| Ampliación fallida | La segunda lectura del documento no se pudo completar. | Pulsa **Reprocesar**: repite solo esa segunda lectura. |
| Revisión por regla | Una regla configurada mandó la factura a revisión. | Revisa la factura y pulsa **Reprocesar** cuando esté lista. Si la regla no tiene sentido, quien administra las [reglas](/manual/automation.rules-engine-definition) puede ajustarla. |
| Retenida | Una regla retiene la factura durante unos días antes de aprobarla. | Espera a que termine la retención o pulsa **Liberar retención**. |
| Tiempo de espera agotado | La factura llevaba demasiado tiempo sin avanzar y pasó a error. | Pulsa **Reprocesar**. |
| Error al enviar al ERP | El ERP rechazó la factura o no se pudo enviarla. | Revisa la **Traza** para ver el motivo, corrige si hace falta y pulsa **Reprocesar**: la factura vuelve a pasar por todos los controles antes de poder enviarse. |
| Archivado fallido | La factura ya se envió, pero no se pudo archivar su documento. Sigue en estado enviada. | No hay nada que hacer en esta pantalla: la incidencia desaparece cuando el archivado se completa. |

Corregir una factura y guardar no quita las incidencias ni cambia el estado: es **Reprocesar** quien vuelve a ejecutar los controles.

## Comprobar los NIF

Encima de los detalles, la pantalla compara los NIF leídos en el documento con los de los datos maestros. Se actualiza mientras corriges la factura.

- Si el NIF del proveedor coincide, aparece una línea gris: «NIF del proveedor: leído … , maestro …».
- Si no coincide, aparece un aviso rojo: «El NIF del proveedor leído en el documento (…) no coincide con el NIF del proveedor seleccionado (…).». Comprueba cuál de los dos es el correcto.
- Lo mismo se aplica al cliente: una línea gris «NIF de la sociedad: leído …, maestro …» si coincide, y un aviso rojo si el NIF leído no coincide con el de la sociedad o no corresponde a ninguna: «… no coincide con ninguna sociedad. Selecciona la sociedad de la factura.».

Dos NIF se consideran el mismo aunque uno lleve el prefijo del país y el otro no.

## Revisar las líneas y el desglose de impuestos

La sección **Líneas** muestra, por cada línea del documento, su **Descripción**, su **Cantidad**, su **Precio unitario**, su descuento (**Dto. %** e **Importe dto.**), sus **Impuestos** y su **Importe**. Bajo la descripción aparece, en gris, el código de producto cuando el documento lo traía. Si la factura no tiene líneas, aparece «Esta factura no tiene líneas.».

Las columnas de cantidad y precio aparecen cuando alguna línea tiene una cantidad distinta de 1 o un descuento, y las de descuento cuando alguna línea tiene descuento. El icono **Opciones de columnas** de la cabecera de la tabla muestra u oculta **Columnas de cantidad y precio** y **Columna de descuento**; la elección no se guarda. Mientras alguna línea tenga descuento, ninguna de las dos se puede ocultar, y las columnas de cantidad y precio tampoco se pueden ocultar mientras alguna línea tenga una cantidad distinta de 1; el propio control indica el motivo.

Los avisos de los impuestos de las líneas no se repiten en cada línea: se reúnen en un recuadro rojo encima de la tabla, con una fila por causa (el impuesto, el motivo y a cuántas líneas afecta, por ejemplo «135 líneas»). En cada línea, la etiqueta del impuesto afectado se ve en rojo, con un icono de aviso; al pasar el ratón o enfocarla con el teclado muestra el motivo. La fila del recuadro expresa la causa en términos generales (por ejemplo «El importe del impuesto no cuadra con su base y su porcentaje.»), porque representa a muchas líneas; las cifras de cada línea aparecen en su etiqueta: un impuesto cuya cuota no coincide con la que resulta de la base y el porcentaje muestra «Esperado …, leído …».

Un impuesto leído del documento que no está en el catálogo de impuestos del país del proveedor aparece con una etiqueta roja y el motivo «Este impuesto se leyó del documento y no está en el catálogo de impuestos.», que el recuadro de avisos reúne en una sola fila con el número de líneas afectadas. Esa factura tendrá la incidencia **Error de impuestos** hasta que se elija un impuesto del catálogo.

La sección **Desglose de impuestos y totales** muestra una fila por impuesto, con su **Base imponible** y su **Cuota**, y debajo el **Subtotal**, el **Importe de impuestos** y el **Importe total**. Los importes los calcula la aplicación a partir de las líneas: no se teclean, salvo en el modo de cuotas manuales (véase [Corregir una factura](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.corregir-una-factura)). Un texto indica el modo en curso: **Cuotas automáticas** o **Cuotas manuales**. Las líneas se calculan con 4 decimales y el redondeo a céntimos se hace una sola vez, en cada fila del desglose; el **Subtotal** suma las bases de esas filas. Por eso, la suma de los importes de línea que ves en pantalla puede diferir en algún céntimo de la base de su impuesto, igual que en la factura del proveedor.

Los avisos del desglose no impiden guardar:

- «Esperado …, leído …» bajo un impuesto: la cuota que figura en el documento no es la que resulta de la base y el porcentaje.
- «El total calculado (…) no coincide con el total leído en el documento (…). Puedes guardar igualmente.»: la suma de la factura no cuadra con el total impreso. Comprueba las líneas y los impuestos.

## Consultar el documento origen

El panel derecho muestra el documento de proveedor del que salió la factura, con su **Número de documento** en la cabecera. Un PDF se abre en un visor con las miniaturas de las páginas; un JPG o PNG se muestra como imagen. Pulsa **Abrir documento** para verlo en otra pestaña. Los datos de ese documento se consultan en [Documentos de proveedor](/manual/business-partner-portal.supplier-document).

Si el archivo no se puede previsualizar, el panel dice «Este archivo no se puede previsualizar. Usa el botón para abrirlo.». Si no hay documento enlazado, aparece «Sin documento asociado», y si el documento no tiene archivo, «El documento vinculado no tiene archivo.». El enlace del archivo caduca a los pocos minutos y la pantalla lo renueva sola mientras la tienes abierta.

## Consultar la traza de una factura

La sección **Traza** cuenta todo lo que le ha ocurrido a la factura, de lo más reciente a lo más antiguo. Si aún no ha pasado nada, aparece «Todavía no ha ocurrido nada con esta factura.».

Cada entrada empieza con la fecha y hora y con quién la causó: el nombre y el usuario de la persona, **Sistema** cuando no actuó nadie, o **Usuario** cuando la cuenta de la persona ya no existe. Hay tres tipos de entrada:

- **Cambios de estado.** Muestran el estado de origen, una flecha y el de destino, con el texto **Automático** si lo hizo la aplicación o **Manual** si lo hizo una persona. La primera entrada de una factura muestra **Alta** en lugar del estado de origen.
- **Decisiones de las reglas.** Cada vez que se evalúan las reglas sobre la factura, una entrada cuenta qué decidieron. Su título dice qué reglas se evaluaron (**Reglas de la factura** o **Reglas de identificación del proveedor**). Debajo aparece cada acción que ejecutaron las reglas: la regla, la acción, su resultado (**Correcta**, **Fallida** o **Excluida**), sus parámetros y el mensaje de error si lo hubo. Si ninguna regla se cumplió, la entrada dice «Ninguna regla se ha cumplido.» y no lista ninguna acción.
- **Hechos.** Muestran el nombre del hecho.

Si el resultado de una acción es **Excluida**, la acción no se ejecutó porque otra acción de la misma evaluación la excluye: una aprobación no se ejecuta si en la misma evaluación hay una retención o una revisión. Si la retención falla, la factura sigue pendiente y la entrada muestra la retención como **Fallida** y la aprobación como **Excluida**.

Cada decisión de las reglas tiene un enlace **Por qué**, cerrado al principio. Púlsalo, o llega a él con el teclado y pulsa Intro, para ver todas las reglas que se evaluaron, se cumplieran o no. De cada regla verás sus condiciones: el campo, la comparación, el valor con el que se comparó, el valor que tenía la factura (o «no se pudo leer» si no se pudo obtener) y el resultado de la condición (**Cumplida**, **No cumplida** o **Error**, con su mensaje). La decisión queda tal como estaba cuando se evaluaron las reglas: si las reglas o la factura cambian después, las entradas pasadas no cambian.

| Hecho | Qué indica |
| --- | --- |
| Error de un manejador de extracción | Algo falló al terminar de leer la factura. La factura queda en revisión. |
| Datos del proveedor copiados / Datos de la sociedad copiados | Al asignar el proveedor o la sociedad se copiaron sus datos fiscales a la factura. |
| CIF de proveedor no coincide / CIF de cliente sin sociedad | Los NIF leídos no concuerdan con los datos maestros (véase [Comprobar los NIF](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.comprobar-los-nif)). |
| Impuesto sin casar con el catálogo / Impuesto ambiguo | Un impuesto leído no está en el catálogo del país del proveedor (o el proveedor no tiene dirección de facturación) o encaja con varios. |
| Cuota de impuesto no cuadra / Importes de la factura no cuadran | Una cuota o un total no coinciden con el cálculo, más allá de lo permitido. |
| Importes de línea con impuestos convertidos | El proveedor imprimió los importes con el impuesto incluido y se convirtieron a importes sin impuesto. |
| Porcentaje de impuesto deducido | El documento solo traía la cuota del impuesto y la aplicación dedujo el porcentaje. |
| Segundo paso de extracción solicitado / Campos leídos en el segundo paso de extracción | Se hizo una segunda lectura del documento y qué campos se leyeron. |
| Faltan campos obligatorios de extracción | Falta un dato que el perfil del proveedor exige. |
| Reenvío del PDF fallido | No se pudo reenviar el documento original a los buzones indicados por una regla. |
| Enviada al ERP / Envío al ERP fallido | El ERP confirmó la recepción, o rechazó o no pudo recibir la factura. |
| Archivada / Archivado fallido | El documento se guardó en el archivo de la sociedad, o no se pudo. |

El historial de movimientos de todas las máquinas también se puede consultar en [Historial de estados](/manual/automation.state-machine-history).

## Corregir una factura

Solo se edita una factura en estado de revisión o de error (o en otro estado de esas categorías). En cualquier otro estado el botón **Modificar** no aparece y la pantalla es de solo lectura.

1. Abre la factura y pulsa **Modificar**. Toda la factura pasa a edición a la vez y desaparecen los botones de **Reprocesar** y similares.
2. Corrige lo que haga falta:
   - **Número de factura del proveedor** y **Número de la factura original**, hasta 64 caracteres cada uno.
   - **Sociedad**. Al cambiarla, la lista de proveedores se acota a esa sociedad.
   - **Proveedor**. Solo se ofrecen los proveedores asignados a la sociedad elegida; escribe para buscar por nombre o NIF. Los impuestos disponibles son los del país de la dirección de facturación del proveedor; sin proveedor, o con un proveedor sin dirección de facturación, no se ofrece ningún impuesto.
   - **Tipo de operación**, **Forma de pago** (solo formas de pago de salida), **Fecha de factura**, **Fecha de registro**, **Fecha de vencimiento** y **Notas**.
   - Los **Campos personalizados**, si la sección existe (se definen en [Definiciones de campo personalizado](/manual/tools.custom-field-definition)).
   - La **Moneda** se muestra, pero no se edita.
3. En **Líneas**, ajusta cada línea:
   - Cambia la **Descripción** (obligatoria, hasta 510 caracteres), la **Cantidad** y el **Precio unitario** (obligatorios) y el descuento, en **Dto. %** o en **Importe dto.**: manda el último que escribas, y la aplicación calcula el otro.
   - El **Importe** de la línea no se escribe mientras se ven las columnas de cantidad y precio: es la cantidad por el precio menos el descuento, y se recalcula al dejar de teclear. Se muestra a céntimos, pero la aplicación lo calcula y lo guarda con 4 decimales. Si ocultas esas columnas (solo es posible con todas las cantidades en 1 y sin descuentos), el **Importe** se escribe: es el precio de la línea con cantidad 1 y sin descuento. Si después escribes un descuento, las columnas de cantidad y precio vuelven a mostrarse y el **Importe** vuelve a calcularse. Una línea que no cambias conserva los importes leídos del documento. Una línea nueva empieza con cantidad 1, precio 0 y sin descuento.
   - Pulsa **Seleccionar impuestos** y marca los impuestos de la línea. Para quitar un impuesto leído que no está en el catálogo, pulsa su ✕.
   - Pulsa **Añadir línea** para añadir una, **Eliminar línea** para borrarla, o arrastra el asa de la izquierda (o usa las flechas arriba y abajo) para reordenarlas.
   - Si hay campos personalizados de línea, pulsa el icono **Campos personalizados** de la fila para abrirlos.
4. Mira el **Desglose de impuestos y totales**: se recalcula al dejar de teclear. Si necesitas fijar las cuotas a mano, activa el interruptor **Cuotas automáticas** (cambia a **Cuotas manuales**) y escribe la **Cuota** de cada fila. Las filas de suplidos no se teclean: su cuota es su base.
5. Pulsa **Guardar**. La pantalla vuelve a modo lectura con lo que ha quedado guardado y muestra «Guardado correctamente».

Pulsa **Cancelar** en cualquier momento para descartar los cambios sin guardar. Si falta algún dato obligatorio, el formulario lo señala y no guarda; consulta [Formularios](/manual/general.03-formularios).

Al guardar, la aplicación solo guarda: no vuelve a comprobar la factura, no quita incidencias y no cambia su estado, ni siquiera si has elegido otro proveedor. Para que la factura siga su camino, pulsa después **Reprocesar**.

Al asignar un proveedor o una sociedad, sus datos fiscales (nombre, NIF y posición fiscal del proveedor; razón social y NIF de la sociedad) se copian a **Datos fiscales de la factura**. Esa sección no se edita: si más adelante cambia el proveedor o la sociedad en los datos maestros, la factura conserva los datos que copió.

## Reprocesar una factura

Reprocesar devuelve la factura al flujo: se vuelve a identificar el proveedor y la sociedad y se vuelven a hacer los controles con los datos actuales. Solo está disponible en estado de revisión o de error. Desde la pantalla de revisión:

1. Pulsa **Reprocesar**.
2. En el aviso «¿Reprocesar la factura?», que recuerda que se volverá a ejecutar la extracción y puede sobrescribir lo leído antes, pulsa **Reprocesar** para confirmar o **Cancelar** para dejarlo.

Aparece «Factura enviada a reprocesar» y la pantalla se actualiza con el estado en el que ha quedado. El resto del proceso sigue en segundo plano: vuelve a abrir la factura un rato después para ver el resultado. Desde la lista también se puede hacer: abre el menú de la fila (**Abrir menú**), pulsa **Reprocesar** y confirma igual.

Si la factura tenía **Ampliación fallida**, se repite solo la segunda lectura del documento; si no, se hace de nuevo la identificación y los controles. Para reprocesar hace falta que tu rol esté autorizado en esa transición del flujo (véase [Transiciones](/manual/automation.state-machine-transition)); si no lo está, la pantalla avisa del error y la factura no cambia.

## Aceptar una factura duplicada

El botón **Aceptar duplicada** solo aparece en una factura en revisión con la incidencia **Duplicada**.

1. Comprueba que la otra factura con el mismo NIF del proveedor y el mismo número no es la misma.
2. Pulsa **Aceptar duplicada**.

Aparece «Duplicada aceptada»: la factura vuelve al flujo y la siguiente comprobación de duplicados no la vuelve a marcar. Necesitas un rol autorizado en esa transición, como en **Reprocesar**.

## Revisar los motivos de la duda

Una factura con la incidencia **Documento dudoso** muestra, en la pantalla de revisión, un panel con:

- **Motivos**: uno por cada causa de la duda. Por ejemplo: la lectura pidió una revisión, no se pudo leer un dato clave, los totales no cuadran (con la base imponible, la cuota y el total leídos) o una operación propuesta no se cumple.
- **Valores cambiados**: una línea por cada dato que la segunda lectura cambió, con el nombre del campo, el valor anterior y el nuevo (por ejemplo, «Importe total: de 100 a 110»). Lo que la segunda lectura solo confirmó, sin cambiarlo, no aparece, ni tampoco un valor que la aplicación rechazó (su motivo ya lo explica). Un valor vacío se muestra como «—». Si un motivo no se pudo resolver, su tarjeta lo indica con la línea «La segunda lectura no lo resolvió».

1. Lee cada motivo y cada valor cambiado.
2. Comprueba en el documento que cada valor nuevo es el correcto. La aplicación comprueba las operaciones aritméticas, pero no que el documento diga lo que la segunda lectura afirma: eso lo haces tú.
3. Corrige en **Modificar** lo que no sea correcto y guarda.

El panel solo informa: no cambia nada por sí solo ni impide guardar. Los valores que la segunda lectura propuso y que pasaron la comprobación aritmética ya están aplicados a la factura, salvo los que tú hubieras corregido antes, que se conservan; el panel muestra el valor anterior y el nuevo de cada cambio para que puedas deshacer lo que no te convenza. La segunda lectura nunca crea ni borra líneas ni crea filas del desglose; puede corregir el impuesto de una línea y su importe, y quitar del desglose una fila que no es un impuesto. Cada factura se revisa una sola vez. Si la segunda lectura resuelve todos los motivos, la incidencia desaparece sola (véase [Entender cuándo la duda se resuelve sola](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.entender-cuando-la-duda-se-resuelve-sola)).

Un descuento o una comisión que afecta a toda la factura, o un anticipo ya facturado que la factura descuenta, se lee como una línea más, con importe negativo y su impuesto; la factura no tiene un campo de descuento aparte. En cambio, un pago o un depósito ya cobrado que la base imponible del documento no descuenta, y que solo reduce el importe pendiente de pago (por ejemplo, un «Total pagos» o un «Crédito» con lo que queda por pagar), es informativo y no aparece como línea.

Un descuento o una comisión impresos en una sola línea se quedan en esa línea: su precio unitario y su subtotal son los de antes del descuento, el importe del descuento aparece en la línea (y su porcentaje, solo si la factura lo imprime) y el total de la línea es el que queda después de descontarlo.

## Entender cuándo la duda se resuelve sola

La segunda lectura no se limita a proponer: revisa cada motivo de la duda y puede proponer corregir el impuesto de una línea cuando el documento lo deja claro. Por ejemplo, un cargo de cancelación o una penalización que el documento imprime en la base exenta no lleva el IVA del alojamiento. Antes de aplicar nada, la aplicación comprueba la propuesta con las cifras impresas del documento y con los impuestos del país del proveedor: o se aplica entera o no se aplica nada. También puede quitar del **Desglose de impuestos y totales** una fila que la primera lectura tomó por un impuesto y no lo es, por ejemplo una línea impresa que solo repite descuentos ya incluidos en las bases. La fila solo se quita si, sin ella, las bases que quedan suman el subtotal y el subtotal más las cuotas que quedan da el total del documento; si no, no se quita ninguna.

Si todos los motivos quedan resueltos, la factura pierde la incidencia **Documento dudoso**, pasa a **Extracted** y sigue sola su camino hacia los controles: no hace falta pulsar **Aceptar revisión**. Eso solo ocurre cuando la factura tiene proveedor con dirección de facturación y la segunda lectura da por resueltos todos los motivos; en cualquier otro caso la factura se queda en revisión con **Documento dudoso**, como antes.

Cuando se queda en revisión, el panel de motivos puede mostrar:

- En la tarjeta de un motivo de la duda, la línea «La segunda lectura no lo resolvió»: la segunda lectura no pudo resolver ese motivo con lo que dice el documento. Mira ese motivo en el documento y corrígelo tú si hace falta. La explicación del modelo se guarda en la factura, pero no se muestra en pantalla.
- Un motivo nuevo que indica que la corrección del impuesto de una línea no se aplicó, con su causa (el detalle se guarda en la factura para diagnóstico, pero no se muestra). No se aplicó ninguna corrección, ni siquiera las que sí cuadraban:

| Causa | Qué significa | Qué hacer |
| --- | --- | --- |
| La factura no tiene proveedor localizado | Sin proveedor, o con un proveedor sin dirección de facturación, no hay un catálogo de impuestos contra el que comparar. | Elige el **Proveedor** en **Modificar** (o completa su dirección de facturación en [Partners](/manual/business-partner-portal.business-partner)), guarda y revisa los impuestos de las líneas. |
| Faltan las cifras impresas | El documento no se pudo leer con el mismo número de líneas que tiene la factura. | Compara las líneas con el documento y corrige en **Modificar**. |
| La línea no existe | La corrección apuntaba a una línea que la factura no tiene. | Revisa las líneas en **Modificar**. |
| Impuesto fuera del catálogo | El porcentaje propuesto (por ejemplo, 13,52 %) no está entre los impuestos de compra del país del proveedor. | Elige en **Seleccionar impuestos** el impuesto correcto de cada línea; si falta en el catálogo, créalo o corrígelo en el catálogo fiscal del país del proveedor. |
| Las líneas no suman con los impuestos propuestos | Con esos impuestos, las líneas no dan el subtotal ni el total del documento. | Compara las líneas con el documento y corrige los importes o los impuestos en **Modificar**. |
| La base de un impuesto no coincide con el resumen | La suma de las líneas de un impuesto difiere de la fila del resumen de impuestos del documento. | Compara el **Desglose de impuestos y totales** con el resumen del documento y corrige los impuestos de las líneas. |
| La base más las cuotas no dan el total | Los importes y las cuotas impresas no suman el total del documento. Una retención (por ejemplo, IRPF) resta del total, con el signo con que esté impresa. | Comprueba los importes de las líneas y las cuotas en **Modificar**. |
| La línea ya la corregiste tú | La corrección cambiaría una línea que habías modificado antes. Tu corrección se conserva. | Si tu valor es el correcto, no hagas nada más; si no, cámbialo en **Modificar**. |

- Un motivo nuevo que indica que no se quitaron las filas del desglose que la segunda lectura propuso quitar, con su causa. No se quitó ninguna fila:

| Causa | Qué significa | Qué hacer |
| --- | --- | --- |
| La fila no existe | La segunda lectura propuso quitar una fila que el desglose no tiene. | Compara el **Desglose de impuestos y totales** con el documento y corrige en **Modificar**. |
| Una fila la corregiste tú | El desglose ya no es el que leyó la primera lectura: cambiaste, añadiste o quitaste una fila. Tu corrección se conserva. | Compara el **Desglose de impuestos y totales** con el documento y corrige en **Modificar**. |
| Sin esas filas los totales no cuadran | Sin las filas propuestas, las bases que quedan no suman el subtotal o el subtotal más las cuotas no da el total. Ocurre también cuando queda una retención (por ejemplo, IRPF), un recargo de equivalencia o un suplido, porque repiten o quedan fuera de la base. | Compara el **Desglose de impuestos y totales** con el documento y corrige en **Modificar**. |

En todos los casos, corrige lo que haga falta en **Modificar**, guarda y, cuando los datos coincidan con el documento, pulsa [**Aceptar revisión**](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.aceptar-la-revision-de-un-documento-dudoso). La duda de una factura se revisa una sola vez: **Reprocesar** no repite esa segunda lectura.

## Aceptar la revisión de un documento dudoso

El botón **Aceptar revisión** solo aparece en una factura en revisión con la incidencia **Documento dudoso**, sin **Extracción fallida** y con **Proveedor** asignado. Si la factura se quedó sin proveedor (**Varios proveedores**, **Sin proveedor** o **El NIF del proveedor no coincide**), elige antes el proveedor en **Modificar** y guarda.

1. Abre el documento y la factura y compara los datos clave.
2. Pulsa **Aceptar revisión**. Se abre el aviso «¿Aceptar la revisión de esta factura?» con el valor actual del **Número de factura del proveedor**, la **Fecha de factura** y el **Importe total**.
3. Marca la casilla de cada uno de los tres valores cuando coincida con el documento. El botón **Aceptar revisión** del aviso sigue deshabilitado hasta que marques los tres.
4. Pulsa **Aceptar revisión** para confirmar o **Cancelar** para dejarlo. Si corriges algo en **Modificar**, vuelve a abrir el aviso: las casillas empiezan vacías cada vez.

Aparece «Revisión aceptada»: la factura vuelve al flujo sin la incidencia **Documento dudoso** y se vuelven a ejecutar todos los controles, así que puede volver a revisión por otro motivo. La duda queda cerrada: aunque pulses **Reprocesar** más adelante, la factura no vuelve a revisión por ese motivo. Necesitas el permiso de esta acción y un rol autorizado en esa transición del flujo, como en **Reprocesar**.

## Liberar una retención

Una factura retenida está en estado **Blocked** con la incidencia **Retenida**. Se libera sola cuando pasan los días de la retención; si no quieres esperar:

1. Abre la factura.
2. Pulsa **Liberar retención**.

Aparece «Retención liberada» y la factura pasa a **Approved**, lista para enviarse al ERP. También aquí hace falta un rol autorizado en la transición.

## Eliminar una factura

1. En la fila de la factura, abre el menú de la fila (**Abrir menú**).
2. Pulsa **Eliminar**.
3. Confirma en el aviso «¿Estás seguro de que deseas eliminar "…"? Esta acción no se puede deshacer.» pulsando **Eliminar**.

Aparece «Eliminado correctamente». La eliminación es definitiva y arrastra todo lo que depende de la factura: sus líneas, los impuestos de las líneas, el desglose de impuestos, la traza y el documento de proveedor enlazado, con su archivo. Si lo que quieres es solo corregir la factura, usa [Corregir una factura](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.corregir-una-factura) y **Reprocesar**.

## Revisar una factura recibida de un proveedor

<!-- process: review-supplier-invoice -->

Este recorrido lleva una factura desde que llega hasta que queda lista para enviarse. Cada paso se explica en la sección que se enlaza.

1. Una factura nace de un documento. Los documentos que llegan por el buzón de una sociedad no necesitan ningún paso tuyo. Si tienes un archivo a mano, [súbelo](/manual/business-partner-portal.supplier-document#business-partner-portal.supplier-document.subir-documentos) y [sigue lo que ocurre con él](/manual/business-partner-portal.supplier-document#business-partner-portal.supplier-document.que-ocurre-con-un-documento-subido). Los documentos que el sistema todavía no ha leído, o que ha descartado, están en [la bandeja de documentos](/manual/business-partner-portal.supplier-document#business-partner-portal.supplier-document.ver-la-bandeja-de-documentos) (paso opcional).
2. Cuando el documento es una factura, aparece en esta pantalla: [consulta las facturas y sus estados](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.consultar-las-facturas-y-sus-estados) y [abre la pantalla de revisión](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.abrir-la-pantalla-de-revision) de las que están en revisión.
3. [Lee las incidencias](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.entender-las-incidencias) de la factura: cada una dice por qué espera a una persona.
4. Si falta el proveedor, da de alta un partner de tipo proveedor con el mismo NIF/CIF en [Partners](/manual/business-partner-portal.business-partner#business-partner-portal.business-partner.crear-un-partner) (paso opcional): la factura vuelve sola al flujo. Si prefieres asignarlo a mano, hazlo en el paso siguiente.
5. [Corrige la factura](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.corregir-una-factura) y guarda. Guardar no cambia su estado.
6. Pulsa **Reprocesar** ([reprocesar una factura](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.reprocesar-una-factura)) para que se repitan los controles. Si la incidencia es una duplicada, [acéptala](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.aceptar-una-factura-duplicada); si está retenida, [libera la retención](/manual/business-partner-portal.purchase-invoice-header#business-partner-portal.purchase-invoice-header.liberar-una-retencion).

Cuando la factura supera todos los controles, las reglas configuradas deciden si se aprueba, se retiene o se envía de nuevo a revisión: la pantalla no tiene un botón para aprobar a mano. Una factura aprobada se envía al ERP y pasa a **Sent**.
