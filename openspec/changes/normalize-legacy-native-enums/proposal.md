## Why

La base de datos de desarrollo (y toda base de datos heredada de la era Sequelize) conserva **diez
tipos ENUM nativos de Postgres** que ninguna `migration.sql` referencia. Drizzle modela esas mismas
columnas como `varchar` desde la baseline `20260705093120_baseline`, así que `pnpm db:generate` y
`pnpm db:check` quedan en verde mientras la base de datos rechaza cualquier valor que el ENUM nativo
no conozca.

El fallo es **solo de runtime** y llega tarde: durante `add-account-impersonation`, insertar una
credencial con `grantType='IMPERSONATION'` falló con `invalid input value for enum
enum_o_auth_credential_grant_type`, y hubo que parchear a mano un `ALTER TYPE ... ADD VALUE` dentro
de la migración de aquel change. Ese parche cerró un caso; la clase entera sigue abierta. Cualquier
change que amplíe un `enumOptions` de un YAML cuya columna sea ENUM nativo repetirá el mismo fallo,
y ninguna puerta automática lo detecta antes de producción.

## What Changes

- Se convierten a `varchar` las nueve columnas que hoy son ENUM nativo en la base de datos, para que
  el tipo real coincida con el que Drizzle ya declara. Se eliminan los diez tipos ENUM nativos: nueve
  quedan huérfanos tras convertir su columna, y el décimo
  (`enum_sap_integration_sap_connection_type`) ya es huérfano hoy — ninguna columna lo usa — y solo
  se elimina.
- Se elimina cada tipo ENUM huérfano con `DROP TYPE`, sin `CASCADE`: si alguna dependencia
  sobrevive, la sentencia falla y el problema se ve, en vez de arrastrar una dependencia oculta.
- Se añade **una migración drizzle por bounded context** (`o-auth`, `iam`, `northwind`,
  `sap-integration`, `tools`), escrita a mano y guardada por un `DO $$` idempotente que consulta el
  catálogo de Postgres.
- Se descompone la ejecución en **cinco subtareas encadenadas**, una por bounded context.
- **NO** se tocan los `*.aurora.yaml`, ni los `*.schema.ts`, ni ningún fichero generado: el modelo
  de Drizzle ya es correcto; lo que diverge es la base de datos.
- La aplicación de las migraciones sobre la base de datos compartida la hace una persona al
  mergear; ninguna subtarea ejecuta DDL contra una base de datos compartida.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `schema-migration-workflow`: se añade el requisito de que el tipo real de una columna en la base
  de datos coincida con el que declara su `*.schema.ts`, y de que ninguna migración nueva dependa de
  un tipo ENUM nativo. Hoy la capability describe el pipeline `generate` / `migrate` / `check` pero
  no exige esa coincidencia, y por eso `db:check` puede estar en verde sobre una base de datos que
  rechaza valores válidos del modelo.

## Business rules affected

- `BR-SAP-EVENT-LOG-001` — **mantiene**. La regla declara que `status` es el único discriminador del
  resultado del evento. El cambio altera el TIPO de la columna, nunca su semántica ni su conjunto de
  valores; el discriminador sigue siendo el mismo campo con los mismos valores.
- `BR-OAUTH-CREDENTIAL-003` — **mantiene**. La regla exige una fila de auditoría con
  `grantType = IMPERSONATION`. Tras la conversión ese valor deja de depender de que alguien haya
  ejecutado el `ALTER TYPE ... ADD VALUE` del change anterior, así que la regla queda mejor
  soportada, no modificada.

Nuevas: ninguna.

## Harness rules applicable

- `HR-CODEGEN-001` — **COMPLY**. El cambio no toca ningún fichero generado ni ningún `.origin`: las
  migraciones son ficheros nuevos escritos a mano en una carpeta que el generador nunca escribe.
- `HR-MODES-001` — **COMPLY**. Solution mode: se convierte exactamente el conjunto de columnas
  afectadas, sin generalizar el mecanismo ni tocar `packages/cli/`.
- `HR-BARRELS-001` / `HR-BARRELS-002` / `HR-BARRELS-003` — **COMPLY**. El cambio no añade ni mueve
  ningún import de TypeScript.
- `HR-PERSISTENCE-001`, `HR-FLOWS-001`, `HR-ACL-001` — **COMPLY** por vacuidad: el cambio no escribe
  handlers, ni flujos, ni casts.

## Impact

- `backend/src/database/migrations/drizzle/` — cinco carpetas de migración nuevas, cada una con su
  `migration.sql` escrito a mano y su `snapshot.json` encadenado.
- `backend/src/database/migrations/drizzle/README.md` — documenta la divergencia de ENUM nativos y
  el procedimiento que la reconcilia.
- Base de datos: cada `ALTER TABLE ... ALTER COLUMN ... TYPE` toma un lock `ACCESS EXCLUSIVE` y
  reescribe la tabla. `o_auth_credential` es una tabla de auditoría que crece sin límite; su
  migración es la que más tiempo puede bloquear.
- Sin impacto en el código de aplicación, en la API, ni en el frontend: para el ORM la columna ya
  era `varchar`.
