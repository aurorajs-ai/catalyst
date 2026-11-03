---
route: /reporting
---

# Reportes

El catálogo de reportes reúne las consultas de datos que tu cuenta puede ver. Eliges un reporte de la lista de la izquierda y su resultado aparece a la derecha, en una tabla que puedes ordenar, filtrar por fechas y exportar. Lo usa cualquier persona con acceso a **Reportes** en el menú lateral.

La tabla de un reporte comparte con los listados de la aplicación la ordenación, la paginación y la elección de columnas: consulta [Listados](/manual/general.02-listados). Aquí se explica lo propio de los reportes.

## Consultar un reporte

1. Abre **Reportes** en el menú lateral.
2. En **Catálogo de reportes**, pulsa la tarjeta del reporte que quieres ver.

Mientras se prepara el resultado, la zona de la derecha muestra una tabla en gris. Después ves el nombre del reporte, su descripción y una etiqueta con su categoría. Si el reporte indica cada cuánto se actualiza, o cuándo se ejecutó por última vez, también lo ves ahí. Debajo está la tabla con el resultado.

Antes de elegir ningún reporte, la zona de la derecha muestra **Selecciona un reporte del catálogo para visualizarlo.**

Los reportes se agrupan por categoría. Cada grupo muestra el color de su categoría y cuántos reportes contiene; los reportes sin categoría aparecen juntos en un grupo aparte. El contador junto al título del catálogo indica cuántos reportes tienes disponibles.

Cada tarjeta muestra el nombre del reporte y, cuando se conocen, el número de filas de su último resultado y hace cuánto se ejecutó. Si dejas el puntero sobre el icono de la tarjeta, se abre una ficha con la descripción, la categoría, la **Frecuencia**, las **Filas** y cuándo fue **Actualizado**; un guion (—) indica que ese dato no se conoce. Los reportes compartidos por todas las personas no guardan ese dato, así que en ellos verás guiones.

Para dar más sitio al resultado, pulsa la flecha de la cabecera del catálogo (**Colapsar catálogo**): el catálogo se reduce a una barra estrecha con el número de reportes. Pulsa la flecha de esa barra (**Expandir catálogo**) para recuperarlo.

Solo ves los reportes a los que tu cuenta tiene acceso. Un reporte creado por una persona concreta solo lo ve esa persona. Si no hay ninguno disponible, el catálogo muestra **No hay reportes disponibles todavía.** Si no se puede cargar, muestra **No se pudo cargar el catálogo de reportes. Por favor, inténtalo de nuevo.**

La tabla muestra primero las columnas que describen cada fila y después las cifras calculadas. Los números se muestran con el formato de España, con su unidad cuando la tienen.

## Buscar un reporte

1. Escribe en **Buscar por nombre o categoría...**, encima de la lista.
2. La lista se reduce a los reportes cuyo nombre o categoría contienen ese texto, sin distinguir mayúsculas.

Pulsa **Limpiar búsqueda** (la **X** del campo) para ver de nuevo todos los reportes. Si nada coincide, aparece **Sin resultados para «texto»**.

## Marcar un reporte como favorito

Los favoritos son personales: nadie más ve los tuyos.

1. Pulsa la estrella de la tarjeta del reporte (**Añadir a favoritos**).

La estrella se rellena y el reporte pasa también a la sección **Favoritos**, que aparece al principio de la lista con el número de favoritos. Para quitarlo, pulsa de nuevo la estrella (**Quitar de favoritos**). Si la aplicación no consigue guardar el cambio, la estrella vuelve a su estado anterior.

Los favoritos se conservan entre sesiones.

## Filtrar y ordenar el resultado

Algunos reportes ofrecen filtros sobre sus fechas. Cuando el reporte los tiene, aparecen encima de la tabla.

1. Rellena las dos fechas del filtro, el principio y el fin del periodo. El día final se incluye en el resultado.
2. Pulsa **Aplicar**.

El resultado se vuelve a calcular con ese periodo. Si falta una de las dos fechas, el filtro no se aplica. Para quitar el filtro, vacía las fechas y pulsa **Aplicar**.

Un reporte puede traer ya aplicados algunos filtros y un orden: lo que eliges se combina con ellos. Al pasar a otro reporte, los filtros que habías aplicado se descartan.

