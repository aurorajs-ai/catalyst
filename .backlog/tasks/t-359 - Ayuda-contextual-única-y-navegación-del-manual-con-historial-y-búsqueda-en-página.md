---
id: T-359
title: >-
  Ayuda contextual única y navegación del manual con historial y búsqueda en
  página
status: Done
assignee: []
created_date: '2026-11-03T22:21:00Z'
updated_date: '2026-11-04T11:25:00Z'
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
- [x] #1 Pulsar un resultado de búsqueda abre su capítulo y desplaza la vista a la sección del resultado
- [x] #2 El «?» de cabecera abre el capítulo de la pantalla actual (prefijo de ruta más largo) o, si no hay capítulo, el buscador
- [x] #3 El botón «?» por pantalla desaparece de las pantallas y de las plantillas del generador
- [x] #4 El sheet muestra los recorridos de la pantalla en una sección «Recorridos guiados» bajo el buscador
- [x] #5 El paso help del tour general de listados resalta el «?» de cabecera
- [x] #6 El sheet tiene flechas atrás/adelante que recorren capítulos y secciones, sin los resultados de búsqueda, y el historial se reinicia al abrir el sheet
- [x] #7 Borrar la búsqueda (X o caja vacía) vuelve al contenido anterior a la búsqueda, en el sheet y en la página
- [x] #8 La página /manual tiene buscador con resultados en la columna de contenido, y el índice y el contenido se desplazan por separado
- [x] #9 El skill catalyst-user-manual y /manual:write dejan de enseñar el botón por pantalla
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-11-03 — Consentimiento del propietario (Architectural Artifact Gate, design D7): quitar el botón «?» por pantalla de las plantillas del generador (help-action.eta, help-action-members.eta, bloque de la plantilla de listado y copias del scaffold de tools). Concedido en sesión interactiva.

2026-11-04 — Evidencia de los criterios (rama task/T-359, commit 0c2cf207c):
- #1 Resultado → sección: manual-section-scroll.ts (búsqueda dentro del host), manual-help-panel.component.ts y manual.page.ts (go() con fragmento). Tests: manual-help-panel-navigation.component.spec.ts «opens a result…», manual.page.spec.ts «opens a result at the address of its section…», «scrolls to a result whose address is the current one…». Comprobado en el navegador.
- #2 «?» de cabecera por prefijo más largo: manual.service.ts chapterForRoute; site-header.ts. Tests: manual.service.spec.ts (prefijo, frontera de segmento), site-header.spec.ts.
- #3 Sin «?» por pantalla: 8 pantallas limpias; help-action*.eta borrados. Tests: packages/cli/test/codegen/frontend/help-action-header.test.ts, data-tour-targets.test.ts; goldens actualizados.
- #4 «Recorridos guiados» bajo el buscador: manual-help-panel.component.ts. Tests: manual-help-panel.component.spec.ts (sección presente/ausente, orden en el DOM).
- #5 Paso help → layout.help: site-header.ts data-tour="layout.help". Test: site-header.spec.ts. Texto del paso ajustado para pantallas sin capítulo (docs/manual/{es,en}/tours/02,03).
- #6 Historial del sheet: manual-help.service.ts. Tests: manual-help.service.spec.ts, manual-help-panel-navigation.component.spec.ts (atrás/adelante, resultados no son entrada, reinicio al abrir, vuelta arriba sin sección).
- #7 Borrar búsqueda restaura: manual-search-box.component.ts compartido. Tests en el panel y en la página (X y caja vacía). Comprobado en el navegador por el propietario.
- #8 /manual con buscador e índice sticky: manual.page.ts, layout.component.ts (overflow-x-clip). Tests: manual.page.spec.ts; sticky comprobado en el navegador.
- #9 Guía de autoría: .claude/skills/catalyst-user-manual/SKILL.md y .claude/commands/manual/write.md; REGISTRY sin deriva.
DoD: 245 tests de frontend (manual, site-header, asistente) y 5035 de pnpm cli:test en verde; Prettier limpio en los 31 ficheros de frontend del diff; hr:lint-barrels sin violaciones en ficheros del diff (las 35 que reporta existen ya en main). Revisiones: conformidad de spec (8.3), judgment-day con dos jueces + /code-review high (8.4), 9 hallazgos verificados y corregidos, dos rejuicios acotados sin defectos abiertos.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #643
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-04T11:25:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
