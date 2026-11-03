---
route: /production-planning/production-dashboard
---

# Panel de producción

El panel de producción es la pantalla de trabajo del operario: muestra los lotes que tiene asignados y los eventos de producción, y permite empezar y terminar cada actividad. Está pensado para usarse también en una tableta. La usan los operarios; el personal técnico puede abrirla para seguir la producción.

## Ver tus lotes

A la izquierda, la lista **Lotes** muestra los lotes que tienes asignados y cuya campaña está aprovisionada, en curso o en espera. Cada lote indica su peso objetivo en kilos, su código, el producto, el número de **Lote** y su estado. Para buscar uno, escribe en **Buscar lote...** (por código, por número de lote o por código de campaña). Si no tienes ninguno, aparece «Sin lotes». La flecha de la cabecera de la lista la pliega para dar más sitio a los eventos; en una pantalla pequeña, el nombre del lote abre la lista en un panel lateral.

En la esquina superior derecha, **Conectado** indica que el panel recibe los cambios en directo: cuando el personal técnico te asigna o retira un lote, o cambia su estado, el panel se actualiza sin refrescar la página. **Sin conexión** indica que no los recibe; recarga la página.

Pulsa un lote para abrir **Detalle del lote**, con su código, el producto y su referencia, las salas, el peso objetivo y el estado. Seleccionar un lote no filtra los eventos: fija sobre qué lote se creará el próximo evento.

En el centro se muestran los eventos de **todos** tus lotes: los que están en curso y los que has finalizado en los últimos tres días. Si no hay ninguno, aparece «Sin eventos». Cada evento indica el proceso, el producto y el lote, la sala y el equipo. Un evento en curso muestra un contador de tiempo que avanza en segundos; uno finalizado muestra su duración, su peso, la hora de fin y el motivo de parada.

## Iniciar un evento

1. Pulsa el lote sobre el que vas a trabajar.
2. En **Detalle del lote**, pulsa **Nuevo evento**.
3. En **Proceso**, elige el proceso que vas a hacer. Solo se ofrecen los que el lote admite en este momento (ver más abajo).
4. En **Sala**, elige una de las salas del lote, o deja **-- Sin sala --**.
5. Si el lote tiene equipos que pueden hacer ese proceso, aparece **Equipo**: elígelo. Si solo hay uno, ya viene elegido.
6. Pulsa **Crear evento**.

Aparece «Evento creado» y el evento empieza a contar el tiempo. El lote pasa a **En curso**, y la campaña también.

Los procesos que se ofrecen dependen de la historia del lote:

- Mientras el lote no tiene ningún evento, solo se ofrecen **Pesada inicial**, **Montaje** y **Limpieza**.
- Cuando ya tiene eventos, se ofrecen además los procesos que no requieren equipo (como **Acondicionamiento primario** y **Acondicionamiento secundario**) y los que pueden hacer los equipos asignados al lote.

## Finalizar un evento

1. En el evento en curso, pulsa **Finalizar**.
2. Si el proceso exige peso, escribe el **Peso producido** en kilos, no en gramos (por ejemplo, `12,5`), y pulsa **Continuar**. El peso debe ser mayor que cero.
3. En **Finalizar evento**, elige el motivo:

   | Motivo | Cuándo usarlo |
   | --- | --- |
   | **Proceso completado** | El proceso ha terminado. |
   | **Parada de trabajo** | Se interrumpe el trabajo, por fin de jornada, almuerzo u otro motivo. |
   | **Incidencia** | Se para por un problema: elige el tipo de incidencia, o **Otras (describir abajo)** y descríbela en el texto. |
   | **Otro** | Cualquier otro motivo: es obligatorio describirlo en el texto. |

4. Pulsa **Confirmar**.

Aparece «Evento finalizado». El evento pasa a **Finalizado** con su duración, y el lote pasa a **En espera**; la campaña también, si ningún otro lote tiene un evento en marcha. Para una incidencia, la aplicación exige un tipo de incidencia o una descripción.

Al finalizar, la duración se suma al lote y a la campaña. El peso se suma al **Peso total** del lote y al **Peso inicial total** de la campaña si el proceso es **Pesada inicial**, y al **Peso procesado total** si es **Acondicionamiento primario**; con otros procesos el peso queda en el evento y no se suma a esos totales.

Los tipos de incidencia disponibles se mantienen en [Tipos de incidencia](/manual/production-planning.issue-type).

## Eliminar un evento

Si un evento se creó por error, puedes eliminarlo mientras sigue en curso.

1. En el evento en curso, pulsa **Eliminar**.
2. Confirma en el aviso «Se eliminará el evento de forma permanente. ¿Continuar?» pulsando **Eliminar**.

Aparece «Evento borrado». Si era el único evento del lote, el lote vuelve a **Pendiente**. Los eventos finalizados no se pueden eliminar desde aquí; si hay que corregirlos, consulta [Editar un evento](/manual/production-planning.production-order-position-event#production-planning.production-order-position-event.editar-un-evento).

## Registrar la producción de un lote

<!-- process: record-production -->

Un lote se fabrica registrando, evento a evento, todo lo que se hace sobre él. Antes, el lote debe estar planificado: consulta [Planificar una campaña](/manual/production-planning.production-order-header#production-planning.production-order-header.planificar-una-campana).

1. En el panel, el operario empieza cada actividad: consulta [Iniciar un evento](/manual/production-planning.production-dashboard#production-planning.production-dashboard.iniciar-un-evento). Normalmente empieza por la pesada inicial.
2. Al terminar o parar la actividad, la finaliza: consulta [Finalizar un evento](/manual/production-planning.production-dashboard#production-planning.production-dashboard.finalizar-un-evento).
3. Se repiten los pasos 1 y 2 para cada actividad del lote.
4. Si algún dato quedó mal registrado, el personal técnico lo corrige en la pantalla de eventos: consulta [Editar un evento](/manual/production-planning.production-order-position-event#production-planning.production-order-position-event.editar-un-evento). Este paso es opcional.
5. Cuando el lote ha terminado, el personal técnico lo cierra en la campaña: consulta [Cerrar un lote](/manual/production-planning.production-order-header#production-planning.production-order-header.cerrar-un-lote). Al cerrar el último lote, la campaña queda **Finalizada**.

Durante todo el proceso, la campaña acumula los pesos y la duración de sus lotes: se ven en su bloque **Resultados de producción**. Los kilos y las horas de los eventos finalizados alimentan además los [informes de rendimiento](/manual/production-planning.production-order-position-event#production-planning.production-order-position-event.informes-de-rendimiento).
