#!/usr/bin/env node
/**
 * One-shot data migration: PascalCase/camelCase DB → snake_case DB.
 *
 * Reads the source DB schema via `psql` + `information_schema`, generates a
 * transactional SQL script that wires `postgres_fdw` to the source and
 * `INSERT INTO ... SELECT ...` rows into the target with column names mapped
 * via lodash snakeCase. Respects FK dependency order (topological sort).
 *
 * Usage:
 *   node scripts/migrate-snake-case-data.mjs \
 *     --source-db aurora-catalyst-dev2 \
 *     --target-db aurora-catalyst-dev \
 *     --host localhost --port 5432 \
 *     --user aurora-user --password 132456 \
 *     > migration.sql
 *
 *   PGPASSWORD=132456 psql -h localhost -U aurora-user \
 *     -d aurora-catalyst-dev -v ON_ERROR_STOP=1 -f migration.sql
 *
 * Pre-conditions for execution:
 *   - Target DB has the new snake_case schema already in place (Sequelize sync).
 *   - Target tables are EMPTY (script does not TRUNCATE — fails on PK conflict).
 *   - Consumer app is stopped (no concurrent writes during migration).
 *   - postgres_fdw extension installable on the target DB.
 *
 * What the script handles:
 *   - Per-column camelCase → snake_case mapping (`rowId` → `row_id`).
 *   - PascalCase table name → snake_case (`IamAccount` → `iam_account`).
 *   - Enum (USER-DEFINED) columns: cast via `::text::new_enum_type`.
 *   - Topological order respecting `information_schema.referential_constraints`.
 *   - Sequence alignment after insert (`setval` on every serial column).
 *
 * What is OUT of scope:
 *   - Schema migration (DDL). The new DB must already have snake_case tables.
 *   - Custom data transforms beyond name mapping.
 *   - Conflict resolution. INSERT fails on duplicate PK.
 */

import { snakeCase } from 'lodash-es';
import { execFileSync } from 'node:child_process';

const args = parseArgs(process.argv.slice(2));

const PSQL = '/opt/homebrew/opt/libpq/bin/psql';
const env = { ...process.env, PGPASSWORD: args.password };

function parseArgs(argv) {
  const out = {
    host: 'localhost',
    password: '',
    port: '5432',
    sourceDb: '',
    targetDb: '',
    user: 'aurora-user',
  };
  for (let i = 0; i < argv.length; i += 2) {
    const k = argv[i];
    const v = argv[i + 1];
    switch (k) {
    case '--host': {
    out.host = v;
    break;
    }

    case '--password': {
    out.password = v;
    break;
    }

    case '--port': {
    out.port = v;
    break;
    }

    case '--source-db': {
    out.sourceDb = v;
    break;
    }

    case '--target-db': {
    out.targetDb = v;
    break;
    }

    case '--user': {
    out.user = v;
    break;
    }

    default: { throw new Error(`Unknown flag: ${k}`);
    }
    }
  }

  if (!out.sourceDb || !out.targetDb) {
    throw new Error('--source-db and --target-db are required');
  }

  return out;
}

function query(db, sql) {
  const stdout = execFileSync(
    PSQL,
    [
      '-h', args.host,
      '-p', args.port,
      '-U', args.user,
      '-d', db,
      '-A', '-t', '-F', '\t',
      '-c', sql,
    ],
    { encoding: 'utf8', env },
  );
  return stdout
    .split('\n')
    .filter((line) => line.length > 0)
    .map((line) => line.split('\t'));
}

const querySource = (sql) => query(args.sourceDb, sql);
const queryTarget = (sql) => query(args.targetDb, sql);

// 1. List BASE TABLEs in public schema.
const tables = querySource(`
  SELECT table_name
  FROM information_schema.tables
  WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
  ORDER BY table_name
`).map(([t]) => t);

// 2a. Index target schema by (snake_table, snake_column) for drift detection.
const targetIndex = new Map(
  queryTarget(`
    SELECT table_name, column_name, data_type, udt_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
  `).map(([tbl, col, dt, udt]) => [`${tbl}.${col}`, { dt, udt }]),
);

// 2b. For each table, list its columns + udt_name + drift status vs target.
const columnsByTable = new Map();
const driftWarnings = [];
for (const table of tables) {
  const rows = querySource(`
    SELECT column_name, data_type, udt_name
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = '${table}'
    ORDER BY ordinal_position
  `);
  const newTable = snakeCase(table);
  columnsByTable.set(
    table,
    rows.map(([col, dataType, udtName]) => {
      const newCol = snakeCase(col);
      const tgt = targetIndex.get(`${newTable}.${newCol}`);
      const isEnum = dataType === 'USER-DEFINED';
      let drift = null;
      if (!tgt) {
        drift = 'missing_in_target';
        driftWarnings.push(
          `${table}.${col} → ${newTable}.${newCol}: column does not exist in target`,
        );
      } else if (
        !isEnum && // enum is handled by the cast; source and target enum udt_names always differ
        (dataType !== tgt.dt || udtName !== tgt.udt)
      ) {
        drift = 'type_mismatch';
        driftWarnings.push(
          `${table}.${col} → ${newTable}.${newCol}: ` +
          `source=${dataType}/${udtName}  target=${tgt.dt}/${tgt.udt}  ` +
          `(emitting NULL — review manually)`,
        );
      }

      return {
        drift,
        foreignType: foreignTypeFor(dataType, udtName),
        isEnum,
        new: newCol,
        old: col,
        targetUdt: tgt?.udt ?? null,
        udtName,
      };
    }),
  );
}

