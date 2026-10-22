---
id: T-312
title: >-
  El listado de cuentas no carga tenants sin usarlos y el spec iam-account-form
  tiene Purpose
status: To Do
assignee: []
created_date: '2026-10-22 15:57'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:iam'
dependencies: []
references:
  - 'https://github.com/avvale/aurora-catalyst/pull/519'
  - T-307
priority: low
type: chore
ordinal: 183001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: dos restos detectados al cerrar T-307. El listado de cuentas pide 1000 tenants en cada apertura y la pantalla no los usa. El spec principal iam-account-form conserva el Purpose provisional TBD de un change anterior.

Evidencia: account.resolvers.ts:90-93 (accountListResolver con optionList de TENANT_LIST_CONFIG, limit 1000); account-list.component.ts:166-171 solo lo declara en un tipo. openspec validate iam-account-form --type spec --strict avisa: Purpose section is still a placeholder (TBD - created by archiving change migrate-account-form-to-signal-forms). Revisiones de la PR #519.

Hecho cuando: el listado no hace esa petición y el spec tiene un Purpose que describe la capacidad.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/iam/account/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/iam/account/data-access/account.resolvers.ts
- frontend/src/app/domains/admin/apps/iam/account/features/account-list.component.ts
- openspec/specs/iam-account-form/spec.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 accountListResolver ya no pide tenantOptions, y account-list.component.ts no declara ese dato en el tipo de la ruta
- [ ] #2 El test del resolver del listado comprueba que no se pide la consulta de tenants
- [ ] #3 openspec/specs/iam-account-form/spec.md tiene un Purpose real en lugar del marcador TBD, y openspec validate iam-account-form --type spec --strict pasa sin el aviso de Purpose
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
