import { ToolsCreateProcedureInput } from '@api/graphql.js';
import { ToolsDrizzleProcedureRepository } from '@app/tools/procedure/infrastructure/drizzle/tools-drizzle-procedure.repository.js';
import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { toolsParseProcedureSql } from '../functions/tools-parse-procedure-sql.function.js';

/**
 * Concrete shape of a seed row: every field `ToolsCreateProcedureInput` requires
 * (id/name/type/version/isActive/isExecuted/isUpdated) PLUS upScript/downScript —
 * readonly-at-the-API-surface fields (SR-1.1) that this trusted boot-time loader
 * is the only writer of. A superset of a required-fields interface satisfies it
 * structurally with no cast (excess properties are fine for a variable, not a
 * literal), so `rows` below passes straight into `repository.insert()`.
 */
interface ToolsProcedureSeedRow extends ToolsCreateProcedureInput {
  upScript: string;
  downScript: string;
}

/**
 * ToolsLoadProceduresService
 *
 * Boot-time seeder that walks `backend/database/procedures/<name>/<N>.sql`,
 * parses each file's `-- @up` / `-- @down` sections, and upserts one
 * `ToolsProcedure` row per (name, version) pair.
 *
 * Idempotent: re-running always produces the same rows (upsert on name+version).
 * Fail-fast: a malformed file throws before any DB write, naming the bad file.
 *
 * Layout convention:
 *   backend/src/database/procedures/<name>/<N>.sql   (N = 1, 2, 3, …)
 *
 * Path resolution:
 *   - Dev  (`ts-node` / `nest start`):  import.meta.dirname = src/@app/.../services/
 *     → 5 × `..` → src/  → database/procedures
 *   - Prod (`nest build`):              import.meta.dirname = dist/src/@app/.../services/
 *     → 5 × `..` → dist/src/ → database/procedures
 *     (nest-cli copies src/database/ via assets config in nest-cli.json)
 */
@Injectable()
export class ToolsLoadProceduresService implements OnApplicationBootstrap {
  private static readonly PROCEDURES_DIR = path.join(
    import.meta.dirname,
    '..',
    '..',
    '..',
    '..',
    '..',
    'database',
    'procedures',
  );

  constructor(private readonly repository: ToolsDrizzleProcedureRepository) {}

  async onApplicationBootstrap(): Promise<void> {
    const rows = this.collectProcedureRows();

    if (rows.length === 0) {
      return;
    }

    // Drizzle parity with the Sequelize incumbent's bulkCreate({ updateOnDuplicate,
    // conflictAttributes }): insertOptions.conflictTarget/conflictUpdateFields drive
    // an ON CONFLICT DO UPDATE upsert (see DrizzleRepositoryBase#executeInsert).
    await this.repository.insert(rows, {
      insertOptions: {
        conflictTarget: ['name', 'version'],
        conflictUpdateFields: ['upScript', 'downScript', 'updatedAt'],
      },
    });

    console.log(`[ToolsLoadProceduresService] Upserted ${rows.length} procedure row(s).`);
  }

  /**
   * Walks the procedures directory tree and builds the full list of rows
   * to upsert. Throws immediately if any SQL file is malformed, naming the
   * offending path so the operator knows exactly what to fix.
   */
  private collectProcedureRows(): ToolsProcedureSeedRow[] {
    const dir = ToolsLoadProceduresService.PROCEDURES_DIR;

    if (!fs.existsSync(dir)) {
      return [];
    }

    const procedureNames = fs.readdirSync(dir);
    const rows: ToolsProcedureSeedRow[] = [];

    for (const name of procedureNames) {
      const procedureDir = path.join(dir, String(name));
      const sqlFiles = (fs.readdirSync(procedureDir) as string[])
        .filter((f) => f.endsWith('.sql'))
        .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));

      for (const sqlFile of sqlFiles) {
        const version = parseInt(sqlFile, 10);
        const filePath = path.join(procedureDir, sqlFile);
        const content = fs.readFileSync(filePath, 'utf-8');

        // Throws with file path in message on malformed content — fails boot fast.
        const { upScript, downScript, type } = toolsParseProcedureSql(content, filePath);

        rows.push({
          id: crypto.randomUUID(),
          name,
          version,
          type,
          upScript,
          downScript,
          isActive: false,
          isExecuted: false,
          isUpdated: false,
        });
      }
    }

    return rows;
  }
}
