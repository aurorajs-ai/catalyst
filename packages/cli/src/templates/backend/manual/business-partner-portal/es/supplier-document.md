---
route: /business-partner-portal/supplier-document
---

# Documentos de proveedor

Los documentos de proveedor son los archivos recibidos antes de ser facturas: un PDF o una imagen que llega por correo, por carga manual o desde el portal de proveedores. Esta pantalla es la bandeja de documentos por procesar de la sociedad receptora. Se usa para subir documentos, revisar su estado y decidir qué hacer con los que no avanzan solos.

## Ver la bandeja de documentos

Abre **Documentos de proveedor** en el grupo **Portal de Partners** del menú. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados). Si no hay ninguno, la pantalla muestra «No se encontraron documentos de proveedor.».

La lista muestra un documento por fila, con cinco columnas:

| Columna | Qué indica |
| --- | --- |
| **ID de fila** | El número de fila del documento. |
| **Estado** | En qué punto está el documento, con un punto de color: gris (**Pending Upload**, **Descartado**), azul (**Uploaded**), morado (**Validated**), ámbar (**Sent For Processing**), amarillo (**Processing**), verde (**Processed**, **Linked**), rojo (**Error**) y naranja (**Rejected**). |
| **Canal de recepción** | Cómo llegó el documento: **Email**, **Manual** o **Portal**. |
| **Sociedad** | La sociedad que recibió el documento. |
| **Tipo de documento** | El tipo de documento, como **Invoice** o **Credit Note**. |

Para abrir un documento y descargar su archivo, usa **Ver** (más abajo). No hay botón para crear documentos a mano: un documento nace al subir un archivo con **Subir** o al llegar por un canal de recepción.

Los canales significan lo siguiente:

| Canal | Origen |
| --- | --- |
| **Email** | El sistema lo ha leído del buzón de correo de la sociedad. |
| **Manual** | Una persona lo ha subido en esta pantalla con **Subir**. |
| **Portal** | Un proveedor lo ha subido desde el portal. |

Los documentos de los canales **Email** y **Manual** llegan sin proveedor identificado; el sistema lo identifica más adelante, al tratar el documento como factura.

Estos son los estados que puedes ver:

| Estado | Significado |
| --- | --- |
| **Uploaded** | Recibido y a la espera de que el sistema lo lea. |
| **Processing** | El sistema lo está leyendo. |
| **Processed** | Leído, sin factura asociada todavía. |
| **Descartado** | El sistema ha concluido que no es una factura. |
| **Error** | No se pudo leer. |
| **Validated** | Marcado como validado por una persona. |
| **Rejected** | Rechazado por una persona; el proveedor lo ve como rechazado. |
| **Pending Upload** | Registro creado sin archivo. |
| **Sent For Processing** | Estado intermedio de la tramitación. |

El estado **Linked** (documento con factura) no aparece en esta lista: cuando un documento se convierte en factura sale de la bandeja y pasa a [Facturas de compra](/manual/business-partner-portal.purchase-invoice-header). Los demás estados, incluidos **Descartado**, **Rejected** y **Error**, siguen visibles para que alguien decida qué hacer con ellos.

Para centrarte en lo pendiente, pulsa **Filtros** y filtra por **Estado** o por **Canal de recepción**.

## Subir documentos

1. Pulsa **Subir**.
2. En **Sociedad**, elige la sociedad que recibe los documentos. Se aplica a todos los archivos de esta subida. Si solo existe una sociedad, ya viene elegida.
3. Arrastra los archivos al recuadro «Arrastra y suelta archivos aquí, o», o pulsa **Buscar archivos** y selecciónalos. Puedes añadir varios.
4. Revisa la lista de archivos. Para quitar uno, pulsa la **X** de su fila.
5. Pulsa **Subir**.

Los formatos admitidos son PDF, JPG y PNG. Si añades un archivo de otro formato, la pantalla avisa con «Formato no admitido (solo PDF, JPG o PNG)» y los nombres afectados, y no lo añade. **Subir** se activa cuando hay una sociedad y al menos un archivo. **Cancelar** cierra el diálogo sin subir nada.

Al pulsar **Subir**, el diálogo se cierra y el panel **Subiendo** muestra cada archivo con su avance y, si falla, el motivo. Cada archivo se convierte en un documento nuevo, con canal **Manual** y sin proveedor identificado. Un archivo que falla no detiene a los demás.

