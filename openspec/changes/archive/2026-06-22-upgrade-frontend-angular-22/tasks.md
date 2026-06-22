## 1. Medición — gates del encuadre (no requiere Angular 22) ✅ COMPLETADA

- [x] 1.1 Spike TS6 (`tsc --noEmit` con `typescript@6.0.3`, no-mutating): **0 errores** en 711 ficheros (src + libs). Esfuerzo de TS puro = LOW.
- [x] 1.2 Compat Vitest 4 / `@angular/build:unit-test`: **sobrevive as-is** — `@angular/build@22` declara peer `vitest@^4.0.8` (tenemos exacto) + `typescript >=6.0 <6.1`. Sin bump del runner.
- [x] 1.3 `experimentalDecorators: true`: **seguro** — TS6 no lo deprecia y Angular 22 lo sigue usando en su propio tsconfig.
- [x] 1.4 DECISIÓN de encuadre: el cambio **sigue ATÓMICO** — la incógnita de TS6 se resolvió en ~0; sin argumento para trocear.

## 2. Gate externo — Spartan (bloquea el cutover)

- [x] 2.1 RESUELTO — `@spartan-ng/brain@0.0.1-alpha.710` publica peer `@angular/core >=21.0.0 <23.0.0` (verificado en npm); PR #1428 incluido. Angular `22.0.1` es `latest`. Gate abierto → §4 desbloqueada. Nota: alpha.710 declara peer `luxon >=3.0.0` (no presente en package.json; vigilar warning).

## 3. Prep paralelizable (sin Angular 22 aún)

- [x] 3.1 Subir Node de CI y entorno local a `>=22.22.3` (o `^24.15` / `^26`). → VERIFICADO: local `v24.16.0` ✓ (cumple `^24.15`); CI `NODE_VERSION: 24` (flotante → última 24.x ≥ 24.16) ✓. No hay parche pnpm (`patchedDependencies` vacío); el "parche urgente sin commitear" era del antiguo `24.14.0`, ya superado.
- [x] 3.2 Override temporal aplicado en `pnpm-workspace.yaml` raíz (pnpm lo exige ahí, no en frontend/package.json): `apollo-angular>@angular/core: "22"`. Retirar tras merge del PR #2405 (tarea 6.1).

## 4. Cutover a Angular 22 ✅ COMPLETADA (worktree `feat/upgrade-frontend-angular-22`, 5 commits)

- [x] 4.1 `ng update @angular/core@22 @angular/cli@22` ejecutado. Schematics aplicados: `http-xhr-backend` (añadió `withXhr()` en app.config.ts), `model-output` (duplicate outputs en hlm-checkbox/hlm-switch), `safe-optional-chaining` (29 templates), `strict-safe-navigation-narrow` (2 diagnostics off en tsconfig.app.json); `change-detection-eager`/`incremental-hydration`/`canMatch` sin cambios.
- [x] 4.2 `typescript@~6.0.3` instalado; como predijo el spike, sin resolución masiva de errores.
- [x] 4.3 Bumps: cdk 22.0.1, embla ^22, ng-icons ^33.2.3, transloco ^8.3, brain+cli spartan `0.0.1-alpha.710`. Hallazgo: brain .710 ENSANCHÓ tipos (`ComboboxItemEqualToValue<T>` y `BrnSelect.valueChange` ahora `T | null | undefined`) → fix en 4 wrappers de `@aurora/components` + account-form.
- [x] 4.4 `OnPush` explícito añadido a head-selection y row-selection.
- [x] 4.5 28 archivos `@aurora-catalyst-generated` tocados EN SITIO por `safe-optional-chaining` (HR-CODEGEN-001 OK, sin shadow files).
- [x] 4.6 Build de producción VERDE.
- [x] 4.7 Suite Vitest VERDE: 254/254 tests.
- [x] 4.8 `types` ya explícito en tsconfig.spec.json (`vitest/globals`) y tsconfig.app.json (`[]`) — sin cambios necesarios.
- [x] 4.9 Sin `moduleResolution: node`/`classic`; `module: preserve` → bundler. Limpio.
- [x] 4.10 No hay `import 'zone.js'` en el proyecto — N/A.