if (driftWarnings.length > 0) {
  process.stderr.write(
    `\nSchema drift detected (${driftWarnings.length} cases):\n` +
    driftWarnings.map((w) => `  - ${w}`).join('\n') +
    `\n\nReview the generated SQL — columns with drift are emitted as NULL.\n\n`,
  );
}

/**
 * Map a source column's pg type → a generic-but-compatible type for the
 * foreign table declaration. Enums and varchars collapse to `text` so we
 * don't need to recreate enum types in the target DB. Arrays use the
 * element's snake_cased equivalent.
 */
function foreignTypeFor(dataType, udtName) {
  if (dataType === 'USER-DEFINED') return 'text';
  if (dataType === 'character varying') return 'text';
  if (dataType === 'text') return 'text';
  if (dataType === 'uuid') return 'uuid';
  if (dataType === 'bigint') return 'bigint';
  if (dataType === 'integer') return 'integer';
  if (dataType === 'smallint') return 'smallint';
  if (dataType === 'boolean') return 'boolean';
  if (dataType === 'json') return 'json';
  if (dataType === 'jsonb') return 'jsonb';
  if (dataType === 'timestamp with time zone') return 'timestamptz';
  if (dataType === 'timestamp without time zone') return 'timestamp';
  if (dataType === 'date') return 'date';
  if (dataType === 'numeric') return 'numeric';
  if (dataType === 'real') return 'real';
  if (dataType === 'double precision') return 'double precision';
  if (dataType === 'bytea') return 'bytea';
  if (dataType === 'ARRAY') {
    // udt_name is `_<element>` (e.g. `_uuid`, `_varchar`).
    const elem = udtName.replace(/^_/, '');
    if (elem === 'uuid') return 'uuid[]';
    if (elem === 'varchar' || elem === 'text') return 'text[]';
    if (elem === 'int8') return 'bigint[]';
    if (elem === 'int4') return 'integer[]';
    return `${elem}[]`;
  }

  throw new Error(`Unmapped data type: ${dataType} (udt=${udtName})`);
}

// 3. FK dependency graph: child table → parent tables.
const fkRows = querySource(`
  SELECT
    tc.table_name AS child,
    ccu.table_name AS parent
  FROM information_schema.table_constraints tc
  JOIN information_schema.constraint_column_usage ccu
    ON tc.constraint_name = ccu.constraint_name
   AND tc.table_schema = ccu.table_schema
  WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_schema = 'public'
`);

const deps = new Map(tables.map((t) => [t, new Set()]));
for (const [child, parent] of fkRows) {
  if (child === parent) continue; // ignore self-FK
  if (deps.has(child) && tables.includes(parent)) {
    deps.get(child).add(parent);
  }
}

// 4. Topological sort (Kahn): tables with no remaining parents first.
const sorted = [];
const remaining = new Map(
  [...deps.entries()].map(([t, s]) => [t, new Set(s)]),
);
while (remaining.size > 0) {
  const ready = [...remaining.entries()]
    .filter(([, parents]) => parents.size === 0)
    .map(([t]) => t)
    .sort();
  if (ready.length === 0) {
    // Cycle detected. Emit remaining in arbitrary order and warn.
    process.stderr.write(
      `WARN: FK cycle detected among ${[...remaining.keys()].join(', ')}. ` +
      'Emitting in alphabetical order — manual review required.\n',
    );
    sorted.push(...[...remaining.keys()].sort());
    break;
  }

  for (const t of ready) {
    sorted.push(t);
    remaining.delete(t);
    for (const [, parents] of remaining) parents.delete(t);
  }
}

// 5. Find new enum type names per old enum column.
// New enum udt = snake_case of old enum udt (e.g. `enum_IamAccount_type` → `enum_iam_account_type`).
function newEnumUdt(oldUdt) {
  // Old shape: `enum_<PascalTable>_<camelColumn>`.
  // Snake-case the WHOLE string except keep the literal `enum_` prefix.
  // lodash snakeCase('enum_IamAccount_type') → 'enum_iam_account_type'. Works directly.
  return snakeCase(oldUdt);
}

// 6. Emit SQL.
const out = [];
const o = (s) => out.push(s);

