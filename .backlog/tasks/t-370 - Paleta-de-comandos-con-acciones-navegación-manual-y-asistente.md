---
id: T-370
title: Paleta de comandos con acciones, navegación, manual y asistente
status: Done
assignee: []
created_date: '2026-11-05T20:23:00Z'
updated_date: '2026-11-07T08:14:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:manual
  - bc:tools
milestone: m-30
dependencies: []
priority: medium
type: feature
ordinal: 242001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: para ir a una pantalla, abrir un formulario o encontrar ayuda, el usuario recorre el menú lateral o abre el panel del manual; no hay un punto único de búsqueda y acción. Las acciones guiadas solo existen dentro del asistente, porque su catálogo vive en el backend y su ejecutor en el BC tools.

Evidencia: ToolsGuidedActionRunner en frontend/src/app/domains/admin/apps/tools/assistant/ (navega y pulsa la acción principal, lógica genérica); el frontend no recibe el catálogo de actions.yaml (ManualIndexChapter solo tiene id, route, title, tour); el menú filtrado por permisos vive dentro de AppSidebar; @spartan-ng/helm/command ya está instalado.

Hecho cuando: Cmd+K / Ctrl+K abre una paleta con los grupos Acciones, Ir a, Manual y Preguntar al asistente, alimentada por un registro de fuentes en @aurora, y el asistente usa el mismo catálogo y ejecutor del framework. Change OpenSpec: add-command-palette. Fuera: recorridos guiados, comandos de la cabecera, búsqueda en la base de datos.

Test command: pnpm --filter aurora-front test --include src/@aurora/modules --watch=false

Files to touch:
- openspec/changes/add-command-palette/
- frontend/src/@aurora/modules/
- frontend/src/app/domains/admin/layout/
- frontend/src/app/domains/admin/apps/tools/assistant/
- frontend/src/app/aurora-port.providers.ts
- frontend/public/i18n/
- backend/src/@aurora/modules/manual/
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Cmd+K / Ctrl+K y un botón de la cabecera con el atajo visible abren la paleta de comandos
- [x] #2 El grupo Acciones lista las acciones de actions.yaml que el usuario puede abrir; al pulsar, navega a la pantalla y abre el formulario
- [x] #3 El grupo Ir a busca en el menú lateral filtrado por permisos y navega a la pantalla
- [x] #4 El grupo Manual busca en el manual sin registrar fallos y abre el panel de ayuda en la sección
- [x] #5 La última fila Preguntar al asistente abre el chat y envía el texto; no aparece si el asistente no está activo
- [x] #6 Con la caja vacía, la sección En esta pantalla muestra el capítulo y las acciones de la pantalla actual
- [x] #7 La búsqueda de la paleta no distingue acentos ni mayúsculas
- [x] #8 La paleta vive en @aurora/modules/command-palette y recibe la navegación y el asistente por dos puertos abstractos (CommandPaletteNavigation, CommandPaletteAssistant); @aurora no importa el BC tools
- [x] #9 El catálogo de acciones llega al frontend y el ejecutor vive en @aurora; el asistente usa los dos
- [x] #10 Procesos y reglas de negocio de manual revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #11 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
2026-11-05 — Consentimiento del propietario (Architectural Artifact Gate, design D10 de add-command-palette): módulo nuevo @aurora/modules/command-palette con su README, puertos CommandPaletteNavigation y CommandPaletteAssistant, y traslado del ejecutor de acciones guiadas de tools a @aurora/modules/manual (GuidedActionRunner). Sin registro de fuentes multi-token: descartado por el propietario tras comparar las dos arquitecturas (una búsqueda global futura se uniría en el backend). Concedido en sesión interactiva.

2026-11-07 — Criterio #8 reformulado para reflejar la decisión del propietario del 2026-11-05 (dos puertos en lugar de un multi-token).