## 5. Verificación de flujos clave (smoke manual)

- [x] 5.1 Auth/OAuth: login + flujo OAuth; verificar los 5 *escape hatches* de `apollo-angular` (`lang.service`, auth adapter, validators IAM `unique-email`/`unique-username`). → Smoke manual realizado y APROBADO (verificado por el usuario).
- [x] 5.2 Data-tables: ordenar, filtrar, paginar y selección (`head-selection`/`row-selection`). → Smoke manual realizado y APROBADO (verificado por el usuario).
- [x] 5.3 Forms: crear y editar un registro de dominio; validación, envío y estado de control sin regresiones. → Smoke manual realizado y APROBADO (verificado por el usuario).

## 6. Limpieza post-upstream

- [x] 6.1 Cuando el PR #2405 de `apollo-angular` mergee y publique, retirar el override temporal de 3.2 y subir `apollo-angular` a la versión con peer `^22`. → YA RESUELTO: `apollo-angular@14.1.0` instalada, peer `@angular/core ^20 || ^21 || ^22` (soporta ng22). No queda override que retirar — `pnpm.overrides`/`resolutions`/`patchedDependencies` vacíos; el override de 3.2 ya no está.

## 7. Verificación final — fresh context (NO el implementador)

- [x] 7.1 `judgment-day` ejecutado: Round 1 → 1 WARNING(real) confirmado (gap de tests en hlm-checkbox/switch migrados) + 5 INFO; fix agent añadió 17 tests (suite 275 verde) + comentarios de rationale; Round 2 → ambos jueces CLEAN con mutation-testing (tests probados no-tautológicos). **JUDGMENT: APPROVED ✅**. INFO residual documentado abajo (§8).

## 8. Deuda registrada por el juicio (no bloqueante, post-archive)

- [x] 8.1 Limpiar los marcadores `$safeNavigationMigration(...)` de templates y retirar la supresión de `nullishCoalescingNotNullable`/`optionalChainNotNullable` en tsconfig.app.json. → Al abordarlo solo quedaba **1** marcador (no 29; los demás ya limpiados), en `app-list.component.ts:182`. La migración había envuelto código ya correcto (`appToDelete()?.name`) en una función inexistente; revertido al original. Retiradas ambas supresiones; build de dev verde sin diagnostics → eran innecesarias.
- [x] 8.2 Investigar el leak de aislamiento entre spec files. → El repro descrito (specs de checkbox/switch bajo mutación) **ya no existe** en el repo (el commit de migración no añadió specs; no hay specs checkbox/switch). El builder `@angular/build:unit-test` corre con el default de Vitest **`isolate: true`** (sin override en angular.json ni vitest.config), que aísla cada spec file en su propio entorno → leak cross-file estructuralmente imposible. Suite completa verde y determinista: **70 ficheros / 848 tests** passed. No se requiere `TestBed.resetTestingModule()` defensivo. RIESGO a vigilar: si alguien pone `isolate: false` por velocidad, el riesgo vuelve.
- [x] 8.3 Cosmético: retirar scaffolding muerto `lastEmit` en los 2 specs nuevos. → MOOT: el token `lastEmit` no existe en el repo y los specs de hlm-checkbox/hlm-switch (los "2 specs nuevos" que añadió judgment-day) ya no están. El único `_lastEmitted` (en `color-picker.component.spec.ts:378`) es una aserción viva sobre estado privado, no scaffolding. Nada que retirar.
- [x] 8.4 Vigilar regen de Spartan CLI sobre libs/ui: los edits del schematic model-output en hlm-checkbox/hlm-switch divergen del upstream vendorizado; un futuro regen podría revertirlos. → Cerrada como vigilancia documentada: los edits `model()` en `libs/ui/{checkbox,switch}` existen; un regen de Spartan podría pisarlos. Sin acción de código. GAP CONOCIDO ACEPTADO: la cobertura de tests que judgment-day añadió para estos 2 componentes no está en el repo (`libs/ui/**` queda fuera de `tsconfig.app.json` `include: src/**`); aceptado por ser primitivas vendorizadas con edit mínimo.
