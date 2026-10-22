---
id: T-312
title: >-
  El listado de cuentas no carga tenants sin usarlos y el spec iam-account-form
  tiene Purpose
status: Done
assignee: []
created_date: '2026-10-22 15:57'
updated_date: '2026-10-22 20:49'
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
- [x] #1 accountListResolver ya no pide tenantOptions, y account-list.component.ts no declara ese dato en el tipo de la ruta
- [x] #2 El test del resolver del listado comprueba que no se pide la consulta de tenants
- [x] #3 openspec/specs/iam-account-form/spec.md tiene un Purpose real en lugar del marcador TBD, y openspec validate iam-account-form --type spec --strict pasa sin el aviso de Purpose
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
Evidencia (commit 00a91751f):
- AC1: account.resolvers.ts — accountListResolver devuelve forkJoin({ pagination }) sin optionList$ de tenants; account-list.component.ts declara solo { pagination } e IamTenant ya no se importa.
- AC2: account.resolvers.spec.ts — 'list resolver does not request tenants' falló en rojo (expected [1000] to deeply equal []) y pasa tras el cambio.
- AC3: openspec validate iam-account-form --type spec --strict → "Specification 'iam-account-form' is valid".
- DoD: test acotado 234/234 en verde; Prettier limpio en los .ts (el spec.md de main ya no pasaba Prettier y no se reformatea); hr:lint-barrels del hook pre-commit sin violaciones en los ficheros staged.

## Registro de ejecución

- **Modo:** supervisada — el usuario la trabajó en sesión con /task en lugar de despacharla
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: humano
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #521
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-22 20:49
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
