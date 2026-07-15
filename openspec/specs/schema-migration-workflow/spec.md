# schema-migration-workflow Specification

## Purpose
TBD - created by archiving change harden-drizzle-migration-workflow. Update Purpose after archive.
## Requirements

### Requirement: Generación de migraciones con nombre explícito
El monorepo SHALL exponer un script `db:generate` (invocable desde la raíz y desde `backend/`) que genere la migración drizzle-kit diffeando los `*.schema.ts` contra el último snapshot, y MUST exigir un nombre descriptivo explícito para la migración.

#### Scenario: Generación con nombre
- **WHEN** un desarrollador ejecuta `pnpm db:generate --name add-invoice-tables` tras cambiar un `.schema.ts`
- **THEN** se crea `backend/src/database/migrations/drizzle/<timestamp>_add-invoice-tables/` con `migration.sql` y `snapshot.json`, sin tocar la base de datos

#### Scenario: Nombre ausente
- **WHEN** se ejecuta `pnpm db:generate` sin nombre
- **THEN** el script falla con un mensaje que explica que el nombre es obligatorio, sin generar carpeta alguna

### Requirement: Aplicación de migraciones en el arranque gateada por flag
`DrizzleMigrationsRunner` SHALL aplicar las migraciones pendientes en `onModuleInit` únicamente cuando `DATABASE_MIGRATE_ON_BOOT` esté ausente o valga `true`; con valor `false` MUST omitir la migración dejando constancia en el log.

#### Scenario: Default migra (dev)
- **WHEN** la app arranca sin `DATABASE_MIGRATE_ON_BOOT` definido
- **THEN** el runner aplica las migraciones pendientes antes de que corra ningún seeder (comportamiento actual preservado)

#### Scenario: Desactivado (producción multi-réplica)
- **WHEN** la app arranca con `DATABASE_MIGRATE_ON_BOOT=false`
- **THEN** el runner no ejecuta `migrate()` y registra en el log que la migración en boot está desactivada

### Requirement: Aplicación manual de migraciones sin arrancar la app
El monorepo SHALL exponer un script `db:migrate` que aplique las migraciones pendientes usando la misma semántica de journal (`drizzle.__drizzle_migrations`, matching por nombre de carpeta) que el runner de arranque.

#### Scenario: Deploy sin boot-migrate
- **WHEN** un pipeline de deploy ejecuta `pnpm db:migrate` contra una BD con migraciones pendientes
- **THEN** se aplican exactamente las pendientes y quedan registradas en `drizzle.__drizzle_migrations`; una segunda ejecución es un no-op

### Requirement: Detección de drift schema↔snapshot sin base de datos
El monorepo SHALL exponer un script `db:check` que detecte si algún `*.schema.ts` cambió sin migración generada, MUST terminar con exit 0 cuando no hay drift y exit distinto de 0 cuando lo hay, y MUST funcionar sin conexión a base de datos.

#### Scenario: Sin drift
- **WHEN** se ejecuta `pnpm db:check` con todos los cambios de esquema ya migrados
- **THEN** termina con exit 0 y no deja ningún artefacto generado

#### Scenario: Drift presente
- **WHEN** se ejecuta `pnpm db:check` habiendo un `.schema.ts` modificado sin migración
- **THEN** termina con exit distinto de 0 indicando qué falta, y limpia cualquier artefacto sonda que haya creado

### Requirement: Gate de CI contra cambios de esquema sin migración
El repositorio SHALL ejecutar el chequeo de drift en CI para todo pull request que toque `*.schema.ts` o el directorio de migraciones, y el PR MUST fallar si existe drift.

#### Scenario: PR con esquema cambiado sin migración
- **WHEN** un PR modifica un `.schema.ts` sin incluir la migración correspondiente
- **THEN** el workflow de CI falla señalando el drift

#### Scenario: PR con esquema y migración coherentes
- **WHEN** un PR incluye el cambio de `.schema.ts` junto a su migración generada
- **THEN** el workflow de CI pasa

### Requirement: Ubicación configurable del journal de migraciones
El sistema SHALL permitir configurar el schema y el nombre de la tabla-journal de migraciones vía `DATABASE_MIGRATIONS_SCHEMA` y `DATABASE_MIGRATIONS_TABLE` (defaults `drizzle` y `__drizzle_migrations`), y el runner de boot y `db:migrate` MUST resolver ambos valores desde el mismo punto de configuración.

#### Scenario: Defaults sin configuración
- **WHEN** la app arranca sin `DATABASE_MIGRATIONS_SCHEMA` ni `DATABASE_MIGRATIONS_TABLE` definidos
- **THEN** el journal vive en `drizzle.__drizzle_migrations` (comportamiento actual preservado)

#### Scenario: Ubicación personalizada consistente
- **WHEN** se define `DATABASE_MIGRATIONS_SCHEMA=public` y se aplica una migración vía boot y otra vía `db:migrate`
- **THEN** ambas vías registran en `public.__drizzle_migrations` (un único journal, sin re-aplicaciones cruzadas)

### Requirement: Higiene del entorno de base de datos
La configuración de entorno del backend MUST NOT contener las variables Sequelize sin uso (`DATABASE_SYNCHRONIZE`, `DATABASE_SYNCHRONIZE_ALTER`, `DATABASE_DIALECT`, `DATABASE_STORAGE`, `DATABASE_SOCKET`) y SHALL documentar `DATABASE_MIGRATE_ON_BOOT` junto al resto de variables `DATABASE_*` vivas.

#### Scenario: Env saneado
- **WHEN** se inspecciona `backend/.env` (y plantillas trackeadas) tras el cambio
- **THEN** no aparece ninguna variable Sequelize muerta y `DATABASE_MIGRATE_ON_BOOT` está presente con su propósito comentado

### Requirement: Integridad del pipeline de migraciones restaurada
El pipeline SHALL quedar en estado sano: `db:generate` sobre el árbol limpio MUST reportar "no changes" (snapshot alineado con los `*.schema.ts`), y las tablas de custom-fields MUST existir en la base de datos tras aplicar las migraciones.

#### Scenario: Snapshot alineado
- **WHEN** se ejecuta `db:check` sobre `main` tras el cambio, sin modificaciones locales
- **THEN** termina con exit 0 (sin hints interactivos ni migración pendiente)

#### Scenario: Bug original resuelto
- **WHEN** un usuario autenticado crea un grupo de campos personalizados vía GraphQL (`toolsCreateCustomFieldGroup`)
- **THEN** la mutación persiste el grupo y lo devuelve, sin `DrizzleQueryError`

### Requirement: Documentación del mecanismo para IA y desarrolladores
El proyecto SHALL documentar el workflow de migraciones en una skill de backend (mecanismo generate/migrate/push, scripts `db:*`, gotchas verificados) y en `aurora-catalyst-docs` (guía para desarrolladores con los paralelos Sequelize y Laravel), y el registro de skills MUST regenerarse tras crear la skill.

#### Scenario: Skill descubrible
- **WHEN** un agente IA consulta `.claude/skills/REGISTRY.md` tras el cambio
- **THEN** encuentra la skill de migraciones con sus triggers (editar `.schema.ts`, ejecutar `db:*`, razonar sobre migraciones drizzle)

#### Scenario: Guía de desarrollador publicada
- **WHEN** un desarrollador consulta `aurora-catalyst-docs` buscando cómo cambiar el esquema de BD
- **THEN** encuentra la guía del workflow con el ciclo completo (editar schema → `db:generate` → commit → aplicación en boot/deploy)
