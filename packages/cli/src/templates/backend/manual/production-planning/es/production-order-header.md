---
route: /production-planning/production-order-header
---

# Campañas

Una campaña es la orden de producción de un producto en un centro de producción. Se divide en lotes, que son lo que fabrican los operarios, y acumula sus pesos y su duración. La crea y la gestiona el personal técnico de planificación.

Esta pantalla sigue el funcionamiento común de los listados y los formularios: consulta [Listados](/manual/general.02-listados) y [Formularios](/manual/general.03-formularios).

## Qué muestra la lista

La lista muestra una fila por campaña, con estas columnas:

| Columna | Qué muestra |
| --- | --- |
| **ID de fila** | Número correlativo de la campaña. |
| **Estado** | Situación de la campaña (ver la sección siguiente). |
| **Centro de producción** | Centro donde se ejecuta. |
| **Código** | Identificador de la campaña. |
| **Producto** | Producto que se fabrica. |
| **Fecha estimada de inicio**, **Fecha estimada de fin** | Las fechas previstas, que indica el técnico. |
| **Fecha de inicio**, **Fecha de fin** | Las fechas reales. |
| **Peso objetivo total** | Los kilos que se espera fabricar. |
| **Peso inicial total** | Kilos registrados en la pesada inicial. |
| **Peso procesado total** | Kilos registrados en el acondicionamiento primario. |
| **Duración total** | Tiempo de producción acumulado, en horas, minutos y segundos. |

Los pesos se muestran en kilos.

## Estados de una campaña

| Estado | Qué significa |
| --- | --- |
| **Pendiente** | La campaña se puede planificar, pero todavía no pasa a producción. Sus lotes no aparecen en el panel de los operarios. |
| **Aprovisionada** | La campaña está lista para producir y aún no tiene ningún evento. |
| **En curso** | Se ha registrado producción y algún lote tiene un evento en marcha. |
| **En espera** | Ya se ha producido, pero ningún lote tiene un evento en marcha. |
| **Finalizada** | Todos los lotes están cerrados. |
| **Cancelada** | La campaña está cancelada: no admite crear ni eliminar lotes. |

La campaña cambia de estado sola al crear o finalizar eventos, y al cerrar o eliminar lotes. Si añades un lote a una campaña **Finalizada**, vuelve a **Pendiente**, con las fechas de inicio y los totales conservados.

## Crear una campaña

1. Pulsa **Nuevo Campaña**. Se abre un formulario en una página propia.
2. Elige el **Centro de producción** (obligatorio).
3. Elige el **Producto** (obligatorio). Se muestra con su referencia.
4. Si quieres, indica la **Fecha estimada de inicio**, la **Fecha estimada de fin** y el **Peso objetivo total**, en kilos y con hasta tres decimales.
5. Pulsa **Crear**.

La campaña aparece en la lista con estado **Pendiente**. Su **Código** se asigna solo: lleva el año y un número correlativo que vuelve a empezar cada año (por ejemplo, `2026/0001`).

## Editar una campaña

1. En el menú de la fila, elige **Editar**.
2. Cambia los datos que necesites. Al editar también puedes corregir la **Fecha de inicio** y la **Fecha de fin**.
3. Pulsa **Guardar**.

Junto a las acciones se muestran el código y el estado de la campaña. El bloque **Resultados de producción** muestra, solo para leer, el **Peso inicial total** (peso registrado en la pesada inicial), el **Peso procesado total** (peso registrado en el acondicionamiento primario) y la **Duración total**. Los tres se calculan a medida que los operarios finalizan eventos.

La **Fecha de inicio** se rellena sola cuando se registra el primer evento de la campaña, y la **Fecha de fin** cuando se cierra el último lote.

Bajo la campaña aparece la tarjeta **Lotes de producción**, donde se gestionan los lotes. Mientras tengas cambios sin guardar en la campaña, las acciones sobre los lotes (crear, editar, cerrar y eliminar) se desactivan: guarda antes la campaña.

## Aprovisionar una campaña

Aprovisionar una campaña la pasa a producción: a partir de ese momento sus lotes pueden aparecer en el panel de los operarios. Solo se puede aprovisionar una campaña **Pendiente**.

1. En el menú de la fila de la campaña, o en su pantalla de edición, pulsa **Aprovisionar**.
2. Confirma en el aviso «¿Desea aprovisionar la campaña…?» pulsando **Aprovisionar**.

Aparece «Campaña aprovisionada» y la campaña pasa a **Aprovisionada**. Si la campaña ya había producido antes (se reabrió al añadir un lote nuevo), pasa a **En curso** en lugar de **Aprovisionada**.

## Planificar una campaña

<!-- process: plan-campaign -->

