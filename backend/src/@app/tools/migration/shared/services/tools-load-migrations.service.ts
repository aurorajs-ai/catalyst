import { ToolsCreateMigrationInput } from '@api/graphql.js';
import { ToolsDrizzleMigrationRepository } from '@app/tools/migration/infrastructure/drizzle/tools-drizzle-migration.repository.js';
import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { toolsParseMigrationSql } from '../functions/tools-parse-migration-sql.function.js';

/**
 * Concrete shape of a seed row: every field `ToolsCreateMigrationInput` requires
 * (id/name/isActive/isExecuted) PLUS executionOrder/upScript/downScript — a
 * superset satisfies the DTO structurally with no cast (excess properties are
 * fine for a variable, not a literal).
 */
interface ToolsMigrationSeedRow extends ToolsCreateMigrationInput {
  executionOrder: number;
  upScript: string;
  downScript: string;
}

/**
 * ToolsLoadMigrationsService
 *
 * Boot-time seeder that walks `backend/src/database/migrations/<NNN>_<slug>.sql`
 * (flat layout — no subdirectories), parses each file's `-- @up` / `-- @down`
 * sections, derives `executionOrder` from the `<NNN>` numeric prefix and `name`
 * from the `<slug>`, and upserts one `ToolsMigration` row per file.
 *
 * Key differences from the procedure seeder (D3):
 *  - FLAT layout: one file per migration, no subcarpetas por nombre.
 *  - Conflict key = NATURAL key `name` (NOT a hardcoded UUID).
 *  - Rows are registered with isActive:false, isExecuted:false (D6).
 *  - No `type` field — migrations have no catalog type (D1).
 *
 * Idempotent: re-running always produces the same rows (upsert on `name`).
 * Fail-fast: a malformed file throws before any DB write, naming the bad file.
 *
 * Path resolution:
 *   - Dev  (`ts-node` / `nest start`):  import.meta.dirname = src/@app/.../services/
 *     → 5 × `..` → src/  → database/migrations
 *   - Prod (`nest build`):              import.meta.dirname = dist/src/@app/.../services/
 *     → 5 × `..` → dist/src/ → database/migrations
 *     (nest-cli copies src/database/ via assets config in nest-cli.json)
 */
@Injectable()
export class ToolsLoadMigrationsService implements OnApplicationBootstrap {
  private static readonly MIGRATIONS_DIR = path.join(
    import.meta.dirname,
    '..',
    '..',
    '..',
    '..',
    '..',
    'database',
    'migrations',
  );

  constructor(private readonly repository: ToolsDrizzleMigrationRepository) {}

  async onApplicationBootstrap(): Promise<void> {
    const rows = this.collectMigrationRows();

    if (rows.length === 0) {
      return;
    }

    // Drizzle parity with the Sequelize incumbent's bulkCreate({ updateOnDuplicate,
    // conflictAttributes }): insertOptions.conflictTarget/conflictUpdateFields drive
    // an ON CONFLICT DO UPDATE upsert keyed by the natural key `name` (D3 — NOT id).
    await this.repository.insert(rows, {
      insertOptions: {
        conflictTarget: ['name'],
        conflictUpdateFields: ['upScript', 'downScript', 'executionOrder', 'updatedAt'],
      },
    });

    console.log(`[ToolsLoadMigrationsService] Upserted ${rows.length} migration row(s).`);
  }

  /**
   * Walks the flat migrations directory and builds the full list of rows to
   * upsert. Throws immediately if any SQL file is malformed, naming the
   * offending path so the operator knows exactly what to fix.
   *
   * File naming convention: `<NNN>_<slug>.sql`
   *  - `<NNN>` is the numeric prefix that becomes `executionOrder` (e.g. `0001` → 1).
   *  - `<slug>` is the rest of the name without extension that becomes `name`.
   */
  private collectMigrationRows(): ToolsMigrationSeedRow[] {
    const dir = ToolsLoadMigrationsService.MIGRATIONS_DIR;

    if (!fs.existsSync(dir)) {
      return [];
    }

    const allFiles = (fs.readdirSync(dir) as string[]).filter((f) => f.endsWith('.sql'));
    const rows: ToolsMigrationSeedRow[] = [];

    for (const sqlFile of allFiles) {
      const filePath = path.join(dir, sqlFile);
      const content = fs.readFileSync(filePath, 'utf-8');

      // Throws with file path in message on malformed content — fails boot fast (D3).
      const { upScript, downScript } = toolsParseMigrationSql(content, filePath);

      // Derive executionOrder from the leading numeric prefix (e.g. "0001" → 1).
      const underscoreIndex = sqlFile.indexOf('_');
      const numericPrefix = underscoreIndex > -1 ? sqlFile.slice(0, underscoreIndex) : sqlFile;

      // Fail fast if the prefix is not a valid integer — catches files named
      // without a numeric prefix (e.g. "create_users.sql" instead of "0001_create_users.sql").
      if (!/^\d+$/.test(numericPrefix)) {
        throw new Error(
          `[ToolsLoadMigrationsService] Invalid migration filename "${sqlFile}" (path: ${filePath}): ` +
            `expected a numeric prefix like "0001_", got "${numericPrefix}". ` +
            `Rename the file to follow the "<NNN>_<slug>.sql" convention.`,
        );
      }

      const executionOrder = parseInt(numericPrefix, 10);

      // Derive name from the slug: everything after the first underscore, strip .sql.
      const name =
        underscoreIndex > -1
          ? sqlFile.slice(underscoreIndex + 1).replace(/\.sql$/, '')
          : sqlFile.replace(/\.sql$/, '');

      rows.push({
        id: crypto.randomUUID(),
        name,
        executionOrder,
        upScript,
        downScript,
        isActive: false,
        isExecuted: false,
      });
    }

    return rows;
  }
}
