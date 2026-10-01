// TDD RED phase (F3 Drizzle port) — rewrites the Sequelize-era spec to the
// Drizzle raw-SQL contract: DRIZZLE_CONNECTION exposes `execute`/`transaction`
// (see DrizzleRawSqlConnection in tools-execute-procedure.service.ts, reused
// here), no more Sequelize `Transaction` or a live model *instance* — flag
// updates are parameterized UPDATE by name (migrations key by natural name).
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';
import type { MockedFunction } from 'vitest';
import { ToolsExecuteMigrationService } from './tools-execute-migration.service.js';

describe('ToolsExecuteMigrationService', () => {
  let service: ToolsExecuteMigrationService;

  let dbStub: {
    transaction: MockedFunction<any>;
    execute: MockedFunction<any>;
  };

  beforeEach(async () => {
    dbStub = {
      transaction: vi.fn(),
      execute: vi.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [ToolsExecuteMigrationService, { provide: DRIZZLE_CONNECTION, useValue: dbStub }],
    }).compile();

    service = moduleRef.get(ToolsExecuteMigrationService);
    vi.clearAllMocks();
  });

  function setupTransactionCallback(overrides: { throwOnDdl?: Error } = {}) {
    dbStub.execute.mockImplementation(async () => {
      if (overrides.throwOnDdl) {
        throw overrides.throwOnDdl;
      }
      return { rows: [] };
    });

    dbStub.transaction.mockImplementation(async (callback: (tx: typeof dbStub) => Promise<any>) => {
      return callback(dbStub);
    });
  }

  describe('executeDdl', () => {
    it('runs the DDL then updates the row flags inside a transaction', async () => {
      setupTransactionCallback();

      await service.executeDdl({
        ddl: 'ALTER TABLE "User" ADD COLUMN "phone" varchar(32);',
        migrationId: 'uuid-1',
        migrationName: 'add_phone',
        flagUpdates: { isExecuted: true, executedAt: new Date().toISOString() },
      });

      expect(dbStub.transaction).toHaveBeenCalledTimes(1);
      // 2 execute calls: DDL, then flag UPDATE (no catalog introspection for migrations)
      expect(dbStub.execute).toHaveBeenCalledTimes(2);
    });

    it('does NOT introspect the catalog — no hash, no pg_get_*def (migration vs procedure)', async () => {
      setupTransactionCallback();

      await service.executeDdl({
        ddl: 'ALTER TABLE "User" ADD COLUMN "phone" varchar(32);',
        migrationId: 'uuid-1',
        migrationName: 'add_phone',
        flagUpdates: { isExecuted: true, executedAt: new Date().toISOString() },
      });

      const calls = dbStub.execute.mock.calls.map(([query]) => JSON.stringify(query));
      expect(
        calls.some((c) => c.includes('pg_get_functiondef') || c.includes('pg_get_triggerdef')),
      ).toBe(false);
    });

    it('rolls back and rethrows (wrapped) when the DDL fails — flag update never runs', async () => {
      const ddlError = new Error('syntax error at or near …');
      setupTransactionCallback({ throwOnDdl: ddlError });

      await expect(
        service.executeDdl({
          ddl: 'INVALID SQL;',
          migrationId: 'uuid-2',
          migrationName: 'bad_migration',
          flagUpdates: { isExecuted: true, executedAt: new Date().toISOString() },
        }),
      ).rejects.toThrow();

      expect(dbStub.execute).toHaveBeenCalledTimes(1);
    });

    it('reuses an external transaction handle when provided — does NOT open a new one', async () => {
      const externalTx = { execute: vi.fn().mockResolvedValue({ rows: [] }) };

      await service.executeDdl({
        ddl: 'ALTER TABLE "User" ADD COLUMN "phone" varchar(32);',
        migrationId: 'uuid-5',
        migrationName: 'add_phone',
        flagUpdates: { isExecuted: true, executedAt: new Date().toISOString() },
        transaction: externalTx as any,
      });

      expect(dbStub.transaction).not.toHaveBeenCalled();
      expect(externalTx.execute).toHaveBeenCalledTimes(2);
    });

    it('does NOT include the raw Postgres error in the HttpException response body', async () => {
      const rawDbError = new Error('column "secret_internal_col" does not exist');
      setupTransactionCallback({ throwOnDdl: rawDbError });

      let caughtError: any;
      try {
        await service.executeDdl({
          ddl: 'INVALID SQL;',
          migrationId: 'uuid-4',
          migrationName: 'bad_migration',
          flagUpdates: { isExecuted: true, executedAt: new Date().toISOString() },
        });
      } catch (err) {
        caughtError = err;
      }

      expect(caughtError).toBeDefined();
      const body = caughtError?.getResponse?.() ?? caughtError?.response;
      expect(JSON.stringify(body)).not.toContain('secret_internal_col');
      expect(body?.params).not.toHaveProperty('error');
    });
  });
});
