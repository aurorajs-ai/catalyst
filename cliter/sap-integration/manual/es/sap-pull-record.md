---
route: /sap-integration/sap-pull-record
---

# Registros extraídos de SAP

Cada fila es un registro leído de SAP por una [fuente de extracción](/manual/sap-integration.sap-pull-source). Esta pantalla muestra qué se ha extraído y si ya se ha procesado. La usa quien administra la integración con SAP para comprobar que la extracción llega y para revisar los registros que han fallado.

## Consultar los registros extraídos

Abre **Registros extraídos de SAP** en el menú **SAP Integration**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada registro, su **BusinessObjectCode** (el objeto de negocio de su fuente), su **SapKey** (la clave del registro en SAP), el **Payload** (el registro tal como lo devolvió SAP), su **Status**, los **Attempts**, el **ErrorMessage** y cuándo se procesó (**ProcessedAt**). Si no hay ninguno, aparece «No se encontraron sap pull records.».

| **Status** | Qué significa |
| --- | --- |
| **Pending** | Extraído y a la espera de ser procesado. |
| **Processed** | Ya procesado. Se borra solo cuando pasan los días de conservación de su fuente. |
| **Failed** | No se pudo procesar. **Attempts** cuenta los intentos y **ErrorMessage** guarda el motivo del último. |

Una clave de SAP puede aparecer en varias filas: cada vez que se extrae se añade una fila nueva, sin modificar las anteriores. Esto es normal, sobre todo cuando un registro cambia varias veces. Quien procesa los registros debe tomar la fila más reciente.

## Revisar un registro fallido

1. Filtra la lista por **Status** igual a **Failed** (consulta [Listados](/manual/general.02-listados#general.02-listados.filtrar-por-columnas)).
2. Lee el **ErrorMessage** y los **Attempts** de la fila.
3. Corrige la causa que indica el mensaje.

Un registro **Failed** se vuelve a intentar mientras sus **Attempts** no lleguen al valor **MaxAttempts** de su fuente; después se queda como está. Si el dato se corrige en SAP, la siguiente extracción lo trae como una fila nueva **Pending**.

Los registros **Pending** y **Failed** no se borran nunca de forma automática, por antiguos que sean.

## Eliminar un registro

1. En la fila, pulsa **Abrir menú** y **Eliminar**.
2. Confirma con **Eliminar**.

Elimina la fila de forma definitiva. No lo hagas con registros **Pending**: nadie los habrá procesado.
