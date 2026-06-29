// SYNTHESIZED — TDD RED phase for ToolsExecuteMigrationService.
import { getConnectionToken } from '@nestjs/sequelize';
import { Test } from '@nestjs/testing';
import { QueryTypes } from 'sequelize';
import { ToolsExecuteMigrationService } from './tools-execute-migration.service';

// Minimal stub for a Sequelize transaction
const makeTx = () => ({
  commit: jest.fn().mockResolvedValue(undefined),
  rollback: jest.fn().mockResolvedValue(undefined),
});

describe('ToolsExecuteMigrationService', () => {
  let service: ToolsExecuteMigrationService;

  let sequelizeStub: {
    transaction: jest.MockedFunction<any>;
    query: jest.MockedFunction<any>;
  };

  beforeEach(async () => {
    sequelizeStub = {
      transaction: jest.fn(),
      query: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsExecuteMigrationService,
        {
          provide: getConnectionToken(),
          useValue: sequelizeStub,
        },
      ],
    }).compile();

    service = moduleRef.get(ToolsExecuteMigrationService);
    jest.clearAllMocks();
  });

  /**
   * Wire sequelizeStub.transaction to run the callback synchronously.
   * Simulates sequelize.transaction(async (t) => { … }).
   */
  function setupTransactionCallback(overrides: { throwOnDdl?: Error } = {}) {
    const tx = makeTx();

    sequelizeStub.transaction.mockImplementation(async (callback: (t: any) => Promise<any>) => {
      sequelizeStub.query.mockImplementation(async (_sql: string, opts: any) => {
        if (overrides.throwOnDdl && opts?.type === QueryTypes.RAW) {
          throw overrides.throwOnDdl;
        }
        return undefined;
      });

      return callback(tx);
    });

    return tx;
  }

  describe('executeDdl', () => {
    it('runs DDL with QueryTypes.RAW inside a transaction', async () => {
      setupTransactionCallback();
      const mockModel = { update: jest.fn().mockResolvedValue(undefined) } as any;

      await service.executeDdl({
        ddl: 'ALTER TABLE "User" ADD COLUMN "phone" varchar(32);',
        migrationName: 'add_phone',
        migrationModel: mockModel,
        flagUpdates: { isExecuted: true, executedAt: new Date() },
      });

      const ddlCall = sequelizeStub.query.mock.calls.find(
        ([, opts]: [string, any]) => opts?.type === QueryTypes.RAW,
      );
      expect(ddlCall).toBeDefined();
    });

    it('updates flag fields inside the SAME transaction after successful DDL', async () => {
      setupTransactionCallback();
      const mockModel = { update: jest.fn().mockResolvedValue(undefined) } as any;

      await service.executeDdl({
        ddl: 'ALTER TABLE "User" ADD COLUMN "phone" varchar(32);',
        migrationName: 'add_phone',
        migrationModel: mockModel,
        flagUpdates: { isExecuted: true, executedAt: new Date() },
      });

      expect(mockModel.update).toHaveBeenCalledWith(
        expect.objectContaining({ isExecuted: true }),
        expect.objectContaining({ transaction: expect.anything() }),
      );
    });

    it('does NOT introspect the catalog — no hash, no pg_get_*def (migration vs procedure)', async () => {
      setupTransactionCallback();
      const mockModel = { update: jest.fn().mockResolvedValue(undefined) } as any;

      await service.executeDdl({
        ddl: 'ALTER TABLE "User" ADD COLUMN "phone" varchar(32);',
        migrationName: 'add_phone',
        migrationModel: mockModel,
        flagUpdates: { isExecuted: true, executedAt: new Date() },
      });

      // No catalog introspection queries should have been made
      const catalogCall = sequelizeStub.query.mock.calls.find(
        ([sql]: [string]) =>
          typeof sql === 'string' &&
          (sql.includes('pg_get_functiondef') ||
            sql.includes('pg_get_triggerdef') ||
            sql.includes('pg_proc') ||
            sql.includes('pg_trigger')),
      );
      expect(catalogCall).toBeUndefined();
    });

    it('rolls back the transaction and rethrows as HttpException when the DDL fails', async () => {
      const ddlError = new Error('syntax error at or near …');
      setupTransactionCallback({ throwOnDdl: ddlError });
      const mockModel = { update: jest.fn() } as any;

      await expect(
        service.executeDdl({
          ddl: 'INVALID SQL;',
          migrationName: 'bad_migration',
          migrationModel: mockModel,
          flagUpdates: { isExecuted: true, executedAt: new Date() },
        }),
      ).rejects.toThrow();

      // Flag update must NOT have been called when DDL failed
      expect(mockModel.update).not.toHaveBeenCalled();
    });

    it('reuses an external transaction when provided — does NOT open a new one', async () => {
      const externalTx = makeTx();
      sequelizeStub.query.mockResolvedValue(undefined);
      const mockModel = { update: jest.fn().mockResolvedValue(undefined) } as any;

      await service.executeDdl({
        ddl: 'ALTER TABLE "User" ADD COLUMN "phone" varchar(32);',
        migrationName: 'add_phone',
        migrationModel: mockModel,
        flagUpdates: { isExecuted: true, executedAt: new Date() },
        transaction: externalTx as any,
      });

      // sequelize.transaction() must NOT have been called — the external tx was reused
      expect(sequelizeStub.transaction).not.toHaveBeenCalled();

      // model.update must have been called with the EXTERNAL transaction
      expect(mockModel.update).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({ transaction: externalTx }),
      );
    });

    it('does NOT include the raw Postgres error in the HttpException response body', async () => {
      const rawDbError = new Error('column "secret_internal_col" does not exist');
      setupTransactionCallback({ throwOnDdl: rawDbError });

      let caughtError: any;
      try {
        await service.executeDdl({
          ddl: 'INVALID SQL;',
          migrationName: 'bad_migration',
          migrationModel: { update: jest.fn() } as any,
          flagUpdates: { isExecuted: true, executedAt: new Date() },
        });
      } catch (err) {
        caughtError = err;
      }

      expect(caughtError).toBeDefined();
      // The error body must carry only the migration name — never the raw DB error message
      const body = caughtError?.getResponse?.() ?? caughtError?.response;
      expect(JSON.stringify(body)).not.toContain('secret_internal_col');
      expect(body?.params).not.toHaveProperty('error');
    });
  });
});
