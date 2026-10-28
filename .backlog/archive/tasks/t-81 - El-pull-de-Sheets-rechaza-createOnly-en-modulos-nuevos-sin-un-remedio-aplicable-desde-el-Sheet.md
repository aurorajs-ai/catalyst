---
id: T-81
title: 'Desde el Sheet, un modulo nuevo no puede conservar createOnly'
status: Done
assignee: []
created_date: '2026-09-14 10:06'
updated_date: '2026-09-15 06:52'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:cli'
milestone: m-8
dependencies: []
references:
  - T-27
priority: low
type: bug
ordinal: 18500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `readModuleSheet` valida el esquema final con las reglas del loader y toma `excludedOperations` solo del YAML que ya existe. Un modulo NUEVO (sin YAML) o un pivot que solo existe en el Sheet no tienen `excludedOperations`, asi que cualquier fila con `createOnly` se rechaza siempre. El remedio que se muestra ("add upsert to excludedOperations") no se puede aplicar desde el Sheet, y el mensaje presenta el nombre del Sheet como si fuera un fichero ('YAML schema error in "widget"'), con la ruta '/widget.code' porque el contexto acotado esta vacio. Hay salida (desmarcar createOnly, hacer pull, editar el YAML y volver a marcar), pero es torpe.

Evidencia: ronda 8 de judgment-day sobre T-27, los dos jueces (uno lo califica WARNING real y el otro SUGGESTION). `sheet-to-yaml.ts:251-263` (esquema de modulo nuevo sin excludedOperations), `:300-306` (llamada a validatePropertyFlags), `:885-894` (AuroraPivot sin excludedOperations). En la misma ronda: faltan tests de que las filas de pivot descartadas no bloquean el pull, de que se respeta el excludedOperations de un pivot existente y de que validatePropertyFlags no muta el esquema (clon); y hay dos comentarios falsos en `sheet-to-yaml.test.ts:135` y `:393`.

Hecho cuando: un pull de modulo nuevo con createOnly da un mensaje que el autor puede seguir, y los tres comportamientos citados tienen un test que falla si se rompen.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/sheets/sync/sheet-to-yaml.ts
- packages/cli/src/generator/domain/schema-loader.ts
- packages/cli/test/sheets/sync/sheet-to-yaml.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un pull de modulo nuevo, o de un pivot que solo existe en el Sheet, con una fila createOnly, termina con un mensaje cuyo remedio el autor puede aplicar, o se acepta si se decide que el pull no debe aplicar esa regla; la decision queda escrita con su motivo
- [x] #2 El mensaje de rechazo del pull no presenta el nombre del Sheet como fichero ni muestra una ruta con el contexto acotado vacio
- [x] #3 Hay tests que fallan si se rompen estos comportamientos: las filas de pivot descartadas no bloquean el pull, se respeta el excludedOperations de un pivot existente y validatePropertyFlags no muta el esquema
- [x] #4 Los comentarios de sheet-to-yaml.test.ts sobre la forma que produce un push y sobre el reemplazo del pivot dicen solo cosas ciertas
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Diagnóstico confirmado leyendo sheet-to-yaml.ts, schema-loader.ts, pivot-transformer.ts, relationship-transformer.ts:

1. readModuleSheet() llama validatePropertyFlags(..., existingSchema?.excludedOperations, sheetName). Para módulo nuevo (sin existingSchema) o pivot nuevo-solo-en-Sheet (atado por mergePivotsIntoProperties desde cero), excludedOperations es indeterminable — el Sheet no tiene columna para eso y no existe YAML editable todavía. La regla createOnly+upsert de schema-loader.ts trata "undefined" igual que "declarado sin excluir", así que rechaza siempre. El remedio mostrado (editar excludedOperations) no aplica: no hay fichero.
2. boundedContextName se fija a '' al crear un schema nuevo (línea ~259), así que propertyPath sale "/widget.code"; y yamlPath pasado a validatePropertyFlags es el nombre de la pestaña del Sheet, no un fichero.
3. mergePivotsIntoProperties() solo asigna prop.relationship.pivot cuando aún no existe uno (nunca sobreescribe un pivot existente) — confirma AC#3(a): filas de pivot descartadas ya no bloquean nada hoy, falta el test de regresión.
4. mergeProperties() preserva relationship.pivot existente vía spread — confirma AC#3(b): el excludedOperations de un pivot existente ya se respeta hoy, falta el test.
5. validatePropertyFlags ya clona con structuredClone antes de normalizar — confirma AC#3(c): ya no muta, falta el test.
6. Dos comentarios falsos verificados: test:135 describe que mergePivotsIntoProperties "reemplaza el pivot wholesale" — falso, solo asigna si falta. test:393 describe el separador 'tags-tag' como "la convención que produce un push real" — falso: el push (relationship-transformer.ts / pivot-transformer.ts) usa pivot.moduleName tal cual como nombre de separador, no `<property>-<aggregateName>`; ese patrón es solo el fallback heurístico de mergePivotsIntoProperties para cuando no hay existingSchema.

