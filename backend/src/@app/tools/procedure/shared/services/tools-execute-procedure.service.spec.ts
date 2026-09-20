// TDD RED phase (F3 Drizzle port) — rewrites the Sequelize-era spec to the
// Drizzle raw-SQL contract: DRIZZLE_CONNECTION exposes `execute`/`transaction`
// (see DrizzleRawSqlConnection in the service), no more Sequelize `Transaction`
// or a live model *instance* — flag updates are parameterized UPDATE by id.
import { ToolsProcedureTypeEnum } from '@api/graphql.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';
import type { MockedFunction } from 'vitest';
import { ToolsExecuteProcedureService } from './tools-execute-procedure.service.js';

describe('ToolsExecuteProcedureService', () => {
  let service: ToolsExecuteProcedureService;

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
      providers: [ToolsExecuteProcedureService, { provide: DRIZZLE_CONNECTION, useValue: dbStub }],
    }).compile();

    service = moduleRef.get(ToolsExecuteProcedureService);
    vi.clearAllMocks();
  });

  /**
   * Wires dbStub.transaction to run the callback with a `tx` that shares the
   * SAME execute mock as the outer db (mirrors Drizzle: `tx` is a scoped
   * session with the same query surface as `db`). First execute() call = DDL
   * (ignored return), subsequent calls = introspection SELECT rows.
   */
  function setupTransactionCallback(overrides: { queryResults?: any[]; throwOnDdl?: Error } = {}) {
    const queryResults = overrides.queryResults ?? [
      { rows: [{ hash_source: 'CREATE OR REPLACE FUNCTION …' }] },
    ];

    let callCount = 0;
    dbStub.execute.mockImplementation(async () => {
      if (callCount === 0) {
        callCount++;
        if (overrides.throwOnDdl) {
          throw overrides.throwOnDdl;
        }
        return { rows: [] }; // DDL — no rows
      }
      const result = queryResults[callCount - 1] ?? { rows: [{ hash_source: 'def' }] };
      callCount++;
      return result;
    });

    dbStub.transaction.mockImplementation(async (callback: (tx: typeof dbStub) => Promise<any>) => {
      return callback(dbStub);
    });
  }

  describe('executeDdl', () => {
    it('runs the DDL then updates the row flags inside a transaction', async () => {
      setupTransactionCallback();

      await service.executeDdl({
        ddl: 'CREATE OR REPLACE FUNCTION foo() RETURNS void AS $$ $$ LANGUAGE sql;',
        procedureId: 'uuid-1',
        procedureName: 'foo',
        procedureType: ToolsProcedureTypeEnum.FUNCTION,
        flagUpdates: { isExecuted: true },
      });

      expect(dbStub.transaction).toHaveBeenCalledTimes(1);
      // 3 execute calls: DDL, introspection SELECT, flag UPDATE
      expect(dbStub.execute).toHaveBeenCalledTimes(3);
    });

    it('captures the live normalized definition hash after a successful DDL', async () => {
      const hashSource =
        'CREATE OR REPLACE FUNCTION foo() RETURNS void AS $$ SELECT 1; $$ LANGUAGE sql';
      setupTransactionCallback({ queryResults: [{ rows: [{ hash_source: hashSource }] }] });

      await service.executeDdl({
        ddl: 'CREATE OR REPLACE FUNCTION foo() ...',
        procedureId: 'uuid-1',
        procedureName: 'foo',
        procedureType: ToolsProcedureTypeEnum.FUNCTION,
      });

      // Last execute() call is the flag UPDATE — its SQL text must carry a 64-hex-char hash param.
      const updateCall = dbStub.execute.mock.calls[dbStub.execute.mock.calls.length - 1][0];
      const serialized = JSON.stringify(updateCall);
      expect(serialized).toMatch(/[0-9a-f]{64}/);
    });

    it('rolls back and rethrows (wrapped) when the DDL fails — flag update never runs', async () => {
      const ddlError = new Error('syntax error at or near …');
      setupTransactionCallback({ throwOnDdl: ddlError });

      await expect(
        service.executeDdl({
          ddl: 'CREATE OR REPLACE FUNCTION bad() ...',
          procedureId: 'uuid-2',
          procedureName: 'bad',
          procedureType: ToolsProcedureTypeEnum.FUNCTION,
        }),
      ).rejects.toThrow();

      // Only the failing DDL call happened — no introspection, no flag update.
      expect(dbStub.execute).toHaveBeenCalledTimes(1);
    });

    it('reuses an external transaction handle when provided — does NOT open a new one', async () => {
      const externalTx = { execute: vi.fn() };
      let callCount = 0;
      externalTx.execute.mockImplementation(async () => {
        if (callCount === 0) {
          callCount++;
          return { rows: [] };
        }
        callCount++;
        return { rows: [{ hash_source: 'CREATE OR REPLACE FUNCTION foo() …' }] };
      });

      await service.executeDdl({
        ddl: 'CREATE OR REPLACE FUNCTION foo() ...',
        procedureId: 'uuid-5',
        procedureName: 'foo',
        procedureType: ToolsProcedureTypeEnum.FUNCTION,
        transaction: externalTx as any,
      });

      expect(dbStub.transaction).not.toHaveBeenCalled();
      // DDL + introspection + flag update all ran on the EXTERNAL tx handle.
      expect(externalTx.execute).toHaveBeenCalledTimes(3);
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
        });
      } catch (err) {
        caughtError = err;
      }

      expect(caughtError).toBeDefined();
      const body = caughtError?.getResponse?.() ?? caughtError?.response;
      expect(JSON.stringify(body)).not.toContain('secret_internal_col');
      expect(body?.params).not.toHaveProperty('error');
    });

    it('branches by type — TRIGGER uses pg_get_triggerdef not pg_get_functiondef', async () => {
      setupTransactionCallback({ queryResults: [{ rows: [{ hash_source: 'CREATE TRIGGER …' }] }] });

      await service.executeDdl({
        ddl: 'CREATE TRIGGER my_trigger …',
        procedureId: 'uuid-3',
        procedureName: 'my_trigger',
        procedureType: ToolsProcedureTypeEnum.TRIGGER,
      });

      const calls = dbStub.execute.mock.calls.map(([query]) => JSON.stringify(query));
      expect(calls.some((c) => c.includes('pg_get_triggerdef'))).toBe(true);
      expect(calls.some((c) => c.includes('pg_get_functiondef'))).toBe(false);
    });
  });

  describe('computeLiveHash', () => {
    it('returns the SHA-256 hash of the live definition for a FUNCTION type', async () => {
      const liveDefinition =
        'CREATE OR REPLACE FUNCTION foo() RETURNS void AS $$ SELECT 1; $$ LANGUAGE sql';
      dbStub.execute.mockResolvedValue({ rows: [{ hash_source: liveDefinition }] });

      const hash = await service.computeLiveHash('foo', ToolsProcedureTypeEnum.FUNCTION, null);

      expect(hash).toMatch(/^[0-9a-f]{64}$/);
    });

    it('returns null when the object does not exist in pg catalog', async () => {
      dbStub.execute.mockResolvedValue({ rows: [] });

      const hash = await service.computeLiveHash(
        'nonexistent',
        ToolsProcedureTypeEnum.FUNCTION,
        null,
      );

      expect(hash).toBeNull();
    });
  });

  describe('updateFlags', () => {
    it('issues a single parameterized UPDATE for the given flags — no DDL, no transaction', async () => {
      dbStub.execute.mockResolvedValue({ rows: [] });

      await service.updateFlags('uuid-1', {
        isUpdated: true,
        checkedAt: '2026-07-03T00:00:00.000Z',
      });

      expect(dbStub.transaction).not.toHaveBeenCalled();
      expect(dbStub.execute).toHaveBeenCalledTimes(1);
    });
  });
});
