---
id: T-389
title: Retirar el campo isMaster de las aplicaciones OAuth
status: In Progress
assignee: []
created_date: '2026-11-11T11:48:00Z'
updated_date: '2026-11-11T12:36:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:o-auth
dependencies:
  - T-388
priority: low
type: chore
ordinal: 261001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: OAuthApplication.isMaster solo se escribe y ninguna lógica lo lee. Lo escriben backend/src/@api/o-auth/o-auth-bootstrap.seeder.ts:114,130 y backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.ts:108,121; ninguna guarda ni ningún flujo de token lo consulta. Ocupa una fila en el formulario del panel sin aportar nada (detectado en T-388).

Alcance: solo OAuthApplication. OAuthClient.isMaster e IamRole.isMaster quedan fuera: no se han pedido.

Cambio: quitar la propiedad de cliter/o-auth/application.module.yaml, regenerar backend y frontend del módulo con el CLI, generar la migración Drizzle que borra la columna y retirar las escrituras del seeder y del provisioner y sus tests.

Test command: pnpm --filter aurora-back test src/@app/o-auth/application/

Files to touch:
- cliter/o-auth/application.module.yaml
- cliter/o-auth/.locks/
- backend/src/@app/o-auth/application/
- backend/src/@api/o-auth/application/
- backend/src/@api/o-auth/o-auth-bootstrap.seeder.ts
- backend/src/@bridges/o-auth/application/adapters/o-auth-application-provisioner.adapter.ts
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/o-auth/application/
- frontend/src/app/aurora.types.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 OAuthApplication ya no tiene isMaster en el YAML, el esquema Drizzle, el GraphQL, los DTO ni el formulario del panel
- [ ] #2 Una migración Drizzle borra la columna is_master de la tabla de aplicaciones y arranca limpia sobre una base existente
- [ ] #3 El seeder de o-auth y el provisioner del hub crean aplicaciones sin isMaster y sus tests pasan
- [ ] #4 OAuthClient.isMaster e IamRole.isMaster no cambian
- [ ] #5 Procesos y reglas de negocio de `o-auth` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
