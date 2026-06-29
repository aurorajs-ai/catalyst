// SYNTHESIZED — TDD spec for ToolsRunScriptsMigrationHandler.
import { ToolsMigration, ToolsUpdateMigrationByIdInput } from '@api/graphql';
import { ToolsGetMigrationsService } from '@app/tools/migration';
import { ToolsMigrationModel } from '@app/tools/migration/infrastructure/sequelize/tools-sequelize-migration.model';
import { ToolsExecuteMigrationService } from '@app/tools/migration/shared/services';
import { Operator } from '@aurorajs.dev/core-back';
import { HttpException } from '@nestjs/common';
import { getConnectionToken, getModelToken } from '@nestjs/sequelize';
import { Test } from '@nestjs/testing';
import { ToolsRunScriptsMigrationHandler } from './tools-run-scripts-migration.handler';

describe('ToolsRunScriptsMigrationHandler', () => {
  let handler: ToolsRunScriptsMigrationHandler;

  const getMigrationsService = { main: jest.fn() };
  const executeMigrationService = { executeDdl: jest.fn() };
  const migrationModelStub = { findAll: jest.fn() };
  const sequelizeStub = { transaction: jest.fn() };

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsRunScriptsMigrationHandler,
        { provide: ToolsGetMigrationsService, useValue: getMigrationsService },
        { provide: ToolsExecuteMigrationService, useValue: executeMigrationService },
        { provide: getModelToken(ToolsMigrationModel), useValue: migrationModelStub },
        { provide: getConnectionToken(), useValue: sequelizeStub },
      ],
    }).compile();

    handler = moduleRef.get(ToolsRunScriptsMigrationHandler);
  });

  /**
   * Wire the transaction stub to run the callback synchronously.
   * Simulates sequelize.transaction(async (t) => { … }).
   */
  function setupTransaction() {
    sequelizeStub.transaction.mockImplementation(async (cb: (t: any) => Promise<any>) => cb({}));
  }

  it('queries WHERE isActive=true AND isExecuted=false ORDER BY executionOrder ASC using canonical Operator enum', async () => {
    // The canonical Aurora QueryStatement form must be used — no raw {id:[...]} object (D4).
    // The legacy version-gate (SUBSTRING(version FROM 2)) must NOT appear.
    setupTransaction();
    getMigrationsService.main.mockResolvedValue([]);

    await handler.main({} as ToolsUpdateMigrationByIdInput, undefined, handlerMeta);

    expect(getMigrationsService.main).toHaveBeenCalledTimes(1);
    const [query] = getMigrationsService.main.mock.calls[0];

    expect(query).toHaveProperty('where');
    const whereStr = JSON.stringify(query.where);

    // isActive filter MUST be present (run-scripts only deploys active migrations)
    expect(whereStr).toContain('isActive');

    // Operator.and must wrap the compound predicate (canonical form)
    expect(whereStr).toContain(Operator.and);

    // isExecuted=false filter MUST be present (only pending migrations)
    expect(whereStr).toContain('isExecuted');

    // Legacy malformed form must NOT appear
    const whereKeys = Object.keys(query.where);
    expect(whereKeys).not.toContain('column');
    expect(whereKeys).not.toContain('operator');
    expect(whereKeys).not.toContain('value');

    // ORDER must include executionOrder ASC — no version-based sorting (D2)
    const orderStr = JSON.stringify(query.order);
    expect(orderStr).toContain('executionOrder');
    expect(orderStr).not.toContain('version');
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

    const modelInstances = {
      'mig-1': { id: 'mig-1', update: jest.fn().mockResolvedValue(undefined) },
      'mig-2': { id: 'mig-2', update: jest.fn().mockResolvedValue(undefined) },
    };

    getMigrationsService.main.mockResolvedValue(pending);
    migrationModelStub.findAll.mockResolvedValue(Object.values(modelInstances));
    executeMigrationService.executeDdl.mockResolvedValue(undefined);

    const result = await handler.main({} as ToolsUpdateMigrationByIdInput, undefined, handlerMeta);

    expect(result).toBe(true);
    expect(executeMigrationService.executeDdl).toHaveBeenCalledTimes(2);
    // All DDL must run inside ONE transaction (all-or-nothing batch, D4)
    expect(sequelizeStub.transaction).toHaveBeenCalledTimes(1);
  });

  it('passes order:[["executionOrder","ASC"]] to getMigrationsService — removing the clause breaks this test', async () => {
    setupTransaction();

    // Feed migrations out of natural-id order so we can verify the handler
    // passes the correct ORDER BY clause to getMigrationsService.main.
    // Asserting the query argument directly means: deleting `order` from the
    // handler's QueryStatement is a breaking change that this test catches
    // immediately — no need to rely on mock sort side effects.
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

    const modelInstances = [
      { id: 'mig-a', update: jest.fn().mockResolvedValue(undefined) },
      { id: 'mig-b', update: jest.fn().mockResolvedValue(undefined) },
    ];

    getMigrationsService.main.mockResolvedValue(pendingOutOfOrder);
    migrationModelStub.findAll.mockResolvedValue(modelInstances);
    executeMigrationService.executeDdl.mockResolvedValue(undefined);

    await handler.main({} as ToolsUpdateMigrationByIdInput, undefined, handlerMeta);

    // Primary guard: the order clause passed to the service MUST be exactly
    // [['executionOrder', 'ASC']]. Removing or changing the clause in the
    // handler will make this assertion fail directly.
    const [query] = getMigrationsService.main.mock.calls[0];
    expect(query.order).toEqual([['executionOrder', 'ASC']]);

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
    migrationModelStub.findAll.mockResolvedValue([
      { id: 'mig-1', update: jest.fn().mockResolvedValue(undefined) },
    ]);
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
    migrationModelStub.findAll.mockResolvedValue([{ id: 'mig-null', update: jest.fn() }]);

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

  it('throws NotFoundException when the model row is missing for a pending migration', async () => {
    setupTransaction();

    const pending: Partial<ToolsMigration>[] = [
      {
        id: 'ghost-id',
        name: 'ghost_migration',
        executionOrder: 1,
        upScript: 'CREATE TABLE ghost (...);',
        isActive: true,
        isExecuted: false,
      },
    ];

    // findAll returns empty — no model row for the pending migration
    getMigrationsService.main.mockResolvedValue(pending);
    migrationModelStub.findAll.mockResolvedValue([]);

    const { NotFoundException: NF } = await import('@nestjs/common');
    await expect(
      handler.main({} as ToolsUpdateMigrationByIdInput, undefined, handlerMeta),
    ).rejects.toThrow(NF);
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
    migrationModelStub.findAll.mockResolvedValue([{ id: 'bad-1', update: jest.fn() }]);
    executeMigrationService.executeDdl.mockRejectedValue(
      new HttpException({ translation: 'tools.error.migrationExecutionFailed' }, 422),
    );

    sequelizeStub.transaction.mockImplementation(async (cb: (t: any) => Promise<any>) =>
      cb({}).catch((e: unknown) => {
        throw e;
      }),
    );

    await expect(
      handler.main({} as ToolsUpdateMigrationByIdInput, undefined, handlerMeta),
    ).rejects.toThrow(HttpException);
  });
});
