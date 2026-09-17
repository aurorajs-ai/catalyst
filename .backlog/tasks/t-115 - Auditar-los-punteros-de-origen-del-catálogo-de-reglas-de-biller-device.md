---
id: T-115
title: Auditar los punteros de origen del catálogo de reglas de biller/device
status: In Progress
assignee: []
created_date: '2026-09-17 13:10'
updated_date: '2026-09-17 21:35'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:biller'
  - 'mode:supervised'
milestone: m-5
dependencies: []
references:
  - T-110
  - 'https://github.com/avvale/aurora-catalyst/pull/242'
priority: low
type: chore
ordinal: 104500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: nueve punteros de la sección `### Implementa` de `cliter/biller/business-rules/device.md` apuntan a líneas que no contienen lo que citan. Un lector que audite una regla siguiendo su puntero aterriza en un import de Drizzle o en mitad de otra propiedad del YAML. El catálogo deja de ser memoria y pasa a ser ruido.

Evidencia: medidos uno a uno abriendo cada fichero destino durante la revisión de T-110 (PR #242). `:111` y `:320` citan `device.aurora.yaml:87-90` para `deliveredAt`, que vive en `:113-120`. `:185` y `:217` citan `:46-57` para `tariffId`, que vive en `:53-69`. `:318` y `:481` citan `:60-67` para `feeMode`, que vive en `:70-81`. `:187-188` cita `biller-drizzle-device.schema.ts:14` para la columna `tariffId`, que está en `:23`. `:478` y `:479-480` citan rangos de `transit.aurora.yaml` desplazados. T-110 refrescó solo los dos punteros que su propio cambio rompió; el resto es deriva anterior.

Hecho cuando: cada puntero de `### Implementa` y `### Tests` de ese fichero cita la línea que de verdad contiene la expresión, verificada abriendo el destino.

Sin Test command: la verificación de esta tarea es `pnpm br:validate`, que no encaja en la gramática que acepta el cierre del despachador. Por eso NO es despachable y se trabaja en una sesión interactiva. Encolarla la dejaría Blocked por la guarda 1.

Files to touch:
- cliter/biller/business-rules/device.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada puntero de las secciones Implementa y Tests de cliter/biller/business-rules/device.md se verifica abriendo el fichero destino y leyendo la línea citada
- [ ] #2 Los punteros desfasados quedan corregidos; los correctos no se tocan
- [ ] #3 No se modifica ningún Enunciado ni ninguna tabla de Casos exhaustivos, y no se deroga ninguna regla
- [ ] #4 last_updated del fichero se refresca y pnpm br:validate sale sin errores
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
