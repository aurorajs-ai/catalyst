---
route: /automation/rules-engine-operator
---

# Operadores del motor de reglas

Un operador es la forma de comparar un campo con un valor en una condición («existe», «es igual a», «es uno de»…). Los operadores son comunes a todas las entidades. La consulta y la ajusta quien administra las reglas.

Los operadores no se crean ni se eliminan desde esta pantalla. Aquí solo se cambia su etiqueta.

## Consultar los operadores

Abre **Operadores** en el grupo **Motor de reglas** del menú **Automatización**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra una fila por operador:

| Columna | Qué indica |
| --- | --- |
| **Código** | El identificador del operador. |
| **Etiqueta** | El nombre con el que se ofrece al componer reglas. |
| **Tipo de valor** | Qué valor pide el operador: **Sin valor**, **Un valor** o **Lista de valores**. |
| **Tipos de valor** | Los tipos de campo con los que se puede usar. |

Si no hay ninguno, aparece «No se encontraron operadores.».

## Operadores disponibles

| Código | Pide | Se cumple cuando |
| --- | --- | --- |
| **EXISTS** | Sin valor | El dato tiene contenido: no está vacío ni es una lista sin elementos. |
| **NOT_EXISTS** | Sin valor | El dato está vacío o es una lista sin elementos. |
| **EQUALS** | Un valor | El dato es exactamente igual al valor. |
| **NOT_EQUALS** | Un valor | El dato no es exactamente igual al valor. |
| **IN** | Lista de valores | El dato es exactamente igual a alguno de los valores de la lista. |
| **NOT_IN** | Lista de valores | El dato no es igual a ninguno de los valores de la lista. |

La comparación es exacta: distingue mayúsculas de minúsculas, no ignora espacios y `5.0` no es igual a `5`. Un campo de tipo **Booleano** solo admite **EQUALS** y **NOT_EQUALS**; los demás tipos admiten los seis. Al componer una regla, el desplegable **Operador** ofrece solo los operadores que admiten el tipo del campo elegido.

## Cambiar la etiqueta de un operador

1. En la fila del operador, pulsa **Abrir menú** y **Editar**.
2. Cambia **Etiqueta**. **Código** se muestra, pero no se puede modificar.
3. Pulsa **Guardar**.

Es la etiqueta que ves en el desplegable **Operador** de [Reglas](/manual/automation.rules-engine-definition). Los operadores aparecen al principio con etiquetas en inglés (**Exists**, **Does not exist**, **Equals**, **Does not equal**, **Is one of** e **Is none of**); cámbialas aquí si quieres verlas en tu idioma. Consulta [Formularios](/manual/general.03-formularios) para el funcionamiento general del formulario.
