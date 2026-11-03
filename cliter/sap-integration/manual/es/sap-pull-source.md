---
route: /sap-integration/sap-pull-source
---

# Fuentes de extracción SAP

Cada fuente describe cómo leer de SAP un objeto de negocio (por ejemplo, los interlocutores comerciales) y cada cuánto hacerlo. La aplicación pregunta a SAP por lo que se ha creado o modificado desde la última lectura y guarda cada registro para que otro proceso lo use. La usa quien administra la integración con SAP.

Una fuente por objeto de negocio: añadir un objeto nuevo es crear una fuente, no programar nada.

## Consultar las fuentes

Abre **Fuentes de extracción SAP** en el menú **SAP Integration**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra una fila por fuente, con sus ajustes (entre ellos **BusinessObjectCode**, **Service**, **EntitySet**, **IntervalMinutes** e **IsActive**). Si no hay ninguna, aparece «No se encontraron sap pull sources.».

## Activar la extracción de un objeto de negocio
<!-- process: extract-business-object -->

1. Pulsa **Nuevo SapPullSource**.
2. Identifica el objeto: **BusinessObjectCode**, **Service**, **EntitySet** y **KeyField**. Si quieres traer entidades relacionadas o limitar los campos, rellena **Expand** y **Select**.
3. Indica los nombres de los cuatro campos de fecha y hora de SAP: **CreationDateField**, **CreationTimeField**, **ChangeDateField** y **ChangeTimeField**.
4. Revisa la frecuencia y los márgenes (**PageSize**, **IntervalMinutes**, **OverlapSeconds**, **MaxAttempts**, **RetentionDays**). Los valores iniciales sirven en la mayoría de los casos.
5. Activa **IsActive**.
6. Pulsa **Crear**.

Aparece «Creado correctamente». Desde ese momento la extracción se ejecuta sola con la frecuencia indicada. La primera vez lee todos los registros del objeto; las siguientes solo lo nuevo o modificado.

Para comprobar que funciona:

1. [Consulta los registros extraídos](/manual/sap-integration.sap-pull-record#sap-integration.sap-pull-record.consultar-los-registros-extraidos): deben aparecer filas **Pending**.
2. [Comprueba el estado de la sincronización](/manual/sap-integration.sap-sync-state#sap-integration.sap-sync-state.comprobar-la-salud-de-una-sincronizacion): la fecha de última sincronización avanza.
3. Si no avanza o el contador de fallidos crece, [revisa los errores](/manual/sap-integration.sap-sync-error#sap-integration.sap-sync-error.diagnosticar-un-error). Este paso solo hace falta si algo falla.

## Campos de la fuente

Los nombres son los que muestra la pantalla; al pasar el ratón por el icono de información de cada campo aparece su ayuda.

| Campo | Qué es |
| --- | --- |
| **BusinessObjectCode** | Nombre libre y único de la fuente, por ejemplo `BusinessPartner`. Obligatorio, hasta 64 caracteres. Es también el nombre con el que aparece en [Sincronización](/manual/sap-integration.sap-sync-state) y en los registros extraídos, y el del aviso que se emite al terminar cada extracción para quien procese los registros. |
| **Service** | Servicio OData de SAP que publica el objeto, por ejemplo `API_BUSINESS_PARTNER`. Obligatorio, hasta 128 caracteres. |
| **EntitySet** | Colección del servicio que se lee, por ejemplo `A_BusinessPartner`. Obligatorio, hasta 128 caracteres. |
| **KeyField** | Campo clave del registro, por ejemplo `BusinessPartner`. Obligatorio. Debe ser único, no vacío y de tipo texto: con una clave numérica la extracción falla. |
| **Expand** | Opcional. Entidades relacionadas que llegan dentro de cada registro, por ejemplo `to_BusinessPartnerAddress, to_BusinessPartnerRole`. Vacío: solo la cabecera. |
| **Select** | Opcional. Campos que se piden, por ejemplo `BusinessPartner, BusinessPartnerFullName`. Vacío: todos. La extracción añade siempre la clave y los cuatro campos de fecha y hora. |
| **CreationDateField**, **CreationTimeField** | Campos de SAP con la fecha y la hora de creación, por ejemplo `CreationDate` y `CreationTime`. Obligatorios. |
| **ChangeDateField**, **ChangeTimeField** | Campos de SAP con la fecha y la hora del último cambio, por ejemplo `LastChangeDate` y `LastChangeTime`. Obligatorios. |
| **PageSize** | Registros por petición a SAP. Mayor que 0. Valor inicial: 500. |
| **IntervalMinutes** | Minutos entre dos extracciones. Mayor que 0. Valor inicial: 15. |
| **OverlapSeconds** | Margen que se vuelve a leer antes de la última marca para no perder cambios. Valor inicial: 600. Por eso un mismo registro puede aparecer más de una vez. |
| **MaxAttempts** | Intentos que quien procesa los registros hace sobre uno fallido antes de dejarlo. Valor inicial: 5. |
| **RetentionDays** | Días que se conservan los registros ya procesados antes de borrarse solos. Valor inicial: 30. |
| **IsActive** | Activa la extracción periódica. Una fuente nueva empieza desactivada. |
| **WatermarkDate**, **WatermarkTime** | Marca de la última extracción de registros modificados, en la hora de SAP (por ejemplo `2026-10-08` y `10:30:00`). |
| **CreationWatermarkDate**, **CreationWatermarkTime** | Marca de la última extracción de registros nunca modificados, por fecha de creación. |

Las cuatro marcas las mantiene la aplicación: no las rellenes al crear la fuente.

## Editar una fuente

1. En la fila de la fuente, pulsa **Abrir menú** y **Editar**.
2. Cambia los ajustes que necesites.
3. Pulsa **Guardar**.

El cambio de **IntervalMinutes** o de **IsActive** se aplica al guardar. Abre el formulario justo antes de editar: si lo dejas abierto mientras la extracción avanza, al guardar se escriben las marcas que veías y la aplicación puede volver a leer registros ya extraídos.

## Pausar la extracción de una fuente

1. Abre la fuente con **Editar**.
2. Desactiva **IsActive**.
3. Pulsa **Guardar**.

La extracción periódica se detiene; los registros ya extraídos y las marcas se conservan, así que al reactivarla continúa desde donde quedó.

## Forzar una extracción completa

1. Abre la fuente con **Editar**.
2. Vacía los dos campos de una marca (**WatermarkDate** y **WatermarkTime**, o **CreationWatermarkDate** y **CreationWatermarkTime**).
3. Pulsa **Guardar**.

La siguiente extracción vuelve a leer todos los registros de esa marca. Los registros se añaden de nuevo, sin sustituir los anteriores. Vacía siempre los dos campos de la marca: con solo uno informado, la extracción falla y queda registrada en [Errores](/manual/sap-integration.sap-sync-error).

## Eliminar una fuente

1. En la fila de la fuente, pulsa **Abrir menú** y **Eliminar**.
2. Confirma con **Eliminar**.

La fuente desaparece y deja de extraerse. Los registros ya extraídos no se eliminan.
