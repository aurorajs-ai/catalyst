---
id: T-481
title: >-
  El selector de partner de la forma de pago carga los partners por páginas y no
  bloquea el formulario
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-09T18:04:13Z'
updated_date: '2026-12-09T23:26:59Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-11
dependencies:
  - T-360
references:
  - T-360
priority: high
type: bug
ordinal: 354001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al abrir el selector de Partner del formulario de forma de pago del partner, la pantalla se bloquea y no aparece ningún partner. Nadie puede crear ni editar una forma de pago.

Evidencia: medido el 2026-12-09 en `main` (http://localhost:4200/business-partner-portal/partner-payment-method/new) y en el worktree de T-360. `blueprint/business-partner-portal/partner-payment-method.module.yaml` declara `businessPartnerId` con `widget.type: search-select`: un widget síncrono que carga todo el conjunto con `queryGet`, sin paginación. La base compartida tiene 37.752 partners. El filtro `businessPartner` de la lista, que es asíncrono y paginado, funciona con el mismo volumen.

Hecho cuando: el selector abre al instante, busca y carga más partners por páginas, y muestra «Razón social (NIF)» (la etiqueta de T-360).

Depende de T-360: la etiqueta `{tenant.name} ({tin})` y el envío de `relations` en el selector asíncrono llegan con ese change.

Test command: pnpm --filter aurora-front test --include=src/@aurora/components/async-search-select/**/*.spec.ts --watch=false

Files to touch:
- blueprint/business-partner-portal/partner-payment-method.module.yaml
- blueprint/business-partner-portal/.locks/front/partner-payment-method.lock.json
- frontend/src/app/domains/admin/apps/business-partner-portal/partner-payment-method/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 partner-payment-method.module.yaml declara businessPartnerId con widget async-search-select y el módulo se regenera con los .origin conciliados uno a uno
- [ ] #2 En el navegador, con los 37.752 partners de la base compartida, el selector abre sin bloquear la pantalla, en alta y en edición
- [ ] #3 La búsqueda y «cargar más» del selector devuelven partners con la etiqueta «Razón social (NIF)» y sin error 400
- [ ] #4 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #5 Manual de business-partner-portal revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
