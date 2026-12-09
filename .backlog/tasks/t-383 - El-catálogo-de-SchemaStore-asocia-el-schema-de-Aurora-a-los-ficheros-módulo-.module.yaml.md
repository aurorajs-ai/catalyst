---
id: T-383
title: >-
  El catálogo de SchemaStore asocia el schema de Aurora a los ficheros
  <módulo>.module.yaml
status: Done
assignee: []
created_date: '2026-11-10T00:27:00Z'
updated_date: '2026-11-10T16:24:00Z'
labels:
  - tier:minor
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:framework
dependencies:
  - T-380
references:
  - T-380
priority: medium
type: chore
ordinal: 255001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: tras T-380 los ficheros de módulo se llaman <módulo>.module.yaml, pero la entrada «Aurora Agile Meta-Framework» del catálogo de SchemaStore solo asocia el JSON Schema a "*.aurora.yaml" y "*.aurora.yml". Los editores dejan de validar y autocompletar los ficheros de módulo en todos los proyectos.

Evidencia: catálogo vivo https://www.schemastore.org/api/json/catalog.json (medido 2026-11-10): fileMatch ["*.aurora.yaml", "*.aurora.yml"]. Decisión D10 del change openspec/changes/rename-module-files-to-module-yaml/design.md.

Hecho cuando: el catálogo de SchemaStore asocia también "**/blueprint/*/*.module.yaml" (sin quitar "*.aurora.yaml" mientras queden proyectos sin migrar) y el fragmento del catálogo en .claude/skills/catalyst-cli/references/schema-versioning.md refleja la entrada nueva. Punto de entrada: scripts/publish-to-schemastore.js del repo aurora-json-schema. Trabajo supervisado: el cambio vive en otro repo.

Files to touch:
- .claude/skills/catalyst-cli/references/schema-versioning.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 PR abierto en SchemaStore (#6618) con el fileMatch nuevo (**/blueprint/*/*.module.yaml, conserva *.aurora.yaml), validado con node cli.js check
- [x] #2 schema-versioning.md muestra el fileMatch nuevo
- [x] #3 Procesos y reglas de negocio de framework revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
2026-11-10: PR upstream abierto https://github.com/SchemaStore/schemastore/pull/6618 (fileMatch + **/blueprint/*/*.module.yaml, conserva *.aurora.yaml/yml; node cli.js check exit 0). El script de aurora-json-schema no edita fileMatch: cambio manual en el fork. Pendiente tras el merge: --sync-catalog en aurora-json-schema y actualizar schema-versioning.md (fragmento + línea 78).

Evidencia de los criterios:
- #1: SchemaStore/schemastore#6618; node cli.js check exit 0 (catalog.json valida, sin fileMatch duplicados). El criterio cambió con aprobación del humano: el merge depende de SchemaStore.
- #2: schema-versioning.md muestra fileMatch ["*.aurora.yaml", "*.aurora.yml", "**/blueprint/*/*.module.yaml"] (PR #677). Fragmento local de aurora-json-schema: avvale/aurora-json-schema#16.
- #3: sin cambios. No hay blueprint/framework, ni processes.yaml de framework, ni reglas de framework en business-rules-index.json; el diff solo cambia documentación de una skill.
- DoD #1 y #2: no aplican; el diff es solo Markdown fuera de los workspaces con tests y Prettier.

## Registro de ejecución

- **Modo:** supervisada — el cambio vive en repos externos (SchemaStore y aurora-json-schema)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: humano
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: corrección de triaje
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #677
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-10T16:24:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
