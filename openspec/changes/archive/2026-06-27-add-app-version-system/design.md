## Context

El monorepo (pnpm workspaces: `backend`, `frontend`) no coordina versiones: los
tres `package.json` están divergidos y no hay tooling de release. El frontend no
tiene mecanismo de inyección de versión y el backend no expone su versión por
ningún transporte. La sesión de diseño con el usuario cerró: modelo **runtime**
(el front consulta al back), bump por **script pnpm** (no Make, no CLI catalyst),
commit + tag **automáticos**, endpoint **REST público rate-limited**, payload de
health **mínimo extensible**.

Convención existente reutilizable: `@nestjs/throttler ^6.5.0` ya instalado;
`ThrottlerModule.forRoot([...])` se configura por módulo (lo monta
`o-auth.module.ts`) y se aplica con `@Throttle({ default: { limit, ttl } })`.

## Goals / Non-Goals

**Goals:**

- Una sola palanca (`pnpm release`) que suba un único número y lo sincronice en
  los tres `package.json`, con commit + tag.
- El backend reporta su versión desplegada vía `GET /api/health` público y
  rate-limited.
- El frontend muestra esa versión en el footer del sidebar.
- Código reutilizable (Framework mode): módulo `health` en `@aurora` y
  `VersionService` en `@aurora`, consumibles por cualquier proyecto Aurora.

**Non-Goals:**

- NO tocar `aurora-catalyst-cli` (scaffolding futuro del script vía
  `catalyst new` queda anotado, fuera de este cambio).
- NO `@nestjs/terminus` ni checks de salud reales (DB) — solo liveness +
  versión; el contrato queda extensible.
- NO derivar la versión de Conventional Commits (release-please/semantic): el
  número lo elige la persona (`x.y.z` o `patch/minor/major`).

## Decisions

### D1. Fuente de la verdad = `package.json` raíz, sincroniza los tres

El número de la app vive en el `version` raíz. El bump lo propaga a
`frontend/` y `backend/`. *Por qué los tres*: en runtime el front no necesita su
propio número (lo pide al back), pero mantener los tres iguales evita el drift
actual, hace honesto el repo y permite etiquetar coherentemente. *Alternativa
descartada*: un único `version` solo en raíz — deja `frontend`/`backend`
mintiendo y complica que el backend lea "su" versión.

### D2. Bump: `pnpm release` → `scripts/bump-version.ts` (tsx)

Script Node ejecutado con `tsx` (como el resto de `scripts/`), invocado por un
script npm `release` en el `package.json` raíz. Acepta `x.y.z | patch | minor |
major`; para incrementos calcula desde la versión raíz con SemVer. Reescribe los
tres `package.json` preservando formato (lee, muta solo `version`, reescribe con
la misma indentación). *Por qué tsx y no Make*: el stack ya es pnpm + Node + tsx;
Make añadiría una herramienta y problemas de portabilidad (Windows). *Por qué no
un subcomando `catalyst`*: la versión pertenece al proyecto, no a la herramienta
genérica; acoplar el release de la app al ciclo de la CLI es invertir la
dependencia.

### D3. Git automático con opción de salida

Por defecto el script crea commit `chore(release): vX.Y.Z` (cumple Conventional
Commits → pasa el hook `commit-msg`) con los tres ficheros y un tag `vX.Y.Z`. Se
expone un flag `--no-git` para solo reescribir ficheros. *Por qué automático*:
decisión explícita del usuario; una release es un acto deliberado, el tag debe
acompañar. *Riesgo*: árbol sucio — ver Risks.

### D4. Backend: módulo `health` autocontenido en `@aurora`

Nuevo `backend/src/@aurora/modules/health/` con `health.module.ts`,
`health.controller.ts` (`GET /health`, el prefijo global `api` lo antepone Nest)
y un provider que resuelve la versión. El módulo se registra en el bootstrap
(AppModule/raíz). *Por qué `@aurora`*: es framework code genérico, sin
dependencia hacia ningún `@app/<bc>` → cumple HR-PORTS-001. Se exporta/imp​orta
por barrel (HR-BARRELS-001).

### D5. Lectura de versión: una vez al boot, vía provider

