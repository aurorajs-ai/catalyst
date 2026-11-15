---
id: T-405
title: Activar typescript/no-deprecated en el CLI y retirar sus usos obsoletos
status: In Progress
assignee: []
created_date: '2026-11-15T11:13:00Z'
updated_date: '2026-11-15T11:13:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:cli
dependencies: []
references:
  - T-403
priority: low
type: chore
ordinal: 277001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el CLI usa dos APIs obsoletas y el lint no lo detecta. typescript/no-deprecated quedó apagada en T-403 para no ampliar su alcance.
Evidencia: con la regla activa, oxlint da 3 errores (medido 2026-11-15): GoogleAuth({ credentials }) en src/sheets/domain/auth.ts:57, obsoleta por riesgo de seguridad (no valida el tipo de credencial), y sortKeys de js-yaml 5 en src/sheets/sync/sheet-to-yaml.ts:141 y :731 (sustituto: la opción transform).
Hecho cuando: typescript/no-deprecated está activa en packages/cli/.oxlintrc.json y pnpm cli:test pasa con 0 errores de oxlint.

Test command: pnpm cli:test

Files to touch:
- packages/cli/.oxlintrc.json
- packages/cli/src/sheets/domain/auth.ts
- packages/cli/src/sheets/sync/sheet-to-yaml.ts
- packages/cli/test/sheets/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 typescript/no-deprecated está activa como error en packages/cli/.oxlintrc.json
- [ ] #2 src/sheets/domain/auth.ts crea el cliente de Google sin la opción credentials y rechaza una credencial que no sea type service_account, con un test que lo prueba
- [ ] #3 sheet-to-yaml.ts no usa sortKeys; el YAML que antes salía con sortKeys true conserva el mismo orden de claves, fijado por un test escrito antes del cambio
- [ ] #4 pnpm cli:test pasa y su posttest ejecuta oxlint con 0 errores
- [ ] #5 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
- [ ] #6 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