Diseño de la corrección (AC#1, opción "se acepta" con motivo escrito en comentario):
- readModuleSheet gana un parámetro opcional boundedContextName (default ''); pullBoundedContext lo pasa desde context.boundedContextName. Corrige la ruta vacía en el mensaje Y en el YAML escrito para módulos nuevos.
- mergePivotsIntoProperties devuelve el Set de índices cuyo pivot fue recién atado desde el Sheet (antes devolvía void).
- readModuleSheet construye un clon SOLO para validar (no se escribe a disco): para el módulo top-level, si no hay existingSchema, pasa ['upsert'] en vez de undefined; para cada pivot recién atado sin excludedOperations propio, fija ['upsert'] solo en el clon. Motivo documentado en comentario: la regla createOnly+upsert es la ÚNICA que depende de excludedOperations; el resto de las 6 reglas de validatePropertyFlags se siguen aplicando igual. Diferir esta regla a la próxima `catalyst generate` (que sí tiene un fichero real y editable) no dispara comportamiento roto silencioso, porque el generate inmediatamente siguiente la vuelve a comprobar.
- yamlPath pasado a validatePropertyFlags cambia de sheetName a `${sheetName}.aurora.yaml` para que el mensaje ya no confunda la pestaña del Sheet con un fichero.

TDD: tests nuevos en sheet-to-yaml.test.ts primero (rojo), luego el código (verde). Comando: pnpm cli:test (posttest corre lint).
Sin cambios en schema-loader.ts: sus 7 reglas y el clon ya son correctos, solo necesitaban test de regresión desde el archivo de test declarado.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Precision medida: el mensaje de rechazo ofrece dos remedios, anadir upsert a excludedOperations o quitar el flag. Desde el Sheet solo se puede quitar el flag; conservar createOnly en un modulo nuevo, o en un pivot que solo existe en el Sheet, exige editar un YAML. La descripcion dice que el remedio no se puede aplicar desde el Sheet: vale solo para la primera opcion.

Reintento 2: los cuatro AC y los DoD 1-3 ya estaban marcados con evidencia del intento anterior; no hacia falta tocar codigo. Ejecute pnpm cli:test en este worktree: 2792 passing, 0 failing; ESLint 0 errores (75 warnings preexistentes, no relacionados con el diff). Working tree limpio, todo commiteado en task/T-81 (commit e192dac89). Queda pendiente solo el DoD 4, abrir la PR a main, que corresponde al cierre del dispatcher.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** reintento
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: respuesta a Blocked
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-81/intento-2
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-14 22:31
---
ac-check-failed
Quedan criterios sin marcar con evidencia:
- AC #1: Un pull de modulo nuevo, o de un pivot que solo existe en el Sheet, con una fila createOnly, termina con un mensaje cuyo remedio el autor puede aplicar, o se acepta si se decide que el pull no debe aplicar esa regla; la decision queda escrita con su motivo
- AC #2: El mensaje de rechazo del pull no presenta el nombre del Sheet como fichero ni muestra una ruta con el contexto acotado vacio
- AC #3: Hay tests que fallan si se rompen estos comportamientos: las filas de pivot descartadas no bloquean el pull, se respeta el excludedOperations de un pivot existente y validatePropertyFlags no muta el esquema
- AC #4: Los comentarios de sheet-to-yaml.test.ts sobre la forma que produce un push y sobre el reemplazo del pivot dicen solo cosas ciertas
Rama: task/T-81
Log: .backlog/.dispatch/T-81/intento-1/run.log
Rutas de la lista blanda tocadas por el intento (requieren lectura humana): packages/cli/src/sheets/sync/sheet-to-yaml.ts, packages/cli/test/sheets/sync/sheet-to-yaml.test.ts
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

author: orquestador
created: 2026-09-15 06:28
---
Verificacion humana del intento 1. Reviso el diff de `main...task/T-81` (commit e192dac89, 2 ficheros, +425/-32) y marco los cuatro criterios. Los tests y el lint ya venian medidos por el intento; yo NO he vuelto a ejecutar `pnpm cli:test`.

AC #1 — evidencia: `sheet-to-yaml.ts:332` fija `excludedOperationsForValidation = ['upsert']` cuando no hay `existingSchema`, y `:328` hace lo mismo con cada pivot recien atado desde el Sheet. Se resuelve por la via "se acepta": el pull deja de aplicar la regla `createOnly` + `upsert` en un ambito sin `excludedOperations` real en disco, y la difiere al siguiente `catalyst generate`. El motivo queda escrito en el comentario que precede al bloque. Decision aprobada por el humano el 2026-09-15; las otras seis reglas de `validatePropertyFlags` se siguen aplicando igual.

AC #2 — evidencia: `sheet-to-yaml.ts:200` anade el parametro `boundedContextName` y `:64`/`:122` lo pasan desde `context.boundedContextName`, asi que la ruta ya no sale con el segmento vacio. `:352` pasa `${sheetName}.aurora.yaml` como `yamlPath`, de modo que el mensaje ya no presenta la pestana del Sheet como fichero.

AC #3 — evidencia: nueve tests nuevos en `sheet-to-yaml.test.ts`. Los tres comportamientos citados quedan cubiertos en `:574` (una fila de pivot descartada no bloquea el pull), `:636` (se respeta el `excludedOperations` de un pivot existente) y `:740` (`validatePropertyFlags` clona y no muta).

AC #4 — evidencia: los dos comentarios falsos estan reescritos. `sheet-to-yaml.test.ts:136` ya no afirma que `mergePivotsIntoProperties` reemplaza el pivot entero; explica que solo asigna cuando falta. `:478` ya no presenta `tags-tag` como la forma que produce un push real; aclara que el push escribe `pivot.moduleName` literal y que ese patron es solo la heuristica de respaldo.

Reencolo en la misma rama `task/T-81`. El reintento parte del trabajo ya commiteado; no hay que rehacerlo. Queda pendiente solo el DoD #4, la PR a main.
---

created: 2026-09-15 06:35
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/206
---

created: 2026-09-15 06:52
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
