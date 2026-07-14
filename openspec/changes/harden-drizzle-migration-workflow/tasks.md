# Tasks: harden-drizzle-migration-workflow

## 1. Preparación del workspace

- [x] 1.1 Crear worktree `fix/drizzle-migration-workflow` y ejecutar `bash scripts/worktree-link.sh` desde su raíz (obligatorio antes de cualquier `pnpm`)
- [x] 1.2 Verificar precondiciones: `git status` limpio en `backend/src/database/migrations/` y `backend/src/@app/**/drizzle/*.schema.ts`; BD dev accesible

## 2. Reparación del pipeline (D1 + D2)

- [x] 2.1 Apartar temporalmente los `.schema.ts` de custom-field (los 4 de `tools/` + cualquier `*-custom-field-value.schema.ts` de entidades, p. ej. `iam/tag`) fuera del glob de `drizzle.config.ts`
- [x] 2.2 Borrar `20260712072603_busy_mystique/`, regenerar con `drizzle-kit generate` (debe salir SIN hints) y renombrar la carpeta resultante a `20260712072603_busy_mystique` exacto
- [x] 2.3 Restaurar los `.schema.ts` apartados y verificar `git diff` de esos ficheros vacío (contenido intacto)
- [x] 2.4 Generar la migración custom-fields (`drizzle-kit generate --name custom-fields`); revisar el `migration.sql`: solo CREATEs y el inventario esperado de tablas (`tools_custom_field_group`, `_definition`, `_option`, `_group_entity`, + tablas de valores por entidad si el CLI las generó)
- [x] 2.5 Aplicar a BD dev y verificar: tablas existentes (`to_regclass`), re-ejecución no-op, y un `generate` sonda posterior reporta "no changes"
- [x] 2.6 Verificar el bug original end-to-end: mutación `toolsCreateCustomFieldGroup` persiste y devuelve el grupo sin `DrizzleQueryError`

## 3. Scripts `db:*` (D3)

- [x] 3.1 `db:generate` en `backend/package.json` exigiendo `--name` + proxy en el `package.json` raíz; smoke: sin nombre falla con mensaje claro, con nombre genera carpeta (y se limpia la sonda)
- [x] 3.2 `db:migrate` como script `tsx` que reutiliza `migrate()` de `drizzle-orm/node-postgres` con carga explícita de `.env` + proxy raíz; smoke: ejecución sobre BD al día = no-op idempotente
- [x] 3.3 `db:check` con sonda autolimpiada (trap): exit 0 sin drift, exit ≠ 0 con drift o hints + proxy raíz; smoke de ambos caminos (introducir y revertir un cambio de esquema temporal)
- [x] 3.4 Actualizar el README de `src/database/migrations/drizzle/` con los scripts y el procedimiento de resync por nombre conservado (supuesto: matching por `name`, D1)

## 4. Flag de boot y limpieza de env (D4 + D5)

- [x] 4.1 TEST (rojo): spec unitario de `DrizzleMigrationsRunner` — default migra, `'false'` no llama a `migrate()` y loguea, `'true'` migra; runner `pnpm --filter aurora-back test -- --testPathPattern drizzle-migrations`
- [x] 4.2 Implementar el gating por `DATABASE_MIGRATE_ON_BOOT` en el runner (verde) y refactor si procede
- [x] 4.3 TEST (rojo): casos D9 en el spec del runner — defaults `drizzle`/`__drizzle_migrations` sin vars; pass-through de `DATABASE_MIGRATIONS_SCHEMA`/`DATABASE_MIGRATIONS_TABLE` al config de `migrate()`
- [x] 4.4 Implementar D9 (verde): resolución de schema/tabla del journal en un punto compartido consumido por el runner y por `db:migrate`
- [x] 4.5 Sanear `backend/.env`: eliminar `DATABASE_SYNCHRONIZE`, `DATABASE_SYNCHRONIZE_ALTER`, `DATABASE_DIALECT`, `DATABASE_STORAGE`, `DATABASE_SOCKET`; añadir `DATABASE_MIGRATE_ON_BOOT=true` comentado y `DATABASE_MIGRATIONS_SCHEMA`/`_TABLE` documentadas comentadas (D9). Inventariar y sanear plantillas trackeadas (`.env.example`/SOPS) si existen
- [x] 4.6 Arrancar la app (`pnpm dev:wt`) y verificar boot limpio con el flag ausente y con `false`

## 5. CI drift-check (D6)

- [x] 5.1 Crear `.github/workflows/schema-drift-check.yml` (trigger por paths de esquema/migraciones, corre `db:check`, sin servicio Postgres)
- [x] 5.2 Validar el workflow: sintaxis (actionlint o push a la rama del PR) y simulacro local del job (`db:check` en checkout limpio)

## 6. Skill y documentación (D7 + D8)

- [x] 6.1 Crear `backend/.claude/skills/catalyst-schema-migrations/SKILL.md`: mecanismo dos tiempos, tabla generate/migrate/push, scripts `db:*`, gotchas verificados (snapshot-no-BD, editar `.sql` a mano, worktrees + BD compartida + boot-migrate, `--name` obligatorio, CLI reparte definiciones no migraciones, journal configurable D9: no cambiar schema/tabla tras el primer migrate + patrón hosting restringido `MIGRATE_ON_BOOT=false`+`db:migrate` privilegiado)
- [x] 6.2 Invocar `catalyst-update-skill-registry` para regenerar `REGISTRY.md` (regla de sync obligatoria)
- [x] 6.3 Escribir la guía de desarrollador en `aurora-catalyst-docs` (inventariar estructura del repo docs y ubicarla; paralelos Sequelize y Laravel; ciclo completo editar→generate→commit→aplicar)
- [x] 6.4 Registrar en engram el briefing para `aurora-catalyst-cli` (recordar/ofrecer `db:generate` al instalar módulos con `.schema.ts`) — fuera de alcance de este cambio

## 7. Gates de verificación (contexto fresco, no el implementador)

- [ ] 7.1 `/security-review` sobre el diff del cambio (toca configuración de entorno: eliminación de vars y flag nuevo de boot) — corregir hallazgos confirmados
- [ ] 7.2 `judgment-day` (dual review ciego → fix → re-judge) sobre el cambio completo; juzgar también calidad de tests (¿fallaría el spec del runner si se rompe el gating?)
- [ ] 7.3 Verificación final: `db:check` exit 0 en la rama, suite backend afectada verde, boot limpio, mutación custom-field-group OK

## 8. Cierre

- [ ] 8.1 PR a `main` (`superpowers:finishing-a-development-branch`); tras merge, monitorizar que el primer boot en `main` no re-aplica nada (no-op)