Haz clic en el título de una columna para ordenar por ella; consulta [Ordenar y paginar](/manual/general.02-listados#general.02-listados.ordenar-y-paginar). Con el botón **Columnas** eliges qué columnas ver. Al pie de la tabla, el selector de filas por página ofrece 10, 25, 50 o 100.

## Exportar un reporte

1. Pulsa **Exportar**, en la cabecera del reporte.
2. Elige **Descargar CSV** o **Descargar Excel**.

El archivo se llama como el reporte. Los números se guardan como números, con coma decimal, sin separador de miles y con tres decimales como máximo, para que una hoja de cálculo en español los lea como cifras. El archivo contiene las filas de la página que estás viendo, no el resultado completo: para exportar más filas, aumenta las filas por página.

## Mostrar un reporte en tu dashboard

Puedes poner un reporte en tu [dashboard](/manual/dashboard.layout) como un valor, una gráfica o una tabla. El dashboard explica cómo [añadir un widget](/manual/dashboard.layout#dashboard.layout.anadir-un-widget) y cómo [reconfigurarlo](/manual/dashboard.layout#dashboard.layout.reconfigurar-un-widget). Aquí está lo propio de los widgets de reportes. Solo ves estos widgets si tu cuenta tiene acceso a los reportes.

| Widget | Pestaña | Qué muestra |
| --- | --- | --- |
| **Valor de un reporte** | **KPIs** | Una fila del reporte, con una comparación opcional frente al periodo anterior. |
| **Serie de un reporte** | **Gráficas** | Una gráfica de líneas o de barras con las filas del reporte. |
| **Tabla de un reporte** | **Tablas** | Las primeras filas del reporte, con las columnas que elijas. |

1. En el dashboard, pulsa **Editar layout** y después **Añadir widget**.
2. Pulsa la tarjeta del widget de reporte que quieres.
3. En **Configurar widget**, elige el **Reporte**. Mientras se cargan sus columnas aparece **Cargando las columnas del reporte…**; si no se pueden cargar, el paso lo avisa.
4. Si el reporte tiene filtros de fechas, la sección **Periodos** te deja elegir uno para cada filtro (ver más abajo).
5. Rellena la configuración propia del widget (tabla siguiente).
6. Pulsa **Confirmar**; **Cancelar** cierra el paso sin cambios.
7. Pulsa **Guardar** en el dashboard.

| Widget | Configuración |
| --- | --- |
| Valor | **Columnas**: las columnas que se muestran, una cifra por columna. **Fila**: qué fila del resultado se muestra, empezando por 0. **Comparar con el periodo anterior**: muestra el cambio en porcentaje, en verde si sube y en rojo si baja; solo se puede activar si has elegido un periodo. |
| Serie | **Eje X (dimensión)**: la columna del eje horizontal, que debe ser una de las que describen cada fila. **Eje Y (medidas)**: las columnas con cifras que se dibujan. **Tipo de gráfica**: **Línea** o **Barras**. |
| Tabla | **Columnas**: las que se muestran. **Límite de filas**: cuántas filas se muestran, de 1 a 50. |

En **Periodos**, cada filtro de fechas del reporte ofrece estas opciones:

| Opción | Qué hace |
| --- | --- |
| **Sin periodo** | No limita por fechas. |
| **Periodo móvil** | Los últimos **Cantidad** días, semanas, meses, trimestres o años (**Unidad**) hasta ahora. |
| **Periodo natural** | El periodo de la **Unidad** elegida: **Actual, hasta hoy** o **Anterior, completo**. Las semanas empiezan en lunes y los trimestres en enero, abril, julio y octubre. |

El periodo no se guarda como unas fechas fijas: se vuelve a calcular cada vez que el widget se carga o se actualiza, con tu hora local.

Al pie de cada widget de reporte hay un enlace **Abrir en Reportes** que lleva a esta pantalla con ese reporte ya seleccionado, siempre que tu cuenta pueda verlo.

Un widget puede avisar de que algo ha cambiado desde que lo configuraste:

| Aviso | Qué hacer |
| --- | --- |
| **Configuración desactualizada.** | El reporte ha cambiado y ya no encaja con lo que elegiste. Usa **Reconfigurar**, en el propio aviso o al pie del widget en el modo de edición, y vuelve a elegir las columnas. |
| **Este reporte ya no está disponible.** | El reporte se ha retirado o tu cuenta ya no puede verlo. Pide acceso o quita el widget. |
| **No tienes permiso para ver este reporte.** | Tu cuenta no puede ejecutar este reporte. |
| **El resultado es demasiado grande para mostrarlo.** | Elige un periodo más corto en la configuración. |
| **Algo ha ido mal al cargar este widget.** | Vuelve a cargar el dashboard; si persiste, revisa la configuración. |
| **Comparación no disponible** | El widget Valor muestra el valor actual, pero no ha podido calcular el periodo anterior. |
| Un guion (—) | El widget Valor no ha recibido ninguna fila del reporte. |

## Qué significan los avisos

Cuando un reporte no se puede mostrar, la zona de la derecha explica el motivo.

| Aviso | Qué ocurre |
| --- | --- |
| **Error al cargar el reporte** | No se pudo calcular el resultado. Puede aparecer un código de error. Pulsa **Reintentar**. |
| **No tienes permiso para ver este reporte.** | Tu cuenta no puede ejecutar este reporte. |
| **Resultado demasiado grande** | El resultado supera el límite de filas y no se muestra ningún dato parcial. Si el reporte ofrece filtros de fechas, acota el periodo y pulsa **Aplicar**. |
| **Sin resultados** | El reporte se calculó, pero no hay filas que mostrar. |