Al terminar, un aviso resume el resultado: «Documento subido correctamente» si todo fue bien, «N de M archivos se subieron correctamente» si alguno falló, o «No se pudo subir ningún archivo» si todos fallaron. Los documentos subidos aparecen en la lista con el estado **Uploaded**.

## Qué ocurre con un documento subido

Tras la subida el sistema lee cada documento por su cuenta: no hace falta pulsar nada más. Recarga la lista para ver el avance. El estado cambia así:

1. **Uploaded**: el documento espera su turno.
2. **Processing**: el sistema lo está leyendo.
3. El resultado depende de lo que el sistema concluya:
   - Es una factura: se crea la factura de compra con sus líneas e impuestos y el documento queda enlazado a ella (**Linked**). Desaparece de esta lista y la factura aparece en [Facturas de compra](/manual/business-partner-portal.purchase-invoice-header). Si falta un dato clave, las cifras no cuadran o la lectura pide revisión, la factura queda para revisión, con los motivos de la duda.
   - No es una factura: el documento pasa a **Descartado** y se queda en esta lista.
   - No se pudo leer: pasa a **Error**.

Un documento solo se lee automáticamente mientras está en **Uploaded**.

## Validar un documento

1. En la fila del documento, abre el menú de los tres puntos.
2. Elige **Validar**.
3. En el diálogo **Validar documento de proveedor**, pulsa **Validar**.

El aviso «Documento validado correctamente» confirma la acción y el documento pasa a **Validated**. **Validar** solo se ofrece en documentos en estado **Uploaded**.

## Rechazar un documento

1. En la fila del documento, abre el menú de los tres puntos.
2. Elige **Rechazar**.
3. En el diálogo **Rechazar documento de proveedor**, escribe la explicación en **Motivo de rechazo**. Es obligatorio: sin texto, el botón **Rechazar** no se activa.
4. Pulsa **Rechazar**.

El aviso «Documento rechazado correctamente» confirma la acción. El documento pasa a **Rejected** y el proveedor lo ve como rechazado, con ese motivo. **Rechazar** se ofrece en los estados **Uploaded**, **Validated**, **Sent For Processing**, **Processing**, **Processed** y **Error**. Un documento rechazado se puede recuperar.

## Recuperar un documento rechazado

1. En la fila del documento rechazado, abre el menú de los tres puntos.
2. Elige **Recuperar**.
3. En el diálogo **Recuperar documento de proveedor**, pulsa **Recuperar**.

El aviso «Documento recuperado correctamente» confirma la acción. El documento vuelve al estado **Uploaded** y se borra su motivo de rechazo. **Recuperar** solo se ofrece en documentos **Rejected**.

## Ver un documento

1. En la fila del documento, abre el menú de los tres puntos.
2. Elige **Ver**.

Se abre un diálogo de solo lectura con los mismos cinco datos que la lista (**ID de fila**, **Estado**, **Canal de recepción**, **Sociedad** y **Tipo de documento**) y el botón **Descargar archivo**. Pulsa **Cerrar** para volver a la lista. Desde el diálogo no se puede cambiar ningún dato.

## Descargar el archivo de un documento

1. Abre el documento con **Ver**, como se explica arriba.
2. Pulsa **Descargar archivo**, en el pie del diálogo.

El archivo se abre en una pestaña nueva. El botón aparece unos instantes después de abrir el diálogo, cuando el enlace está listo, y el enlace es temporal: si lo abres pasado un rato, cierra el diálogo, vuelve a abrirlo y pulsa de nuevo **Descargar archivo**. Si el documento no tiene archivo, el botón no aparece.

## Eliminar un documento

1. En la fila del documento, abre el menú de los tres puntos.
2. Elige **Eliminar**.
3. Confirma en el diálogo **Eliminar Documento de proveedor** pulsando **Eliminar**.

El aviso «Eliminado correctamente» confirma la acción. El documento desaparece de la lista y su archivo se borra con él. No se puede deshacer. Un documento con factura no se elimina desde aquí: su borrado se hace desde la factura, en [Facturas de compra](/manual/business-partner-portal.purchase-invoice-header).

## Qué ve el proveedor

Esta pantalla es de la sociedad receptora. El proveedor no la usa: sube sus documentos desde el portal de proveedores y allí ve únicamente los suyos, con su estado, y los rechazados con su **Motivo de rechazo**. No ve las **Notas** internas.
