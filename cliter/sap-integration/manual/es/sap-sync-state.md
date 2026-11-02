---
route: /sap-integration/sap-sync-state
---

# Sincronización

Resume la salud de cada canal de sincronización con SAP: cuántas sincronizaciones han ido bien, cuántas han fallado y cuándo fue la última correcta. Hay una fila por sistema SAP y objeto de negocio. La usa quien administra la integración para ver de un vistazo si los datos están llegando.

## Comprobar la salud de una sincronización

Abre **Sincronización** en el menú **SAP Integration**. Para buscar, filtrar, ordenar y exportar, consulta [Listados](/manual/general.02-listados).

| Columna | Qué indica |
| --- | --- |
| **Connection Id** | Etiqueta del sistema SAP. Puede estar vacía. |
| **Tipo de entidad** | Objeto de negocio. En una extracción periódica es el **BusinessObjectCode** de su [fuente](/manual/sap-integration.sap-pull-source). |
| **Última sincronización** | Cuándo terminó la última sincronización correcta. |
| **Procesados** | Sincronizaciones correctas acumuladas. En una extracción periódica cuenta extracciones completas, no registros. |
| **Fallidos** | Sincronizaciones que han terminado en fallo. |

Cómo interpretarla:

- Si **Última sincronización** avanza al ritmo de la fuente, la extracción funciona.
- Si se queda atrás, o **Fallidos** crece, algo falla: [revisa los errores](/manual/sap-integration.sap-sync-error#sap-integration.sap-sync-error.diagnosticar-un-error).

Para ver una fila en detalle, pulsa **Abrir menú** y **Ver**: se abre una ventana de solo lectura. Si no hay filas, aparece «No se encontraron estados de sincronización.».

## Eliminar una fila

1. En la fila, pulsa **Abrir menú** y **Eliminar**.
2. Confirma con **Eliminar**.

Se pierden los contadores de ese canal. Si vuelve a haber actividad, la aplicación crea la fila de nuevo, con los contadores a cero.
