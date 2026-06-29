import { ToolsMigrationModel } from '@app/tools/migration/infrastructure/sequelize/tools-sequelize-migration.model';
import { getModelToken } from '@nestjs/sequelize';
import { Test } from '@nestjs/testing';
import * as fs from 'node:fs';
import { ToolsLoadMigrationsService } from './tools-load-migrations.service';

// Mock node:fs at module level so properties are configurable before any import runs.
jest.mock('node:fs');

const mockReaddir = jest.mocked(fs.readdirSync);
const mockReadFile = jest.mocked(fs.readFileSync);
const mockExists = jest.mocked(fs.existsSync);

describe('ToolsLoadMigrationsService', () => {
  let service: ToolsLoadMigrationsService;

  const mockModel = {
    bulkCreate: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsLoadMigrationsService,
        {
          provide: getModelToken(ToolsMigrationModel),
          useValue: mockModel,
        },
      ],
    }).compile();

    service = moduleRef.get(ToolsLoadMigrationsService);
  });

  const validSql =
    '-- @up\nALTER TABLE "User" ADD COLUMN "phone" varchar(32);\n-- @down\nALTER TABLE "User" DROP COLUMN "phone";\n';

  /**
   * Sets up the fs mock for a flat migrations directory with the given files.
   * fileContentMap maps filename → content; defaults to validSql for unlisted files.
   */
  function mockFsForMigrations(
    sqlFiles: string[],
    fileContentMap: Record<string, string> = {},
  ): void {
    mockExists.mockReturnValue(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (mockReaddir as jest.MockedFunction<any>).mockImplementation((dirPath: unknown) => {
      const p = String(dirPath);
      if (p.endsWith('migrations')) {
        return sqlFiles;
      }
      return [];
    });
    // readFileSync is overloaded; cast the mock at the boundary so the string
    // return type matches the utf-8 overload without a value-level double-cast.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (mockReadFile as jest.MockedFunction<any>).mockImplementation((filePath: unknown) => {
      const p = String(filePath);
      const fileName = p.split('/').pop() ?? '';
      return fileContentMap[fileName] ?? validSql;
    });
  }

  describe('onApplicationBootstrap', () => {
    it('upserts one row per SQL file, deriving executionOrder from the NNN prefix', async () => {
      mockFsForMigrations(['0001_create_users.sql', '0002_add_phone.sql']);
      mockModel.bulkCreate.mockResolvedValue([]);

      await service.onApplicationBootstrap();

      expect(mockModel.bulkCreate).toHaveBeenCalledTimes(1);
      const [rows, options] = mockModel.bulkCreate.mock.calls[0];
      expect(rows).toHaveLength(2);
      expect(options).toMatchObject({
        updateOnDuplicate: expect.arrayContaining([
          'upScript',
          'downScript',
          'executionOrder',
          'updatedAt',
        ]),
        conflictAttributes: ['name'],
      });

      // executionOrder derived from NNN prefix
      const row0 = rows.find((r: Record<string, unknown>) => r.name === 'create_users');
      const row1 = rows.find((r: Record<string, unknown>) => r.name === 'add_phone');
      expect(row0?.executionOrder).toBe(1);
      expect(row1?.executionOrder).toBe(2);
    });

    it('derives name from the slug (everything after the NNN_ prefix, without .sql)', async () => {
      mockFsForMigrations(['0001_create_users_table.sql']);
      mockModel.bulkCreate.mockResolvedValue([]);

      await service.onApplicationBootstrap();

      const rows: Array<Record<string, unknown>> = mockModel.bulkCreate.mock.calls[0][0];
      expect(rows[0]).toHaveProperty('name', 'create_users_table');
    });

    it('upserts by natural key "name" — NOT by UUID', async () => {
      mockFsForMigrations(['0001_create_users.sql']);
      mockModel.bulkCreate.mockResolvedValue([]);

      await service.onApplicationBootstrap();

      const [, options] = mockModel.bulkCreate.mock.calls[0];
      // MUST use name as conflict key — no hardcoded UUID
      expect(options.conflictAttributes).toEqual(['name']);
      expect(options.conflictAttributes).not.toContain('id');
    });

    it('registers rows with isActive:false and isExecuted:false (D6)', async () => {
      mockFsForMigrations(['0001_create_users.sql']);
      mockModel.bulkCreate.mockResolvedValue([]);

      await service.onApplicationBootstrap();

      const rows: Array<Record<string, unknown>> = mockModel.bulkCreate.mock.calls[0][0];
      expect(rows[0]).toHaveProperty('isActive', false);
      expect(rows[0]).toHaveProperty('isExecuted', false);
    });

    it('is idempotent: two runs produce the same name/executionOrder keys both times', async () => {
      mockFsForMigrations(['0001_my_migration.sql']);
      mockModel.bulkCreate.mockResolvedValue([]);

      await service.onApplicationBootstrap();
      await service.onApplicationBootstrap();

      expect(mockModel.bulkCreate).toHaveBeenCalledTimes(2);
      const firstCallRows: Array<Record<string, unknown>> = mockModel.bulkCreate.mock.calls[0][0];
      const secondCallRows: Array<Record<string, unknown>> = mockModel.bulkCreate.mock.calls[1][0];
      // UUIDs differ between runs; the upsert key (name) and executionOrder must be the same.
      expect(
        firstCallRows.map((r) => ({ name: r.name, executionOrder: r.executionOrder })),
      ).toEqual(secondCallRows.map((r) => ({ name: r.name, executionOrder: r.executionOrder })));
    });

    it('fails fast at boot when a SQL file is malformed (missing delimiter)', async () => {
      mockFsForMigrations(['0001_bad.sql'], { '0001_bad.sql': 'no delimiters here' });

      await expect(service.onApplicationBootstrap()).rejects.toThrow();
      expect(mockModel.bulkCreate).not.toHaveBeenCalled();
    });

    it('error message names the offending file path', async () => {
      mockFsForMigrations(['0003_broken.sql'], { '0003_broken.sql': 'invalid content' });

      await expect(service.onApplicationBootstrap()).rejects.toThrow(/0003_broken\.sql/);
    });

    it('does nothing when the migrations directory does not exist', async () => {
      mockExists.mockReturnValue(false);

      await service.onApplicationBootstrap();

      expect(mockModel.bulkCreate).not.toHaveBeenCalled();
    });

    it('fails fast when a SQL file has a non-numeric prefix (e.g. "create_users.sql")', async () => {
      mockFsForMigrations(['create_users.sql']);

      await expect(service.onApplicationBootstrap()).rejects.toThrow(
        /create_users\.sql.*numeric prefix/i,
      );
      expect(mockModel.bulkCreate).not.toHaveBeenCalled();
    });

    it('error message names the offending file path for non-numeric prefix', async () => {
      mockFsForMigrations(['bad_prefix_file.sql']);

      await expect(service.onApplicationBootstrap()).rejects.toThrow(/bad_prefix_file\.sql/);
    });

    it('skips non-SQL files in the migrations directory', async () => {
      mockFsForMigrations(['0001_valid.sql', 'README.md', '.gitkeep']);
      mockModel.bulkCreate.mockResolvedValue([]);

      await service.onApplicationBootstrap();

      const rows: Array<Record<string, unknown>> = mockModel.bulkCreate.mock.calls[0][0];
      // Only the .sql file should produce a row
      expect(rows).toHaveLength(1);
      expect(rows[0]).toHaveProperty('name', 'valid');
    });
  });
});
