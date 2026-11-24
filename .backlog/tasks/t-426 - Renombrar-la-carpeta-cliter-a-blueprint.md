---
id: T-426
title: Renombrar la carpeta cliter/ a blueprint/
status: In Progress
assignee: []
created_date: '2026-11-19T20:10:00Z'
updated_date: '2026-11-24T17:35:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:cli
milestone: m-33
dependencies: []
priority: low
type: chore
ordinal: 298001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el nombre `cliter/` dice «entrada del CLI», pero la carpeta guarda todo lo que el proyecto declara: los `*.module.yaml`, CONTEXT.md, processes.yaml, actions.yaml, manual/, business-rules/, harness-rules/ y packages/. Es la única carpeta del repo sin nombre semántico.
Evidencia: medido 2026-11-19 — 16.793 apariciones en 11.929 ficheros de catalyst (casi todas en la cabecera `@source cliter/...` de los generados); 35 literales fijos en packages/cli/src; iag7 tiene 5.871 apariciones y tradichem 3.416.
Hecho cuando: el CLI lee y genera desde `blueprint/`, `catalyst upgrade` migra un proyecto instalado y ninguna ruta viva nombra `cliter/`.

Aplazada: empezar DESPUÉS del corte al repositorio nuevo de aurorajs-ai (ventanas de T-351 hasta ~2026-12-04), para no meter un commit de ~12.000 ficheros en el historial ni provocar conflictos en las ramas abiertas. Nombre decidido por el propietario el 2026-11-19. Precedente de migración: el renombrado `.aurora.yaml` → `.module.yaml` de `catalyst upgrade` (reescribe `@source` y recalcula `.locks`).

Test command: pnpm cli:test

Files to touch:
- cliter/
- packages/cli/
- backend/src/
- frontend/src/
- scripts/
- .claude/
- CLAUDE.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El CLI resuelve la carpeta desde una única constante con el valor blueprint; ningún literal 'cliter' en packages/cli; si blueprint/ no existe, falla con «no se encuentra blueprint/» sin mencionar cliter
- [ ] #2 Los ficheros generados llevan la cabecera @source blueprint/... tras regenerar
- [ ] #3 iag7 y tradichem migrados a blueprint/ con un script desechable (git mv, reescritura de cliter/ y recálculo de .locks solo cuando el hash coincidía); el script no se commitea
- [ ] #4 Ninguna mención de cliter en el árbol de catalyst, incluidos los cambios OpenSpec archivados y todo .backlog; solo el historial de git conserva el nombre
- [ ] #5 SchemaStore (aurorajs-ai/schema): fileMatch es solo ["**/blueprint/*/*.module.yaml"]
- [ ] #6 Procesos y reglas de negocio de cli revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #7 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