Un provider factory (`APP_VERSION` token) lee el `version` del `package.json`
del backend desplegado **una sola vez** al inicializar el módulo, no por
petición. *Resolución de ruta* (el punto fino): se lee del filesystem en runtime
(no `import` de JSON, que el compilador inlinearía en `dist` y ataría el valor al
build) para reflejar el artefacto realmente desplegado. La ruta se resuelve desde
un ancla estable (preferir `process.cwd()/package.json`, con fallback subiendo
desde `__dirname` hasta encontrar un `package.json` con `name` del backend). El
controller inyecta el token y arma `{ status: 'ok', version, timestamp }`.
*Alternativa descartada*: `import pkg from '.../package.json'` con
`resolveJsonModule` — más simple pero hornea el valor en build, no en runtime.

### D6. Rate limiting self-contained

`HealthModule` importa `ThrottlerModule.forRoot([{ name: 'default', limit: 30,
ttl: 60_000 }])` y el controller aplica `@Throttle({ default: { limit: 30, ttl:
60_000 } })` + `@UseGuards(ThrottlerGuard)` a nivel de controller. *Por qué guard
a nivel de controller y no global*: evita colisionar con la configuración de
throttler que ya monta `o-auth` (cada módulo declara la suya); mantiene el
módulo health independiente y sin efectos globales. *A verificar en apply*: que
declarar `forRoot` en dos módulos no duplique el `APP_GUARD` global — por eso se
usa guard local explícito en vez de registrar `APP_GUARD`.

### D7. Frontend: `VersionService` + fetch al iniciar + display

`frontend/src/@aurora/` expone un `VersionService` con un `signal<string|null>`.
Un `provideAppInitializer` dispara, al bootstrap de la app, una llamada
`HttpClient` GET a `${environment.api}/health` y rellena el signal con
`response.version`. *Por qué app initializer y no `provideAuthenticatedInitializer`*:
el endpoint es público y el dato no depende de la sesión; queremos la versión
disponible cuanto antes. El display se añade en `app-sidebar.ts` editando el
fichero generado directamente (HR-CODEGEN-001 COMPLY): un texto pequeño *muted*
no interactivo `v{{ version() }}` dentro de `<hlm-sidebar-footer>`, bajo
`<app-nav-user>`. Si el signal es `null` (fetch falló o en vuelo) no se muestra
nada (degradación silenciosa, no rompe el sidebar).

## Risks / Trade-offs

- **Árbol de git sucio al hacer `pnpm release`** → el script verifica que el
  working tree esté limpio antes de commit/tag; si no, aborta con mensaje claro
  (o exige `--no-git`). Evita arrastrar cambios ajenos al commit de release.
- **Resolución de ruta del `package.json` en prod (Plesk)** → si `process.cwd()`
  no es el root del backend, el fallback que sube desde `__dirname` cubre el
  caso; se valida en apply con un smoke test del endpoint en build de prod.
- **Doble `ThrottlerModule.forRoot`** (health + o-auth) → mitigado usando
  `@UseGuards(ThrottlerGuard)` local en el controller de health en vez de
  registrar un `APP_GUARD` global; se verifica en apply que el throttling
  efectivamente devuelve 429 y no rompe el de o-auth.
- **Endpoint público = superficie de ataque** → rate limit 30/min por IP; el
  payload no expone datos sensibles (solo status/version/timestamp). El gate de
  seguridad (`/security-review`) aplica por ser endpoint público nuevo.
- **Drift si se compila el front antes de un bump** → no aplica: el front no
  hornea versión, la lee en runtime del back.

## Migration Plan

1. Implementar y mergear. Primer uso: `pnpm release 1.0.0` (o el número que el
   usuario decida como baseline) para alinear los tres `package.json` hoy
   divergidos.
2. Desplegar backend (expone `/api/health`) y frontend (muestra la versión).
3. **Rollback**: el endpoint es aditivo y el display degrada a vacío si falla;
   revertir es quitar el módulo/initializer. El script de bump es independiente y
   no afecta runtime.

## Open Questions

- Baseline de versión inicial para el primer `pnpm release` (¿`1.0.0`?) — lo
  decide el usuario en el primer uso, no bloquea la implementación.
