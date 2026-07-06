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

## Generar una migración nueva

```bash
cd backend
pnpm exec drizzle-kit generate --name <nombre>
```

`generate` es OFFLINE (diffea contra el último snapshot, no contra la BD).
Gotcha conocido: el analizador estático de drizzle-kit v1 no tolera barriles
con `export { X }` ANTES de sus `import` (forma que emite el CLI de Catalyst);
si `generate` falla con `ParseError: Export 'X' is not defined`, reordena ese
barril (imports primero) — briefing abierto para corregir la plantilla del CLI.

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
