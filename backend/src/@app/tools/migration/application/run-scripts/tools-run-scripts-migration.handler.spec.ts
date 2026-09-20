// SYNTHESIZED — TDD spec for ToolsRunScriptsMigrationHandler (Drizzle port, F3).
import { ToolsMigration, ToolsUpdateMigrationByIdInput } from '@api/graphql.js';
import { ToolsGetMigrationsService } from '@app/tools/migration/index.js';
import { ToolsExecuteMigrationService } from '@app/tools/migration/shared/services/index.js';
import { QueryDslValidator, DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { HttpException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ToolsRunScriptsMigrationHandler } from './tools-run-scripts-migration.handler.js';

describe('ToolsRunScriptsMigrationHandler', () => {
  let handler: ToolsRunScriptsMigrationHandler;

  const getMigrationsService = { main: vi.fn() };
  const executeMigrationService = { executeDdl: vi.fn() };
  const dbStub = { transaction: vi.fn() };

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsRunScriptsMigrationHandler,
        { provide: ToolsGetMigrationsService, useValue: getMigrationsService },
        { provide: ToolsExecuteMigrationService, useValue: executeMigrationService },
        { provide: DRIZZLE_CONNECTION, useValue: dbStub },
      ],
    }).compile();

    handler = moduleRef.get(ToolsRunScriptsMigrationHandler);
  });

  /**
   * Wire the transaction stub to run the callback synchronously.
   * Simulates db.transaction(async (tx) => { … }).
   */
  function setupTransaction() {
    dbStub.transaction.mockImplementation(async (cb: (tx: any) => Promise<any>) => cb({}));
  }

  it('queries WHERE isActive=true AND isExecuted=false ORDER BY executionOrder ASC using the canonical Aurora Query DSL', async () => {
    // The canonical Aurora Query DSL form must be used: `and`/`or` as plain string keys
    // (never `[Operator.and]` computed brackets) and every leaf comparison as an
    // operator OBJECT (`{ eq: value }`), never a bare scalar (F3 Drizzle cutover).
    // The legacy version-gate (SUBSTRING(version FROM 2)) must NOT appear.
    setupTransaction();
    getMigrationsService.main.mockResolvedValue([]);

    await handler.main({} as ToolsUpdateMigrationByIdInput, undefined, handlerMeta);

    expect(getMigrationsService.main).toHaveBeenCalledTimes(1);
    const [query] = getMigrationsService.main.mock.calls[0];

    expect(query).toHaveProperty('where');
    expect(query.where).toEqual({
      and: [{ isActive: { eq: true } }, { isExecuted: { eq: false } }],
    });

    // ORDER must be the canonical array-of-objects form, sorted by executionOrder ASC
    // — no version-based sorting (D2).
    expect(query.order).toEqual([{ field: 'executionOrder', dir: 'asc' }]);

    // ANTI-THEATER: feed the exact shape through the REAL validator — a mock-shape
    // assertion alone would happily pass even against the legacy/broken shape.
    expect(() => QueryDslValidator.validate(query)).not.toThrow();
  });

  it('deploys all active pending migrations in ONE transaction and returns true', async () => {
    setupTransaction();

    // Two migrations with different executionOrders
    const pending: Partial<ToolsMigration>[] = [
      {
        id: 'mig-1',
        name: 'create_users',
        executionOrder: 1,
        upScript: 'CREATE TABLE users (...);',
        isActive: true,
        isExecuted: false,
      },
      {
        id: 'mig-2',
        name: 'add_phone',
        executionOrder: 2,
        upScript: 'ALTER TABLE users ADD COLUMN phone varchar(32);',
        isActive: true,
        isExecuted: false,
      },
    ];

    getMigrationsService.main.mockResolvedValue(pending);
    executeMigrationService.executeDdl.mockResolvedValue(undefined);

    const result = await handler.main({} as ToolsUpdateMigrationByIdInput, undefined, handlerMeta);

    expect(result).toBe(true);
    expect(executeMigrationService.executeDdl).toHaveBeenCalledTimes(2);
    // All DDL must run inside ONE transaction (all-or-nothing batch, D4)
    expect(dbStub.transaction).toHaveBeenCalledTimes(1);
  });

  it('passes order:[{field:"executionOrder",dir:"asc"}] to getMigrationsService — removing the clause breaks this test', async () => {
    setupTransaction();

    // Feed migrations out of natural-id order so we can verify the handler
    // passes the correct ORDER BY clause to getMigrationsService.main.
    const pendingOutOfOrder: Partial<ToolsMigration>[] = [
      {
        id: 'mig-b',
        name: 'second_migration',
        executionOrder: 2,
        upScript: 'ALTER TABLE users ADD COLUMN phone varchar(32);',
        isActive: true,
        isExecuted: false,
      },
      {
        id: 'mig-a',
        name: 'first_migration',
        executionOrder: 1,
        upScript: 'CREATE TABLE users (...);',
        isActive: true,
        isExecuted: false,
      },
    ];

    getMigrationsService.main.mockResolvedValue(pendingOutOfOrder);
    executeMigrationService.executeDdl.mockResolvedValue(undefined);

    await handler.main({} as ToolsUpdateMigrationByIdInput, undefined, handlerMeta);

    // Primary guard: the order clause passed to the service MUST be exactly
    // [{ field: 'executionOrder', dir: 'asc' }]. Removing or changing the clause
    // in the handler will make this assertion fail directly.
    const [query] = getMigrationsService.main.mock.calls[0];
    expect(query.order).toEqual([{ field: 'executionOrder', dir: 'asc' }]);

    // Secondary: executeDdl is called in the order the service returns items
    // (mock returns mig-b first, then mig-a — simulating out-of-natural-id order).
    expect(executeMigrationService.executeDdl).toHaveBeenCalledTimes(2);
    const firstCallMigrationName = (
      executeMigrationService.executeDdl.mock.calls[0] as [{ migrationName: string }]
    )[0].migrationName;
    const secondCallMigrationName = (
      executeMigrationService.executeDdl.mock.calls[1] as [{ migrationName: string }]
    )[0].migrationName;
    expect(firstCallMigrationName).toBe('second_migration');
    expect(secondCallMigrationName).toBe('first_migration');
  });

  it('sets isExecuted=true and executedAt per migration — does NOT touch isActive (D5)', async () => {
    setupTransaction();

    const pending: Partial<ToolsMigration>[] = [
      {
        id: 'mig-1',
        name: 'create_users',
        executionOrder: 1,
        upScript: 'CREATE TABLE users (...);',
        isActive: true,
        isExecuted: false,
      },
    ];

    getMigrationsService.main.mockResolvedValue(pending);
    executeMigrationService.executeDdl.mockResolvedValue(undefined);

    await handler.main({} as ToolsUpdateMigrationByIdInput, undefined, handlerMeta);

    const [callArg] = executeMigrationService.executeDdl.mock.calls[0] as [
      { flagUpdates: Record<string, unknown> },
    ];

    expect(callArg.flagUpdates).toMatchObject({ isExecuted: true });
    expect(callArg.flagUpdates).toHaveProperty('executedAt');
    // isActive must NOT be set in flagUpdates (user-controlled, D5)
    expect(callArg.flagUpdates).not.toHaveProperty('isActive');
  });

  it('returns true with no deployments when there are no pending migrations', async () => {
    setupTransaction();
    getMigrationsService.main.mockResolvedValue([]);

    const result = await handler.main({} as ToolsUpdateMigrationByIdInput, undefined, handlerMeta);

    expect(result).toBe(true);
    expect(executeMigrationService.executeDdl).not.toHaveBeenCalled();
  });

  it('throws HttpException with migrationUpScriptMissing when an active+pending migration has null upScript', async () => {
    setupTransaction();

    const pending: Partial<ToolsMigration>[] = [
      {
        id: 'mig-null',
        name: 'no_script_migration',
        executionOrder: 1,
        upScript: null as unknown as string,
        isActive: true,
        isExecuted: false,
      },
    ];

    getMigrationsService.main.mockResolvedValue(pending);

    await expect(
      handler.main({} as ToolsUpdateMigrationByIdInput, undefined, handlerMeta),
    ).rejects.toThrow(HttpException);

    const rejection = await handler
      .main({} as ToolsUpdateMigrationByIdInput, undefined, handlerMeta)
      .catch((e: unknown) => e);
    const ex = rejection as HttpException;
    expect((ex.getResponse() as Record<string, unknown>).translation).toBe(
      'tools.error.migrationUpScriptMissing',
    );
  });

  it('propagates errors from executeDdl as HttpException (all-or-nothing rollback, D4)', async () => {
    const pending: Partial<ToolsMigration>[] = [
      {
        id: 'bad-1',
        name: 'bad_migration',
        executionOrder: 1,
        upScript: 'INVALID SQL;',
        isActive: true,
        isExecuted: false,
      },
    ];

    getMigrationsService.main.mockResolvedValue(pending);
    executeMigrationService.executeDdl.mockRejectedValue(
      new HttpException({ translation: 'tools.error.migrationExecutionFailed' }, 422),
    );

    dbStub.transaction.mockImplementation(async (cb: (tx: any) => Promise<any>) =>
      cb({}).catch((e: unknown) => {
        throw e;
      }),
    );

    await expect(
      handler.main({} as ToolsUpdateMigrationByIdInput, undefined, handlerMeta),
    ).rejects.toThrow(HttpException);
  });
});
