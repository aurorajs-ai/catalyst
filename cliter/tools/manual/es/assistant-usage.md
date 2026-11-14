---
route: /tools/assistant-usage
---

# Consumo

Esta pantalla muestra los tokens que cada cuenta ha gastado en el asistente de ayuda, mes a mes. Sirve para vigilar el coste del asistente y comprobar si una cuenta se acerca a su límite. Es una pantalla de solo lectura.

## Consultar el consumo

Abre **Consumo** en la sección **Asistente** del menú **Herramientas**. Para buscar, filtrar, ordenar, elegir columnas y exportar, consulta [Listados](/manual/general.02-listados).

La lista muestra una fila por cada cuenta y mes, con su **ID de fila**, el **Periodo**, los **Tokens de entrada** y los **Tokens de salida**. Si no hay consumo registrado, aparece el mensaje «No hay consumo registrado.»

| Columna | Qué cuenta |
| --- | --- |
| **Periodo** | El mes natural, escrito como año y mes (por ejemplo, `2026-10`). Cada mes empieza con el contador a cero. |
| **Tokens de entrada** | Lo que el asistente ha leído para responder: la pregunta, el contexto y el texto del manual. |
| **Tokens de salida** | Lo que el asistente ha escrito en sus respuestas. |

Ten en cuenta:

- Toda pregunta al asistente consume tokens y queda anotada, también cuando el asistente la rechaza por estar fuera de su alcance.
- Si una cuenta ha alcanzado su límite mensual, o se ha alcanzado el tope global de la plataforma, el asistente rechaza la pregunta sin consumir nada.
- En esta pantalla no se crean, editan ni eliminan filas: las anota el propio asistente.

El límite de cada cuenta lo fijan las [políticas de uso](/manual/tools.assistant-usage-policy).
