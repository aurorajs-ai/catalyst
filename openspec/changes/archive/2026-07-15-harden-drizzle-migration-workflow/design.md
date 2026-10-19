# Design: harden-drizzle-migration-workflow

## Context

El esquema de BD se materializa exclusivamente vía migraciones drizzle-kit (`src/database/migrations/drizzle/`, formato v1: carpeta con `migration.sql` + `snapshot.json`) aplicadas en el boot por `DrizzleMigrationsRunner` (`@config/drizzle/`). Hechos verificados en drizzle-orm/kit `1.0.0-rc.4` que condicionan el diseño:

- `migrate()` decide qué aplicar comparando el **nombre de carpeta** con la columna `name` de `drizzle.__drizzle_migrations` (`getMigrationsToRun`); el hash solo se registra. → Regenerar una migración conservando su nombre es seguro: las BDs que ya la tienen la saltan.
- Todas las pendientes corren en **una única transacción**, pero **sin advisory lock** → arranques concurrentes multi-réplica: la réplica perdedora crashea (sin corrupción).
- `drizzle-kit generate` es **offline**: diffea `*.schema.ts` contra el último `snapshot.json`, sin tocar la BD. Ante ambigüedad pide hints interactivos (exit 2).
- Estado actual roto: snapshot de `20260712072603_busy_mystique` stale (registra índices `production_planning` con nombres cortos; `.schema.ts` + BD + `migration.sql` editado a mano tienen nombres largos) → 25 hints fantasma bloquean todo `generate`. Las 4 tablas `tools_custom_field*` no tienen migración.
- BD dev **compartida** entre worktrees; la rama `feat/gap-finder-v8-health` tiene una migración WIP sin commitear ya aplicada a esa BD (fuera de alcance, no tocar).

## Goals / Non-Goals

**Goals:**
- Desbloquear `generate` (resync snapshot) y crear las tablas custom-field (bug original).
- Hacer el paso `generate` visible (`db:*` scripts), verificado (CI drift-check) y documentado (skill IA + docs dev).
- Control operacional del boot-migrate (`DATABASE_MIGRATE_ON_BOOT`) e higiene del `.env`.

**Non-Goals:**
- Cablear `push`/`pushSchema` a ningún flag (rechazado explícitamente: herramienta de prototipado, destructiva con renames, interactiva).
- Reconciliar la migración WIP `20260714200000_*` de la rama V8 (vive en su rama; se resuelve al merge).
- Modificar core-back (el gating vive en territorio app, `@config/` — HR-PORTS-001).
- Automatizar `db:generate` en el CLI catalyst (briefing para `aurora-catalyst-cli`, cambio aparte).

## Decisions

### D1 — Resync de `busy_mystique` por regeneración con nombre conservado

Borrar la carpeta, apartar temporalmente los `.schema.ts` de custom-field (para que no se cuelen en este snapshot), correr `db:generate`, renombrar la carpeta resultante a `20260712072603_busy_mystique` exactamente, restaurar los schemas. El diff contra el snapshot de `bpp-supplier-document-invoice-unique` produce CREATEs inequívocos (sin hints); el rename es seguro porque `migrate()` casa por `name` (las BDs con la fila existente la saltan) y la cadena de snapshots (`prevIds`) se regenera consistente al ser la última de la secuencia.

- *Alternativa — responder los 25 hints*: descartada; tanto "rename" (nombre viejo inexistente en BD) como "create" (índice ya existente) romperían al aplicar en BD limpia o en dev.
- *Alternativa — editar `snapshot.json` a mano*: descartada; 474 KB generados, exactamente el antipatrón que causó el problema.

### D2 — Migración custom-fields por `generate` estándar tras D1

Con el snapshot sano, un `db:generate --name custom-fields` recoge **todas** las tablas pendientes de crear. Antes de aplicar, revisar el `migration.sql` emitido y confirmar el inventario esperado (las 4 `tools_custom_field*` y cualquier tabla de valores custom-field por entidad que el CLI hubiera generado, p. ej. en `iam/tag` — el template `*-custom-field-value.schema.ts.eta` existe). Solo CREATEs; sin ALTER destructivo.

