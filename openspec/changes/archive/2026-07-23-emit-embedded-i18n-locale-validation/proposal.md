## Why

El codegen embedded-i18n hoy emite el recálculo de columnas derivadas (`<campo>_i18n_search_text`, `translated_locales`) en los handlers de escritura, pero NO emite la **validación de locales activos** que el contrato del consumidor declara: el YAML de `tools/custom-field-group` dice literalmente *"Locale keys are validated against the active system-language list (coreLangs) by the create/update handler"*, y el handler real en producción sí la ejecuta a mano (`assertActiveLocales` vía `ToolsCustomFieldI18nService`). Un `catalyst generate` regenera hoy un handler **incompleto** frente a ese contrato: acepta locales que no existen en el catálogo de idiomas activos, corrompiendo `translated_locales` con claves fantasma. El change `add-i18n-embedded-codegen` que introdujo el recálculo **dejó explícitamente abierta** la open question de dónde vive el servicio generalizado de i18n (design.md D4 Open Questions) — precisamente porque la validación, que necesita una dependencia (la lista de idiomas activos), quedaba fuera de su alcance. Esa open question vence ahora.

## What Changes

- **Nuevo servicio de framework en `@aurorajs.dev/core-back`** (contrato entregado como `briefings/aurora-core-back.md`, patrón D6 de `centralize-langs`): generalización del servicio de referencia `ToolsCustomFieldI18nService`, con `assertActiveLocales` (valida las claves del mapa contra los idiomas `isActive` del catálogo, envolviendo el port EXISTENTE `CoreGetLangsService`), más las operaciones puras `computeSearchText` y `computeTranslatedLocales` (y `resolveLabel` para el lado de lectura). El servicio NO introduce una nueva fuente de datos: reusa `CoreGetLangsService`, que ya existe en todo proyecto.
- **Los handlers de escritura generados inyectan ese servicio y enrutan por él la validación Y el recálculo**, convergiendo 1:1 con la forma probada del handler de referencia. Antes de persistir, cada campo `isI18n: true` valida sus claves de locale (`assertActiveLocales`); la validación precede a cualquier inserción/actualización.
  - `create` valida por campo antes de `createService.main`.
  - `create-many` (batch) valida UNA vez sobre la unión de los mapas de todos los elementos, antes del bucle (evita re-consultar el catálogo por elemento).
  - `update-by-id` / `update-many` (bulk) validan bajo la MISMA guarda de presencia que ya gobierna el recálculo (explicit-`undefined` = ausente; `null` = "limpiar el mapa" sí valida), preservando la no-destructividad D8.
  - `upsert` valida desde el payload.
- **El partial de recálculo (`partials/i18n-recompute.eta`) delega las operaciones puras en el servicio** (`computeSearchText`/`computeTranslatedLocales`) en lugar de inlinear las expresiones, manteniendo intactas sus guardas de no-destructividad (presence-gating, includeMap override) a nivel de template.
- **`isActive` del catálogo se mantiene como fuente de la validación** (status quo del servicio de referencia; open question 4 del briefing origen resuelta como "no se rediseña el flag").

Sin cambios **BREAKING** en el YAML: la validación se activa exactamente para los mismos aggregates que ya disparan el recálculo (`i18nStrategy: embedded` con campos `isI18n`). El acoplamiento entre repos (templates del CLI gatead­os al release de core-back) se gestiona con el briefing, igual que `centralize-langs` hizo hacia este repo.

## Capabilities

### New Capabilities

<!-- Ninguna capability nueva del CLI: la validación es parte de la capability embedded-i18n existente. El servicio de framework vive en el repo counterpart (core-back) y se entrega como briefing, no como spec del CLI. -->

### Modified Capabilities

- `data-i18n-embedded-codegen`: se AÑADE el requisito de que los handlers de escritura generados validen las claves de locale de cada campo i18n contra la lista de idiomas activos antes de persistir, y de que la validación y el recálculo se enruten por un servicio de framework de `@aurorajs.dev/core-back` inyectado en el handler (en lugar de expresiones inline sueltas). Las guardas de no-destructividad y el contrato de naming/entrada existentes no cambian.

## Impact

- **Templates (CLI, este repo)**: `partials/i18n-recompute.eta` (delega compute en el servicio); handlers `create`, `create-many`, `update-by-id`, `update-many`, `upsert` bajo `src/templates/codegen/backend/@app/__module_name__/application/*/…handler.ts.eta` (inyección del servicio + llamada a `assertActiveLocales`, con la variante de unión en create-many y de presence-guard en update).
- **Import manager**: los handlers embedded pasan a importar el nuevo servicio desde `it.config.AURORA_CORE_BACK`.
- **Tests (CLI)**: nuevos tests render-and-assert (Mocha+Chai) que verifican que los handlers emitidos inyectan el servicio, llaman a `assertActiveLocales` antes de persistir, y preservan las guardas; ajuste del candado `i18n-dead-branches-removed.test.ts` si el regex lo requiere (permitir el nuevo símbolo de servicio).
- **Repo counterpart (core-back)**: `briefings/aurora-core-back.md` especifica el nuevo servicio de framework (contrato, firma, registro), a implementar en un change hermano de `@aurorajs.dev/core-back`. Los templates del CLI quedan gateados a ese release.
- **Consumidor (`aurora-catalyst`)**: al aceptar los `.origin` tras `catalyst generate back module --name=tools/custom-field-group --force`, sus handlers migran del `ToolsCustomFieldI18nService` hand-written al servicio de framework; la suite custom-field (19 suites/130 tests) debe seguir verde y regens posteriores diff-free.
- **Fuera de alcance**: estrategia `table`, variantes regionales (`ietf`), enforcement server-side del idioma base imborrable (open questions 2-3 del briefing origen), y templates de frontend.
