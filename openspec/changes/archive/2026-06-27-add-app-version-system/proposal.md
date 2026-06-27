## Why

La aplicación no tiene una versión única ni coordinada: los `package.json` están
divergidos (raíz `0.0.1`, backend `0.0.1`, frontend `0.0.0`) y nada los mantiene
en sincronía. No hay forma de subir "una versión" de la aplicación cuando se
libera un cambio (sea de front o de back) ni de mostrarla a quien usa el panel.
Queremos una sola palanca que suba un único número (ej. `v1.0.1`) y que ese
número se vea reflejado en el panel del frontend.

## What Changes

- **Fuente de la verdad única**: el campo `version` del `package.json` **raíz**
  del monorepo pasa a ser *la* versión de la aplicación. El bump sincroniza los
  tres `package.json` (raíz, `frontend/`, `backend/`) al mismo número.
- **Herramienta de bump**: nuevo script `scripts/bump-version.ts` (ejecutado con
  `tsx`) invocado por `pnpm release <x.y.z | patch | minor | major>`. Reescribe
  los tres `package.json` de forma atómica y, por defecto, crea un commit
  `chore(release): vX.Y.Z` y un git tag `vX.Y.Z`.
- **Endpoint de health/versión (backend)**: nuevo módulo reutilizable en
  `backend/src/@aurora/modules/health/` que expone `GET /api/health` **público**
  (sin `@Auth`), con rate limiting (`@Throttle`) siguiendo la convención ya
  existente en `o-auth`. Devuelve `{ status, version, timestamp }`. La versión se
  lee una vez al arrancar del `package.json` desplegado.
- **Consumo y display (frontend)**: nuevo `VersionService` reutilizable en
  `frontend/src/@aurora/` que consulta `${api}/health` al iniciar la app y
  publica la versión en un `signal`. El footer del sidebar (`app-sidebar.ts`)
  muestra un texto pequeño no interactivo `v{{ version() }}` debajo del bloque
  de usuario.
- **Fuera de alcance**: NO se modifica la CLI `aurora-catalyst-cli` (la versión
  pertenece al proyecto, no a la herramienta). NO se añade `@nestjs/terminus` ni
  checks de salud reales (DB) — el payload queda preparado para extenderse, pero
  hoy solo reporta liveness + versión (YAGNI).

## Capabilities

### New Capabilities

- `application-version`: versión única coordinada de la aplicación — fuente de la
  verdad en el `package.json` raíz, herramienta de bump que sincroniza los tres
  `package.json` + commit + git tag, y display de la versión en el footer del
  sidebar del frontend.
- `system-health-endpoint`: endpoint HTTP público y rate-limited que reporta el
  estado de liveness del backend y su versión desplegada, con un contrato de
  respuesta extensible para checks de salud futuros.

### Modified Capabilities

<!-- Ninguna capability existente cambia sus requisitos. -->

## Business rules affected

None

## Harness rules applicable

- **HR-CODEGEN-001** (`frontend/src/app/**`) — COMPLY: el display se añade
  editando directamente el fichero generado `app-sidebar.ts`; no se crea ningún
  módulo paralelo (`.origin` reconcilia en la próxima regeneración).
- **HR-PORTS-001** (`backend/src/@aurora/**`, `frontend/src/@aurora/**`) —
  COMPLY: tanto el módulo `health` del backend como el `VersionService` del
  frontend son framework code autocontenido en `@aurora`, sin dependencias
  cross-layer hacia `@app`; no se introduce ningún acoplamiento que requiera
  port/adapter.
- **HR-BARRELS-001** (`backend/src/@aurora/**`, `frontend/src/@aurora/**`,
  `frontend/src/app/**`) — COMPLY: el módulo `health` y el `VersionService` se
  exponen e importan por su barrel público, no por deep-path.
- **HR-BARRELS-002** (`backend/src/@aurora/**`) — COMPLY (no aplica): no se toca
  `@bridges`; la regla gobierna el barrel de adapters de bridges.
- **HR-MODES-001** (`frontend/src/app/**`) — COMPLY: la generalización del
  módulo `health`/`VersionService` es deliberada (Framework mode); el YAGNI se
  aplica al no añadir terminus ni checks de DB.

## Impact

- **Nuevos ficheros**:
  - `scripts/bump-version.ts`
  - `backend/src/@aurora/modules/health/` (módulo, controller, provider de
    versión, barrel)
  - `frontend/src/@aurora/` → `VersionService` (+ barrel)
- **Ficheros modificados**:
  - `package.json` (raíz): scripts (`release`) + `version`
  - `frontend/package.json`, `backend/package.json`: `version` (sincronizado)
  - backend bootstrap: registro del `HealthModule`
  - frontend: registro del fetch de versión al iniciar (app config/initializer)
    y `app-sidebar.ts` (display)
- **Dependencias**: ninguna nueva (`@nestjs/throttler ^6.5.0` y `tsx` ya
  presentes).
- **APIs**: nuevo endpoint público `GET /api/health` (rate-limited).
- **Sin breaking changes.**
