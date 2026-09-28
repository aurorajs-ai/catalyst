---
id: T-214
title: Aceptar en itemLabelOf opciones cuyo nombre admite null
status: Done
assignee: []
created_date: '2026-09-28 17:36'
updated_date: '2026-09-28 19:23'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-13
dependencies:
  - T-124
priority: medium
type: bug
ordinal: 86001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la plantilla del formulario genera, para cada selector de una relación, `itemLabelOf(this.<relación>Options)`. itemLabelOf exige que el campo name de las opciones no admita null. Si el name de la entidad relacionada admite null en GraphQL (por ejemplo CommonCountry.name), el formulario generado no compila (TS2345).
Evidencia:
- Plantilla: packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta:552 (sin guard; la línea 550 es la variante con displayFieldTemplate).
- Parcheado a mano dos veces con el mismo guard dentro de /* #region customizations */: legal-entity-form.component.ts (selector de país) y fiscal/tax/features/tax-form.component.ts (selector de país, T-124).
- En T-124, cada regeneración de fiscal/tax volvió a emitir la línea sin guard y dejó un .origin para conciliar (tres veces el 2026-09-28): la región customizations documenta el parche, pero no lo protege.
Decisión del propietario (2026-09-28): corregirlo en la plantilla, donde nace (regla de oro 2), en una tarea propia. Es un cambio de la forma del código que genera la plantilla: consentimiento dado en la sesión de T-124; el PR lleva revisión humana.
Hecho cuando: un selector cuya relación tiene name nullable se genera ya protegido y compila, y los dos formularios parcheados a mano quedan como los genera la plantilla.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta
- packages/cli/test/
- frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity/features/legal-entity-form.component.ts
- frontend/src/app/domains/admin/apps/fiscal/tax/features/tax-form.component.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La sobrecarga de itemLabelOf sin plantilla acepta opciones cuyo name admite null (frontend/src/@aurora/lib/item-label-of.ts y su copia del andamio del CLI), y la plantilla .eta del formulario no cambia
- [x] #2 Un test de item-label-of falla si la firma vuelve a exigir name: string (TDD sobre la firma, visto en rojo antes del cambio)
- [x] #3 legal-entity-form.component.ts y tax-form.component.ts quedan como los genera la plantilla: sin el parche a mano ni su región customizations para el país, y regenerar esos módulos no deja ningún .origin por este motivo
- [x] #4 tsc --noEmit del frontend sin errores y pnpm cli:test en verde
- [x] #5 El espejo del packager está regenerado y pnpm test:packager pasa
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
Decisión del propietario 2026-09-28: la causa es la firma de itemLabelOf (name: string en la sobrecarga sin plantilla), no la plantilla. En ejecución expandDisplayFieldTemplate ya convierte null en cadena vacía. Se corrige la firma en frontend/src/@aurora/lib/item-label-of.ts y en packages/cli/src/templates/frontend/application/src/@aurora/lib/item-label-of.ts; la plantilla .eta no se toca.

Evidencia 2026-09-28: #1 item-label-of.ts:27 `name?: string | null` en frontend y andamio del CLI (idénticos por cmp); la .eta no cambia. La clave es opcional porque CommonCountry.name es `name?: Maybe<string>`: con `name: string | null` los dos formularios seguían dando TS2345. #2 `npx ng test --include=src/@aurora/lib/item-label-of.spec.ts --watch=false` dio TS2345 con la firma antigua; ahora 7/7. #3 regenerados legal-entity y fiscal/tax con --force: ningún .origin del formulario; deriva ajena restaurada a HEAD. #4 tsc --noEmit (app y spec) 0 errores; pnpm cli:test 3418 passing. Revisión: un juez ciego (conformidad 4/4 PRESENT) y /code-review medium. Hallazgo común descartado por YAGNI: con `name?` un tipo sin `name` compila y la etiqueta sale vacía; sin incidente y visible a simple vista. Aceptado: el spec fija `name?: string | null`.

#5: publish.mjs no cambia el espejo (árbol limpio tras regenerar); pnpm test:packager 264 pass, 0 fail. hr:lint-barrels sin violaciones en los ficheros staged (el hook pre-commit); prettier --check del frontend en verde, y las copias del CLI son idénticas. PR #342 a main.

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised; trabajada en sesión interactiva
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #342
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
La sobrecarga por defecto de itemLabelOf acepta `name?: string | null` (frontend y andamio del CLI). legal-entity-form y tax-form quedan como los genera la plantilla, sin el parche a mano. La plantilla .eta no cambia. PR #342 fusionada el 2026-09-28.
<!-- SECTION:FINAL_SUMMARY:END -->
