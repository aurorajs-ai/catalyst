---
route: /sap-integration/sap-sync-error
---

# Errores

Reúne los fallos de sincronización con SAP, tanto de la extracción periódica como de los eventos, con lo necesario para entender qué ha pasado. La usa quien administra la integración para diagnosticar un fallo sin pedir ayuda técnica.

## Diagnosticar un error

Abre **Errores** en el menú **SAP Integration**. Para buscar, filtrar, ordenar y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra:

| Columna | Qué indica |
| --- | --- |
| **Origen** | **Event Mesh** (eventos que envía SAP) o **Polling** (extracción periódica de una fuente). |
| **Tipo de entidad** | Objeto de negocio afectado. |
| **Clave de entidad** | Registro concreto que falló. Vacía si el fallo fue general, por ejemplo de conexión. |
| **Fase** | Dónde falló: **Fetch** o **Project** (ver abajo). |
| **Mensaje de error** | Causa del fallo. |
| **Ocurrido el** | Cuándo ocurrió. |

1. Filtra por **Origen** o por **Tipo de entidad** para acotar el problema (consulta [Listados](/manual/general.02-listados#general.02-listados.filtrar-por-columnas)).
2. Mira la **Fase**:
   - **Fetch**: falló la lectura de SAP (conexión, credenciales, límite de peticiones). Comprueba que SAP es accesible y que los ajustes de su [fuente](/manual/sap-integration.sap-pull-source) son correctos.
   - **Project**: SAP respondió, pero la aplicación no pudo guardar o interpretar el dato. Revisa el **Mensaje de error**, y en una extracción los ajustes de la fuente (por ejemplo, una marca con solo uno de sus dos campos, o una clave que no es de texto).
3. Para ver el detalle, pulsa **Abrir menú** y **Ver**. La pantalla muestra además el **ID de evento** (si el origen es Event Mesh), el **Connection Id** y el **Payload**, el dato que causó el fallo, que puedes copiar con **Copiar payload**. Pulsa **Volver** para regresar a la lista.
4. Si el origen es **Polling**, mira también los registros que han fallado en [Registros extraídos](/manual/sap-integration.sap-pull-record#sap-integration.sap-pull-record.revisar-un-registro-fallido). Si es **Event Mesh**, consulta [Eventos SAP](/manual/sap-integration.sap-event-log).

El **Payload** puede contener datos de negocio: trátalo con cuidado al copiarlo.

Si no hay errores, aparece «No se encontraron errores de sincronización.».

## Eliminar un error

1. En la fila, pulsa **Abrir menú** y **Eliminar**.
2. Confirma con **Eliminar**.

Elimina el error de forma definitiva, no los contadores de [Sincronización](/manual/sap-integration.sap-sync-state).
