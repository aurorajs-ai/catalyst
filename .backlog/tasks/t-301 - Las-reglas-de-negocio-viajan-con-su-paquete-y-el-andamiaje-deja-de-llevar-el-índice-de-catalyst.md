---
id: T-301
title: >-
  Las reglas de negocio viajan con su paquete y el andamiaje deja de llevar el
  índice de catalyst
status: In Progress
assignee: []
created_date: '2026-10-20 15:03'
updated_date: '2026-10-20 15:15'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-28
dependencies: []
references:
  - T-300
priority: medium
type: feature
ordinal: 172001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el andamiaje copia el índice de reglas de negocio de aurora-catalyst (12 contextos, 255 reglas) a cada proyecto, que no tiene ninguno de esos `.md`; el hook inyecta reglas de contextos que el proyecto no tiene.
Evidencia: en `tradichem-pp-aurora` (4 contextos instalados, 0 `.md` de reglas), el prompt «motor de reglas y su evaluación por prioridad» inyecta `BR-AUTOMATION-RULES-ENGINE-001..003`; origen en `scripts/packager/monorepo.mjs:27` y `docs/**` (medido 2026-10-20).
Hecho cuando: el andamiaje no lleva índice ni `INDEX.md` de reglas, `catalyst add` copia los `.md` de reglas de los contextos del paquete y regenera el índice, y `catalyst upgrade` no toca reglas.

Test command: pnpm --dir packages/cli test

Files to touch:
- scripts/packager/
- packages/cli/src/generator/handlers/
- packages/cli/src/generator/packages/
- packages/cli/src/templates/
- openspec/changes/ship-business-rules-with-packages/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El andamiaje que generan `catalyst new` y `catalyst upgrade` no contiene `cliter/business-rules-index.json` ni `docs/business-rules/INDEX.md`
- [ ] #2 `catalyst add <paquete>` copia a `cliter/<bc>/business-rules/` los `.md` de reglas de los contextos del paquete
- [ ] #3 `catalyst add <paquete>` regenera el índice de reglas del proyecto a partir de los `.md` en disco
- [ ] #4 `catalyst upgrade` no crea, cambia ni borra ficheros de reglas de negocio una vez aplicado el cambio
- [ ] #5 La adaptación de `tradichem-pp-aurora` queda fuera del alcance: es manual
- [ ] #6 `catalyst new` genera el índice de reglas del proyecto con `pnpm br:generate` después de `pnpm install`, fuera del commit de `aurora/scaffold`
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 15:15
---
Diseño cerrado con el usuario: el índice no entra en el espejo ni en aurora/scaffold; catalyst new lo genera tras el install y catalyst add lo regenera. Añadido el criterio de catalyst new.
---
<!-- COMMENTS:END -->
