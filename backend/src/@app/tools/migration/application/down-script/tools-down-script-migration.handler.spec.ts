// SYNTHESIZED — TDD spec for ToolsDownScriptMigrationHandler.
import { ToolsMigration, ToolsUpdateMigrationByIdInput } from '@api/graphql';
import { ToolsFindMigrationByIdService } from '@app/tools/migration';
import { ToolsMigrationModel } from '@app/tools/migration/infrastructure/sequelize/tools-sequelize-migration.model';
import { ToolsExecuteMigrationService } from '@app/tools/migration/shared/services';
import { HttpException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/sequelize';
import { Test } from '@nestjs/testing';
import { ToolsDownScriptMigrationHandler } from './tools-down-script-migration.handler';

describe('ToolsDownScriptMigrationHandler', () => {
  let handler: ToolsDownScriptMigrationHandler;

  const findMigrationByIdService = { main: jest.fn() };
  const executeMigrationService = { executeDdl: jest.fn() };
  const migrationModelStub = { findOne: jest.fn() };

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsDownScriptMigrationHandler,
        { provide: ToolsFindMigrationByIdService, useValue: findMigrationByIdService },
        { provide: ToolsExecuteMigrationService, useValue: executeMigrationService },
        { provide: getModelToken(ToolsMigrationModel), useValue: migrationModelStub },
      ],
    }).compile();

    handler = moduleRef.get(ToolsDownScriptMigrationHandler);
  });

  it('looks up the migration by the exact payload.id', async () => {
    const payload: ToolsUpdateMigrationByIdInput = { id: 'uuid-mig' };
    const migration: Partial<ToolsMigration> = {
      id: 'uuid-mig',
      name: 'add_phone',
      downScript: 'ALTER TABLE "User" DROP COLUMN "phone";',
    };
    findMigrationByIdService.main.mockResolvedValue(migration);
    migrationModelStub.findOne.mockResolvedValue({ update: jest.fn() });
    executeMigrationService.executeDdl.mockResolvedValue(undefined);

    await handler.main(payload, undefined, handlerMeta);

    expect(findMigrationByIdService.main).toHaveBeenCalledWith('uuid-mig', undefined, handlerMeta);
  });

  it('reverts the down-script, sets isExecuted=false and executedAt=null, does NOT touch isActive', async () => {
    const payload: ToolsUpdateMigrationByIdInput = { id: 'uuid-mig' };
    const migration: Partial<ToolsMigration> = {
      id: 'uuid-mig',
      name: 'add_phone',
      downScript: 'ALTER TABLE "User" DROP COLUMN "phone";',
      isActive: true,
      isExecuted: true,
    };
    const modelInstance = { update: jest.fn().mockResolvedValue(undefined) };

    findMigrationByIdService.main.mockResolvedValue(migration);
    migrationModelStub.findOne.mockResolvedValue(modelInstance);
    executeMigrationService.executeDdl.mockResolvedValue(undefined);

    const result = await handler.main(payload, undefined, handlerMeta);

    expect(result).toBe(true);

    const [callArg] = executeMigrationService.executeDdl.mock.calls[0] as [
      { flagUpdates: Record<string, unknown> },
    ];

    // isExecuted=false and executedAt=null MUST be set (D5)
    expect(callArg.flagUpdates).toMatchObject({ isExecuted: false, executedAt: null });

    // isActive MUST NOT be in flagUpdates — user-controlled, not uninstall state (D5)
    expect(callArg.flagUpdates).not.toHaveProperty('isActive');
  });

  it('throws NotFoundException when no migration exists for the given id', async () => {
    const payload: ToolsUpdateMigrationByIdInput = { id: 'missing' };
    findMigrationByIdService.main.mockResolvedValue(null);

    await expect(handler.main(payload, undefined, handlerMeta)).rejects.toThrow(NotFoundException);
  });

  it('throws HttpException when the downScript is missing or empty', async () => {
    const payload: ToolsUpdateMigrationByIdInput = { id: 'uuid-mig' };
    findMigrationByIdService.main.mockResolvedValue({
      id: 'uuid-mig',
      name: 'no_script',
      downScript: null,
    });
    migrationModelStub.findOne.mockResolvedValue({ update: jest.fn() });

    await expect(handler.main(payload, undefined, handlerMeta)).rejects.toThrow(HttpException);
  });

  it('bubbles execution errors from ToolsExecuteMigrationService as-is', async () => {
    const payload: ToolsUpdateMigrationByIdInput = { id: 'uuid-mig' };
    findMigrationByIdService.main.mockResolvedValue({
      id: 'uuid-mig',
      name: 'bad_migration',
      downScript: 'INVALID SQL;',
    });
    migrationModelStub.findOne.mockResolvedValue({ update: jest.fn() });
    executeMigrationService.executeDdl.mockRejectedValue(
      new HttpException({ translation: 'tools.error.migrationExecutionFailed' }, 422),
    );

    await expect(handler.main(payload, undefined, handlerMeta)).rejects.toThrow(HttpException);
  });
});
