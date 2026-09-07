# Migraciones de esquema (drizzle-kit)

Carpeta de salida de `drizzle-kit generate` (config en `backend/drizzle.config.ts`).
Cada subcarpeta `<timestamp>_<nombre>/` contiene `migration.sql` (DDL) y
`snapshot.json` (estado del esquema tras aplicarla; base del siguiente diff).

## Reparto de responsabilidades

| Mecanismo | Responsabilidad |
| --- | --- |
| **drizzle-kit** (esta carpeta) | DDL de esquema completo: CREATE TABLE / índices de cada BC nuevo o cambio de columnas expresado en los `*.schema.ts` generados por Catalyst |
| **tools/migrations** (`../*.sql`, plano) | ALTERs puntuales y migraciones de DATOS operadas desde el panel (API run-scripts) |

El loader de tools recorre `src/database/migrations/` en plano (ignora
subdirectorios), así que esta carpeta es invisible para él — sin doble registro.

## Aplicación en runtime

`DrizzleMigrationsModule` (`src/@config/drizzle/drizzle-migrations.module.ts`)
ejecuta `migrate()` de drizzle-orm en `OnModuleInit` de cada boot — antes de
cualquier seeder (`OnApplicationBootstrap`). Idempotente: el journal
`drizzle.__drizzle_migrations` (hash sha256 + nombre por migración) registra lo
aplicado.

### Desactivar la migración en boot (`DATABASE_MIGRATE_ON_BOOT`)

Por defecto (variable ausente o `true`) el runner migra en cada boot —
comportamiento actual preservado, pensado para dev. En producción
multi-réplica, `migrate()` corre en una única transacción pero SIN advisory
lock: réplicas concurrentes que arrancan a la vez pueden hacer que la
perdedora crashee (sin corromper nada, pero con un boot fallido evitable).
Ajusta `DATABASE_MIGRATE_ON_BOOT=false` en ese entorno y aplica el esquema
como paso de deploy explícito con `pnpm db:migrate` (credenciales
privilegiadas, una sola vez, antes de levantar réplicas).

### Journal en otra ubicación (`DATABASE_MIGRATIONS_SCHEMA` / `_TABLE`)

Ambas son opcionales (defaults `drizzle` / `__drizzle_migrations`, los mismos
de `drizzle-orm`) y se resuelven en un único punto compartido
(`drizzle-migrations-journal.config.ts`) consumido por el runner de boot Y por
`db:migrate` — así ambas vías escriben siempre en el mismo journal.

Gotcha verificado con un rol de Postgres restringido: `migrate()` ejecuta
`CREATE SCHEMA IF NOT EXISTS` de forma INCONDICIONAL, y Postgres comprueba el
privilegio `CREATE` sobre la base de datos ANTES de comprobar si el schema ya
existe — la sentencia falla igual aunque el schema exista y aunque se
configure `public`. Es decir: **configurar estas variables NO basta, por sí
solo, para soportar un usuario de BD sin `CREATE`** (típico en hostings estilo
Plesk). El patrón soportado es `DATABASE_MIGRATE_ON_BOOT=false` +
`pnpm db:migrate` ejecutado con credenciales privilegiadas en el paso de
deploy, dejando el arranque de la app con el usuario restringido.

Otro gotcha: si cambias `DATABASE_MIGRATIONS_SCHEMA`/`_TABLE` sobre una BD que
YA tiene migraciones aplicadas en la ubicación anterior, el journal nuevo
aparece vacío y `migrate()` reaplicaría TODAS las migraciones desde cero. Se
decide una vez por entorno, no se cambia después del primer `migrate()`.

## Scripts `db:*` (invocables desde la raíz o desde `backend/`)

| Script | Qué hace | Cuándo usarlo |
| --- | --- | --- |
| `pnpm db:generate --name <descriptivo>` | Wrapper sobre `drizzle-kit generate` que EXIGE `--name`; sin nombre falla con mensaje claro y no crea carpeta. Sin nombre, `drizzle-kit` inventaría un apodo aleatorio (`busy_mystique`) — el bug que originó este endurecimiento. | Tras editar cualquier `*.schema.ts`. |
| `pnpm db:migrate` | Aplica las migraciones pendientes SIN arrancar la app, reutilizando el mismo `migrate()` de `drizzle-orm/node-postgres` que usa `DrizzleMigrationsRunner` en el boot (misma semántica de journal). Carga `.env` con un parser propio (no hay `dotenv` instalado en `backend/`). | Deploys con `DATABASE_MIGRATE_ON_BOOT=false` (multi-réplica) o para aplicar a mano sin levantar Nest. |
| `pnpm db:check` | Sonda `drizzle-kit generate --name db-check-drift-probe`, detecta si se creó una carpeta nueva (drift) y la borra SIEMPRE (try/finally), sin tocar la BD (offline). Exit 0 = sin drift; exit ≠0 = drift o hints interactivos (exit 2 de drizzle-kit). | En CI (`schema-drift-check.yml`) y localmente antes de un PR. |

