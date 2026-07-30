---
paths:
  - "backend/**/*.schema.ts"
  - "backend/src/database/migrations/drizzle/**"
  - "backend/src/@config/drizzle/**"
  - "backend/drizzle.config.ts"
  - ".github/workflows/schema-drift-check.yml"
---

# Estás en territorio de migraciones de schema

Lee **`backend/.claude/skills/catalyst-schema-migrations/SKILL.md`**.

Lo que hay que saber antes de tocar nada:

- **Cambiar un `*.schema.ts` no cambia la base de datos.** Debes `pnpm db:generate --name <x>`.
  `catalyst generate` distribuye definiciones de schema, **nunca** migraciones.
- `drizzle-kit generate` diffea contra el **último `snapshot.json`**, jamás contra la base de
  datos. Editar un `migration.sql` a mano sin regenerar su `snapshot.json` deja el snapshot
  obsoleto y llena de hints interactivos el `generate` de **todo el equipo** — ese incidente es el
  motivo de que este workflow exista.
- `migrate()` decide qué está pendiente por **nombre de carpeta** contra
  `drizzle.__drizzle_migrations.name`, todo en una transacción y **sin advisory lock**: dos
  réplicas arrancando a la vez se pisan y una revienta el boot.
- **Nunca apuntes `push` a una base compartida.** Es solo para prototipado local desechable, y no
  produce ningún artefacto revisable.
- Los nombres de índice comparten namespace por schema en PostgreSQL: cualifícalos
  (`<tabla>_<columnas>_idx`) y por debajo de 63 caracteres.

Si lo que necesitas es un backfill puntual o un `ALTER` activable/reversible al margen del deploy,
eso **no** es esto: es la tabla de migraciones del BC `tools`
(`backend/.claude/skills/catalyst-tools/SKILL.md`).

Si vas a editar el YAML que **genera** el `.schema.ts`, empieza por
`.claude/skills/catalyst-schema/SKILL.md`.
