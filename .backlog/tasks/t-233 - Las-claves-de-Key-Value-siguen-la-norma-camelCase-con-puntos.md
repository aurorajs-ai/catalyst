---
id: T-233
title: Las claves de Key-Value siguen la norma camelCase con puntos
status: Done
assignee: []
created_date: '2026-10-01 12:17'
updated_date: '2026-10-01 13:06'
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
- blueprint/production-planning/
- blueprint/business-partner-portal/business-rules/
- openspec/specs/
- backend/.claude/skills/catalyst-tools/SKILL.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Las cuatro claves de business-partner-portal y production-planning siguen el formato <bc>.<área>.<nombre> en camelCase con puntos, en código, seeds y tests
- [x] #2 business-partner-portal-iam-provisioning.service.ts usa el enum de claves y no constantes duplicadas
- [x] #3 Tras arrancar el backend sobre una base de datos con las claves antiguas, las filas conservan su id y su valor y llevan la clave nueva
- [x] #4 La skill catalyst-tools documenta la norma de nombres de las claves
- [x] #5 Las business rules, CONTEXT.md y las specs de OpenSpec citan las claves nuevas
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
Evidencia de los criterios (commit 133aa715f, rama task/T-233):
- #1 Claves nuevas: businessPartnerPortal.iamProvisioning.{contactRoleId,parentTenantId,oAuthClientId} en backend/src/@api/business-partner-portal/shared/types/business-partner-portal.types.ts:6-8; productionPlanning.operatorAccount.roleId en backend/src/@app/production-planning/shared/keys.ts:8. Los seeds las toman del enum; los tests afirman los literales nuevos. Los nombres de los miembros del enum no cambian.
- #2 business-partner-portal-iam-provisioning.service.ts importa BusinessPartnerKeysEnum y ya no declara las constantes BPP_*_KEY.
- #3 Por lectura de código (sin arranque real; el propietario confirma que no hay otras instalaciones): los seeders hacen upsert con conflictTarget ['id'] y conflictUpdateFields ['key','type','description'] (business-partner-portal.seeder.ts:46-49, production-planning.seeder.ts:52-55); value no está en la lista, así que se conserva. Los ids de las semillas no cambian.
- #4 backend/.claude/skills/catalyst-tools/SKILL.md:162-163 documenta la norma <bc>.<área>.<nombre>.
- #5 business rules (business-partner.md, partner-contact.md, production-order-position.md), blueprint/production-planning/CONTEXT.md y los cuatro specs de openspec/specs/ citan las claves nuevas; fixture br-hr-regression-baseline.txt regenerado.
Verificación: TDD rojo 28 fallos → verde 112/112 backend, 9/9 frontend, 222/222 hooks; comando de la tarea 103/103 tras el último ajuste. Prettier OK en los ficheros tocados. hr:lint-barrels solo da avisos informativos previos (HR-BARRELS-004). br:validate 0 errores. Juez ciego (judgment-day, un juez): APPROVED, 5/5 criterios presentes, una sugerencia aplicada (posición del import). /code-review medium: sin hallazgos.

PR: https://github.com/avvale/aurora-catalyst/pull/381

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #381
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-01 13:06
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
