---
id: T-233
title: Las claves de Key-Value siguen la norma camelCase con puntos
status: In Progress
assignee: []
created_date: '2026-10-01 12:17'
updated_date: '2026-10-01 12:21'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:tools'
dependencies: []
priority: low
type: chore
ordinal: 99001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: las claves de Key-Value no siguen una norma. Cuatro van en MAYÚSCULAS con guiones bajos (BUSINESS_PARTNER_PORTAL_CONTACT_ROLE_ID, BUSINESS_PARTNER_PORTAL_PARENT_TENANT_ID, BUSINESS_PARTNER_PORTAL_OAUTH_CLIENT_ID, PRODUCTION_PLANNING_OPERATOR_ROLE_ID) y una en camelCase con puntos (oAuth.impersonation.privilegeDenylist). Un operador ve dos estilos en el panel.
Evidencia: medido el 2026-10-01 en backend/src/@app/production-planning/shared/keys.ts, backend/src/@api/business-partner-portal/shared/types/business-partner-portal.types.ts y business-partner-portal-iam-provisioning.service.ts:148 (constantes duplicadas). El propietario fija la norma camelCase con puntos, <bc>.<área>.<nombre>, igual que los permisos. Los tres seeders hacen upsert por id y actualizan key, así que la base de datos se renombra sola en el arranque siguiente, sin migración.
Hecho cuando: las cuatro claves siguen la norma en código, seeds, tests y documentación, y la skill catalyst-tools documenta la norma.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/shared/services/ src/@app/production-planning/production-order-position/application/get-operator-accounts/

Files to touch:
- backend/src/@app/production-planning/
- backend/src/@app/business-partner-portal/
- backend/src/@api/business-partner-portal/shared/types/business-partner-portal.types.ts
- backend/src/@bridges/production-planning/operator-account/ports/production-planning-operator-account-reader.port.ts
- backend/test/acceptance/business-partner-portal/business-partner-portal-iam-provisioning.e2e-spec.ts
- frontend/src/app/domains/admin/apps/production-planning/production-order-position/features/production-order-position-form-embed.component.spec.ts
- cliter/production-planning/
- cliter/business-partner-portal/business-rules/
- openspec/specs/
- backend/.claude/skills/catalyst-tools/SKILL.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Las cuatro claves de business-partner-portal y production-planning siguen el formato <bc>.<área>.<nombre> en camelCase con puntos, en código, seeds y tests
- [ ] #2 business-partner-portal-iam-provisioning.service.ts usa el enum de claves y no constantes duplicadas
- [ ] #3 Tras arrancar el backend sobre una base de datos con las claves antiguas, las filas conservan su id y su valor y llevan la clave nueva
- [ ] #4 La skill catalyst-tools documenta la norma de nombres de las claves
- [ ] #5 Las business rules, CONTEXT.md y las specs de OpenSpec citan las claves nuevas
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
