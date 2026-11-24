---
id: T-329
title: El formulario de key-value no muestra el texto cifrado de un valor SECRET
status: Done
assignee: []
created_date: '2026-10-28T23:55:00Z'
updated_date: '2026-10-29T08:21:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:tools
dependencies: []
priority: medium
type: bug
ordinal: 201001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Al editar una clave-valor de tipo SECRET, el formulario carga el texto cifrado en el campo **Valor**. Con **Mostrar valor**, el usuario ve el texto cifrado, no el valor original.

Hallazgo del piloto del manual de usuario (T-325, capítulo `blueprint/tools/manual/es/key-value.md`).

Evidencia:
- La lectura por id no descifra ni oculta el valor: solo `ToolsKeyValueConfigService` y los handlers de crear/actualizar tocan el cifrado (`backend/src/@app/tools/key-value/shared/services/tools-key-value-config.service.ts:17`).
- El formulario enlaza el campo al valor leído (`frontend/src/app/domains/admin/apps/tools/key-value/features/key-value-form.component.ts:291-303`).
- Guardar sin tocar el valor no lo estropea: `Obj.diffAtomic` no detecta cambio (`tools-update-key-value-by-id.handler.ts:51`). Escribir un valor nuevo completo lo cifra bien (`:56`).
- Los otros secretos del BC siguen otra norma: BR-TOOLS-CUSTOM-FIELD-007 y BR-TOOLS-MAILBOX-001 dicen que ninguna lectura de la API devuelve el secreto (T-177).

Riesgos secundarios que hay que medir en la tarea:
- Si el usuario añade texto al cifrado mostrado, se cifra una cadena basura.
- Si el usuario cambia el tipo de SECRET a otro sin escribir valor, el texto cifrado queda guardado como valor del tipo nuevo.

Decisión de diseño pendiente (por eso es supervisada): alinear key-value con la norma de los otros secretos del BC (la API no devuelve el valor SECRET; el formulario de edición lo deja vacío y un valor vacío conserva el actual) u otra opción.

Cuando se corrija, actualizar la sección «Guardar un valor secreto» del capítulo del manual.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Al editar una clave-valor SECRET, el usuario no ve el texto cifrado
- [x] #2 Guardar una clave SECRET sin escribir un valor nuevo conserva el secreto actual
- [x] #3 Cambiar el tipo desde SECRET no deja el texto cifrado como valor del tipo nuevo
- [x] #4 Un comentario en T-325 indica qué debe describir la sección «Guardar un valor secreto» de blueprint/tools/manual/es/key-value.md (el capítulo solo existe en la rama de T-325)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Registro de ejecución

- **Modo:** supervisada — decisión de diseño pendiente sobre cómo tratar el secreto (norma de los otros secretos del BC u otra opción)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 4 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #561
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-29T07:53:00Z

---

Evidencia (PR #561, rama task/T-329):
- AC1: toolsKeyValueMaskSecret oculta value en find, find-by-id, get, paginate y en las respuestas de create, update y delete; también sin type (agregaciones). El formulario empieza vacío para SECRET. Tests: tools-key-value-mask-secret.function.spec.ts, specs de los handlers de find/get/paginate/delete y key-value-form.component.spec.ts.
- AC2: toolsKeyValueResolveSecretUpdate quita value vacío si el tipo sigue SECRET; el formulario no lo envía. Test: tools-update-key-value-by-id.handler.spec.ts (no llama a serializeValueByType ni persiste value).
- AC3: cruzar el límite SECRET sin valor nuevo devuelve 400 (tools.error.keyValueSecretTypeChangeRequiresValue); con valor, se escribe siempre. Tests en ambas direcciones en el spec del handler de update; error visible en el formulario para todos los tipos.
- AC4: comentario añadido en T-325 (opción A aprobada por el propietario).
- DoD: vitest key-value + bridges 133/133; ng test del formulario 34/34; test:packager 366/366; Prettier OK en el diff; hr:lint-barrels sin violaciones.

---

created: 2026-10-29T08:21:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