Para que los operarios puedan producir, la campaña necesita lotes, estar aprovisionada y tener operarios asignados. Antes, el producto y el centro de producción deben existir: consulta [Preparar los datos maestros de la planta](/manual/production-planning.production-center#production-planning.production-center.preparar-los-datos-maestros-de-la-planta).

1. Crea la campaña: consulta [Crear una campaña](/manual/production-planning.production-order-header#production-planning.production-order-header.crear-una-campana).
2. Añade sus lotes, con sus salas y equipos: consulta [Crear un lote](/manual/production-planning.production-order-header#production-planning.production-order-header.crear-un-lote).
3. Aprovisiona la campaña: consulta [Aprovisionar una campaña](/manual/production-planning.production-order-header#production-planning.production-order-header.aprovisionar-una-campana).
4. Asigna los operarios a cada lote, en el planificador: consulta [Asignar un operario a un lote](/manual/production-planning.planner#production-planning.planner.asignar-un-operario-a-un-lote). También puedes elegir los operarios al crear o editar el lote.

Los operarios ven el lote en su [panel de producción](/manual/production-planning.production-dashboard) cuando la campaña está aprovisionada y el lote tiene operario asignado. Una vez que se produce, el seguimiento está en [Registrar la producción de un lote](/manual/production-planning.production-dashboard#production-planning.production-dashboard.registrar-la-produccion-de-un-lote).

## Crear un lote

1. Edita la campaña y, en la tarjeta **Lotes de producción**, pulsa **Nuevo Lote de producción**.
2. Escribe el número de **Lote**, si ya lo conoces (hasta 64 caracteres).
3. Si quieres, indica la **Fecha de inicio**, la **Fecha de fin** y el **Peso objetivo total**, en kilos.
4. En **Salas**, elige las salas donde se fabricará el lote. Solo se ofrecen las salas del centro de la campaña.
5. En **Equipos**, elige los equipos que se usarán. Este campo aparece cuando hay salas elegidas.
6. En **Operarios**, elige las personas que trabajarán el lote. Este campo aparece cuando hay operarios disponibles.
7. Pulsa **Crear**.

El lote aparece en la tarjeta con estado **Pendiente** y un **Código** asignado a partir del de la campaña. Si la campaña está **Cancelada**, la pantalla rechaza crear el lote.

Los **Equipos** se ofrecen como combinaciones de equipo y formato:

- los equipos **Fijos** instalados en las salas elegidas;
- más los equipos **Móviles** del centro.

Sin salas elegidas no se ofrece ningún equipo, y si quitas una sala se retiran los equipos que dejan de ofrecerse. Los equipos del lote se guardan tal como estaban al asignarlos: si después cambian los procesos de un equipo, el lote conserva los anteriores. Para actualizarlos, quita la combinación del lote y vuelve a añadirla.

Los **Operarios** que se ofrecen son las personas con el rol de operario. Si no hay ninguna, el campo no aparece y los operarios se asignan desde el [planificador](/manual/production-planning.planner).

## Editar o eliminar un lote

1. En la tarjeta **Lotes de producción**, abre el menú de la fila del lote.
2. Elige **Editar** (cambia los datos con las mismas reglas que al crearlo) o **Eliminar** (confirma en el aviso).

Al editar un lote, el bloque **Resultados de producción** muestra, solo para leer, su **Peso total** (peso registrado en la pesada inicial), su **Peso procesado total** y su **Duración total**. Al eliminar un lote, la campaña se vuelve a evaluar con los lotes que quedan, y conserva sus totales. Una campaña **Cancelada** no admite eliminar lotes.

## Cerrar un lote

Cuando un lote ha terminado su producción, hay que cerrarlo. Solo se puede cerrar un lote **En espera**, es decir, sin ningún evento en marcha.

1. En el menú de la fila del lote, pulsa **Cerrar lote**.
2. Confirma en el aviso «¿Cerrar este lote? El lote pasará a estado finalizado y no se podrá reabrir.»

Aparece «Lote cerrado correctamente» y el lote pasa a **Finalizado**. Si era el último lote sin cerrar de la campaña, la campaña pasa a **Finalizada** y su **Fecha de fin** se pone en la fecha de hoy.

## Ver los eventos de un lote

En cada fila de lote, la columna **Eventos** indica cuántos eventos tiene (por ejemplo, «Eventos: 3», o «Eventos: 3 (con eventos en curso)»).

1. Pulsa el botón de la columna **Eventos**.
2. En el cuadro **Eventos - código del lote** se listan los eventos del lote.

Desde ese cuadro puedes finalizar un evento en curso: consulta [Finalizar un evento](/manual/production-planning.production-dashboard#production-planning.production-dashboard.finalizar-un-evento). Los demás cambios sobre eventos se hacen en [Eventos de producción](/manual/production-planning.production-order-position-event).
