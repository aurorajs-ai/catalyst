import { ToolsDrizzleMigrationRepository } from '@app/tools/migration/infrastructure/drizzle/tools-drizzle-migration.repository';
import { Test } from '@nestjs/testing';
import { ToolsLoadMigrationsService } from './tools-load-migrations.service';
import fs = require('fs');

// Targeted per-method spies (NOT jest.mock('node:fs') — that hoists above every import and
// auto-mocks the whole module, which also clobbers fs for transitive imports: the Drizzle
// repository barrel pulls in bcrypt's native loader, which needs a REAL fs.readdirSync to find
// its .node binding at import time). spyOn on the CJS `fs` module object (not the frozen
// `node:fs` ESM namespace) keeps every untouched export real and redefinable.
//
// Re-created in `beforeEach`, NOT at module scope: `restoreMocks` in the jest config restores
// every mock's ORIGINAL implementation before each test, which detaches a module-scope spy from
// `fs.readdirSync` after the first test — every later test then hits the REAL filesystem instead
// of the mock, and the assertions silently start reading this repo's actual migration files.
let mockReaddir: jest.SpiedFunction<typeof fs.readdirSync>;
let mockReadFile: jest.SpiedFunction<typeof fs.readFileSync>;
let mockExists: jest.SpiedFunction<typeof fs.existsSync>;

describe('ToolsLoadMigrationsService', () => {
  let service: ToolsLoadMigrationsService;

  const mockRepository = {
    insert: jest.fn(),
  };

  beforeEach(async () => {
    mockReaddir = jest.spyOn(fs, 'readdirSync');
    mockReadFile = jest.spyOn(fs, 'readFileSync');
    mockExists = jest.spyOn(fs, 'existsSync');
    // `restoreMocks` only restores spies created with jest.spyOn(); it does NOT clear a plain
    // jest.fn() like mockRepository.insert (which is created once, above, not per test), so its
    // call history must still be cleared explicitly.
    mockRepository.insert.mockClear();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsLoadMigrationsService,
        {
          provide: ToolsDrizzleMigrationRepository,
          useValue: mockRepository,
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
      mockRepository.insert.mockResolvedValue(undefined);

      await service.onApplicationBootstrap();

      expect(mockRepository.insert).toHaveBeenCalledTimes(1);
      const [rows, options] = mockRepository.insert.mock.calls[0];
      expect(rows).toHaveLength(2);
      expect(options.insertOptions).toMatchObject({
        conflictUpdateFields: expect.arrayContaining([
          'upScript',
          'downScript',
          'executionOrder',
          'updatedAt',
        ]),
        conflictTarget: ['name'],
      });

      // executionOrder derived from NNN prefix
      const row0 = rows.find((r: Record<string, unknown>) => r.name === 'create_users');
      const row1 = rows.find((r: Record<string, unknown>) => r.name === 'add_phone');
      expect(row0?.executionOrder).toBe(1);
      expect(row1?.executionOrder).toBe(2);
    });

    it('derives name from the slug (everything after the NNN_ prefix, without .sql)', async () => {
      mockFsForMigrations(['0001_create_users_table.sql']);
      mockRepository.insert.mockResolvedValue(undefined);

      await service.onApplicationBootstrap();

      const rows: Array<Record<string, unknown>> = mockRepository.insert.mock.calls[0][0];
      expect(rows[0]).toHaveProperty('name', 'create_users_table');
    });

    it('upserts by natural key "name" — NOT by UUID', async () => {
      mockFsForMigrations(['0001_create_users.sql']);
      mockRepository.insert.mockResolvedValue(undefined);

      await service.onApplicationBootstrap();

      const [, options] = mockRepository.insert.mock.calls[0];
      // MUST use name as conflict key — no hardcoded UUID
      expect(options.insertOptions.conflictTarget).toEqual(['name']);
      expect(options.insertOptions.conflictTarget).not.toContain('id');
    });

    it('registers rows with isActive:false and isExecuted:false (D6)', async () => {
      mockFsForMigrations(['0001_create_users.sql']);
      mockRepository.insert.mockResolvedValue(undefined);

      await service.onApplicationBootstrap();

      const rows: Array<Record<string, unknown>> = mockRepository.insert.mock.calls[0][0];
      expect(rows[0]).toHaveProperty('isActive', false);
      expect(rows[0]).toHaveProperty('isExecuted', false);
    });

    it('is idempotent: two runs produce the same name/executionOrder keys both times', async () => {
      mockFsForMigrations(['0001_my_migration.sql']);
      mockRepository.insert.mockResolvedValue(undefined);

      await service.onApplicationBootstrap();
      await service.onApplicationBootstrap();

      expect(mockRepository.insert).toHaveBeenCalledTimes(2);
      const firstCallRows: Array<Record<string, unknown>> = mockRepository.insert.mock.calls[0][0];
      const secondCallRows: Array<Record<string, unknown>> = mockRepository.insert.mock.calls[1][0];
      // UUIDs differ between runs; the upsert key (name) and executionOrder must be the same.
      expect(
        firstCallRows.map((r) => ({ name: r.name, executionOrder: r.executionOrder })),
      ).toEqual(secondCallRows.map((r) => ({ name: r.name, executionOrder: r.executionOrder })));
    });

    it('fails fast at boot when a SQL file is malformed (missing delimiter)', async () => {
      mockFsForMigrations(['0001_bad.sql'], { '0001_bad.sql': 'no delimiters here' });

      await expect(service.onApplicationBootstrap()).rejects.toThrow();
      expect(mockRepository.insert).not.toHaveBeenCalled();
    });

    it('error message names the offending file path', async () => {
      mockFsForMigrations(['0003_broken.sql'], { '0003_broken.sql': 'invalid content' });

      await expect(service.onApplicationBootstrap()).rejects.toThrow(/0003_broken\.sql/);
    });

    it('does nothing when the migrations directory does not exist', async () => {
      mockExists.mockReturnValue(false);

      await service.onApplicationBootstrap();

      expect(mockRepository.insert).not.toHaveBeenCalled();
    });

    it('fails fast when a SQL file has a non-numeric prefix (e.g. "create_users.sql")', async () => {
      mockFsForMigrations(['create_users.sql']);

      await expect(service.onApplicationBootstrap()).rejects.toThrow(
        /create_users\.sql.*numeric prefix/i,
      );
      expect(mockRepository.insert).not.toHaveBeenCalled();
    });

    it('error message names the offending file path for non-numeric prefix', async () => {
      mockFsForMigrations(['bad_prefix_file.sql']);

      await expect(service.onApplicationBootstrap()).rejects.toThrow(/bad_prefix_file\.sql/);
    });

    it('skips non-SQL files in the migrations directory', async () => {
      mockFsForMigrations(['0001_valid.sql', 'README.md', '.gitkeep']);
      mockRepository.insert.mockResolvedValue(undefined);

      await service.onApplicationBootstrap();

      const rows: Array<Record<string, unknown>> = mockRepository.insert.mock.calls[0][0];
      // Only the .sql file should produce a row
      expect(rows).toHaveLength(1);
      expect(rows[0]).toHaveProperty('name', 'valid');
    });
  });
});
