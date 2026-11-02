---
route: /automation/rules-engine-field
---

# Campos del motor de reglas

Un campo es un dato del elemento que una condición puede comparar (por ejemplo, un código, un importe o un estado). Cada entidad ofrece los suyos. La consulta y la ajusta quien administra las reglas.

Los campos no se crean ni se eliminan desde esta pantalla: los da de alta la propia aplicación junto con su entidad. Aquí solo se cambia su etiqueta.

## Consultar los campos

Abre **Campos** en el grupo **Motor de reglas** del menú **Automatización**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra una fila por campo:

| Columna | Qué indica |
| --- | --- |
| **Entidad** | La entidad a la que pertenece el campo. |
| **Código** | El identificador del campo. |
| **Etiqueta** | El nombre con el que se ofrece el campo al componer reglas. |
| **Tipo de valor** | Qué clase de dato es: **Texto**, **Número**, **Opciones**, **Referencia** o **Booleano**. Determina el control con el que se escribe el valor de una condición y los operadores que se pueden usar. |
| **Campo de línea** | Si el elemento tiene varias posiciones (por ejemplo, las líneas de un documento) y la condición se evalúa en cada una. |

Si no hay ninguno, aparece «No se encontraron campos.».

## Cambiar la etiqueta de un campo

1. En la fila del campo, pulsa **Abrir menú** y **Editar**.
2. Cambia **Etiqueta**. **Código** se muestra, pero no se puede modificar.
3. Pulsa **Guardar**.

La etiqueta es la que ves en el desplegable **Campo** al añadir una condición en [Reglas](/manual/automation.rules-engine-definition). El tipo de valor y si es un campo de línea los fija la aplicación; no se editan aquí. Consulta [Formularios](/manual/general.03-formularios) para el funcionamiento general del formulario.

## Condiciones sobre un campo de línea

Una condición sobre un campo de línea se cumple cuando al menos una de sus posiciones la cumple, y cada condición busca su propia posición. Si el elemento no tiene ninguna posición, la condición no se cumple nunca, tampoco con un operador negativo como **NOT_EXISTS** o **NOT_IN**.
