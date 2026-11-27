---
id: T-456
title: El generador rechaza relaciones hacia BC de paquetes instalados
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-11-27T17:41:36Z'
updated_date: '2026-11-27T17:42:18Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:cli
milestone: m-33
dependencies: []
priority: high
type: bug
ordinal: 330001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `catalyst generate` rechaza todo módulo con una relación hacia un BC de un paquete instalado (p. ej. `iam/account`): `relationship.modulePath "iam/account" does not name an existing schema`. En un proyecto de solución ningún módulo con relaciones hacia iam/* (o hacia cualquier BC de un paquete) se puede generar ni regenerar.

Evidencia: tradichem-production-planning, CLI 5.1.1, paquetes identity/reporting/tools, `catalyst generate back module --name=production-planning/production-order-position-event`. Un paquete nunca distribuye sus YAML de módulo (packages/cli/README.md:216). `commands/generate/index.ts:116-123` ya calcula `packageOwnedBoundedContexts` antes de `assertRelationshipModulePathsExist(schema)` pero no se lo pasa; `schema-loader.ts:609` busca `blueprint/<bc>/<module>.module.yaml` sin consultar el dueño del BC. El generador de relaciones (code-writer.ts, "ownership gate") ya salta esas relaciones; la validación lo contradice. Entró en c343a1f30 (presente desde v2.0.0).

Hecho cuando: un destino de un paquete sin YAML pasa la validación, un destino del proyecto inexistente sigue fallando, y la 5.1.2 está publicada.

Fuera de alcance: distribuir los YAML de módulo de los paquetes; cambiar el generador de relaciones.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/generator/domain/schema-loader.ts
- packages/cli/src/commands/generate/index.ts
- packages/cli/test/generator/domain/schema-loader.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Test primero en rojo en `schema-loader.test.ts`: un destino cuyo BC pertenece a un paquete y no tiene YAML pasa `assertRelationshipModulePathsExist`
- [ ] #2 Un destino del proyecto que no existe sigue lanzando el error actual
- [ ] #3 El caso de las `aggregateProperties` de una tabla pivote hacia un BC de un paquete queda cubierto por un test
- [ ] #4 `commands/generate/index.ts` pasa `packageOwnedBoundedContexts` a `assertRelationshipModulePathsExist`
- [ ] #5 CLI publicado como 5.1.2 (parche) con el procedimiento de publicación del repositorio
- [ ] #6 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [ ] #7 Procesos y reglas de negocio de `cli` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
