## Why

El frontend está en Angular 21.2 y Angular 22 ya es GA (3-jun-2026). Quedarse atrás
acumula *drift* de versión —deuda que crece y encarece cada salto futuro— y deja fuera
APIs estabilizadas en 22 (Signal Forms, `resource()`/`httpResource()`, hidratación
incremental). Es un único *major* (21→22) y el código ya está en buena forma (standalone,
signals, control flow nativo), así que la superficie de migración del propio Angular es
pequeña: el coste real está en el toolchain (TypeScript 6, Node) y en esperar el soporte
de Angular 22 en `@spartan-ng/brain`.

## What Changes

- **BREAKING (entorno):** TypeScript `5.9 → 6.0`. Angular 22 exige TS `>=6.0 <6.1` y
  Angular 21 exige TS `<6.0` — rangos **disjuntos**: TS6 es inseparable del salto, no
  puede aterrizar antes sobre Angular 21.
- **BREAKING (entorno):** Node `20 → >=22.22.3` (Angular 22 retira Node 20). Afecta CI y
  entornos locales.
- `ng update @angular/core@22 @angular/cli@22` con sus *schematics* automáticos.
- Bump del ecosistema Angular: `@angular/cdk → 22`, `embla-carousel-angular → 22`,
  `@ng-icons → 33.x`, `@jsverse/transloco → 8.3`.
- **Override temporal** `pnpm` de `apollo-angular@14`: su peer aún no incluye `^22`, pero
  es solo techo declarativo (sin rotura de runtime); el PR upstream #2405 lo resolverá.
- 2 componentes hand-written (`@aurora/components/data-table`: `head-selection`,
  `row-selection`) reciben `changeDetection: OnPush` explícito (en 22 OnPush pasa a
  default).
- **Gate externo (Vía A):** el build verde en 22 espera a que `@spartan-ng/brain` publique
  un *alpha* con el fix de *duplicate outputs* (PR #1428) en sus primitivos `brn-*`. **No**
  se usará `patch-package`.

Fuera de alcance: cambios en el generador `aurora-catalyst-cli` (no requiere plantillas
nuevas para v22), rebuild de `@aurorajs.dev/core-front` (se consume `dist/` precompilado),
y la adopción activa de Signal Forms como refactor (cambio posterior).

## Capabilities

### New Capabilities
- `frontend-angular-22`: el contrato verificable de la migración — el frontend compila y
  corre sobre Angular 22 + TypeScript 6, la suite Vitest pasa, el árbol de dependencias
  satisface los peers de v22, y los flujos clave (auth/oauth, data-tables, forms) se
  mantienen funcionales.

### Modified Capabilities
- (ninguna) — la migración preserva el comportamiento; no cambia requisitos a nivel de spec
  de capacidades existentes.

## Business rules affected

None. El cambio es una actualización de toolchain/dependencias del frontend; no toca
invariantes de dominio. Las 5 reglas activas (`BR-OAUTH-AUTHCODE-001..005`) viven en el
backend (`backend/src/@app/o-auth/...`) y no se ven afectadas por el salto de versión del
frontend.

## Harness rules applicable

- **HR-BARRELS-001** (informational) — COMPLY: las ediciones (anotaciones `OnPush`,
  configuración) usan los barrels públicos existentes; no se introducen *deep-path imports*.
- **HR-MODES-001** (informational) — COMPLY: ediciones puntuales (*fix targeted*), sin loops
  defensivos ni generalización prematura.
- **HR-CODEGEN-001** (blocking) — COMPLY: no se crean *shadow modules*; los *schematics* de
  `ng update` y cualquier edición tocan los archivos generados en sitio y `.origin`
  reconcilia. Los 2 componentes anotados son hand-written, no generados.
- **HR-PORTS-001** (blocking) — COMPLY: no se introducen nuevas dependencias cross-layer
  `@aurora ↔ app`; los `inject(Apollo)` existentes en `@aurora` no se modifican.

## Impact

- **Dependencias:** `frontend/package.json` (Angular 22, TS6, CDK, embla, ng-icons,
  transloco; override apollo), `pnpm-lock.yaml`.
- **Toolchain:** Node (CI + local) a `>=22.22.3`; `frontend/tsconfig*.json` (TS6).
- **Build/test:** `frontend/angular.json` (builder `@angular/build:application` + target
  de test `@angular/build:unit-test`/Vitest — compat a verificar).
- **Código:** `frontend/src/@aurora/components/data-table/{head-selection,row-selection}.component.ts`;
  `frontend/src/app/app.config.ts` (único touch point HttpClient/Router);
  `frontend/libs/ui/**` (8 helm CVA, se resuelven vía bump de brain).
- **Gate externo:** `@spartan-ng/brain` (alpha con PR #1428).
- **Sin impacto:** backend, `blueprint/`, generador `aurora-catalyst-cli`,
  `@aurorajs.dev/core-front`.
