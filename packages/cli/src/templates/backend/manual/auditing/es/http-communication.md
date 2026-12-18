---
route: /auditing/http-communication
---

# Comunicaciones HTTP

Esta pantalla guarda el registro de las llamadas que la aplicación hace a otros sistemas, por ejemplo a SAP: a qué sistema fue cada una, cómo terminó, cuánto tardó y, en las integraciones que lo permiten, qué se envió y qué se recibió. Es una pantalla de solo consulta: nadie puede crear, modificar ni borrar una entrada, y no ofrece ninguna de esas acciones. La usa quien necesita comprobar qué se intercambió con un sistema externo.

## Consultar las comunicaciones

Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada llamada, su **Secuencia**, el **Sistema**, el **Nivel de captura**, el **Método**, la **URL**, el **Estado**, la **Duración (ms)**, el **Error**, el **Tipo de actor**, el **Actor**, los **Tenants**, el **Id de correlación**, la **Clave de negocio** y el **Inicio de la llamada**. Por defecto aparecen primero las llamadas registradas más recientemente. Si no hay resultados, aparece «No se encontraron comunicaciones HTTP.»

Una llamada puede tardar unos segundos en aparecer en la lista después de hacerse.

El **Estado** es el código de respuesta del otro sistema. Si queda vacío, la llamada falló antes de recibir respuesta y el **Error** explica el motivo.

El **Tipo de actor** indica quién hizo la llamada: una **Cuenta** (una persona con sesión iniciada), el **Sistema** (un proceso automático) o **Anónimo**.

El **Nivel de captura** indica cuánto se guardó de la llamada:

| Nivel | Qué se guarda |
| --- | --- |
| Metadatos | Solo los datos de la llamada: sistema, método, URL, estado, duración y quién la hizo. No se guardan cabeceras ni cuerpos |
| Contenido | Además, las cabeceras y los cuerpos de la petición y de la respuesta |

## Buscar las llamadas de un asunto

Cuando una integración asocia sus llamadas a un asunto de negocio, por ejemplo un envío, todas llevan la misma **Clave de negocio**.

1. Escribe la clave en el cuadro de búsqueda de la lista.
2. Revisa las llamadas que aparecen: solo se muestran las de esa clave.
3. Para acotar por sistema, filtra además por **Sistema**.
4. Ordena por **Inicio de la llamada** para leerlas en el orden en que se hicieron.

## Ver el detalle de una llamada

1. En la fila de la llamada, abre el menú de acciones y pulsa **Ver**.
2. En **Detalle de la comunicación**, revisa el **Sistema**, el **Método**, la **URL**, el **Estado**, la **Duración (ms)**, el **Error** y quién la hizo.
3. Lee las **Cabeceras de la petición** y las **Cabeceras de la respuesta**.
4. Más abajo, lee el **Cuerpo de la petición** y el **Cuerpo de la respuesta**.
5. Pulsa **Volver** para regresar a la lista.

Cómo leer el detalle:

- Los valores protegidos, como credenciales y claves, aparecen como `[masked]`: la pantalla nunca muestra su contenido.
- Los tamaños del cuerpo indican los bytes que tenía el cuerpo original. Si **Cuerpo de la petición truncado** o **Cuerpo de la respuesta truncado** indica **Sí**, el cuerpo guardado es más corto que el original: solo se conserva su principio.
- Cada cuerpo puede mostrar un mensaje en lugar de contenido:

| Mensaje | Significado |
| --- | --- |
| No almacenado | El cuerpo existió, pero no se guardó: era demasiado grande, no era texto o no se pudo proteger por completo |
| No capturado (nivel Metadatos) | La integración solo guarda los datos de la llamada, nunca los cuerpos |
| Sin cuerpo | La llamada no tenía cuerpo |

- Las cabeceras aparecen como `null` en una llamada de nivel **Metadatos**.
- Cuando una persona hizo la llamada en nombre de otra (suplantación), el **Actor** es la persona suplantada y **Suplantado por** muestra quién la suplantó. Si no hubo suplantación, queda vacío.

## Cuánto tiempo se conservan las comunicaciones

Cada entrada se elimina de forma definitiva pasado un periodo de conservación que configura quien administra la aplicación. Una entrada eliminada no se puede recuperar.
