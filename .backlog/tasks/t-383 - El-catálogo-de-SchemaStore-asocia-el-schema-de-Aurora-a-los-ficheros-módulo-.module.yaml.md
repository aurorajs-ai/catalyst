---
id: T-383
title: >-
  El catálogo de SchemaStore asocia el schema de Aurora a los ficheros
  <módulo>.module.yaml
status: In Progress
assignee: []
created_date: '2026-11-10T00:27:00Z'
updated_date: '2026-11-10T13:48:00Z'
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

Hecho cuando: el catálogo de SchemaStore asocia también "**/cliter/*/*.module.yaml" (sin quitar "*.aurora.yaml" mientras queden proyectos sin migrar) y el fragmento del catálogo en .claude/skills/catalyst-cli/references/schema-versioning.md refleja la entrada nueva. Punto de entrada: scripts/publish-to-schemastore.js del repo aurora-json-schema. Trabajo supervisado: el cambio vive en otro repo.

Files to touch:
- .claude/skills/catalyst-cli/references/schema-versioning.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El fileMatch de la entrada de Aurora en SchemaStore incluye **/cliter/*/*.module.yaml y conserva *.aurora.yaml
- [ ] #2 schema-versioning.md muestra el fileMatch nuevo
- [ ] #3 Procesos y reglas de negocio de framework revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
2026-11-10: PR upstream abierto https://github.com/SchemaStore/schemastore/pull/6618 (fileMatch + **/cliter/*/*.module.yaml, conserva *.aurora.yaml/yml; node cli.js check exit 0). El script de aurora-json-schema no edita fileMatch: cambio manual en el fork. Pendiente tras el merge: --sync-catalog en aurora-json-schema y actualizar schema-versioning.md (fragmento + línea 78).
<!-- SECTION:NOTES:END -->
