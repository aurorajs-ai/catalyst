---
id: T-260
title: Empaquetar production-planning para instalarlo con catalyst add
status: In Progress
assignee: []
created_date: '2026-10-12 09:30'
updated_date: '2026-10-13 09:38'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:cli'
milestone: m-28
dependencies: []
priority: medium
type: feature
ordinal: 130001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una aplicación independiente no puede instalar la planificación de producción. El catálogo de catalyst add solo tiene authorization-code, identity, queue-manager y tools.
Evidencia: PACKAGES en packages/cli/src/generator/domain/config.ts:454 (medido 2026-10-12). production-planning importa IamAccount en 3 field-schemas y 3 DTO, usa @bridges/tools y registra un cubo en ReportEngineModule (ya incluido en el andamiaje, @aurora/modules/report-engine).
Hecho cuando: catalyst new + catalyst add identity + catalyst add production-planning compila, migra desde cero y arranca, y el módulo funciona en backend y frontend.

Pieza agnóstica de despliegue: el despliegue es la suma de este paquete y de T-160.

Test command: pnpm test:packager

Files to touch:
- scripts/packager/backend/
- scripts/packager/frontend/
- packages/cli/src/generator/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 production-planning es un paquete de catalyst add con backend y frontend
- [ ] #2 Sobre catalyst new + add identity, add production-planning compila con nest build y ng build sin ediciones a mano
- [ ] #3 La aplicación migra desde cero, registra el BC y sus permisos en IAM al arrancar y arranca
- [ ] #4 El panel del operador por websocket funciona en la aplicación nueva, y el cubo production-performance viaja en el paquete (el informe se verifica en la tarea que empaqueta reporting)
- [ ] #5 El job scaffold-build-check compila también el montaje con production-planning
- [ ] #6 El aviso posterior a la instalación documenta que el paquete exige identity
- [ ] #7 Cada paquete de front lleva las traducciones de navegación de sus BCs, y catalyst add las añade a public/i18n/navigation/{lang}.json sin pisar las existentes. El scaffold sigue podado.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
