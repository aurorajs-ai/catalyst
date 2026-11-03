---
route: /automation/state-machine-history
---

# Historial de estados

El historial es el registro de los movimientos de los elementos entre estados: cada vez que un elemento entra en su máquina o pasa de un estado a otro queda una fila. Se consulta para saber qué ha pasado con un elemento y si lo movió una persona o la propia aplicación.

## Consultar el historial

Abre **Historial de estados** en el grupo **Máquina de estados** del menú **Automatización**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra una fila por movimiento, con su **Máquina**, el estado de origen, el estado de destino y si el movimiento fue **Automática**. Los dos estados aparecen en columnas con el mismo título, **Estado**: la primera es el origen y la segunda, el destino. Cuando el elemento entra por primera vez en la máquina no tiene estado de origen. Si no hay ninguno, aparece «No se encontraron registros de historial.».

El historial es de solo lectura: no se puede crear, editar ni eliminar ninguna fila. Por eso no se puede eliminar un [estado](/manual/automation.state-machine-state) que ya aparece en él.