### D3 — Scripts `db:*`: los define `backend/package.json`; la raíz delega

`drizzle.config.ts` vive en `backend/`, así que los scripts reales van allí; la raíz añade proxies (`pnpm --filter aurora-back db:generate`) siguiendo el patrón de `br:generate`/`hr:generate` invocables desde la raíz.

- `db:generate` → `drizzle-kit generate` exigiendo `--name` (sin nombre, drizzle inventa apodos tipo `busy_mystique` que no comunican nada).
- `db:migrate` → script `tsx` que reutiliza **el mismo** `migrate()` de `drizzle-orm/node-postgres` que usa el boot (misma semántica de journal garantizada), cargando `.env` explícitamente. *Alternativa — `drizzle-kit migrate`*: descartada; no garantiza el mismo tracking que el runner del boot y exige exportar el env a mano.
- `db:check` → script que corre `generate` con nombre-sonda en un directorio temporal de trabajo (o detecta carpeta nueva y limpia con trap): exit 0 = sin drift ("no changes"), exit ≠ 0 = hay drift (carpeta generada o exit 2 por hints). **No necesita BD** (generate es offline) → apto para CI barato.

### D4 — `DATABASE_MIGRATE_ON_BOOT` en el runner existente (HR-MODULES-001, HR-PORTS-001 COMPLY)

`DrizzleMigrationsRunner.onModuleInit()` consulta `ConfigService`; ausente o `'true'` → migra (default seguro para dev); `'false'` → log explícito y no-op (producción migra como paso de deploy con `db:migrate`). Sin módulo nuevo, sin tocar core-back.

**Test estrategia (TDD, hand-written):** spec unitario del runner en `@config/drizzle/` — mock de `ConfigService` y `jest.mock` del módulo `drizzle-orm/node-postgres/migrator`; casos: default migra, `'false'` no llama a `migrate`, `'true'` migra. Runner de tests: `pnpm --filter aurora-back test -- --testPathPattern drizzle-migrations`. Los scripts `db:*` son orquestación de CLI (sin lógica de dominio): se verifican ejecutándolos (smoke), no con unit tests.

### D9 — Journal de migraciones con ubicación configurable (schema/tabla)

`migrate()` acepta `migrationsSchema`/`migrationsTable` (`MigrationConfig`, verificado en el `.d.ts` de drizzle-orm 1.0.0-rc.4; defaults `drizzle`/`__drizzle_migrations`). Se exponen como `DATABASE_MIGRATIONS_SCHEMA`/`DATABASE_MIGRATIONS_TABLE` opcionales, resueltos en **un único punto compartido** consumido por el runner de boot Y por el script `db:migrate` — si divergieran, cada vía llevaría su propio journal y re-aplicaría migraciones de la otra.

Hallazgo empírico que acota el alcance (probado con rol restringido en Postgres dev): `migrate()` ejecuta `CREATE SCHEMA IF NOT EXISTS` **incondicionalmente**, y Postgres comprueba el privilegio `CREATE` sobre la base de datos ANTES del atajo de existencia — la sentencia falla para un usuario restringido aunque el schema exista y aunque se configure `public`. Por tanto la configuración NO habilita por sí sola usuarios estilo Plesk; el patrón soportado y documentado es `DATABASE_MIGRATE_ON_BOOT=false` + `db:migrate` con credenciales privilegiadas en deploy (separación runtime-DML / migración-DDL, deseable en general). Gotcha documentado: cambiar schema/tabla con una BD ya migrada = journal nuevo vacío → `migrate()` re-aplicaría todo; se decide una vez por entorno.

**Test estrategia:** casos añadidos al spec unitario del runner (D4): defaults aplicados cuando las vars están ausentes, y pass-through cuando están definidas (assert sobre los args con que se invoca el `migrate()` mockeado).

### D5 — Limpieza `.env`: eliminar los residuos Sequelize

