---
id: T-260
title: Empaquetar production-planning para instalarlo con catalyst add
status: Done
assignee: []
created_date: '2026-10-12 09:30'
updated_date: '2026-10-13 11:21'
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
- [x] #1 production-planning es un paquete de catalyst add con backend y frontend
- [x] #2 Sobre catalyst new + add identity, add production-planning compila con nest build y ng build sin ediciones a mano
- [x] #3 La aplicación migra desde cero, registra el BC y sus permisos en IAM al arrancar y arranca
- [x] #4 El panel del operador por websocket funciona en la aplicación nueva, y el cubo production-performance viaja en el paquete (el informe se verifica en la tarea que empaqueta reporting)
- [x] #5 El job scaffold-build-check compila también el montaje con production-planning
- [x] #6 El aviso posterior a la instalación documenta que el paquete exige identity
- [x] #7 Cada paquete de front lleva las traducciones de navegación de sus BCs, y catalyst add las añade a public/i18n/navigation/{lang}.json sin pisar las existentes. El scaffold sigue podado.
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
## Registro de ejecución

Evidencia por criterio:
- #1: entrada `production-planning` en PACKAGES (`packages/cli/src/generator/domain/config.ts:470-474`), instaladores back y front, y packagers `scripts/packager/{backend,frontend}/production-planning.mjs`.
- #2: aplicación de prueba `catalyst new` + `add identity` + `add production-planning`: `nest build` y `ng build` compilan sin ediciones a mano, y el grafo de módulos carga.
- #3: medido en una base de datos vacía (`t260_scratch`, borrada después). La migración inicial crea 38 tablas. Al arrancar se registran production-planning (74 permisos), iam (45), o-auth (44) y tools (44).
- #4: con login real (sign-in, authorize y token), `get-operator-accounts` responde 200 a través del adaptador movido. El socket `/production-dashboard` recibe `positions:initial` con token y `unauthorized` sin token. `production-performance.cube.ts` viaja en el paquete.
- #5: pasos añadidos en `.github/workflows/scaffold-build-check.yml:91-105`.
- #6: el banner exige identity (`installers/production-planning.ts`), cubierto por un test.
- #7: `writeNavigationI18nFragment` (packager) y `mergeNavigationI18n` (CLI, solo añade lo que falta). E2E: en `es.json` aparecen `ProductionPlanning`, `IAM` y `Tools` tras add; con `new` solo no aparecen; repetir add deja el fichero idéntico.

Puertas de calidad:
- `/security-review`: sin hallazgos.
- judgment-day con dos jueces: 7/7 criterios presentes. Ronda de arreglos (documentación, `renderBanner`, carpetas calculadas una vez); el juez de la segunda ronda aprueba.
- `/code-review medium`: 4 hallazgos aplicados y 5 descartados por hipotéticos (YAGNI).

Tests tras fusionar main: `pnpm test:packager` 318 pass; `pnpm cli:test` 3647 passing. El espejo, regenerado, no cambia.

Decisiones:
- HR-BRIDGES-002 queda derogada y la sustituye HR-BRIDGES-003 (E3). Las citas antiguas no se renombran (precedente de T-19).
- Reporting se empaqueta en T-262.
- identity exige `MAILER_ENABLED=true` (el banner de identity ya lo dice).

PR: https://github.com/avvale/aurora-catalyst/pull/443
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-13 11:21
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
