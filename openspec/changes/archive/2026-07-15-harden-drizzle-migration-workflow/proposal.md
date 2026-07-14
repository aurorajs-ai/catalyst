# Proposal: harden-drizzle-migration-workflow

## Why

Un usuario no puede crear grupos de campos personalizados: las 4 tablas `tools_custom_field*` no existen en la BD porque la feature `add-custom-fields` (archivada 2026-07-13) nunca generó su migración drizzle-kit — y nada en el workflow obliga, recuerda ni verifica ese paso. La investigación destapó además que `drizzle-kit generate` está bloqueado para todo el equipo por un snapshot stale (`busy_mystique` con `migration.sql` editado a mano sin regenerar `snapshot.json` → 25 hints fantasma de índices en `production_planning`), y que el `.env` arrastra flags Sequelize muertos (`DATABASE_SYNCHRONIZE`, `_ALTER`) que sugieren un auto-sync de esquema que ya no existe. El paso `generate` es hoy manual, invisible y sin red: este cambio lo repara y lo endurece.

## What Changes

- **Reparación del pipeline (bug original):**
  - Resync del snapshot de `busy_mystique`: regenerar la migración conservando su nombre exacto de carpeta (`migrate()` decide por `name` contra `drizzle.__drizzle_migrations`, verificado en drizzle-orm 1.0.0-rc.4 → la salta; la BD no se toca).
  - Generar la migración de las 4 tablas custom-field (`tools_custom_field_group`, `_definition`, `_option`, `_group_entity`) y aplicarla.
  - Verificación de pipeline sano: `drizzle-kit generate` posterior reporta "no changes".
  - La columna `gap_finder_source_registry.last_latency_ms` y su migración `20260714200000_*` (WIP vivo del worktree `feat/gap-finder-v8-health`, aplicada a la BD dev compartida) se dejan intactas: se reconciliarán al merge de esa rama.
- **Familia de scripts `db:*` en el monorepo:** `db:generate` (genera migración con nombre obligatorio), `db:migrate` (aplica pendientes sin arrancar la app), `db:check` (detecta drift schema↔snapshot sin escribir nada; exit != 0 si hay migración pendiente de generar).
- **Flag `DATABASE_MIGRATE_ON_BOOT`** (default `true`): gatea `DrizzleMigrationsRunner` para poder desactivar la migración en arranque (producción multi-réplica migra como paso de deploy; `migrate()` corre en una transacción pero sin advisory lock — réplicas concurrentes provocan boots fallidos).
- **Limpieza de env vars Sequelize muertos:** eliminar `DATABASE_SYNCHRONIZE`, `DATABASE_SYNCHRONIZE_ALTER`, `DATABASE_DIALECT`, `DATABASE_STORAGE`, `DATABASE_SOCKET` de `.env` y plantillas (cero referencias en core-back, verificado).
- **Ubicación del journal configurable:** pass-through opcional `DATABASE_MIGRATIONS_SCHEMA` / `DATABASE_MIGRATIONS_TABLE` (defaults `drizzle` / `__drizzle_migrations`) leído por el runner de boot Y por `db:migrate` desde un config compartido. Motivado por hostings con usuarios de BD restringidos (estilo Plesk): verificado empíricamente que `migrate()` ejecuta `CREATE SCHEMA IF NOT EXISTS` incondicional y que Postgres deniega esa sentencia a un usuario sin `CREATE` sobre la BD incluso si el schema ya existe — el patrón soportado para ese caso es `DATABASE_MIGRATE_ON_BOOT=false` + `db:migrate` con credenciales privilegiadas, y queda documentado.
- **CI drift-check:** job en `.github/workflows/` que falla el PR si algún `.schema.ts` cambió sin su migración correspondiente (reutiliza `db:check`).
- **Skill para IA** (`.claude/skills/`): el mecanismo en dos tiempos (generate offline vs migrate en boot), los scripts `db:*` y cuándo usar cada uno, `generate` vs `push` (snapshot vs BD viva), y los gotchas verificados (editar `.sql` a mano sin snapshot, worktrees + BD dev compartida + migrate-on-boot, timestamps de carpeta a mano). + regeneración de `REGISTRY.md`.
- **Documentación para desarrolladores** en `aurora-catalyst-docs`: el workflow completo con el paralelo Sequelize→Drizzle (qué reemplaza al `sync`/`alter`) y Laravel (make:migration/migrate).
- **Fuera de alcance (briefing):** que `catalyst` CLI recuerde/ejecute `db:generate` al instalar módulos con `.schema.ts` pertenece a `aurora-catalyst-cli`; se registra como briefing, no se implementa aquí.

