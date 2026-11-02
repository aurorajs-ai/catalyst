---
id: T-352
title: Retirar /manual:release y el registro de novedades del manual
status: In Progress
assignee: []
created_date: '2026-11-02T12:20:00Z'
updated_date: '2026-11-02T12:20:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:manual
dependencies: []
references:
  - T-349
priority: medium
type: chore
ordinal: 223001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Por qué: el manual de un BC de paquete llega al proyecto instalado con el merge de aurora/scaffold (T-349, tarea 5.7, sidecars), y el de un BC propio se actualiza con una edición asistida en el PR de la funcionalidad. /manual:release solo añadía el registro de novedades (releases.md), que el propietario no quiere (decisión del 2026-11-02). Ningún proyecto instalado tiene releases.md.

Test command: pnpm test:manual

Files to touch:
- .claude/commands/manual/release.md
- .claude/commands/manual/write.md
- .claude/skills/catalyst-user-manual/
- .claude/skills/REGISTRY.md
- openspec/specs/user-manual-authoring/spec.md
- openspec/specs/in-app-user-manual/spec.md
- openspec/specs/package-installer-cli/spec.md
- scripts/manual/
- packages/cli/CLAUDE.md
- packages/cli/src/generator/handlers/add-package.handler.ts
- packages/cli/test/generator/handlers/package-manual.test.ts
- scripts/packager/lib/manual-sidecar.test.mjs
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 No existe .claude/commands/manual/release.md ni ninguna referencia viva a /manual:release
- [ ] #2 La skill catalyst-user-manual describe tres etapas, sin registro de novedades ni releases.md, y explica cómo se actualiza un capítulo (merge de paquete o edición asistida en el PR)
- [ ] #3 Las specs user-manual-authoring, in-app-user-manual y package-installer-cli no exigen registro de novedades ni /manual:release
- [ ] #4 El dossier sin rango (usado por /manual:write) sigue funcionando; el modo de rango se retira solo si no tiene otro consumidor
- [ ] #5 pnpm test:manual, pnpm manual:compile y node scripts/packager/publish.mjs pasan; REGISTRY.md regenerado
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
