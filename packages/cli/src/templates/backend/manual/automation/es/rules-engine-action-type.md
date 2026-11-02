---
route: /automation/rules-engine-action-type
---

# Tipos de acción del motor de reglas

Un tipo de acción es algo que una regla puede hacer cuando se cumplen sus condiciones (por ejemplo, avisar a alguien o pasar el elemento a otro estado). Cada entidad ofrece los suyos. La consulta y la ajusta quien administra las reglas.

Los tipos de acción no se crean ni se eliminan desde esta pantalla: los da de alta la propia aplicación junto con su entidad. Aquí solo se cambia su etiqueta.

## Consultar los tipos de acción

Abre **Tipos de acción** en el grupo **Motor de reglas** del menú **Automatización**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra una fila por tipo de acción, con su **Entidad**, su **Código** y su **Etiqueta**. Si no hay ninguno, aparece «No se encontraron tipos de acción.».

Si una entidad tiene una máquina de estados y lo ha activado, ofrece además el tipo **MOVE_TO_STATE**, que mueve el elemento a un estado. Pide un parámetro, el código del estado de destino, que se elige entre los estados de la máquina de la entidad. Si el elemento ya está en ese estado, la acción no hace nada.

## Cambiar la etiqueta de un tipo de acción

1. En la fila del tipo de acción, pulsa **Abrir menú** y **Editar**.
2. Cambia **Etiqueta**. **Código** se muestra, pero no se puede modificar.
3. Pulsa **Guardar**.

La etiqueta es el título de la columna de acción al componer reglas en [Reglas](/manual/automation.rules-engine-definition) y el nombre que ves en el desplegable **Tipo de acción**. Los parámetros de cada tipo los fija la aplicación; no se editan aquí. Consulta [Formularios](/manual/general.03-formularios) para el funcionamiento general del formulario.
