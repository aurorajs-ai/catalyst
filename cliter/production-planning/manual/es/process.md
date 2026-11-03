---
route: /production-planning/process
---

# Procesos

Un proceso es una actividad productiva que el operario registra sobre un lote: pesada inicial, compactar, granular, tamizar, mezclar, moler, acondicionamiento, limpieza o montaje, por ejemplo. La aplicación ya incluye los procesos habituales; esta pantalla permite revisarlos y ajustar sus requisitos. La usan las personas que administran los datos maestros.

Esta pantalla sigue el funcionamiento común de los listados y los formularios: consulta [Listados](/manual/general.02-listados) y [Formularios](/manual/general.03-formularios).

## Qué requisitos tiene un proceso

La lista muestra, para cada proceso, las columnas **ID de fila**, **Nombre**, **Requiere peso** y **Requiere equipo**.

| Requisito | Qué significa |
| --- | --- |
| **Requiere peso** | Al finalizar un evento de este proceso, el operario debe indicar el peso en kilos. |
| **Requiere equipo** | El proceso solo se ofrece para un lote si alguno de los equipos del lote puede realizarlo. Sin este requisito, el proceso se ofrece siempre. |

Dos procesos alimentan los totales de la campaña: el peso de **Pesada inicial** se suma al **Peso inicial total**, y el de **Acondicionamiento primario** se suma al **Peso procesado total**. El peso de los demás procesos queda en el evento pero no se suma a los totales.

## Crear o editar un proceso

1. Pulsa **Nuevo Proceso**, o **Editar** en el menú de la fila.
2. Escribe el **Nombre** (obligatorio, hasta 255 caracteres).
3. Activa **Requiere peso** y **Requiere equipo** según corresponda.
4. Pulsa **Crear** o **Guardar**.

No puedes desactivar **Requiere equipo** en un proceso que ya está asignado a algún equipo: la pantalla avisa con «No se puede desmarcar «Requiere equipo»: el proceso está asignado a uno o más equipos. Quítalo de esos equipos primero.» Quita el proceso de esos equipos (consulta [Editar un equipo](/manual/production-planning.equipment#production-planning.equipment.editar-un-equipo)) y vuelve a intentarlo.

Un proceso que no requiere equipo no se ofrece al crear o editar un equipo, porque se realiza sin él.
