---
id: T-497
title: Crear la base de aplicaciones móviles con Ionic
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-15T11:01:43Z'
updated_date: '2026-12-15T19:12:01Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:mobile
  - bc:fixture
milestone: m-39
dependencies: []
references:
  - https://github.com/avvale/orion-app
  - openspec/changes/add-mobile-application-base
priority: high
type: feature
ordinal: 370001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: Catalyst no tiene base para aplicaciones móviles. Cada solución con usuarios de campo (la primera, la migración de Orion, hoy en Flutter) tendría que empezar de cero login, navegación, tema y cámara.
Evidencia: no hay ninguna mención a Ionic ni a Capacitor en el repositorio; la app de referencia es https://github.com/avvale/orion-app (12 pantallas, procesos guiados por perfil, fotos y sesión en almacenamiento seguro).
Alcance: aplicación `mobile/` con Ionic 9, Angular 22 y Capacitor 9, organizada por perfil y proceso; login con navegador del sistema y PKCE; acceso por permisos; tema por proyecto con paleta y estilo separados; proceso de ejemplo sobre `fixture/stateful-item`.
Fuera de alcance: soporte móvil en el CLI y en `catalyst new` (el packager solo se ajusta para excluir `mobile/`), generación de pantallas, modo sin conexión, avisos push, GPS y escáner.
Hecho cuando: el proceso de ejemplo se completa de principio a fin en Android e iOS con dos estilos distintos.

Test command: pnpm --filter aurora-mobile test

Files to touch:
- mobile/
- packages/core-front/
- frontend/src/@aurora/
- blueprint/fixture/
- backend/src/@app/fixture/
- backend/src/@api/fixture/
- backend/test/acceptance/fixture/
- backend/src/database/migrations/
- scripts/packager/
- scripts/theme/
- scripts/check-peer-singleton.ts
- packages/cli/src/templates/monorepo/
- CLAUDE.md
- package.json
- pnpm-workspace.yaml
- pnpm-lock.yaml
- .mcp.json
- .claude/skills/
- .github/workflows/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La aplicación mobile/ arranca en el navegador, en el emulador de Android y en el simulador de iOS
- [ ] #2 El usuario entra con el navegador seguro del sistema y PKCE, y la sesión queda en almacenamiento seguro
- [ ] #3 Cada usuario ve solo los procesos que le permiten sus permisos; con uno solo, entra directo a él
- [ ] #4 El proceso de ejemplo sobre stateful-item se completa con cantidad, foto, confirmación y cambio de estado
- [ ] #5 Al volver a una pantalla que Ionic conserva viva, los datos están actualizados
- [ ] #6 Un proyecto cambia paleta y estilo por configuración, sin editar componentes; hay dos estilos de ejemplo
- [ ] #7 mobile-mcp queda revisado (código, permisos, telemetría) y configurado con versión fija
- [ ] #8 La skill catalyst-mobile recoge las reglas comprobadas durante la implementación
- [ ] #9 Procesos y reglas de negocio de fixture revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #10 Manual de fixture revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #11 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
