---
id: T-102
title: Dejar de emitir imports sin usar en un formulario generado sin campos
status: In Progress
assignee: []
created_date: '2026-09-15 23:44'
updated_date: '2026-09-16 05:54'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:cli'
dependencies: []
references:
  - T-90
priority: low
type: bug
ordinal: 250
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un formulario generado que no pinta ningún campo declara igualmente FormField y ValidationMessagePipe en `imports`. Angular avisa con NG8113 en cada build, y el ruido tapa avisos que sí importan.

Evidencia: BillingRunFormComponent, generado desde cliter/biller/billing-run.aurora.yaml, pinta un `<form>` vacío porque ninguna propiedad del YAML declara maquetado de formulario. `pnpm dev` emite dos NG8113 por ese fichero en cada build. En la plantilla `__module_name__-form.component.ts.eta` el gate ya existe para uno de los tres imports: HlmFieldImports está condicionado a `hasAnyRenderedField` (línea 292), FormField se añade siempre (línea 288) y ValidationMessagePipe depende de `hasNonBooleanField` (línea 291), que salió verdadero con cero campos pintados. Esa asimetría entre las dos banderas es el defecto. Medido: 1 de 56 componentes de formulario generados tiene el `<form>` vacío.

Hecho cuando: un formulario generado sin campos pintados no declara ningún import que no use, y un test del generador lo impide en el futuro.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta
- packages/cli/test/codegen/frontend/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un formulario generado cuyo <form> queda sin campos pintados no declara FormField ni ValidationMessagePipe en imports
- [ ] #2 Un test del generador en packages/cli/test/codegen/frontend falla si esos imports vuelven a emitirse en ese caso
- [ ] #3 Los formularios que si pintan campos siguen declarando exactamente los imports que usan, sin regresion en las suites existentes
- [ ] #4 La variante embed del mismo formulario se comprueba y se corrige si tiene el mismo defecto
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
created: 2026-09-16 00:08
---
unnamed-failure
Rama: task/T-102
Log: .backlog/.dispatch/T-102/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---
<!-- COMMENTS:END -->
