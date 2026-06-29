// SYNTHESIZED — TDD spec for ToolsUpScriptMigrationHandler.
import { ToolsMigration, ToolsUpdateMigrationByIdInput } from '@api/graphql';
import { ToolsFindMigrationByIdService } from '@app/tools/migration';
import { ToolsMigrationModel } from '@app/tools/migration/infrastructure/sequelize/tools-sequelize-migration.model';
import { ToolsExecuteMigrationService } from '@app/tools/migration/shared/services';
import { HttpException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/sequelize';
import { Test } from '@nestjs/testing';
import { ToolsUpScriptMigrationHandler } from './tools-up-script-migration.handler';

describe('ToolsUpScriptMigrationHandler', () => {
  let handler: ToolsUpScriptMigrationHandler;

  const findMigrationByIdService = { main: jest.fn() };
  const executeMigrationService = { executeDdl: jest.fn() };
  const migrationModelStub = { findOne: jest.fn() };

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsUpScriptMigrationHandler,
        { provide: ToolsFindMigrationByIdService, useValue: findMigrationByIdService },
        { provide: ToolsExecuteMigrationService, useValue: executeMigrationService },
        { provide: getModelToken(ToolsMigrationModel), useValue: migrationModelStub },
      ],
    }).compile();

    handler = moduleRef.get(ToolsUpScriptMigrationHandler);
  });

  it('looks up the migration by the exact payload.id', async () => {
    const payload: ToolsUpdateMigrationByIdInput = { id: 'uuid-mig' };
    const migration: Partial<ToolsMigration> = {
      id: 'uuid-mig',
      name: 'add_phone',
      upScript: 'ALTER TABLE "User" ADD COLUMN "phone" varchar(32);',
    };
    findMigrationByIdService.main.mockResolvedValue(migration);
    migrationModelStub.findOne.mockResolvedValue({ update: jest.fn() });
    executeMigrationService.executeDdl.mockResolvedValue(undefined);

    await handler.main(payload, undefined, handlerMeta);

    expect(findMigrationByIdService.main).toHaveBeenCalledWith('uuid-mig', undefined, handlerMeta);
  });

  it('deploys the up-script, sets isExecuted=true and executedAt, does NOT touch isActive', async () => {
    const payload: ToolsUpdateMigrationByIdInput = { id: 'uuid-mig' };
    const migration: Partial<ToolsMigration> = {
      id: 'uuid-mig',
      name: 'add_phone',
      upScript: 'ALTER TABLE "User" ADD COLUMN "phone" varchar(32);',
      isActive: false,
      isExecuted: false,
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

    // isExecuted=true and executedAt MUST be set
    expect(callArg.flagUpdates).toMatchObject({ isExecuted: true });
    expect(callArg.flagUpdates).toHaveProperty('executedAt');

    // isActive MUST NOT be in flagUpdates — user-controlled, not install state (D5)
    expect(callArg.flagUpdates).not.toHaveProperty('isActive');
  });

  it('throws NotFoundException when no migration exists for the given id', async () => {
    const payload: ToolsUpdateMigrationByIdInput = { id: 'missing' };
    findMigrationByIdService.main.mockResolvedValue(null);

    await expect(handler.main(payload, undefined, handlerMeta)).rejects.toThrow(NotFoundException);
  });

  it('throws HttpException when the upScript is missing or empty', async () => {
    const payload: ToolsUpdateMigrationByIdInput = { id: 'uuid-mig' };
    findMigrationByIdService.main.mockResolvedValue({
      id: 'uuid-mig',
      name: 'no_script',
      upScript: null,
    });
    migrationModelStub.findOne.mockResolvedValue({ update: jest.fn() });

    await expect(handler.main(payload, undefined, handlerMeta)).rejects.toThrow(HttpException);
  });

  it('bubbles execution errors from ToolsExecuteMigrationService as-is', async () => {
    const payload: ToolsUpdateMigrationByIdInput = { id: 'uuid-mig' };
    findMigrationByIdService.main.mockResolvedValue({
      id: 'uuid-mig',
      name: 'bad_migration',
      upScript: 'INVALID SQL;',
    });
    migrationModelStub.findOne.mockResolvedValue({ update: jest.fn() });
    executeMigrationService.executeDdl.mockRejectedValue(
      new HttpException({ translation: 'tools.error.migrationExecutionFailed' }, 422),
    );

    await expect(handler.main(payload, undefined, handlerMeta)).rejects.toThrow(HttpException);
  });
});
