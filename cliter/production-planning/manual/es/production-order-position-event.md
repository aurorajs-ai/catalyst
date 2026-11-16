---
route: /production-planning/production-order-position-event
---

# Eventos de producción

Un evento es cada actividad productiva que se registra sobre un lote: qué proceso se hizo, en qué sala y con qué equipo, cuándo empezó y terminó, cuánto pesó y por qué se paró. Todos los eventos forman el diario de fabricación. Esta pantalla lista los eventos de todos los lotes y sirve para revisarlos y corregirlos; la usa el personal técnico y de supervisión. Los operarios registran sus eventos en el [panel de producción](/manual/production-planning.production-dashboard), y los eventos de un solo lote también se ven desde la columna **Eventos** de la [campaña](/manual/production-planning.production-order-header#production-planning.production-order-header.ver-los-eventos-de-un-lote).

Esta pantalla sigue el funcionamiento común de los listados y los formularios: consulta [Listados](/manual/general.02-listados) y [Formularios](/manual/general.03-formularios).

## Qué muestra la lista

| Columna | Qué muestra |
| --- | --- |
| **ID de fila** | Número correlativo del evento. |
| **Lote** | Número de lote asignado al lote de producción del evento. |
| **Código** | Código del lote de producción al que pertenece. |
| **Equipo** | Con qué equipo se hizo. |
| **Operario** | Cuenta de la persona que registró el evento. |
| **Peso total** | Kilos pesados en el evento. |
| **Duración total** | Tiempo del evento, en horas, minutos y segundos. |
| **Kilos/hora** | Rendimiento del evento: **Peso total** entre **Duración total**. |
| **Estado** | **En curso** si el evento sigue abierto, **Finalizado** si ya terminó. |
| **Proceso**, **Sala** | Qué se hizo y dónde. |
| **Inicio**, **Fin** | Cuándo empezó y terminó. |
| **Motivo de parada** | Por qué terminó: **Proceso completado**, **Parada de trabajo**, **Incidencia** u **Otro**. |
| **Tipo de incidencia** | La causa elegida cuando el motivo es **Incidencia**. |
| **Observaciones** | Texto libre que explica la parada. |

Un evento **En curso** aún no tiene **Fin** ni **Duración total**. **Kilos/hora** queda vacío mientras falte el peso o la duración del evento, y también cuando la duración es cero. Esta columna no se puede ordenar ni filtrar.

## Finalizar un evento

1. En el menú de la fila de un evento **En curso**, pulsa **Finalizar**.
2. Si el proceso exige peso, escribe el **Peso producido** en kilos (mayor que cero) y pulsa **Continuar**.
3. Elige el motivo de finalización y pulsa **Confirmar**.

Es el mismo procedimiento que en el panel de producción: consulta [Finalizar un evento](/manual/production-planning.production-dashboard#production-planning.production-dashboard.finalizar-un-evento). Aparece «Evento finalizado correctamente».

## Editar un evento

Se edita un evento para corregir un dato mal registrado.

1. En el menú de la fila, elige **Editar**.
2. Cambia los datos que necesites:
   - **Proceso** (obligatorio), **Sala** y **Equipo**.
   - **Inicio** y **Fin**. En un evento **En curso** no se puede indicar el fin; en uno **Finalizado** son obligatorios los dos, y el fin no puede ser anterior al inicio.
   - **Motivo de parada** (obligatorio) y **Tipo de incidencia**.
   - **Peso total**, en kilos.
   - **Observaciones**.
3. Pulsa **Guardar**.

La **Duración total** se muestra pero no se escribe: se calcula con el inicio y el fin. Si la pantalla rechaza el cambio, no se guarda nada.

Al corregir un evento **Finalizado**, la duración y el peso del lote y de la campaña se recalculan con el cambio, y si cambias el proceso, el peso se traslada al total que corresponde al nuevo proceso. Consulta [Resultados de producción](/manual/production-planning.production-order-header#production-planning.production-order-header.editar-una-campana).

## Eliminar un evento

1. En el menú de la fila, elige **Eliminar** y confirma.

Solo se pueden eliminar eventos **En curso**: con un evento **Finalizado** la pantalla muestra un error y no lo elimina. Si era el único evento del lote, el lote vuelve a **Pendiente**, y la campaña también si no le quedan otros lotes con actividad. Consulta [Eliminar un evento](/manual/production-planning.production-dashboard#production-planning.production-dashboard.eliminar-un-evento).

## Informes de rendimiento

Con los eventos finalizados se calculan los informes de rendimiento. Aparecen en **Reportes**, en la categoría **Producción**, y puedes marcarlos como favoritos o mostrarlos en tu dashboard como cualquier otro reporte: consulta [Reportes](/manual/reporting.report-catalog). Solo los ves si tu cuenta puede consultar los eventos de producción.

| Reporte | Agrupa por |
| --- | --- |
| **Rendimiento por producto, lote, usuario, equipo y proceso** | Producto, lote, usuario, equipo y proceso. |
| **Rendimiento por producto, equipo y proceso** | Producto, equipo y proceso. |
| **Rendimiento por usuario, equipo y proceso** | Usuario, equipo y proceso. |

Los tres muestran las mismas cifras:

| Columna | Qué significa |
| --- | --- |
| **Kilos** | Suma de los kilos de los eventos del grupo. |
| **Horas** | Suma de las horas de los eventos del grupo. |
| **Kg/h (bruto)** | Kilos entre horas del grupo (la suma de kilos dividida por la suma de horas, no una media de rendimientos). Es bruto porque cuenta todos los eventos, incluidos limpieza y montaje. |

Los nombres de los reportes y de las columnas se muestran en español. Un evento sin operario o sin equipo se agrupa bajo un valor vacío.

El reporte ofrece el filtro **Periodo**: un evento cuenta solo si empezó y terminó dentro del periodo elegido. Los eventos **En curso** no cuentan hasta que se finalizan. La tabla se puede ordenar y exportar a **CSV** o a **Excel** (consulta [Exportar un reporte](/manual/reporting.report-catalog#reporting.report-catalog.exportar-un-reporte)); el archivo **Excel** lleva extensión `.xls` pero es un archivo de texto con valores separados, igual que el CSV.
