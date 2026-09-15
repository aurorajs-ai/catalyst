---
id: T-92
title: >-
  Retirar el alias readonly de aurora-2.0.json en el repositorio
  aurora-json-schema
status: In Progress
assignee: []
created_date: '2026-09-15 10:40'
updated_date: '2026-09-15 22:55'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:schema'
milestone: m-8
dependencies: []
references:
  - T-89
priority: medium
type: chore
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la propiedad readonly sigue declarada en el JSON Schema de Aurora, y su descripcion promete la retirada en core-back 3.0.0 y en la siguiente major del CLI. T-89 ya cumplio la mitad de core-back, asi que esa descripcion describe un estado que ya no existe.

Evidencia: aurora-2.0.json linea 226 declara la clave, y la linea 228 dice Will be removed in core-back 3.0.0 and the next CLI major. La linea 19 la lista en un enum. Hay tres fixtures que la ejercitan: test/aurora-2.0/book.aurora.yaml, test/aurora-2.0/valid-deprecated-readonly-property.aurora.yaml y negative_test/aurora-2.0/invalid-property-both-readonly-spellings.aurora.yaml.

Ojo con el desfase de majors: core-back ya retiro el alias, pero el CLI NO. El loader del CLI sigue normalizando un readonly de YAML a readOnly, asi que el JSON Schema todavia tiene que ACEPTAR la clave. Lo que hay que corregir es la descripcion, no necesariamente la propiedad. Decidir cual de las dos antes de tocar nada.

Hecho cuando: la descripcion de la clave en aurora-2.0.json dice la verdad sobre que superficie la acepta hoy, y los fixtures siguen coherentes con esa decision.

ATENCION: esta tarea NO es despachable. El trabajo vive en el repositorio aurora-json-schema, fuera de este checkout, asi que no admite ni un Test command ni un Files to touch validos. Se trabaja en sesion interactiva.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La descripcion de la clave readonly en aurora-2.0.json refleja que core-back ya no la lee y que el loader del CLI si la sigue aceptando
- [ ] #2 Los tres fixtures que ejercitan la grafia antigua siguen coherentes con la decision tomada sobre la propiedad
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-15 22:52
---
Bloqueado: la tarea no declara la línea "Test command:" en su descripción, o la deja vacía — sin ella el close no puede probar nada, y el criterio "scoped tests pass" de la Definition of Done se quedaría sin evidencia. Declara el comando con el que se verifica el cambio (p. ej. "pnpm --filter aurora-back test").
---

created: 2026-09-15 22:55
---
Respuesta al bloqueo: la tarea no es despachable por diseno, tal y como avisa su propia descripcion. El trabajo vive en el repositorio aurora-json-schema, fuera de este checkout, asi que ningun Test command ejecutable desde el slot puede probarlo. No se re-encola: se trabaja en sesion interactiva supervisada.
---
<!-- COMMENTS:END -->
