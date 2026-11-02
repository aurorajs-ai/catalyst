---
route: /sap-integration/sap-event-log
---

# Eventos SAP

Registra los eventos que SAP envía a la aplicación para avisar de que algo ha cambiado, y qué ha pasado con cada uno. La usa quien administra la integración para comprobar que los avisos de SAP se reciben y se procesan.

## Consultar los eventos

Abre **Eventos SAP** en el menú **SAP Integration**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

| Columna | Qué indica |
| --- | --- |
| **ID de evento** | Identificador del evento. Un evento que SAP reenvía no se registra dos veces. |
| **Tipo** | Qué avisa SAP (qué objeto y qué cambio). |
| **Hora** | Cuándo generó SAP el evento. |
| **Origen** | Sistema SAP que lo emitió. |
| **Estado** | Situación del evento (ver abajo). |
| **Intentos** | Cuántas veces se intentó procesar. |
| **Último intento** | Cuándo terminó el último intento. |
| **Connection Id** | Etiqueta del sistema SAP. Puede estar vacía. |

| **Estado** | Qué significa |
| --- | --- |
| **Recibido** | Guardado y pendiente de procesar. Sin **Último intento** hasta que termine. |
| **Procesado** | Procesado con éxito. **Intentos** indica a cuántos intentos se logró. |
| **Dead Letter** | Se agotaron los reintentos y no se procesó. |

Si no hay eventos, aparece «No se encontraron eventos.».

## Revisar un evento que no se procesó

1. Filtra por **Estado** igual a **Dead Letter** (consulta [Listados](/manual/general.02-listados#general.02-listados.filtrar-por-columnas)).
2. Pulsa **Abrir menú** y **Ver** en la fila.
3. Revisa los datos del evento. Con **Copiar payload** copias el contenido recibido.
4. Busca la causa en [Errores](/manual/sap-integration.sap-sync-error), filtrando por **Origen** **Event Mesh**: el error lleva el mismo **ID de evento**.

Un evento en **Dead Letter** no se vuelve a procesar solo.

## Eliminar un evento

1. En la fila, pulsa **Abrir menú** y **Eliminar**.
2. Confirma con **Eliminar**.

Elimina el evento de forma definitiva. Si SAP lo reenviara más tarde, se registraría de nuevo.