o(`-- Auto-generated by scripts/migrate-snake-case-data.mjs`);
o(`-- Source: ${args.sourceDb} → Target: ${args.targetDb}`);
o(`-- Tables: ${sorted.length}  |  Topological order respected`);
o(`-- Execute with: psql -h ${args.host} -U ${args.user} -d ${args.targetDb} -v ON_ERROR_STOP=1 -f <this-file>`);
o(``);
o(`BEGIN;`);
o(``);
o(`-- 1. Wire postgres_fdw to the source DB.`);
o(`CREATE EXTENSION IF NOT EXISTS postgres_fdw;`);
o(``);
o(`DROP SERVER IF EXISTS migration_source CASCADE;`);
o(`CREATE SERVER migration_source FOREIGN DATA WRAPPER postgres_fdw`);
o(`  OPTIONS (host '${args.host}', port '${args.port}', dbname '${args.sourceDb}');`);
o(``);
o(`CREATE USER MAPPING FOR "${args.user}" SERVER migration_source`);
o(`  OPTIONS (user '${args.user}', password '${args.password}');`);
o(``);
o(`DROP SCHEMA IF EXISTS migration_source CASCADE;`);
o(`CREATE SCHEMA migration_source;`);
o(``);
o(`-- Declare each foreign table explicitly. Enums and varchars collapse to text`);
o(`-- so we don't have to recreate source enum types locally.`);
for (const table of tables) {
  const cols = columnsByTable.get(table);
  const decls = cols.map((c) => `  "${c.old}" ${c.foreignType}`).join(',\n');
  o(`CREATE FOREIGN TABLE migration_source."${table}" (`);
  o(decls);
  o(`) SERVER migration_source OPTIONS (schema_name 'public', table_name '${table}');`);
  o(``);
}

// 7. Disable triggers on target tables for the duration (avoids FK ordering surprises
// if topo sort missed a cycle, and skips audit triggers).
o(`-- 2. Defer FK checks for the duration of the migration.`);
o(`SET session_replication_role = replica;`);
o(``);

// 8. Per-table INSERT.
o(`-- 3. Copy data table-by-table in FK-dependency order.`);
for (const table of sorted) {
  const newTable = snakeCase(table);
  // Filter out columns missing in target (we can't insert into them).
  const insertable = columnsByTable.get(table).filter(
    (c) => c.drift !== 'missing_in_target',
  );

  const newCols = insertable.map((c) => `"${c.new}"`).join(', ');
  const selectCols = insertable
    .map((c) => {
      if (c.drift === 'type_mismatch') {
        return `NULL /* drift: source ${c.old} type incompatible — review manually */`;
      }

      const ref = `"${c.old}"`;
      // Foreign column is already text for enum sources — single cast to new enum.
      if (c.isEnum) {
        return `${ref}::"${newEnumUdt(c.udtName)}"`;
      }

      return ref;
    })
    .join(', ');

  o(`-- ${table} → ${newTable}`);
  o(`INSERT INTO "${newTable}" (${newCols})`);
  o(`SELECT ${selectCols}`);
  o(`FROM migration_source."${table}";`);
  o(``);
}

// 9. Re-enable triggers.
o(`-- 4. Re-enable FK checks.`);
o(`SET session_replication_role = DEFAULT;`);
o(``);

// 10. Align sequences for serial columns.
// information_schema.columns.column_default contains `nextval('<seq>'::regclass)`.
o(`-- 5. Align sequences for autoIncrement columns.`);
o(`DO $$`);
o(`DECLARE`);
o(`  r record;`);
o(`  seq text;`);
o(`  mx bigint;`);
o(`BEGIN`);
o(`  FOR r IN`);
o(`    SELECT table_name, column_name`);
o(`    FROM information_schema.columns`);
o(`    WHERE table_schema = 'public'`);
o(`      AND column_default LIKE 'nextval(%'`);
o(`  LOOP`);
o(`    seq := pg_get_serial_sequence(quote_ident(r.table_name), r.column_name);`);
o(`    IF seq IS NOT NULL THEN`);
o(`      EXECUTE format('SELECT COALESCE(MAX(%I), 0) FROM %I', r.column_name, r.table_name) INTO mx;`);
o(`      IF mx > 0 THEN`);
o(`        PERFORM setval(seq, mx);`);
o(`      END IF;`);
o(`    END IF;`);
o(`  END LOOP;`);
o(`END $$;`);
o(``);

// 11. Cleanup FDW.
o(`-- 6. Cleanup foreign data wrapper (revertible if you re-import).`);
o(`DROP SCHEMA migration_source CASCADE;`);
o(`DROP USER MAPPING FOR "${args.user}" SERVER migration_source;`);
o(`DROP SERVER migration_source;`);
o(``);
o(`COMMIT;`);
o(``);
o(`-- Done. ${sorted.length} tables migrated.`);

process.stdout.write(out.join('\n'));
