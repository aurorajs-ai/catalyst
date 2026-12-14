---
id: T-487
title: Los selectores de una relación opcional permiten vaciar el valor con un «×»
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-10T23:39:50Z'
updated_date: '2026-12-11T10:14:23Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:aurora
milestone: m-11
dependencies:
  - T-480
references:
  - T-480
  - >-
    frontend/src/@aurora/components/grid-select-element/grid-select-element.component.ts
  - frontend/libs/ui/combobox/src/lib/hlm-combobox-input.ts
priority: medium
type: enhancement
ordinal: 360001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en un formulario generado, una relación opcional (`nullable` distinto de `false`) con widget `select`, `search-select` o `async-search-select` no se puede vaciar cuando ya tiene valor.

Evidencia (medido en T-480, 2026-12-11): `select.eta` no tiene «×» ni opción vacía, y Spartan `hlm-select` no tiene botón de limpiar. `au-search-select` acepta `showClear`, pero ningún partial generado lo enlaza, salvo `grid-select-element.eta`. `au-async-search-select` no tiene `showClear`.

Hecho cuando: los tres widgets muestran el «×» en una relación opcional con valor, con el mismo hueco final, el mismo color y el mismo efecto al pasar el ratón que el combobox de Spartan y `grid-select-element` (T-480). El helm de Spartan (`frontend/libs/ui/`) no se modifica.

Test command: pnpm --filter aurora-front test --include=src/@aurora/components/**/*search-select*.spec.ts --watch=false

Files to touch:
- frontend/src/@aurora/components/search-select/
- frontend/src/@aurora/components/async-search-select/
- packages/cli/src/templates/codegen/partials/relationships/select.eta
- packages/cli/src/templates/codegen/partials/relationships/search-select.eta
- packages/cli/src/templates/codegen/partials/relationships/async-search-select.eta
- packages/cli/test/codegen/frontend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una relación opcional con widget `select` muestra el «×» cuando tiene valor; al pulsarlo, el campo queda en `null` (con test)
- [x] #2 Una relación opcional con widget `search-select` muestra el «×» (el partial enlaza `showClear`), y una obligatoria no (con test del partial)
- [x] #3 `au-async-search-select` acepta `showClear` y vacía el valor a `null`; su partial lo enlaza solo en una relación opcional (con test)
- [x] #4 El «×» de los tres widgets comparte el hueco final, el color y el efecto al pasar el ratón del combobox de Spartan; comprobado en el navegador
- [x] #5 El helm de Spartan (`frontend/libs/ui/`) no cambia; si el «×» de `select` necesita un componente nuevo de Aurora, se aprueba antes como artefacto nuevo
- [x] #6 Procesos y reglas de negocio de `aurora` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #7 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Evidencia de los criterios (commit fcef2265d, rama task/T-487):

- #1: componente nuevo `au-select` (`frontend/src/@aurora/components/select/`), aprobado como artefacto nuevo; `select.eta` lo renderiza con `showClear` cuando `nullable !== false`. Tests: `select.component.spec.ts` (el «×» aparece con valor, el clic deja `null`, el foco vuelve al disparador) y `packages/cli/test/codegen/frontend/relationship-clear.test.ts`. Navegador (fixture/relation-host-dialog, DEMO-DIALOG-1): el clic en «×» deja «Seleccionar», el foco en `#selectItemId` y «Guardar» habilitado.
- #2: `search-select.eta` enlaza `showClear` solo en relación opcional; `relationship-clear.test.ts` cubre opcional y obligatoria.
- #3: `au-async-search-select` acepta `showClear` (`async-search-select.component.spec.ts`: lo reenvía al combobox y el vaciado deja `value() === null`); `async-search-select.eta` lo enlaza solo en opcional (`relationship-clear.test.ts`).
- #4: navegador, temas claro y oscuro: el «×» de select, search-select y grid-select-element ocupa el mismo hueco final y tiene el mismo color; en oscuro el campo conserva el realce con el puntero sobre el «×»; en claro no hay realce, igual que el trigger de Spartan. El «×» de async-search-select se ve en el mismo hueco con texto en el campo; con un valor guardado no se puede ver hasta T-488 (el resolver no carga la relación y el campo muestra «Seleccionar»).
- #5: `git diff --stat origin/main -- frontend/libs/ui/` vacío.
- #6: `bc:aurora` es el framework: no existe `blueprint/aurora/` (sin processes.yaml ni reglas de negocio); ninguna harness rule cubre las rutas tocadas — sin cambios.
- #7: pendiente; vía directa: `catalyst-docs-from-spec` modo B tras la fusión.

Verificación: judgment-day (un juez, ronda 1: 3 avisos; aria-required refutado — Spartan no reenvía el atributo y ya quedaba en un host sin rol; hover y foco verificados y corregidos; ronda 2 limpia). `/code-review medium`: aria-required refutado otra vez; pérdida de la comprobación en compilación del displayField en select aceptada como consecuencia de la forma aprobada y documentada en `catalyst-schema/front-presentation.md`.

Tests: front `*select*.spec.ts` 137/137; `pnpm cli:test` 5547 passing; `pnpm test:packager` 528/528; `tsc --noEmit` limpio; Prettier limpio; hr:lint-barrels sin violaciones en el commit.

PR: https://github.com/aurorajs-ai/catalyst/pull/839

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #839

#7: actualizada — https://github.com/aurorajs-ai/docs/pull/36 (guía `configure-a-frontend-module`, EN y ES: el «×» en los cuatro widgets many-to-one y la comprobación en compilación del displayField solo en multiple-select). `pnpm build` y `pnpm check:links` correctos.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-11T10:11:09Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
