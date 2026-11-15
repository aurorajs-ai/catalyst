---
route: /reporting/report
---

# Definiciones de reporte

Cada reporte que aparece en el [catálogo de Reportes](/manual/reporting.report-catalog) tiene aquí su definición: nombre, descripción, responsable, frecuencia de actualización y los datos que muestra. Los reportes los trae la aplicación: esta pantalla no crea reportes nuevos. Esta pantalla la usan las personas que administran el catálogo; se abre desde **Definiciones de reporte**, dentro de **Gestor de reportes** en el menú lateral. No ejecuta reportes: para consultar su resultado, abre **Reportes**.

La lista y el cuadro de edición funcionan como en el resto de la aplicación: consulta [Listados](/manual/general.02-listados) y [Formularios](/manual/general.03-formularios). La categoría de cada reporte se administra en [Categorías de reporte](/manual/reporting.report-category).

La lista muestra, entre otras, las columnas **DefinitionKey**, **Name**, **Description**, **Owner**, **UpdateFrequency**, **IsSystem**, **Visibility**, **LastRunAt** y **LastRowCount**. Si no hay ninguna definición, aparece **No se encontraron reports.**

## Cambiar la definición de un reporte

1. En la fila del reporte, abre el menú de acciones y elige **Editar**.
2. En el cuadro **Editar Report**, cambia **Description**, **Owner** o **UpdateFrequency** (tabla siguiente).
3. Pulsa **Guardar**.

Aparece el aviso **Guardado correctamente**, el cuadro se cierra y la lista se actualiza. **Guardar** solo se activa cuando has cambiado algo y los campos obligatorios están rellenos.

| Campo | Qué es |
| --- | --- |
| **DefinitionKey** | Identifica la consulta de datos en la que se basa el reporte. Se ve desactivado: no se puede cambiar. |
| **Name** | Es el nombre de la tarjeta del reporte en el catálogo. Se ve desactivado: no se puede cambiar. |
| **Description** | Texto libre que describe qué muestra el reporte; se ve en la ficha de la tarjeta. |
| **Owner** | Hasta 128 caracteres. Equipo o persona responsable del reporte; es solo informativo. |
| **UpdateFrequency** | Hasta 64 caracteres, por ejemplo `diaria` o `semanal`. Es una etiqueta informativa: no programa ninguna actualización. |
| **IsSystem** | Marca los reportes que trae la aplicación. Se ve desactivado: no se puede cambiar. |
| **Selection** | Las columnas, medidas, filtros y orden que muestra el reporte. Se ve como texto de solo lectura. |

Los cambios se ven en el [catálogo](/manual/reporting.report-catalog) la próxima vez que se abre.

La lista también muestra **Visibility**, **LastRunAt** y **LastRowCount**. Los rellena la aplicación y no aparecen en el cuadro de edición: **LastRunAt** y **LastRowCount** son la fecha de la última ejecución y las filas que devolvió, y el catálogo los muestra en la ficha del reporte.

## Eliminar una definición

1. En la fila del reporte, abre el menú de acciones y elige **Eliminar**.
2. Confirma en el cuadro de aviso: *¿Estás seguro de que deseas eliminar "nombre"? Esta acción no se puede deshacer.*

Aparece **Eliminado correctamente** y el reporte desaparece de la lista y del catálogo. Los widgets del [dashboard](/manual/dashboard.layout) que lo mostraban avisan de que el reporte ya no está disponible. Consulta [Eliminar una fila](/manual/general.02-listados#general.02-listados.eliminar-una-fila).