Implementación: `backend/scripts/db/{generate,migrate,check}.ts` (ejecutados con
`tsx`); la resolución de `DATABASE_MIGRATIONS_SCHEMA`/`DATABASE_MIGRATIONS_TABLE`
(ver más abajo) vive en `backend/src/@config/drizzle/drizzle-migrations-journal.config.ts`,
**un único punto de verdad** consumido tanto por `db:migrate` como por
`DrizzleMigrationsRunner` — si divergieran, cada vía llevaría su propio
journal y reaplicaría las migraciones de la otra.

## Generar una migración nueva

```bash
pnpm db:generate --name <nombre>
# equivalente, desde backend/:
pnpm exec drizzle-kit generate --name <nombre>
```

`generate` es OFFLINE (diffea contra el último snapshot, no contra la BD).
Gotcha conocido: el analizador estático de drizzle-kit v1 no tolera barriles
con `export { X }` ANTES de sus `import` (forma que emite el CLI de Catalyst);
si `generate` falla con `ParseError: Export 'X' is not defined`, reordena ese
barril (imports primero) — briefing abierto para corregir la plantilla del CLI.

## Resync de una migración corrupta (snapshot desalineado a mano)

Si alguien editó un `migration.sql` a mano sin regenerar el `snapshot.json`
que lo acompaña (el antipatrón que causó el incidente original de este
endurecimiento — 25 hints fantasma bloqueando `generate` para todo el equipo),
el procedimiento seguro es regenerar conservando el NOMBRE EXACTO de la
carpeta:

1. `git status` limpio en `src/@app/**/drizzle/*.schema.ts` (ninguna migración
   pendiente de otra tanda mezclada en el resync).
2. Si hay `.schema.ts` de features en curso que NO deben entrar en este
   snapshot, apártalos temporalmente del glob de `drizzle.config.ts` (o
   muévelos fuera del árbol un momento).
3. Borra la carpeta corrupta completa (`migration.sql` + `snapshot.json`).
4. `pnpm db:generate --name <nombre-temporal>` — debe salir SIN hints
   interactivos (si salen, el árbol de `.schema.ts` no coincide con el
   snapshot previo; revisa el paso 2).
5. Renombra la carpeta resultante al nombre EXACTO original
   (`<mismo-timestamp>_<mismo-nombre>`).
6. Restaura cualquier `.schema.ts` apartado en el paso 2.

Esto es seguro porque `migrate()` decide qué aplicar comparando el **nombre
de carpeta** contra la columna `name` de `drizzle.__drizzle_migrations`
(`getMigrationsToRun`, verificado en drizzle-orm 1.0.0-rc.4) — el hash sha256
solo se registra, no se usa para decidir. Una BD que YA tiene esa fila la
salta igual tras el rename; solo se re-ejecutaría en una BD que nunca la
hubiera aplicado, y el SQL regenerado describe el mismo estado final. Riesgo
residual: versiones futuras de drizzle podrían empezar a casar por hash
también — si `db:check`/`db:migrate` empiezan a comportarse distinto tras un
upgrade de `drizzle-orm`/`drizzle-kit`, revisa el changelog antes de repetir
este procedimiento.

## BDs preexistentes: stamp del baseline (UNA vez por BD)

La migración `20260705093120_baseline` describe las 33 tablas que existían
ANTES de adoptar drizzle-kit (creadas en la era Sequelize). En una BD que ya
las tiene, el baseline NO debe ejecutarse: hay que "stampearlo" (registrarlo
en el journal sin ejecutar su SQL). drizzle-orm rc lo soporta nativamente con
`init: true` — PERO con dos condiciones que NO lanzan error si no se cumplen
(la llamada retorna un exit code y no hace nada):

- journal vacío en la BD → si ya hay filas, retorna `{ exitCode: 'databaseMigrations' }`;
- EXACTAMENTE UNA migración local en la carpeta → si hay más (lo normal una
  vez existen las migraciones de gap-finder), retorna `{ exitCode: 'localMigrations' }`
  y NO stampea nada, silenciosamente.

Por eso el snippet apunta a una carpeta temporal que contiene SOLO el baseline
y hace assert del valor de retorno:

```js
// desde backend/ — node --input-type=module (o un script ad hoc)
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// 1. Carpeta temporal con SOLO el baseline (init exige exactamente 1 migración local)
const stampDir = mkdtempSync(join(tmpdir(), 'drizzle-stamp-'));
cpSync(
  './src/database/migrations/drizzle/20260705093120_baseline',
  join(stampDir, '20260705093120_baseline'),
  { recursive: true },
);

// 2. Stamp con assert del retorno (init NO lanza en sus casos de rechazo)
const pool = new Pool({ host, port, user, password, database }); // DATABASE_* de .env
const db = drizzle({ client: pool });
const result = await migrate(db, { migrationsFolder: stampDir, init: true });
if (result?.exitCode) {
  throw new Error(`Stamp rechazado: ${result.exitCode} (databaseMigrations = el journal no está vacío; localMigrations = hay más de una migración en la carpeta)`);
}
// → undefined = fila del baseline insertada en drizzle.__drizzle_migrations SIN ejecutar SQL

await pool.end();
rmSync(stampDir, { recursive: true, force: true });
```

