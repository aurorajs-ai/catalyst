// SYNTHESIZED — TDD RED phase for ToolsExecuteProcedureService.
// This spec was written before the implementation exists.
import { ToolsProcedureTypeEnum } from '@api/graphql';
import { getConnectionToken } from '@nestjs/sequelize';
import { Test } from '@nestjs/testing';
import { QueryTypes } from 'sequelize';
import { ToolsExecuteProcedureService } from './tools-execute-procedure.service';

// Minimal stub for a Sequelize transaction
const makeTx = () => ({
  commit: jest.fn().mockResolvedValue(undefined),
  rollback: jest.fn().mockResolvedValue(undefined),
});

describe('ToolsExecuteProcedureService', () => {
  let service: ToolsExecuteProcedureService;

  // Sequelize connection stub. We control which calls return what.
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
        ToolsExecuteProcedureService,
        {
          provide: getConnectionToken(),
          useValue: sequelizeStub,
        },
      ],
    }).compile();

    service = moduleRef.get(ToolsExecuteProcedureService);
    jest.clearAllMocks();
  });

  // ─── helper ──────────────────────────────────────────────────────────────
  /**
   * Wire sequelizeStub.transaction to run the callback with a real `t` object
   * that exposes commit/rollback. This simulates sequelize.transaction(async (t) => …)
   */
  function setupTransactionCallback(overrides: { queryResults?: any[]; throwOnDdl?: Error } = {}) {
    const tx = makeTx();
    // introspection calls (SELECT type) return T[] directly — one row
    const queryResults = overrides.queryResults ?? [
      [{ hash_source: 'CREATE OR REPLACE FUNCTION …' }],
    ];

    sequelizeStub.transaction.mockImplementation(async (callback: (t: any) => Promise<any>) => {
      // query: first call = DDL (QueryTypes.RAW, no rows), subsequent = SELECT introspection
      let callCount = 0;
      sequelizeStub.query.mockImplementation(async (sql: string, opts: any) => {
        if (callCount === 0) {
          callCount++;
          if (overrides.throwOnDdl) {
            throw overrides.throwOnDdl;
          }
          // RAW DDL — return value is irrelevant, Sequelize ignores it
          return undefined;
        }
        // introspection SELECT: return T[] directly
        const result = queryResults[callCount - 1] ?? [{ hash_source: 'def' }];
        callCount++;
        return result;
      });

      return callback(tx);
    });

    return tx;
  }

  describe('executeDdl', () => {
    it('runs DDL with QueryTypes.RAW inside a transaction', async () => {
      setupTransactionCallback();

      await service.executeDdl({
        ddl: 'CREATE OR REPLACE FUNCTION foo() RETURNS void AS $$ $$ LANGUAGE sql;',
        procedureId: 'uuid-1',
        procedureName: 'foo',
        procedureType: ToolsProcedureTypeEnum.FUNCTION,
        procedureModel: { update: jest.fn().mockResolvedValue(undefined) } as any,
      });

      // DDL must have been issued with QueryTypes.RAW
      const ddlCall = sequelizeStub.query.mock.calls.find(
        ([, opts]: [string, any]) => opts?.type === QueryTypes.RAW,
      );
      expect(ddlCall).toBeDefined();
    });

    it('captures the live normalized definition hash after a successful DDL', async () => {
      const hashSource =
        'CREATE OR REPLACE FUNCTION foo() RETURNS void AS $$ SELECT 1; $$ LANGUAGE sql';
      setupTransactionCallback({
        queryResults: [[{ hash_source: hashSource }]],
      });

      const mockModel = { update: jest.fn().mockResolvedValue(undefined) } as any;

      await service.executeDdl({
        ddl: 'CREATE OR REPLACE FUNCTION foo() ...',
        procedureId: 'uuid-1',
        procedureName: 'foo',
        procedureType: ToolsProcedureTypeEnum.FUNCTION,
        procedureModel: mockModel,
      });

      // model.update must have been called with a non-null hash (SHA-256 hex is 64 chars)
      expect(mockModel.update).toHaveBeenCalledWith(
        expect.objectContaining({ hash: expect.stringMatching(/^[0-9a-f]{64}$/) }),
        expect.anything(),
      );
    });

    it('rolls back the transaction and rethrows when the DDL fails', async () => {
      const ddlError = new Error('syntax error at or near …');
      setupTransactionCallback({ throwOnDdl: ddlError });

      const mockModel = { update: jest.fn() } as any;

      // The service should rethrow (wrapped in HttpException) — the transaction is
      // rolled back automatically because the callback throws before committing.
      await expect(
        service.executeDdl({
          ddl: 'CREATE OR REPLACE FUNCTION bad() ...',
          procedureId: 'uuid-2',
          procedureName: 'bad',
          procedureType: ToolsProcedureTypeEnum.FUNCTION,
          procedureModel: mockModel,
        }),
      ).rejects.toThrow();

      // Flag-update must NOT have been called when DDL failed
      expect(mockModel.update).not.toHaveBeenCalled();
    });

    it('reuses an external transaction when provided — does NOT open a new one', async () => {
      // Set up query stub to handle calls on the external tx (no transaction() call expected)
      const externalTx = makeTx();
      let callCount = 0;
      sequelizeStub.query.mockImplementation(async (_sql: string, _opts: any) => {
        if (callCount === 0) {
          callCount++;
          return undefined; // DDL RAW
        }
        callCount++;
        return [{ hash_source: 'CREATE OR REPLACE FUNCTION foo() …' }]; // introspection SELECT
      });

      const mockModel = { update: jest.fn().mockResolvedValue(undefined) } as any;

      await service.executeDdl({
        ddl: 'CREATE OR REPLACE FUNCTION foo() ...',
        procedureId: 'uuid-5',
        procedureName: 'foo',
        procedureType: ToolsProcedureTypeEnum.FUNCTION,
        procedureModel: mockModel,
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
          ddl: 'CREATE OR REPLACE FUNCTION bad() ...',
          procedureId: 'uuid-4',
          procedureName: 'bad',
          procedureType: ToolsProcedureTypeEnum.FUNCTION,
          procedureModel: { update: jest.fn() } as any,
        });
      } catch (err) {
        caughtError = err;
      }

      expect(caughtError).toBeDefined();
      // The error body must carry only the procedure name — never the raw DB error message
      const body = caughtError?.getResponse?.() ?? caughtError?.response;
      expect(JSON.stringify(body)).not.toContain('secret_internal_col');
      expect(body?.params).not.toHaveProperty('error');
    });

    it('branches by type — TRIGGER uses pg_get_triggerdef not pg_get_functiondef', async () => {
      setupTransactionCallback({ queryResults: [[{ hash_source: 'CREATE TRIGGER …' }]] });

      const mockModel = { update: jest.fn().mockResolvedValue(undefined) } as any;

      await service.executeDdl({
        ddl: 'CREATE TRIGGER my_trigger …',
        procedureId: 'uuid-3',
        procedureName: 'my_trigger',
        procedureType: ToolsProcedureTypeEnum.TRIGGER,
        procedureModel: mockModel,
      });

      // At least one query call should reference pg_get_triggerdef (not pg_get_functiondef)
      const introspectionCall = sequelizeStub.query.mock.calls.find(
        ([sql]: [string]) => typeof sql === 'string' && sql.includes('pg_get_triggerdef'),
      );
      expect(introspectionCall).toBeDefined();

      const functionDefCall = sequelizeStub.query.mock.calls.find(
        ([sql]: [string]) => typeof sql === 'string' && sql.includes('pg_get_functiondef'),
      );
      expect(functionDefCall).toBeUndefined();
    });
  });

  describe('computeLiveHash', () => {
    it('returns the SHA-256 hash of the live definition for a FUNCTION type', async () => {
      const liveDefinition =
        'CREATE OR REPLACE FUNCTION foo() RETURNS void AS $$ SELECT 1; $$ LANGUAGE sql';
      // query<T> with QueryTypes.SELECT returns T[] directly
      sequelizeStub.query.mockResolvedValue([{ hash_source: liveDefinition }]);

      const hash = await service.computeLiveHash('foo', ToolsProcedureTypeEnum.FUNCTION, {} as any);

      expect(hash).toMatch(/^[0-9a-f]{64}$/);
    });

    it('returns null when the object does not exist in pg catalog', async () => {
      sequelizeStub.query.mockResolvedValue([]); // empty rows — no object in catalog

      const hash = await service.computeLiveHash(
        'nonexistent',
        ToolsProcedureTypeEnum.FUNCTION,
        {} as any,
      );

      expect(hash).toBeNull();
    });
  });
});
