---
route: /automation/state-machine-transition
---

# Transiciones

Una transición es un paso permitido de un estado a otro dentro de una máquina. Un elemento solo cambia de estado si existe la transición correspondiente. Puede ser **Automática** (la ejecuta la propia aplicación) o manual (la ejecuta una persona con un rol autorizado). La consulta y la ajusta quien administra los flujos de trabajo.

## Consultar las transiciones

Abre **Transiciones** en el grupo **Máquina de estados** del menú **Automatización**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra una fila por transición, con su **Máquina**, el estado de origen, el estado de destino, si es **Automática** y sus **Roles autorizados**. Los dos estados aparecen en columnas con el mismo título, **Estado**: la primera es el origen y la segunda, el destino. Si no hay ninguna, aparece «No se encontraron transiciones.».

## Ajustar el ciclo de vida de una entidad
<!-- process: shape-lifecycle -->

1. Si hace falta, [ajusta los estados](/manual/automation.state-machine-state#automation.state-machine-state.editar-un-estado): su nombre, su color, su orden o cuál es el [estado inicial](/manual/automation.state-machine-state#automation.state-machine-state.cambiar-el-estado-inicial).
2. [Crea las transiciones](/manual/automation.state-machine-transition#automation.state-machine-transition.crear-una-transicion) que faltan entre los estados.
3. En cada transición manual, [elige qué roles pueden ejecutarla](/manual/automation.state-machine-transition#automation.state-machine-transition.elegir-que-roles-ejecutan-una-transicion-manual).

Un estado que no es inicial y al que no llega ninguna transición es inalcanzable: ningún elemento puede entrar en él. Así se reserva un estado sin necesidad de ninguna marca especial.

## Crear una transición

1. Pulsa **Nueva Transición**.
2. Elige la **Máquina**, el **Estado origen** y el **Estado destino**.
3. Activa **Automática** si debe ejecutarla la aplicación sin intervención de una persona.
4. Pulsa **Crear**.

La transición aparece en la lista. Los dos estados deben pertenecer a la máquina elegida; si no, la pantalla avisa y no se guarda nada. Para crear, editar y eliminar en general, consulta [Formularios](/manual/general.03-formularios). La **Máquina** no se puede cambiar después de crear la transición.

## Elegir qué roles ejecutan una transición manual

1. En la fila de la transición, pulsa **Abrir menú** y **Editar**.
2. En la sección **Roles autorizados**, pulsa **Vincular**, elige los roles y confirma.
3. Para quitar un rol, selecciónalo y pulsa **Desvincular**.

Los roles se gestionan una vez creada la transición: esta sección no aparece al crearla. Una transición manual solo la puede ejecutar una persona que tenga alguno de sus roles; si no tiene ninguno, nadie puede ejecutarla. Una transición **Automática** no tiene en cuenta los roles.

## Eliminar una transición

1. En el menú de la fila, elige **Eliminar**.
2. Lee el aviso de confirmación y pulsa **Eliminar**.

Consulta [Listados](/manual/general.02-listados) para el detalle del aviso.
