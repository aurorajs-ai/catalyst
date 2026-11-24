---
id: T-389
title: Retirar el campo isMaster de las aplicaciones OAuth
status: Done
assignee: []
created_date: '2026-11-11T11:48:00Z'
updated_date: '2026-11-11T13:34:00Z'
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

Cambio: quitar la propiedad de blueprint/o-auth/application.module.yaml, regenerar backend y frontend del módulo con el CLI, generar la migración Drizzle que borra la columna y retirar las escrituras del seeder y del provisioner y sus tests.

Test command: pnpm --filter aurora-back test src/@app/o-auth/application/

Files to touch:
- blueprint/o-auth/application.module.yaml
- blueprint/o-auth/.locks/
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
- [x] #1 OAuthApplication ya no tiene isMaster en el YAML, el esquema Drizzle, el GraphQL, los DTO ni el formulario del panel
- [x] #2 Una migración Drizzle borra la columna is_master de la tabla de aplicaciones y arranca limpia sobre una base existente
- [x] #3 El seeder de o-auth y el provisioner del hub crean aplicaciones sin isMaster y sus tests pasan
- [x] #4 OAuthClient.isMaster e IamRole.isMaster no cambian
- [x] #5 Procesos y reglas de negocio de `o-auth` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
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
## Evidencia de los criterios (PR #692)

- AC1: isMaster fuera de application.module.yaml, o-auth-drizzle-application.schema.ts, o-auth-application.field-schema.ts, o-auth-application.graphql, los 3 DTO, graphql.ts, aurora.types.ts y application-form.component.ts.
- AC2: migración 20261111124003_drop-o-auth-application-is-master (ALTER TABLE "o_auth_application" DROP COLUMN "is_master"); aplicada al arrancar sobre una copia de la base de desarrollo; 9 e2e, 129 tests en verde.
- AC3: seeder y provisioner sin isMaster en la aplicación; sus specs comprueban not.toHaveProperty('isMaster'); 30 ficheros, 322 tests en verde.
- AC4: OAuthClient.isMaster e IamRole.isMaster intactos (esquemas, field-schemas, GraphQL, DTO, seeders).
- AC5: procesos y reglas de o-auth sin cambios: ninguno menciona el isMaster de las aplicaciones; br:validate 0 errores 0 avisos; processes:validate 10 ficheros.
- DoD2: Prettier limpio salvo backend/src/@api/graphql.ts (generado; ya falla en main); hr:lint-barrels sin violaciones en los ficheros staged.
- judgment-day: ronda 1 con dos jueces → 1 WARNING real verificado (manual en/es describía el interruptor retirado), corregido; re-juicio → APPROVED. /code-review medium: 5 hallazgos, ninguno requiere cambio.

## Registro de ejecución

- **Modo:** supervisada — trabajada en sesión interactiva con /task
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #692
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-11T13:34:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
