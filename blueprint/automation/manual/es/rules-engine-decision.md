---
route: /automation/rules-engine-decision
---

# Decisiones del motor de reglas

Cada vez que el motor de reglas evalúa un elemento queda registrada una decisión: los datos que leyó, las reglas que comprobó y las acciones que aplicó. Esta pantalla sirve para responder a «por qué se hizo esto con este elemento» y «qué regla lo provocó».

## Consultar las decisiones

Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra una fila por evaluación, con su **N.º**, su **Fecha**, la **Entidad** evaluada, el **Elemento**, la **Cuenta** que la provocó y las **Reglas que coinciden**, en el orden en que se evaluaron. Si la evaluación la provocó la propia aplicación, la cuenta aparece vacía; si ninguna regla coincidió, no aparece ninguna regla. Si no hay ninguna decisión, aparece «No se encontraron decisiones.».

Puedes filtrar por **Entidad**, eligiendo una o varias de las [entidades](/manual/automation.rules-engine-entity) del motor, y por **Elemento**. El filtro por elemento busca el identificador completo: si escribes solo una parte, la lista queda vacía. Los dos filtros se combinan.

Las decisiones son de solo lectura: no se puede crear, editar ni eliminar ninguna.

## Leer una decisión

Abre el menú de una fila y elige **Ver**. La decisión tiene su propia dirección, así que puedes copiarla y volver a ella más tarde.

La pantalla muestra primero la fecha, la entidad, el elemento y la cuenta. Después, dos bloques:

- **Hechos**: cada campo que resolvió la evaluación, con su valor en ese momento. Un campo sin valor aparece como «Sin valor» y un valor de lista muestra todos sus elementos.
- **Reglas evaluadas**: todas las reglas que se comprobaron, coincidan o no, en orden de evaluación. Cada una indica su prioridad y si **Coincide** o **No coincide**. La regla en la que la evaluación se detuvo lleva la marca «La evaluación se detuvo aquí».

Para cada regla, la tabla de **Condiciones** explica por qué se cumplió o no: el campo, el operador, el operando con el que se comparó, el hecho que se leyó, el resultado y, si al evaluar la condición se produjo un error, el mensaje de error. Cuando el campo no se pudo resolver, el hecho aparece como «No resuelto». La tabla de **Acciones** muestra, en el orden registrado, lo que hizo la regla: la acción, sus parámetros, su estado (**Correcta**, **Fallida** o **Excluida**) y el mensaje si hubo error. Una regla que no coincidió no tiene acciones.

La decisión es una copia de lo que ocurrió: si después se renombra o se cambia una regla, la decisión sigue mostrando la regla tal como estaba. Los nombres de campos, operadores y acciones se muestran con el código registrado.
