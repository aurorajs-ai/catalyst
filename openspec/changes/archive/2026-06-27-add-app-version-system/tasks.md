## 1. Tooling de bump (`pnpm release`)

- [x] 1.1 (TEST-FIRST) Escribir test que falle para `scripts/bump-version.ts`
      (runner `node --test` vía `tsx`, según convención de `scripts/`): cálculo
      SemVer de `patch`/`minor`/`major` desde una versión base, aceptación de
      `x.y.z` explícito, abort sin escribir ante argumento inválido, y
      sincronización del `version` en los tres `package.json` preservando
      formato.
- [x] 1.2 Implementar `scripts/bump-version.ts` (parse + validación de
      argumento, cálculo de versión, reescritura atómica de los tres
      `package.json` mutando solo `version`) hasta poner el test de 1.1 en verde.
- [x] 1.3 Añadir el script `"release": "tsx scripts/bump-version.ts"` al
      `package.json` raíz.
- [x] 1.4 Añadir al script la gestión de git por defecto: verificar working tree
      limpio ANTES de escribir (abortar con mensaje claro si está sucio), commit
      `chore(release): vX.Y.Z` con los tres ficheros, git tag `vX.Y.Z`, y flag
      `--no-git` para omitirlo. Smoke manual en una rama desechable. (PENDIENTE
      smoke manual del path git — el usuario lo valida en su primer release.)

## 2. Backend — módulo health/versión

- [x] 2.1 (TEST-FIRST) Escribir test e2e (supertest) que falle: `GET /api/health`
      responde 200 con `{ status: 'ok', version, timestamp }`, accesible SIN
      autenticación; y test unitario del provider de versión (lee `version` del
      `package.json`).
- [x] 2.2 Crear `backend/src/@aurora/modules/health/`: provider factory
      `APP_VERSION` (lee el `package.json` desplegado una vez al boot, resolución
      de ruta estable con fallback desde `__dirname`; sentinel `0.0.0` si el
      `name` no es `aurora-back`), `health.controller.ts` (`GET /health`) y
      `health.module.ts`; barrel público. Verde para 2.1.
- [x] 2.3 (TEST-FIRST) Test del rate limiting: asserta la metadata `@Throttle`
      (limit 30 / ttl 60_000) + `@UseGuards(ThrottlerGuard)` en el controller
      (un 429 real con 31 peticiones es impráctico en CI — convención del skill
      catalyst-backend-testing).
- [x] 2.4 Cablear `ThrottlerModule.forRoot([{ name:'default', limit:30,
      ttl:60_000 }])` en `HealthModule`, aplicar `@Throttle(...)` +
      `@UseGuards(ThrottlerGuard)` a nivel de controller (sin `APP_GUARD`
      global), y registrar `HealthModule` en `AppModule`. Verde para 2.3; suite
      completa 840/840 sin romper el throttling de `o-auth`.

## 3. Frontend — consumo y display

- [x] 3.1 (TEST-FIRST) Test que falle para el servicio: al inicializar llama
      `GET ${api.rest}/health` y expone version/status en signals; ante error
      conserva el valor previo y la promesa resuelve (degradación silenciosa).
- [x] 3.2 Implementar `HealthService` en `frontend/src/@aurora/modules/health/`
      (espejo del backend `HealthModule`): signals `version()` y `status()` +
      fetch con `HttpClient`, y su barrel. Verde para 3.1.
- [x] 3.3 Registrar `provideAppInitializer` que dispare el fetch al bootstrap.
- [x] 3.4 Editar `app-sidebar.ts` (fichero generado, editado directamente —
      HR-CODEGEN-001) para mostrar `v{{ version() }}` como texto pequeño *muted*
      no interactivo dentro de `<hlm-sidebar-footer>`, bajo `<app-nav-user>`;
      sin texto si el signal es `null`.

## 4. Sincronización de versión inicial

- [ ] 4.1 Ejecutar el baseline: `pnpm release <versión inicial acordada>` para
      alinear los tres `package.json` hoy divergidos (el número lo decide el
      usuario en el primer uso).

## 5. Gates de calidad (contexto fresco, NO el implementador)

- [x] 5.1 `/security-review` sobre el diff del cambio (endpoint público nuevo +
      rate limiting): SIN vulnerabilidades HIGH/MEDIUM.
- [x] 5.2 `judgment-day` (revisión dual ciega → fix → re-juzgar): 4 hallazgos
      reales corregidos en R1, test débil reforzado en R2, **APROBADO** en R3
      con ambos jueces CLEAN (verificado por mutation testing).
