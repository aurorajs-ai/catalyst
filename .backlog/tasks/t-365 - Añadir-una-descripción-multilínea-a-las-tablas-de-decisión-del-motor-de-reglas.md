---
id: T-365
title: Añadir una descripción multilínea a las tablas de decisión del motor de reglas
status: In Progress
assignee: []
created_date: '2026-11-05T10:08:00Z'
updated_date: '2026-11-05T22:27:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:automation
milestone: m-17
dependencies: []
priority: medium
type: enhancement
ordinal: 237001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una tabla de decisión solo tiene nombre; quien la lee en el panel no sabe qué comprueba ni para qué sirve.
Evidencia: en el despliegue de IAG7 (2026-11-05), para explicar qué valida «[EJEMPLO] Proveedor-sociedad» hubo que leer el código de los campos SUPPLIER_EXISTS y SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY; ninguna tabla del motor tiene descripción (cliter/automation/rules-engine-definition.aurora.yaml).
Hecho cuando: la definición tiene un campo description multilínea opcional que se edita en la estructura de la tabla y se ve en el panel.

Experimento T-351: sigue doc-14 (vía directa con plan; escribir el Implementation Plan antes de la primera delegación).

Test command: pnpm --filter aurora-back test src/@app/automation/

Files to touch:
- cliter/automation/rules-engine-definition.aurora.yaml
- cliter/automation/business-rules/rules-engine.md
- backend/src/@app/automation/rules-engine-definition/
- backend/src/@app/automation/shared/
- backend/src/@api/automation/rules-engine-definition/
- backend/src/@api/graphql.ts
- backend/src/database/migrations/
- backend/src/i18n/en/automation.json
- backend/src/i18n/es/automation.json
- frontend/src/app/domains/admin/apps/automation/rules-engine-definition/
- frontend/src/app/aurora.types.ts
- frontend/public/i18n/automation/en.json
- frontend/public/i18n/automation/es.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La definición (AutomationRulesEngineDefinition) tiene un campo description de texto multilínea y opcional, en el YAML, la tabla (migración generada con drizzle-kit) y la API GraphQL y REST
- [ ] #2 Guardar la definición escribe la descripción en la misma transacción que la estructura, las filas y las reglas generadas; documentado en BR-AUTOMATION-RULES-ENGINE-013 (mantiene o extiende)
- [ ] #3 Cambiar la descripción es un cambio de la parte de estructura y exige el permiso de estructura; documentado en BR-AUTOMATION-RULES-ENGINE-016 (extiende)
- [ ] #4 El editor de la estructura de la tabla muestra y edita la descripción con un textarea, con sus textos en es y en
- [ ] #5 El panel de la tabla muestra la descripción a quien la consulta, también sin permiso de estructura
- [ ] #6 Procesos y reglas de negocio de automation revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
