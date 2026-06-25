## Why

El frontend monta toda su capa de UI sobre `@spartan-ng/brain` en `0.0.1-alpha.711`: una pre-release congelada. Spartan ya publicó su primera major estable (`1.0.1`). Quedarse en una alpha implica deuda creciente — sin parches, sin la API estable (signal inputs, integración nativa de `field`/a11y) y con una capa `helm` clonada y customizada a mano en `frontend/libs/ui/` que el equipo mantiene en paralelo al upstream. Migrar a v1 estabiliza la base y permite consumir `helm` stock en lugar de un clon divergente.

## What Changes

- Subir `@spartan-ng/brain` y `@spartan-ng/cli` de `0.0.1-alpha.711` a `1.0.1`. **BREAKING**.
- Bypass puntual del cooldown de pnpm (`minimumReleaseAge=1440`, default de pnpm 11) para instalar la versión recién publicada (`--config.minimumReleaseAge=0`).
- Actualizar el `@import` del preset CSS de Spartan en `src/styles.css` al formato/ruta de v1.
- Ejecutar `ng g @spartan-ng/cli:healthcheck` para el auto-fix de rutas de import y APIs deprecadas. **BREAKING**.
- **BREAKING**: borrar la capa `helm` vendorizada (`frontend/libs/ui/`) y regenerarla stock desde el CLI v1 (los 54 primitivos). Se descartan a propósito las customizaciones locales (integración de validación `field`/a11y, `forceInvalid`, `ariaInvalidOverride`, el componente propio `hlm-alert-dialog-media`, los sub-componentes propios de `date-picker`, `slider` en blanco, etc.). Decisión consciente del responsable: regenerar "a capón" y reconstruir lo que haga falta después.
- Arreglar la cascada de errores de build/typecheck en el código consumidor (~95 ficheros de app) derivada de: APIs/componentes propios desaparecidos, `checkbox` reescrito a `<button>` (DOM y selectores), semántica de valor `0` en `select`, `<label>` ya no autogenerado en `radio-group`, y selectores legacy eliminados en `dialog`/`alert-dialog`.

No aplica la migración Tailwind v3→v4: el frontend ya está en Tailwind 4.3. Angular 22 + CDK 22 entran en el rango de peer deps de v1 (`>=21 <23`).

## Capabilities

### New Capabilities
- `spartan-ui-foundation`: contrato de la capa de primitivos de UI del frontend basada en Spartan estable v1 — `helm` stock regenerado (sin clon customizado), wiring del preset CSS, y criterios de aceptación de paridad funcional/visual tras la migración (build verde, formularios/validación, date-picker, dialogs, checkbox, select y radio operativos).

### Modified Capabilities
- (none — no existía una spec previa que describa esta capa)

## Business rules affected

None

## Harness rules applicable

- **HR-MODES-001** (informational) — COMPLY: trabajo de modo Framework sobre la capa compartida de UI; los fixes en consumidores son YAGNI sobre el campo/área afectada, sin generalización especulativa.
- **HR-CODEGEN-001** (blocking) — COMPLY: cuando los fixes toquen componentes `@aurora-catalyst-generated` del consumidor, se editan directamente (el mecanismo `.origin` reconcilia); no se crean shadow modules ni se duplica la capa.
- **HR-BARRELS-001** (informational) — COMPLY: los consumidores siguen importando por el alias/barrel público `@spartan-ng/helm/*`, no por deep-path.
- **HR-BARRELS-002** (blocking) — COMPLY: no se altera la arquitectura de barrels de `@bridges` (no se toca backend); los sub-barrels públicos quedan intactos.
- **HR-PORTS-001** (blocking) — COMPLY: no se introducen dependencias cross-layer `@aurora ↔ app` nuevas; es un swap de librería de UI, no un cambio de capas.

## Impact

- **Dependencias**: `frontend/package.json` (`@spartan-ng/brain`, `@spartan-ng/cli` → `1.0.1`); `pnpm-workspace.yaml` (`minimumReleaseAgeExclude` / bypass puntual del cooldown).
- **Estilos**: `frontend/src/styles.css` (`@import` del preset CSS v1).
- **Capa UI**: `frontend/libs/ui/**` — regeneración completa (54 primitivos, ~366 ficheros); se pierden las customizaciones locales documentadas en explore.
- **Consumidores**: ~95 ficheros bajo `frontend/src/app/**` y `frontend/src/@aurora/**` (correcciones de API y selectores).
- **Blast radius** ≈ 389 ficheros tocan Spartan. Riesgo principal: regresiones funcionales/visuales en formularios (validación `field`), `date-picker`, `alert-dialog`, `checkbox`, `select` y `radio-group`.
- **Sin cambios en backend. Sin cambios de dominio.**
