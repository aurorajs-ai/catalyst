---
route: /reporting/report
---

# Definiciones de reporte

Cada reporte que aparece en el [catálogo de Reportes](/manual/reporting.report-catalog) tiene aquí su definición: nombre, descripción, responsable, frecuencia de actualización y quién puede verlo. Esta pantalla la usan las personas que administran el catálogo; se abre desde **Definiciones de reporte**, dentro de **Gestor de reportes** en el menú lateral. No ejecuta reportes: para consultar su resultado, abre **Reportes**.

La lista y el cuadro de edición funcionan como en el resto de la aplicación: consulta [Listados](/manual/general.02-listados) y [Formularios](/manual/general.03-formularios). La categoría de cada reporte se administra en [Categorías de reporte](/manual/reporting.report-category).

La lista muestra, entre otras, las columnas **DefinitionKey**, **Name**, **Description**, **Owner**, **UpdateFrequency**, **IsSystem**, **Visibility**, **LastRunAt** y **LastRowCount**. Si no hay ninguna definición, aparece **No se encontraron reports.**

## Cambiar la definición de un reporte

1. En la fila del reporte, abre el menú de acciones y elige **Editar**.
2. En el cuadro **Editar Report**, cambia los campos que necesites (tabla siguiente).
3. Pulsa **Guardar**.

Aparece el aviso **Guardado correctamente**, el cuadro se cierra y la lista se actualiza. **Guardar** solo se activa cuando has cambiado algo y los campos obligatorios están rellenos.

| Campo | Qué es |
| --- | --- |
| **DefinitionKey** | Obligatorio, hasta 128 caracteres. Identifica la consulta de datos en la que se basa el reporte. |
| **Name** | Obligatorio, hasta 256 caracteres. Es el nombre de la tarjeta del reporte en el catálogo. |
| **Description** | Texto libre que describe qué muestra el reporte; se ve en la ficha de la tarjeta. |
| **Owner** | Hasta 128 caracteres. Equipo o persona responsable del reporte; es solo informativo. |
| **UpdateFrequency** | Hasta 64 caracteres, por ejemplo `diaria` o `semanal`. Es una etiqueta informativa: no programa ninguna actualización. |
| **IsSystem** | Marca los reportes que trae la aplicación. Un reporte de sistema lo ven todas las personas con acceso a los reportes. |
| **Visibility** | Obligatorio, hasta 16 caracteres. Decide quién ve el reporte en el catálogo: `public` lo ve cualquier persona con acceso a los reportes y `account` solo su propietaria. Los reportes de sistema se ven siempre. |
| **LastRunAt** y **LastRowCount** | Fecha de la última ejecución y filas que devolvió; son los datos que el catálogo muestra en la ficha del reporte. Los rellena la aplicación al ejecutarlo, y los reportes compartidos por todas las personas no los guardan. |

Los cambios se ven en el [catálogo](/manual/reporting.report-catalog) la próxima vez que se abre.

Si cambias **DefinitionKey** por un valor que no corresponde a ninguna consulta de datos de la aplicación, la definición se borra, junto con sus favoritos, la próxima vez que se inicia la aplicación.

En un reporte de sistema (**IsSystem** marcado), la aplicación vuelve a crear en cada inicio los reportes que trae, buscándolos por **DefinitionKey** y **Name**:

- Si cambias su **Name**, en el siguiente inicio vuelve a aparecer el reporte con su nombre original y el renombrado se borra, junto con sus favoritos.
- Si desmarcas **IsSystem**, en el siguiente inicio aparece otra vez el reporte de sistema y el editado queda como una copia.

En un reporte de sistema, cambia solo **Description**, **Owner**, **UpdateFrequency** y **Visibility**.

## Eliminar una definición

1. En la fila del reporte, abre el menú de acciones y elige **Eliminar**.
2. Confirma en el cuadro de aviso: *¿Estás seguro de que deseas eliminar "nombre"? Esta acción no se puede deshacer.*

Aparece **Eliminado correctamente** y el reporte desaparece de la lista y del catálogo. Los widgets del [dashboard](/manual/dashboard.layout) que lo mostraban avisan de que el reporte ya no está disponible. Consulta [Eliminar una fila](/manual/general.02-listados#general.02-listados.eliminar-una-fila).