2026-11-07 — Tarea 6.4, bundle inicial (pnpm --filter aurora-front build): base merge-base 1,65 MB / 357,00 kB transferidos; con la paleta antes de corregir 1,71 MB / 369,68 kB (+12,68 kB: la paleta y la navegación de todos los BC entraban en main.js por el barrel y el adaptador de navegación en la raíz); tras la corrección V3 1,66 MB / 361,87 kB (+4,87 kB, servicio de la paleta y cableado de puertos). main.js ya no contiene au-command-palette-trigger, hlm-command ni las claves de navegación.

2026-11-07 — Tarea 9.5: judgment-day (dos jueces ciegos) + /code-review high. Verificados y corregidos con TDD: V1 resultados del manual de un texto anterior, V2 búsqueda con/sin acento con resultados distintos (la primera corrección causó una regresión de flexiones frente a main, medida y rehecha: un único pipeline quitar tildes → restaurar sufijos acentuados → stemmer → quitar tildes), V3 fuga al bundle inicial, V4 test tautológico. Re-juicio acotado: APPROVED. Teóricos sin incidente (ids de acción duplicados, nav:index, variantes del atajo, iconos duplicados) no se tocan.

2026-11-07 — Evidencia de los criterios (rama task/T-370, specs en verde con `pnpm --filter aurora-front test --include src/@aurora/modules --watch=false`):
- #1 atajo Cmd+K/Ctrl+K en `command-palette.component.ts` (`host`), botón `CommandPaletteTrigger` antes de la ayuda en `site-header.ts`; specs `command-palette.component.spec.ts` (atajo) y `site-header.spec.ts` (⌘ K / Ctrl K).
- #2 grupo Acciones desde `ManualService.actions` (catálogo de `manualIndex`, filtrado por el permiso del capítulo en `ManualFindIndexHandler`), ejecución con `GuidedActionRunner.run`; specs de la paleta y `guided-action-runner.service.spec.ts`; prueba en navegador 9.2.
- #3 grupo Ir a vía `SidebarCommandPaletteNavigation` sobre `NavigationTreeService` (menú filtrado por permisos); `sidebar-command-palette-navigation.spec.ts`, `navigation-tree.service.spec.ts`.
- #4 búsqueda del manual con `isFailureLogged: false` y `ManualHelpService.openHelp(chapterId, sectionId)`; specs de la paleta.
- #5 fila del asistente última, solo con texto, puerto enlazado e `isAvailable()`; `tools-command-palette-assistant.spec.ts` y specs de la paleta.
- #6 «En esta pantalla» por prefijo de ruta más largo; specs de la paleta.
- #7 `command-palette-matcher.spec.ts` (frontend) y búsqueda del manual sin acentos en `manual-orama-search-engine.spec.ts` (backend, 90 tests).
- #8 módulo `@aurora/modules/command-palette` con `CommandPaletteNavigation` y `CommandPaletteAssistant`; `@aurora` no importa tools (hr:lint-barrels sin violaciones); bindings en `aurora.provider.ts` y `aurora-port.providers.ts` (render del CLI, `pnpm cli:test` verde).
- #9 `ManualIndexAction` en `manual.graphql`, `GuidedActionRunner` en `@aurora/modules/manual`, `ToolsAssistantService.runAction` lo usa; `tools-assistant.service.spec.ts`.
- #10 manual: procesos sin cambios (sin processes.yaml); reglas sin cambios (sin catálogo en blueprint/manual).
- #11 tools: procesos sin cambios (`tools.set-up-custom-field` no cambia de recorrido); reglas actualizadas BR-TOOLS-ASSISTANT-USAGE-002 (referencias Implementa/Tests al ejecutor de @aurora).
- DoD: 34 comandos del CI en local en verde tras fusionar origin/main (builds, cli:test, test:*, core-back/core-front, specs acotados); hr:lint-barrels sin violaciones en el commit; espejo del packager sin drift. scaffold-build-check queda para el CI de la PR.

2026-11-07 — PR abierta: https://github.com/avvale/aurora-catalyst/pull/657

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #657
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-06T20:59:00Z

---

In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-370/, y con updated_date de hace 24.2h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.

---

created: 2026-11-07T08:14:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
