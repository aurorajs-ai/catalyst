---
id: T-486
title: Una lista embebida en una tarjeta no cambia el breadcrumb de la página
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-10T15:40:05Z'
updated_date: '2026-12-11T10:12:21Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:aurora
milestone: m-11
dependencies:
  - T-482
references:
  - T-482
priority: medium
type: bug
ordinal: 359001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en la edición de un registro con una tarjeta grid-elements-manager, el breadcrumb muestra el módulo hijo y no el de la página. Ejemplo: al editar custom-field-parent `DEMO-PARENT-1`, el breadcrumb dice «Hijos de campos personalizados». Lo ve cualquier usuario que edite un módulo con esa tarjeta: 8 blueprints la usan, entre ellos `iam/bounded-context`, `business-partner-portal/business-partner` y `business-partner-portal/legal-entity`.

Evidencia: recorrido en el navegador de T-482 (2026-12-10). Causa: `__module_name__-list.component.ts.eta:954` llama a `useBreadcrumbs(...)` sin condición al crear la lista; `breadcrumb.service.ts:40-41` escribe en un servicio compartido (gana el último) y lo vacía al destruirse. La tarjeta del padre contiene la lista del hijo (`custom-field-parent-detail.component.ts:105`), que pisa el breadcrumb del padre. La lista ya tiene `mode = input<'standalone' | 'embed'>` (`:656`), pero un input no está disponible al inicializar el campo.

Hecho cuando: una lista en modo `embed` no escribe ni vacía el breadcrumb; en modo `standalone` lo escribe como hoy.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta
- packages/cli/test/codegen/frontend/
- frontend/src/app/domains/admin/apps/fixture/custom-field-child/features/custom-field-child-list.component.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La lista generada en modo embed no escribe ni vacía el breadcrumb, con test de la plantilla que falla sin el arreglo
- [x] #2 La lista generada en modo standalone escribe su breadcrumb como hoy, con test
- [x] #3 Tras regenerar el BC fixture, al editar un custom-field-parent el breadcrumb muestra el módulo padre (comprobado en el navegador)
- [x] #4 Al cerrar la edición del padre y volver al listado, el breadcrumb del listado es el correcto (comprobado en el navegador)
- [x] #5 Procesos y reglas de negocio de `aurora` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #6 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Evidencia (PR #841):
- AC1/AC2: embed-breadcrumb.test.ts, 4 casos (3 fallaban sin el arreglo). pnpm cli:test 5544 passing, 0 failing.
- AC3/AC4: navegador en la app del worktree. Editar DEMO-PARENT-1 muestra «Padres de campos personalizados › Editar»; al cancelar, el breadcrumb del listado.
- AC5: sin cambios. No existe blueprint/aurora y ningún proceso ni regla menciona el breadcrumb.
- AC6: pendiente; vía directa, docs-from-spec tras la fusión.
- Alcance ampliado con aprobación: iam/permission, 5 listas de business-partner-portal y el espejo identity del packager.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #841

AC6: sin cambios. La documentación ya dice que la lista en mode="embed" se muestra sin cabecera ni breadcrumb (docs: en|es/concepts/frontend/embed-mode.md y guides/frontend/implement-grid-elements-manager.md). El arreglo restaura ese comportamiento documentado (catalyst-docs-from-spec, modo B).
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-11T10:11:03Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
