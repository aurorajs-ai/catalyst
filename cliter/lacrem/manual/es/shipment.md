---
route: /lacrem/shipment
---

# Shipments

Esta pantalla es el histórico de la sincronización diaria del stock con Lacrem: cada vez que la aplicación intenta enviar el stock, queda aquí una fila con su resultado. La consulta quien da seguimiento a la integración. Es solo de consulta: las filas las crea la propia aplicación y no se pueden crear, editar ni borrar desde la pantalla.

## Consultar el histórico de envíos

Abre **Shipments** en el menú **Lacrem**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada intento de envío:

| Columna | Qué significa |
| --- | --- |
| **ID** | Número correlativo del registro. |
| **Ejecutado el** | Fecha y hora en que se hizo el intento. |
| **Estado** | **Éxito** (en verde) si Lacrem aceptó el stock, o **Error** (en rojo) si el intento no se completó. |
| **Intentos** | Número de intento dentro de la ejecución del día: 1, 2, 3... |
| **Respuesta** | Lo que contestó Lacrem o, en un error, el motivo del fallo. |

Si no hay resultados, aparece «No se encontraron shipments.» La búsqueda de texto actúa sobre **Respuesta**; el resto de columnas se pueden filtrar y ordenar.

## Entender un error

Cuando un intento falla, la aplicación no se rinde: espera un tiempo y lo vuelve a intentar, hasta un máximo de intentos. Cada intento deja su propia fila, así que una ejecución con problemas aparece como varias filas consecutivas.

- Un **Error** en el primer intento seguido de un **Éxito** en el siguiente es un fallo pasajero que ya se resolvió: el stock llegó a Lacrem.
- Varias filas de **Error** seguidas, sin un **Éxito** al final, significan que ese día el stock no llegó a Lacrem. Mira la **Respuesta** de cada fila para saber el motivo y avisa a quien administra la integración.

Para localizarlos, filtra la lista por **Estado**.

## Ver el detalle de un envío

1. En la fila que te interesa, pulsa el menú de la primera columna (**Abrir menú**).
2. Pulsa **Ver**.

Se abre **Detalle del envío** con **Ejecutado el**, **Estado**, **Intentos**, **Respuesta** y **Payload**, que es el contenido exacto del stock enviado a Lacrem. Si un campo no tiene valor, muestra «—».

En un **Error** ocurrido antes de enviar nada, el **Payload** aparece vacío (**—**): no se envió ningún dato.

Pulsa **Cerrar** para volver a la lista.

## Copiar el payload

1. Abre el detalle de un envío (consulta la sección anterior).
2. Pulsa **Copiar payload**.

El botón cambia a **Copiado** unos segundos y el contenido queda en el portapapeles. El botón no aparece cuando el envío no tiene payload.
