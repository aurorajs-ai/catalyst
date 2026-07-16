# Proposal: add-i18n-translations-ui

## Why

Los changes hermanos `add-i18n-embedded-codegen` y `add-i18n-table-codegen` resolvieron el BACKEND de la i18n de datos (persistencia embedded jsonb o companion `<agg>_i18n`, CRUD por `Content-Language`, lectura con join). Falta la UI: un usuario del panel no tiene por dónde ver qué idiomas están traducidos ni por dónde crear/editar la traducción de una fila. El legacy (`aurora/frontend/.../common/country`) ya resolvió esta UX — celda con dropdown de idiomas, ruta `new/:id/:langId`, resolver que carga el registro base como guía y formulario que bloquea los campos NO traducibles al editar una traducción no base. Este change lleva ese patrón al codegen de aurora-catalyst-cli para que TODO módulo `isI18n` lo emita sin trabajo manual.

El incremento 1 YA está en `main` de esta rama (commit `349c4b0e`): emite la columna "Translations", la celda dropdown y la ruta `new/:id/:langId`. Este change lo retro-formaliza y añade los incrementos 2 y 3 (el grueso del codegen) para que el PR eventual lleve un juego proposal/spec/tasks coherente con los hermanos.

## What Changes

- **Columna + celda de traducciones (incremento 1 — HECHO)**: el `<mod>-list.component.ts` emite una columna sticky `translations` gateada por `it.isI18n`, que flex-renderiza una celda nueva `<mod>-list-translations-cell.component.ts`. La celda recorre `langService.panel()`, marca en destructive los idiomas sin traducir (via `translatedLocales`) y navega a `new`/`edit` por idioma. `front.handler.ts` excluye el fichero de la celda para módulos no-i18n (`excludedFiles`). El code-writer emite la ruta `new/:id/:langId` gateada por `hasI18n`.
- **Fix de navegación de la celda (incremento 2, punto 1)**: hoy la celda navega usando el UUID del idioma (`lang.id`) para `:langId`. DEBE usar `iso6392`. El segmento `:langId` de la ruta y el header `Content-Language` son SIEMPRE el código `iso6392` en ambas estrategias (embedded y table) — decisión ya tomada, alineada con `LangService.panel()` (que resuelve `environment.lang.langs` por `iso6392`) y con la convención de `translated_locales`.
- **Resolvers i18n-aware (incremento 2, punto 2)**: el `<mod>NewResolver` generado, cuando el módulo es i18n y la ruta trae `:id`+`:langId` (crear traducción de una fila existente), lee `:langId`, lo pone en `Content-Language` del fetch, y ADEMÁS carga el registro en el idioma BASE como guía de los textos a traducir (espejo del `countryNewResolver` legacy). En detail/form, al editar una traducción NO base, los campos no traducibles se BLOQUEAN (disabled) — espejo del `disabledNotI18nFields` legacy — reutilizando los helpers de generador EXISTENTES `getNotI18nProperties` / `getI18nProperties`.
- **Sync del scaffold `LangService` (incremento 3, punto 3b)**: la plantilla `src/templates/frontend/application/src/@aurora/modules/lang/lang.service.ts` del CLI NO emite el miembro `panel` que la celda de traducciones consume — solo existe hoy en el consumidor real (`aurora-catalyst/frontend`). La plantilla debe emitir `panel` (computed que resuelve `environment.lang.langs` contra el catálogo por `iso6392`) para que un proyecto recién generado compile la celda sin edición manual.

Sin **BREAKING**: los módulos no-i18n no cambian de output (todo va gateado por `it.isI18n` / `hasI18nProperties`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `frontend-module-generator`: se añade la UI de gestión de traducciones al codegen del módulo frontend (columna + celda dropdown, ruta `new/:id/:langId`, resolvers i18n-aware con carga del registro base como guía, bloqueo de campos no traducibles al editar una traducción no base) y se sincroniza el scaffold `LangService` con el miembro `panel`. Se declara como requirements ADDED sobre la spec publicada de `frontend-module-generator` — esa spec no describía nada de la UI de traducciones, así que no hay contrato previo que MODIFICAR. El "fix" del `iso6392` NO es un MODIFIED sobre spec archivada (la spec publicada nunca describió la navegación de la celda); el requirement ADDED describe directamente el estado final correcto (`iso6392`), y la corrección del UUID interino se rastrea como una tarea del incremento 2.

## Impact

- **Templates (frontend)**: `frontend/module/__module_name__/features/__module_name__-list.component.ts.eta` (columna, HECHO), `__module_name__-list-translations-cell.component.ts.eta` (celda, HECHO — pendiente fix `iso6392`), `__module_name__.resolvers.ts.eta` (NewResolver i18n-aware), el `*-detail`/`*-form` (bloqueo de campos no traducibles). Scaffold `frontend/application/src/@aurora/modules/lang/lang.service.ts` (añadir `panel` + import de `environment`).
- **Code-writer**: `src/generator/engine/code-writer/code-writer.ts` — ruta `new/:id/:langId` gateada por `hasI18n` (HECHO).
- **Planner**: `src/generator/handlers/front.handler.ts` — `excludedFiles` de la celda para no-i18n (HECHO).
- **Helpers reutilizados (NO se inventan nuevos)**: `getI18nProperties` / `getNotI18nProperties` (`src/generator/domain/property-filters.ts`) para el split de campos bloqueables en el formulario.
- **Tests**: render + COMPILE-CHECK (ts-morph, `test/helpers/typecheck-rendered.ts`) del TS emitido — la celda, el resolver y el scaffold `LangService`; los tests de render-string por sí solos dan falso verde. Runner Mocha+Chai.
- **Fuera de alcance**: el backend de la i18n de datos (ya cubierto por los changes hermanos); la regeneración/adaptación de módulos concretos en el consumidor; la migración del legacy `country`.
