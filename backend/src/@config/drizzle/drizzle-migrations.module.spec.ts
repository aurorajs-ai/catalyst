// TDD (harden-drizzle-migration-workflow, D4): DATABASE_MIGRATE_ON_BOOT gates
// `DrizzleMigrationsRunner.onModuleInit()`. `migrate()` is mocked so no real
// DB connection is exercised.
vi.mock('drizzle-orm/node-postgres/migrator', () => ({
  migrate: vi.fn().mockResolvedValue(undefined),
}));

import type { Mock } from 'vitest';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { DrizzleMigrationsRunner } from './drizzle-migrations.module.js';

const migrateMock = migrate as Mock;

describe('DrizzleMigrationsRunner', () => {
  const fakeDb = {};
  let configValues: Record<string, string | undefined>;
  const configService = {
    get: vi.fn((key: string) => configValues[key]),
  };

  const buildRunner = async (): Promise<DrizzleMigrationsRunner> => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        DrizzleMigrationsRunner,
        { provide: DRIZZLE_CONNECTION, useValue: fakeDb },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    return moduleRef.get(DrizzleMigrationsRunner);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    configValues = {};
  });

  it('migrates on boot when DATABASE_MIGRATE_ON_BOOT is absent (default, dev behavior preserved)', async () => {
    const runner = await buildRunner();

    await runner.onModuleInit();

    expect(migrateMock).toHaveBeenCalledTimes(1);
  });

  it('does NOT call migrate() and logs the skip when DATABASE_MIGRATE_ON_BOOT=false', async () => {
    configValues.DATABASE_MIGRATE_ON_BOOT = 'false';
    const logSpy = vi.spyOn(Logger.prototype, 'log');
    const runner = await buildRunner();

    await runner.onModuleInit();

    expect(migrateMock).not.toHaveBeenCalled();
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('DATABASE_MIGRATE_ON_BOOT'));
  });

  it('migrates on boot when DATABASE_MIGRATE_ON_BOOT=true', async () => {
    configValues.DATABASE_MIGRATE_ON_BOOT = 'true';
    const runner = await buildRunner();

    await runner.onModuleInit();

    expect(migrateMock).toHaveBeenCalledTimes(1);
  });

  it('does NOT call migrate() when DATABASE_MIGRATE_ON_BOOT=FALSE (case-insensitive)', async () => {
    configValues.DATABASE_MIGRATE_ON_BOOT = 'FALSE';
    const logSpy = vi.spyOn(Logger.prototype, 'log');
    const runner = await buildRunner();

    await runner.onModuleInit();

    expect(migrateMock).not.toHaveBeenCalled();
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('DATABASE_MIGRATE_ON_BOOT'));
  });

  it('does NOT call migrate() when DATABASE_MIGRATE_ON_BOOT=" false " (surrounding whitespace)', async () => {
    configValues.DATABASE_MIGRATE_ON_BOOT = ' false ';
    const logSpy = vi.spyOn(Logger.prototype, 'log');
    const runner = await buildRunner();

    await runner.onModuleInit();

    expect(migrateMock).not.toHaveBeenCalled();
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('DATABASE_MIGRATE_ON_BOOT'));
  });

  it('migrates on boot when DATABASE_MIGRATE_ON_BOOT="TRUE" (case-insensitive)', async () => {
    configValues.DATABASE_MIGRATE_ON_BOOT = 'TRUE';
    const runner = await buildRunner();

    await runner.onModuleInit();

    expect(migrateMock).toHaveBeenCalledTimes(1);
  });

  it('migrates on boot when DATABASE_MIGRATE_ON_BOOT=" true " (surrounding whitespace)', async () => {
    configValues.DATABASE_MIGRATE_ON_BOOT = ' true ';
    const runner = await buildRunner();

    await runner.onModuleInit();

    expect(migrateMock).toHaveBeenCalledTimes(1);
  });

  it('does NOT call migrate() and logs the skip when DATABASE_MIGRATE_ON_BOOT="0"', async () => {
    configValues.DATABASE_MIGRATE_ON_BOOT = '0';
    const logSpy = vi.spyOn(Logger.prototype, 'log');
    const runner = await buildRunner();

    await runner.onModuleInit();

    expect(migrateMock).not.toHaveBeenCalled();
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('DATABASE_MIGRATE_ON_BOOT'));
  });

  it('does NOT call migrate() and logs the raw value when DATABASE_MIGRATE_ON_BOOT holds an unrecognized value (typo)', async () => {
    configValues.DATABASE_MIGRATE_ON_BOOT = 'yes';
    const logSpy = vi.spyOn(Logger.prototype, 'log');
    const runner = await buildRunner();

    await runner.onModuleInit();

    expect(migrateMock).not.toHaveBeenCalled();
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('yes'));
  });

  it('resolves the default journal location (no schema/table override) when the D9 vars are absent', async () => {
    const runner = await buildRunner();

    await runner.onModuleInit();

    const [, migrationConfig] = migrateMock.mock.calls[0];
    expect(migrationConfig.migrationsSchema).toBeUndefined();
    expect(migrationConfig.migrationsTable).toBeUndefined();
  });

  it('passes DATABASE_MIGRATIONS_SCHEMA/_TABLE through to migrate() (D9)', async () => {
    configValues.DATABASE_MIGRATIONS_SCHEMA = 'public';
    configValues.DATABASE_MIGRATIONS_TABLE = 'x';
    const runner = await buildRunner();

    await runner.onModuleInit();

    const [, migrationConfig] = migrateMock.mock.calls[0];
    expect(migrationConfig.migrationsSchema).toBe('public');
    expect(migrationConfig.migrationsTable).toBe('x');
  });
});
