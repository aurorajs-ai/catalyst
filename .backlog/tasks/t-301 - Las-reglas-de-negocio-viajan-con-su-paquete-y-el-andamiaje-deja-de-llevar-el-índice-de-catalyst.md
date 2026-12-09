---
id: T-301
title: >-
  Las reglas de negocio viajan con su paquete y el andamiaje deja de llevar el
  índice de catalyst
status: Done
assignee: []
created_date: '2026-10-20 15:03'
updated_date: '2026-10-20 17:31'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-28
dependencies: []
references:
  - 'https://github.com/avvale/aurora-catalyst/pull/498'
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
- [x] #1 El andamiaje que generan `catalyst new` y `catalyst upgrade` no contiene `blueprint/business-rules-index.json` ni `docs/business-rules/INDEX.md`
- [x] #2 `catalyst add <paquete>` copia a `blueprint/<bc>/business-rules/` los `.md` de reglas de los contextos del paquete
- [x] #3 `catalyst add <paquete>` regenera el índice de reglas del proyecto a partir de los `.md` en disco
- [x] #4 `catalyst upgrade` no crea, cambia ni borra ficheros de reglas de negocio una vez aplicado el cambio
- [x] #5 La adaptación de `tradichem-pp-aurora` queda fuera del alcance: es manual
- [x] #6 `catalyst new` genera el índice de reglas del proyecto con `pnpm br:generate` después de `pnpm install`, fuera del commit de `aurora/scaffold`
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios (rama task/T-301):
- CA1: monorepo.mjs deja de copiar el índice y excluye docs/business-rules/INDEX.md; test monorepo-mirror-artifacts.test.mjs; los dos ficheros borrados del espejo.
- CA2: complemento templates/backend/business-rules/<bc>/ (iam 4, o-auth 7, production-planning 4, reporting 3, tools 1) sin secciones Implementa; installPackageBusinessRules copia members ?? [packageFolder]; tests business-rules-sidecar*.test.mjs, package-business-rules.test.ts y commands/add/index.test.ts.
- CA3: regenerateBusinessRulesIndex en la raíz tras las dos mitades; prueba real: add identity → 81 reglas, todas de iam/o-auth/tools; br:validate 0 avisos.
- CA4: renderScaffold no lee templates/backend/business-rules y el espejo ya no tiene índice; upgrade no toca reglas.
- CA5: proposal.md deja fuera tradichem-pp-aurora (adaptación manual).
- CA6: newMonorepo regenera tras pnpm install; prueba real: índice con 0 reglas, fuera de aurora/scaffold; paso nuevo en scaffold-build-check.yml.
Verificación: conformidad con la spec, judgment-day (2 jueces + re-juicio, APPROVED) y /code-review high; test:packager 363/363; cli:test 4847 en verde; espejo sin cambios.

## Registro de ejecución

- **Modo:** supervisada — toca `scripts/packager/` (lista dura) y cambia el contrato de `catalyst add`, diseñado en sesión
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #498
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 15:15
---
Diseño cerrado con el usuario: el índice no entra en el espejo ni en aurora/scaffold; catalyst new lo genera tras el install y catalyst add lo regenera. Añadido el criterio de catalyst new.
---

created: 2026-10-20 17:31
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
