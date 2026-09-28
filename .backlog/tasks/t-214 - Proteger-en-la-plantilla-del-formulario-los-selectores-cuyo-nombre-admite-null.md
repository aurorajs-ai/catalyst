---
id: T-214
title: Proteger en la plantilla del formulario los selectores cuyo nombre admite null
status: In Progress
assignee: []
created_date: '2026-09-28 17:36'
updated_date: '2026-09-28 17:47'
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
- [ ] #1 La plantilla emite para cada selector de relación un itemLabelOf que compila tanto si el name de la entidad relacionada admite null como si no (guard siempre, o solo cuando admite null: decidir y dejarlo escrito en el PR)
- [ ] #2 Un test de la plantilla genera los dos casos (name nullable y no nullable) y falla si se quita el guard (TDD sobre la plantilla, no sobre el fichero generado)
- [ ] #3 legal-entity-form.component.ts y tax-form.component.ts quedan como los genera la plantilla: sin el parche a mano ni su región customizations para el país, y regenerar esos módulos no deja ningún .origin por este motivo
- [ ] #4 tsc --noEmit del frontend sin errores y pnpm cli:test en verde
- [ ] #5 El espejo del packager está regenerado y pnpm test:packager pasa
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
