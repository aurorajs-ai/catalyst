---
route: /reporting/report-category
---

# Categorías de reporte

Una categoría agrupa reportes en el catálogo y les da su color: el nombre es el título del grupo en la lista de [Reportes](/manual/reporting.report-catalog) y el color tiñe el icono y el punto de cada reporte del grupo. Esta pantalla la usan las personas que administran el catálogo de reportes; se abre desde **Gestor de reportes** en el menú lateral.

La lista y los formularios funcionan como en el resto de la aplicación: consulta [Listados](/manual/general.02-listados) y [Formularios](/manual/general.03-formularios).

Una instalación nueva trae ya las categorías Ventas, Finanzas, RRHH, Operaciones, Marketing, System, IAM y Producción, cada una con su color.

## Crear una categoría

1. Abre **Categorías** dentro de **Gestor de reportes**.
2. Pulsa **Nuevo Categoría de reporte**.
3. Escribe el **Nombre** (obligatorio, hasta 128 caracteres), por ejemplo `Compras`.
4. Elige el **Color** (obligatorio): abre el selector y pulsa una de las muestras, arrastra por la paleta, o escribe el código en formato `#rrggbb`, por ejemplo `#f97316`.
5. Pulsa **Crear**.

La categoría aparece en la lista. Un reporte solo usa una categoría cuando se le asigna; crearla no cambia el catálogo.

| Campo | Qué es |
| --- | --- |
| **Nombre** | Título del grupo en el catálogo. No puede repetirse entre categorías. |
| **Color** | Código de color de siete caracteres (`#` y seis dígitos o letras de la a a la f). Una categoría con un color que no cumple ese formato no se guarda. |

La lista muestra además el **Row Id**, un número correlativo que asigna la aplicación, y el código del **Color**.

## Cambiar el nombre o el color

1. En la fila de la categoría, abre el menú de acciones y elige **Editar**.
2. Cambia el **Nombre** o el **Color**.
3. Pulsa **Guardar**.

El catálogo de reportes usa el nuevo nombre y el nuevo color la próxima vez que se abre.

Las categorías que trae una instalación nueva se crean una sola vez: si cambias el color o el nombre de una de ellas, no se vuelve a su valor original al reiniciar la aplicación.

## Eliminar una categoría

1. En la fila de la categoría, abre el menú de acciones y elige **Eliminar**.
2. Confirma en el cuadro de aviso.

Antes de eliminar una categoría, comprueba que ningún reporte la usa: la pantalla no lo impide ni lo avisa. Consulta [Eliminar una fila](/manual/general.02-listados#general.02-listados.eliminar-una-fila).