`DATABASE_SYNCHRONIZE`, `DATABASE_SYNCHRONIZE_ALTER`, `DATABASE_DIALECT`, `DATABASE_STORAGE`, `DATABASE_SOCKET` — cero referencias en core-back (verificado por grep). Se eliminan de `backend/.env` local y de cualquier plantilla trackeada (`.env.example`/SOPS — inventariar en apply). Se añade `DATABASE_MIGRATE_ON_BOOT=true` comentado con su propósito, y se documentan (comentadas, sin valor activo) `DATABASE_MIGRATIONS_SCHEMA`/`DATABASE_MIGRATIONS_TABLE` (D9). `DATABASE_LOGGING` se conserva (logger drizzle vivo).

### D6 — CI drift-check como workflow propio sobre paths de esquema

Workflow nuevo `.github/workflows/schema-drift-check.yml` disparado por PR con paths `backend/src/@app/**/infrastructure/drizzle/*.schema.ts` y `backend/src/database/migrations/drizzle/**`: instala deps y corre `db:check`. Sin servicio Postgres (D3: offline). *Alternativa — job dentro de `deploy-unified.yml`*: descartada; ese workflow es de deploy, mezclar gates de PR con deploy oscurece ambos.

### D7 — Skill en scope backend + registry

`backend/.claude/skills/catalyst-schema-migrations/SKILL.md`: mecanismo en dos tiempos, tabla generate/migrate/push (contra qué diffea cada uno), scripts `db:*` y cuándo usarlos, gotchas verificados (editar `.sql` sin regenerar snapshot; worktrees + BD compartida + boot-migrate; `--name` obligatorio; el CLI reparte definiciones, no migraciones). Tras crearla: invocar `catalyst-update-skill-registry` (regla de sync obligatoria).

### D8 — Docs en `aurora-catalyst-docs`

Página del workflow de migraciones para desarrolladores con los paralelos Sequelize (`sync`/`alter` → qué los reemplaza y por qué) y Laravel (`make:migration`/`migrate` + el extra del autodiff). Ubicación exacta según la estructura del repo docs (inventariar en apply).

## Risks / Trade-offs

- [El `generate` de D1/D2 arrastra cambios pendientes de terceros si alguien tocó otros `.schema.ts` sin migrar] → `git status` limpio como precondición + revisar el SQL emitido contra el inventario esperado antes de commitear.
- [Conflicto de snapshots con la rama V8 al merge (generará su migración sobre otro snapshot-padre)] → riesgo inherente a migraciones en ramas paralelas; mitigación: PR corto, y el CI drift-check detectará el desajuste en el PR de la V8 (deberá regenerar su migración, no editarla a mano).
- [`db:check` con sonda deja basura si el script muere a mitad] → trap de limpieza + `git clean -fd` scoped al directorio de migraciones en CI (checkout desechable).
- [Flag `DATABASE_MIGRATE_ON_BOOT` mal seteado en prod = esquema desactualizado en arranque] → default `true` (comportamiento actual); desactivarlo es acción explícita documentada junto a su alternativa (`db:migrate` en deploy).
- [Renombrar la carpeta regenerada (D1) rompe si algún tooling casa por hash] → verificado que solo `name` decide (`getMigrationsToRun`); el hash es informativo. Riesgo residual: futuras versiones de drizzle podrían endurecerlo — el README de migraciones documentará el procedimiento y su supuesto.

## Migration Plan

1. Worktree `fix/drizzle-migration-workflow` + `bash scripts/worktree-link.sh` (obligatorio antes de cualquier `pnpm`).
2. Fase reparación (D1→D2), commit de migraciones; aplicar a BD dev con `db:migrate`; verificar "no changes" + creación real de tablas + alta de un custom-field-group por API.
3. Scripts (D3), flag con TDD (D4), env (D5), CI (D6), skill (D7), docs (D8).
4. Gates: `/security-review` no aplica (sin superficie de seguridad); revisión `judgment-day` (tier Complex) antes del PR.
5. PR a `main`. Rollback: revertir el PR; los cambios de BD son aditivos (CREATE TABLE), sin down-migrations que ejecutar.

## Open Questions

- Ubicación exacta de la página en `aurora-catalyst-docs` (se resuelve inventariando el repo en apply; no bloquea).
- ¿Existe `.env.example`/plantilla SOPS trackeada con los vars muertos? (inventariar en apply; no bloquea).
