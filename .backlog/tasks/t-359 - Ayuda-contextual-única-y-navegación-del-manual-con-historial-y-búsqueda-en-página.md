---
id: T-359
title: >-
  Ayuda contextual única y navegación del manual con historial y búsqueda en
  página
status: In Progress
assignee: []
created_date: '2026-11-03T22:21:00Z'
updated_date: '2026-11-03T22:28:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:manual
milestone: m-30
dependencies: []
priority: medium
type: feature
ordinal: 230001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el resultado de búsqueda abre el capítulo arriba del todo; el sheet no deja volver atrás tras un enlace; hay dos botones «?» y solo 9 pantallas tienen el de pantalla (las demás no se regeneraron tras 9d5630159); la página /manual no tiene buscador y el índice y el contenido comparten scroll.

Evidencia: manual-search.service.ts:73 descarta result.id (la sección); manual-help-panel.component.ts:229 sustituye el capítulo sin historial; 9 de 81 listados con manualHelp.openHelp.

Hecho cuando: un solo «?» de cabecera abre la ayuda de la pantalla, el sheet navega con historial y la página /manual busca y desplaza índice y contenido por separado. Change OpenSpec: improve-manual-help-navigation.

Test command: pnpm --filter aurora-front test --include src/@aurora/modules/manual --watch=false

Files to touch:
- openspec/changes/improve-manual-help-navigation/
- frontend/src/@aurora/modules/manual/
- frontend/src/app/domains/admin/layout/site-header.ts
- frontend/src/app/domains/admin/apps/iam/account/features/
- frontend/src/app/domains/admin/apps/tools/
- frontend/public/i18n/manual/
- docs/manual/
- packages/cli/src/templates/
- .claude/skills/catalyst-user-manual/SKILL.md
- .claude/commands/manual/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Pulsar un resultado de búsqueda abre su capítulo y desplaza la vista a la sección del resultado
- [ ] #2 El «?» de cabecera abre el capítulo de la pantalla actual (prefijo de ruta más largo) o, si no hay capítulo, el buscador
- [ ] #3 El botón «?» por pantalla desaparece de las pantallas y de las plantillas del generador
- [ ] #4 El sheet muestra los recorridos de la pantalla en una sección «Recorridos guiados» bajo el buscador
- [ ] #5 El paso help del tour general de listados resalta el «?» de cabecera
- [ ] #6 El sheet tiene flechas atrás/adelante que recorren capítulos y secciones, sin los resultados de búsqueda, y el historial se reinicia al abrir el sheet
- [ ] #7 Borrar la búsqueda (X o caja vacía) vuelve al contenido anterior a la búsqueda, en el sheet y en la página
- [ ] #8 La página /manual tiene buscador con resultados en la columna de contenido, y el índice y el contenido se desplazan por separado
- [ ] #9 El skill catalyst-user-manual y /manual:write dejan de enseñar el botón por pantalla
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
2026-11-03 — Consentimiento del propietario (Architectural Artifact Gate, design D7): quitar el botón «?» por pantalla de las plantillas del generador (help-action.eta, help-action-members.eta, bloque de la plantilla de listado y copias del scaffold de tools). Concedido en sesión interactiva.
<!-- SECTION:NOTES:END -->
