---
route: /auditing/data-change
---

# Cambios de datos

Esta pantalla guarda el historial de los cambios hechos en los datos de la aplicación: quién cambió qué registro, cuándo y qué cambió. Es una pantalla de solo consulta: nadie puede crear, modificar ni borrar una entrada, y no ofrece ninguna de esas acciones. La usa quien necesita revisar o justificar un cambio.

## Consultar los cambios de datos

Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra, para cada cambio, su **Secuencia**, el **Evento**, la **Ruta del modelo**, la **Entidad**, el **Id del registro**, el **Tipo de actor**, el **Actor**, los **Tenants**, el **Id de correlación** y la **Fecha**. Si no hay resultados, aparece «No se encontraron cambios de datos.»

El **Evento** indica qué ocurrió con el registro:

| Evento | Significado |
| --- | --- |
| Creado | Se creó un registro |
| Modificado | Se modificó un registro |
| Eliminado | Se eliminó un registro |
| Creación masiva, Modificación masiva, Eliminación masiva | Una misma operación afectó a varios registros; cada registro tiene su propia entrada |
| Creado o modificado | Se creó el registro o, si ya existía, se modificó, en una sola operación |

El **Tipo de actor** indica quién hizo el cambio: una **Cuenta** (una persona con sesión iniciada), el **Sistema** (un proceso automático) o **Anónimo**.

## Buscar el historial de un registro

1. Filtra por **Entidad** para quedarte con los cambios de un tipo de registro.
2. Filtra por **Id del registro** para quedarte con los cambios de un registro concreto.
3. Ordena por **Fecha** para leerlos en el orden en que ocurrieron.

La lista muestra solo los cambios de ese registro. Para acotar por quién lo hizo o por cuándo, filtra además por **Actor** o por **Fecha**.

## Ver el detalle de un cambio

1. En la fila del cambio, abre el menú de acciones y pulsa **Ver**.
2. En **Detalle del cambio**, revisa el **Evento**, la **Entidad**, el **Id del registro**, el **Actor**, la **Fecha** y el resto de datos del cambio.
3. En **Valores modificados**, lee la tabla con las columnas **Columna**, **Antes** y **Después**.
4. Pulsa **Volver** para regresar a la lista.

Cómo leer la tabla de valores:

- Hay una fila por cada columna del registro que cambió. En una modificación solo aparecen las columnas que cambiaron.
- Una celda vacía significa que ese lado no tiene valor registrado: por ejemplo, **Antes** queda vacío en una creación y **Después** en una eliminación.
- Un valor que se registró como vacío aparece como `null`.
- Los valores protegidos, como contraseñas y claves, aparecen como `[masked]` tanto en **Antes** como en **Después**: la pantalla nunca muestra su contenido.
- Los campos que el sistema excluye de la auditoría no aparecen en ninguna fila.
- Si el cambio no registró ningún valor, aparece «No se registraron valores.»

Cuando una persona hizo el cambio en nombre de otra (suplantación), el **Actor** es la persona suplantada y el campo **Suplantado por** muestra quién la suplantó. Si no hubo suplantación, **Suplantado por** queda vacío.

## Cuánto tiempo se conservan los cambios

Cada entrada se elimina de forma definitiva pasado un periodo de conservación que configura quien administra la aplicación. Una entrada eliminada no se puede recuperar.
