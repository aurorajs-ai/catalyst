import { ToolsProcedureModel } from '@app/tools/procedure/infrastructure/sequelize/tools-sequelize-procedure.model';
import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { toolsParseProcedureSql } from '../functions/tools-parse-procedure-sql.function';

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
 *   - Dev  (`ts-node` / `nest start`):  __dirname = src/@app/.../services/
 *     → 5 × `..` → src/  → database/procedures
 *   - Prod (`nest build`):              __dirname = dist/src/@app/.../services/
 *     → 5 × `..` → dist/src/ → database/procedures
 *     (nest-cli copies src/database/ via assets config in nest-cli.json)
 */
@Injectable()
export class ToolsLoadProceduresService implements OnApplicationBootstrap {
  private static readonly PROCEDURES_DIR = path.join(
    __dirname,
    '..',
    '..',
    '..',
    '..',
    '..',
    'database',
    'procedures',
  );

  constructor(
    @InjectModel(ToolsProcedureModel)
    private readonly procedureModel: typeof ToolsProcedureModel,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const rows = this.collectProcedureRows();

    if (rows.length === 0) {
      return;
    }

    await this.procedureModel.bulkCreate(rows, {
      updateOnDuplicate: ['upScript', 'downScript', 'updatedAt'],
      conflictAttributes: ['name', 'version'],
    });

    console.log(`[ToolsLoadProceduresService] Upserted ${rows.length} procedure row(s).`);
  }

  /**
   * Walks the procedures directory tree and builds the full list of rows
   * to upsert. Throws immediately if any SQL file is malformed, naming the
   * offending path so the operator knows exactly what to fix.
   */
  private collectProcedureRows(): Array<Record<string, unknown>> {
    const dir = ToolsLoadProceduresService.PROCEDURES_DIR;

    if (!fs.existsSync(dir)) {
      return [];
    }

    const procedureNames = fs.readdirSync(dir);
    const rows: Array<Record<string, unknown>> = [];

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
