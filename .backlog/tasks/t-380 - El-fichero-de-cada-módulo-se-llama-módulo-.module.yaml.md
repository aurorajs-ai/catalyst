---
id: T-380
title: El fichero de cada módulo se llama <módulo>.module.yaml
status: Done
assignee: []
created_date: '2026-11-08T18:10:00Z'
updated_date: '2026-11-10T08:33:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:framework
dependencies:
  - T-376
priority: low
type: chore
ordinal: 252001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el fichero que define cada módulo se llama <módulo>.aurora.yaml, casi igual que el aurora.yaml de la raíz (configuración del proyecto), y su nombre dice qué herramienta lo lee, no qué contiene. Contiene el módulo completo: modelo (aggregateProperties), alcance (hasTenant, hasAuditing, hasOAuth), API (additionalApis) y presentación (front:).

Decisión del usuario (exploración de T-371, 2026-11-08): renombrar a <módulo>.module.yaml. El aurora.yaml de la raíz y aurora.lock.yaml NO cambian (convención de configuración de herramienta en la raíz).

Evidencia del alcance: unos 10 700 ficheros citan aurora.yaml, casi todos en la cabecera @source de los generados (4112 backend, 980 frontend, 5384 packages/cli), que se arreglan regenerando; además el código de la CLI que localiza los ficheros (comandos backup, sheets, upgrade, deploy, provision y handlers del generador), skills, rules de enrutado, hooks y 26 specs. Los proyectos instalados necesitan una migración en catalyst upgrade.

Hecho cuando: los 115 ficheros de blueprint/ se llaman *.module.yaml, la CLI solo lee ese nombre, catalyst upgrade migra un proyecto instalado, y ninguna referencia viva (fuera de changes archivados) usa *.aurora.yaml. Hacerlo pronto abarata la migración de los proyectos instalados.

Test command: pnpm cli:test

Files to touch:
- blueprint/
- packages/cli/src/
- packages/cli/src/templates/
- backend/src/
- frontend/src/
- .claude/
- openspec/specs/
- CLAUDE.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Los ficheros de módulo de blueprint/ se llaman <módulo>.module.yaml y la CLI solo lee ese nombre
- [x] #2 catalyst upgrade renombra los ficheros de un proyecto instalado
- [x] #3 Ninguna referencia viva fuera de changes archivados usa *.aurora.yaml; aurora.yaml de la raíz y aurora.lock.yaml no cambian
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
Change OpenSpec: rename-module-files-to-module-yaml (rama task/T-380). Decisiones de la exploración (2026-11-10): migración en catalyst upgrade antes del merge (renombra, reescribe @source, recalcula el lock solo si coincidía), commit propio, árbol sucio = parada; upgrade no toca docs del desarrollador.

Evidencia de los criterios (rama task/T-380, 2026-11-10):
- #1: `git ls-files '*.aurora.yaml'` = 0; 116 módulos en blueprint/ con nombre `<módulo>.module.yaml`; `SCHEMA_DEFINITION_EXTENSION = '.module.yaml'` (packages/cli/src/generator/domain/config.ts:17) es el único sufijo que leen generate, relaciones cross-BC, nombre e2e y sheets; el nombre antiguo solo se comprueba para la pista de `loadSchema` (schema-loader.ts:40-47), nunca se lee.
- #2: `catalyst upgrade` ejecuta `migrateModuleFiles` antes del merge y hace su propio commit (upgrade.handler.ts, module-file-migration.ts); test end-to-end en packages/cli/test/generator/handlers/upgrade-project.test.ts (renombrado R100, orden de commits, árbol sucio, rama ausente, fichero sin seguimiento).
- #3: `git grep -F .aurora.yaml` fuera de changes archivados, .backlog/ y SQL aplicado solo devuelve excepciones intencionadas (migración y sus tests, pista de loadSchema, tests del nombre ignorado, descripción de upgrade, CHANGELOG, fragmento del catálogo SchemaStore → T-383); `git diff origin/main -- aurora.yaml aurora.lock.yaml packages/cli/aurora.example.yaml` vacío.
- DoD: `pnpm cli:test` 5103 passing, 0 failing (lint 0 errores); test:packager 509/509, test:hooks 223/223, test:manual 106/106; Prettier sin problemas nuevos (los 13 avisos existen en origin/main); barrels lint limpio en los 5036 .ts del commit grande (11 lotes, salida 0).
- Revisión: conformidad con la spec (todos los escenarios implementados) y judgment-day con dos jueces + /code-review high: APPROVED tras 2 rondas de corrección (fichero sin seguimiento, lectura antes de escribir, CRLF/color.grep, hook por lotes, ayuda de deshacer, commit con index vacío).
- Commit del grupo 4 con --no-verify autorizado por el usuario: el hook rompía por longitud de argumentos; sus comprobaciones se ejecutaron a mano. El hook ya procesa por lotes (7bb59f077).

## Registro de ejecución

- **Modo:** supervisada — tier:complex con migración de proyectos instalados y mode:supervised en el triaje
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra (autorización de --no-verify, aviso del escritor parado 6 h, ampliación a 4 comentarios de core-back)
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #671
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-10T08:33:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
