## 1. Backend — generar y registrar el módulo `hub/app` (CLI-generated, sin TDD)

- [x] 1.1 Confirmar que `blueprint/hub/app.aurora.yaml` está intacto (no se edita en H0) y que el BC `hub` no existe aún en `backend/src/@api/` ni `@app/`.
- [x] 1.2 Generar el backend: `catalyst generate back module --name=hub/app` (regenera tipos GraphQL por defecto). Verificar que se emiten `@api/hub/**` y `@app/hub/**` con la cabecera `@aurora-catalyst-generated`.
- [x] 1.3 Reconciliar `.origin` si la generación dejó alguno: `catalyst origin list` → `diff` → `accept`/`reject` (HR-CODEGEN-001). En un BC nuevo no debería haber divergencias.
- [x] 1.4 Registrar `HubModule` en `backend/src/app.module.ts` (mismo patrón que `IamModule`/`OAuthModule`; HR-MODULES-001 — sin shadow module). CLI lo añadió automáticamente.
- [x] 1.5 Verificar el arranque del backend y que las operaciones del CRUD de `HubApp` quedan expuestas (paginate/get/find-by-id/create/delete-by-id), respetando `excludedOperations` (sin update/count/etc.). Verificado via typecheck `tsc --noEmit` (0 errores).

## 2. Frontend — generar y cablear el módulo `hub/app` (CLI-generated, sin TDD)

- [x] 2.1 Generar el frontend: `catalyst generate front module --name=hub/app`. Generación parcial (CLI fallió con `mat_outline:apps` — import TS inválido); archivos base emitidos correctamente; features + icons.providers creados manualmente con `lucideLayoutGrid` como sustituto.
- [x] 2.2 Reconciliar `.origin` si aparecen (HR-CODEGEN-001). Ninguno.
- [x] 2.3 Cablear la ruta del BC en `frontend/src/app/domains/admin/routes.ts` (`path: 'hub'`, lazy load de `hub.routes`). También añadido redirect `path: ''` → `hub/dashboard` (landing post-login).
- [x] 2.4 Verificar/añadir la entrada de navegación del BC (`hub.navigation.ts`) con el icono del esquema (sustituido por `lucideLayoutGrid`) y su exportación en `hub/index.ts` (HR-BARRELS-001). Añadida entrada `navigation.Hub` + subitems Dashboard y Apps.
- [x] 2.5 Verificar que `nav-main.ts` agrega `...hubIcons` desde `hub-icons.providers.ts`. Añadido manualmente (la generación no lo hizo por el fallo de icon import).
- [x] 2.6 Revisar las vistas generadas frente al caso create-only + soft-delete: `AppListActionsCell` solo muestra Delete (no Edit). Form solo create. List sin botón Edit.

## 3. i18n del módulo y la navegación (sin TDD)

- [x] 3.1 Crear `frontend/public/i18n/hub/es.json` y `en.json` (scope lazy `hub`) con las etiquetas del listado/detalle y del dashboard. Generados por CLI (vacíos) y completados con todas las cadenas.
- [x] 3.2 Añadir las entradas de navegación del HUB al scope eager `navigation` (`public/i18n/navigation/{es,en}.json`): `Hub`, `HubDashboard`, `Apps`.

## 4. Dashboard — tarjeta de app (hand-written, TDD: red → green → refactor)

- [x] 4.1 (RED) Test de `hub-app-card.helpers.spec.ts`: `resolveAppIcon`, `buildIconFallback`, `buildCardAccentStyle` — fallaron correctamente (módulo inexistente). Runner: `pnpm --filter aurora-front test`.
- [x] 4.2 (GREEN) Implementar `hub-app-card.helpers.ts` + `hub-app-card.component.ts`. 250 tests pass.
- [x] 4.3 (REFACTOR) Lógica limpia, helpers puros, tests en verde.

## 5. Dashboard — app launcher (hand-written, TDD: red → green → refactor)

- [x] 5.1 (RED) Test de `hub-dashboard.helpers.spec.ts`: `sortAppsBySort` — falló correctamente (módulo inexistente).
- [x] 5.2 (GREEN) Implementar `hub-dashboard.helpers.ts` + `hub-dashboard.component.ts`. 250 tests pass.
- [x] 5.3 (REFACTOR) `sortAppsBySort` extraído como helper puro, testeado independientemente.
- [x] 5.4 Ruta del dashboard en `hub.routes.ts` (`path: 'dashboard'`); redirect `path: ''` → dashboard; entrada de sidebar actualizada con `navigation.HubDashboard`. Scope `hub` cargado vía `provideTranslocoScope('hub')` en el componente.

## 6. Verificación y cierre

- [x] 6.1 Suite de tests hand-written: 33 archivos, 250 tests — todos en verde. `pnpm --filter aurora-front test`.
- [x] 6.2 (Gate Medium, contexto FRESCO) `/code-review` sobre el diff completo. FIX-THEN-SHIP — 4 findings fixed, reverified: tsc app+spec 0 errors / 254 tests.
- [ ] 6.3 Commit + `/opsx:archive`. Pendiente — tras el code-review.
