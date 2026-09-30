---
id: T-222
title: Actualizar Angular a 22.2.0
status: Done
assignee: []
created_date: '2026-09-30 07:30'
updated_date: '2026-09-30 18:11'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:frontend'
dependencies: []
priority: low
type: chore
ordinal: 94001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el frontend y core-front compilan contra Angular 22.1.x; la versión 22.2.0 ya está publicada.

Evidencia: frontend/package.json declara @angular/core ^22.1.5 y @angular/cli ^22.1.6; npm publica 22.2.0 de core, cdk, cli y build, y ng-packagr 22.2.3.

Hecho cuando: el frontend y core-front resuelven Angular 22.2.x, compilan y pasan sus tests.

Notas: es un salto minor, así que ng update puede traer migraciones. ng-packagr sube a la vez en core-front, y core-front necesita `pnpm --filter @aurorajs.dev/core-front update` porque sus peers >=22.0.0 no re-resuelven con un install normal. El peer warning de @nx/angular vía @spartan-ng/cli es preexistente y benigno.

Test command: pnpm --filter aurora-front test --watch=false

Files to touch:
- frontend/package.json
- packages/core-front/package.json
- pnpm-lock.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 frontend/package.json declara @angular/* 22.2.x, con @angular/cdk en la última 22.2 publicada
- [x] #2 packages/core-front/package.json sube ng-packagr a 22.2.x y el lockfile resuelve @angular/* 22.2.x también para core-front
- [x] #3 Las migraciones de ng update 22.2 (si las hay) están aplicadas o revisadas
- [x] #4 El build de core-front y el build del frontend terminan sin errores
- [x] #5 Los tests del frontend pasan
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
Evidencia de los criterios:
- #1: frontend/package.json declara todos los @angular/* en ^22.2.0; cdk 22.2.0 es la latest publicada.
- #2: core-front sube ng-packagr a ^22.2.3 y @angular/compiler-cli a ^22.2.0; el lockfile resuelve solo @angular/*@22.2.0 y ng-packagr@22.2.3.
- #3: ng update 22.2.0 no ejecutó migraciones.
- #4: los builds de core-front y del frontend terminan con exit 0.
- #5: pnpm --filter aurora-front test --watch=false da 2230/2230 en 8 de 8 ejecuciones.

Alcance ampliado en sesión, con aprobación del usuario:
- frontend/angular.json: "splitting": false en el target test. @angular/build 22.2 activa el code splitting por defecto y la suite falla de forma intermitente (7 de 9 ejecuciones), también con Vitest 5 (4 de 6). Relacionado con angular/angular-cli#33728.
- Vitest 5.0.2 en frontend, backend y core-back (backend 2694/2695, con un fallo que ya existía en main; core-back 1122/1122).
- pnpm-workspace.yaml: excepción temporal para ng-packagr@22.2.3. Se puede quitar a partir del 2026-10-01 07:20 UTC.
- El espejo del packager está regenerado; pnpm test:packager termina con exit 0.

Fuera de alcance: aurora-field-schemas.spec.ts («exactly five aggregates declare a masked property») ya fallaba en main (7 agregados en vez de 5, por los fixtures de campos personalizados).

## Registro de ejecución

- **Modo:** supervisada — toca `package.json`, `pnpm-lock.yaml` y `packages/core-front/`, que ningún carril del despachador puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #369

DoD #2: pnpm hr:lint-barrels devuelve exit 2 (solo avisos informativos HR-BARRELS-004 en .ts que ya existían y que este cambio no toca; el diff no tiene ningún .ts). Prettier: los package.json del diff están formateados; frontend/angular.json ya estaba sin formatear en main, y la línea añadida no cambia eso.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-30 18:11
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
