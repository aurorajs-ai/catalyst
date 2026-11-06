---
id: T-370
title: Paleta de comandos con acciones, navegación, manual y asistente
status: In Progress
assignee: []
created_date: '2026-11-05T20:23:00Z'
updated_date: '2026-11-06T22:53:00Z'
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
- [ ] #1 Cmd+K / Ctrl+K y un botón de la cabecera con el atajo visible abren la paleta de comandos
- [ ] #2 El grupo Acciones lista las acciones de actions.yaml que el usuario puede abrir; al pulsar, navega a la pantalla y abre el formulario
- [ ] #3 El grupo Ir a busca en el menú lateral filtrado por permisos y navega a la pantalla
- [ ] #4 El grupo Manual busca en el manual sin registrar fallos y abre el panel de ayuda en la sección
- [ ] #5 La última fila Preguntar al asistente abre el chat y envía el texto; no aparece si el asistente no está activo
- [ ] #6 Con la caja vacía, la sección En esta pantalla muestra el capítulo y las acciones de la pantalla actual
- [ ] #7 La búsqueda de la paleta no distingue acentos ni mayúsculas
- [ ] #8 Las fuentes se registran en @aurora con un multi-token; @aurora no importa el BC tools
- [ ] #9 El catálogo de acciones llega al frontend y el ejecutor vive en @aurora; el asistente usa los dos
- [ ] #10 Procesos y reglas de negocio de manual revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #11 Procesos y reglas de negocio de tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
2026-11-05 — Consentimiento del propietario (Architectural Artifact Gate, design D10 de add-command-palette): módulo nuevo @aurora/modules/command-palette con su README, puertos CommandPaletteNavigation y CommandPaletteAssistant, y traslado del ejecutor de acciones guiadas de tools a @aurora/modules/manual (GuidedActionRunner). Sin registro de fuentes multi-token: descartado por el propietario tras comparar las dos arquitecturas (una búsqueda global futura se uniría en el backend). Concedido en sesión interactiva.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-06T20:59:00Z

---

In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-370/, y con updated_date de hace 24.2h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.

---
<!-- COMMENTS:END -->