## Capabilities

### New Capabilities

- `schema-migration-workflow`: ciclo de vida del esquema de BD con drizzle-kit — generación de migraciones (`db:generate`), aplicación (`db:migrate` y boot gateado por `DATABASE_MIGRATE_ON_BOOT`), detección de drift (`db:check` + job CI) e higiene del `.env` de base de datos.

### Modified Capabilities

<!-- Ninguna: no existe spec previa que cubra el runner de migraciones ni el workflow de esquema (verificado en openspec/specs/). -->

## Business rules affected

- `BR-TOOLS-CUSTOM-FIELD-001` — mantiene (este cambio materializa las tablas que la feature custom-fields necesita; no altera la inmutabilidad del key).
- `BR-TOOLS-CUSTOM-FIELD-002` — mantiene (no toca el routing de valores a columnas tipadas).
- `BR-TOOLS-CUSTOM-FIELD-003` — mantiene (no toca permisos de valores custom-field).

Sin reglas nuevas: el cambio es de harness/workflow, no introduce invariantes de dominio.

## Harness rules applicable

- `HR-CODEGEN-001` (blocking) — COMPLY: los 5 `.schema.ts` tocados (cualificación de nombres de índice en las tablas custom-field) son ediciones legítimas bajo HR-CODEGEN-001 — los ficheros generados SON editables, `.origin` reconcilia en el siguiente `catalyst generate` — no duplicados paralelos; el resync de `busy_mystique` regenera además artefactos drizzle-kit propios (migración+snapshot), no ficheros `@aurora-catalyst-generated`.
- `HR-MODULES-001` (blocking) — COMPLY: el flag se añade al `DrizzleMigrationsRunner` existente en `@config/drizzle/`; no se crea ningún módulo paralelo.
- `HR-PORTS-001` (blocking) — COMPLY: el gating del boot vive en territorio de la app (`@config/`), core-back no aprende rutas de migraciones de la aplicación (mismo criterio que la decisión original de `add-gap-finder-bc` tarea 7.0).
- `HR-BARRELS-001/002`, `HR-FLOWS-001`, `HR-ACL-001`, `HR-MODES-001` — no gobernadas: el cambio no toca application/domain de ningún BC, ni bridges, ni flujos, ni ACLs.

## Impact

- **Backend:** `src/@config/drizzle/drizzle-migrations.module.ts` (flag), `src/database/migrations/drizzle/` (resync `busy_mystique` + nueva migración custom-fields), `backend/.env` (+ plantilla si existe) — limpieza de vars muertos y alta de `DATABASE_MIGRATE_ON_BOOT`.
- **Monorepo raíz:** `package.json` (scripts `db:*`), posible script auxiliar en `scripts/`.
- **CI:** nuevo workflow (o job en workflow existente) en `.github/workflows/`.
- **Skills:** nueva skill en `.claude/skills/` (scope backend o root, a decidir en design) + `REGISTRY.md` regenerado.
- **Docs:** páginas nuevas en `aurora-catalyst-docs` (repo hermano).
- **BD dev:** aplicación de la migración custom-fields (solo CREATE TABLE; sin ALTER destructivo). La rama `feat/gap-finder-v8-health` no se ve afectada (su migración WIP queda intacta en BD y en su worktree).
- **Sin impacto en:** core-back (no se toca), API GraphQL/REST, frontend.
