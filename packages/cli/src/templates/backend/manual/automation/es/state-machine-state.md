---
route: /automation/state-machine-state
---

# Estados

Un estado es una situación en la que puede encontrarse un elemento de una máquina (por ejemplo, «Pendiente» o «Con error»). Cada estado tiene un nombre, un color con el que se pinta su insignia y un orden dentro de su máquina. La consulta y la ajusta quien administra los flujos de trabajo.

Los estados que el código de la aplicación necesita ya vienen creados y se marcan como **Estado mínimo**.

## Consultar los estados

Abre **Estados** en el grupo **Máquina de estados** del menú **Automatización**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra una fila por estado, con su **Máquina**, su **Categoría**, su **Código**, su **Nombre**, su **Color**, si es **Estado inicial** o **Estado mínimo**, y su **Orden**. Si no hay ninguno, aparece «No se encontraron estados.».

## Editar un estado

1. En la fila del estado, pulsa **Abrir menú** y **Editar**.
2. Cambia **Nombre**, **Color** u **Orden**.
3. Pulsa **Guardar**.

**Código** se muestra, pero no se puede modificar una vez creado el estado. En un estado marcado como **Estado mínimo** también puedes cambiar el nombre y el color.

Para ajustar qué estados existen y cómo se llega de uno a otro, consulta [Ajustar el ciclo de vida de una entidad](/manual/automation.state-machine-transition#automation.state-machine-transition.ajustar-el-ciclo-de-vida-de-una-entidad).

## Cambiar el estado inicial

El estado inicial es aquel en el que entra un elemento nuevo. Cada máquina tiene exactamente uno.

1. Abre con **Editar** el estado que debe ser el inicial.
2. Activa **Estado inicial**.
3. Pulsa **Guardar**.

El estado inicial anterior deja de serlo automáticamente. No puedes desactivar **Estado inicial** en el estado inicial actual: la pantalla avisa de que debes marcar otro estado como inicial en su lugar.

## Eliminar un estado

1. En el menú de la fila, elige **Eliminar**.
2. Lee el aviso de confirmación y pulsa **Eliminar**.

Consulta [Listados](/manual/general.02-listados) para el detalle del aviso. La pantalla no deja eliminar el estado inicial, un **Estado mínimo** ni un estado que ya aparece en el [historial](/manual/automation.state-machine-history); en esos casos avisa y el estado se conserva.