Ejecutado sobre `aurora-catalyst-dev` el 2026-07-05 (fila 1 del journal; en ese
momento el baseline era la única migración local, por lo que no necesitó la
carpeta temporal). Una BD NUEVA no necesita stamp: el boot aplica baseline +
resto en orden — pero ver la limitación siguiente antes de intentarlo.

## Limitación conocida (baseline en BD nueva)

El baseline NO es ejecutable en una BD virgen, por dos divergencias respecto a
las tablas reales creadas en la era Sequelize:

1. **Nombres de índice sin cualificar por tabla**: los `*.schema.ts` de los 9
   BCs legacy emiten `row_id_key` × 33, `source_idx`, ... — el SQL colisiona al
   ejecutarse (los nombres de índice en Postgres son por esquema). gap-finder ya
   emite nombres únicos (`indexName` explícito en sus YAMLs).
2. **Sin identity ni defaults**: el baseline emite `row_id bigint NOT NULL`
   plano (sin `GENERATED ... AS IDENTITY` — el primer INSERT violaría NOT NULL)
   y sin defaults de timestamps; la BD real de la era Sequelize sí tiene
   secuencias/autoincrement y defaults. gap-finder corrigió su identity en la
   migración `20260705144001_gap-finder-fixes`; el baseline sigue divergente.

Para estrenar una BD desde cero: regenerar el baseline desde la BD real
(`drizzle-kit pull` contra una BD buena) o arreglar los YAMLs legacy
(indexName + autoIncrement efectivos) y el default del CLI (nombre de índice
cualificado por tabla; identity para autoIncrement), y regenerar. Briefing
registrado para framework mode.

## Tipos ENUM nativos heredados de Sequelize

Diez columnas son de tipo ENUM NATIVO de Postgres en toda BD heredada de la era
Sequelize, mientras sus `*.schema.ts` las declaran `varchar`. `db:generate` y
`db:check` no ven esa divergencia: comparan los `*.schema.ts` contra el
snapshot, nunca contra la BD. El síntoma llega en runtime — insertar un valor
que el ENUM nativo no conoce falla con `invalid input value for enum`, aunque el
`enumOptions` del YAML sí lo declare.

| BC | Tabla | Columna |
| --- | --- | --- |
| o-auth | `o_auth_credential` | `grant_type` |
| o-auth | `o_auth_client` | `grant_type` |
| iam | `iam_account` | `type` |
| northwind | `northwind_shipment` | `status` |
| sap-integration | `sap_integration_sap_event_log` | `status` |
| sap-integration | `sap_integration_sap_sync_error` | `source` |
| sap-integration | `sap_integration_sap_sync_error` | `stage` |
| sap-integration | *(cuarto tipo `enum_sap_integration_*`, pendiente de identificar)* | |
| tools | `tools_key_value` | `type` |
| tools | `tools_procedure` | `type` |

**Cómo se reconcilia.** El change `normalize-legacy-native-enums` define una
migración por bounded context que convierte esas columnas a `varchar` y elimina
el tipo ENUM huérfano. Cada migración lleva una guarda `DO $$` que pregunta al
catálogo si la columna es de ALGÚN tipo ENUM (`pg_type.typtype = 'e'`), no si el
tipo se llama de una forma concreta: así es un no-op limpio sobre una BD ya
convertida y sobre una BD construida solo desde el historial de migraciones. Las
cinco migraciones van encadenadas — cada `snapshot.json` apunta al `id` del
anterior — y una persona las aplica sobre la BD compartida al mergear.

**Cómo saber si una BD está convertida.** Consultar el catálogo:

```sql
SELECT c.relname AS tabla, a.attname AS columna, t.typname AS tipo
FROM pg_type t
JOIN pg_namespace n ON n.oid = t.typnamespace
LEFT JOIN pg_attribute a ON a.atttypid = t.oid AND a.attnum > 0 AND NOT a.attisdropped
LEFT JOIN pg_class c ON c.oid = a.attrelid
WHERE t.typtype = 'e' AND n.nspname = 'public'
ORDER BY t.typname;
```

Cero filas = BD reconciliada. Esta sección se retira cuando las diez columnas
estén convertidas (tarea 7.1 del change).

**Regla para migraciones nuevas.** Ninguna `migration.sql` nueva debe contener
`CREATE TYPE ... AS ENUM` ni `ALTER TYPE ... ADD VALUE`. El conjunto de valores
admitidos de un campo vive en el `enumOptions` de su `*.aurora.yaml` y en el
`*.field-schema.ts` que de él se genera. El `ALTER TYPE ... ADD VALUE` de
`20260830220002_add-impersonation-credential` es el último caso admitido: se
escribió antes de esta regla y ya está aplicado.
