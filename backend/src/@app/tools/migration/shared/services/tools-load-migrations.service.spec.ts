import type { MockedFunction } from 'vitest';
import { ToolsDrizzleMigrationRepository } from '@app/tools/migration/infrastructure/drizzle/tools-drizzle-migration.repository.js';
import { Test } from '@nestjs/testing';
import { ToolsLoadMigrationsService } from './tools-load-migrations.service.js';

// `vi.mock('node:fs', ...)`, not `vi.spyOn`: the production service imports
// `* as fs from 'node:fs'`, and Vitest's ESM namespace object for that import is frozen —
// `vi.spyOn(fs, 'readdirSync')` on it throws "Module namespace is not configurable in ESM"
// (measured). A `require('fs')` object is redefinable but is a DIFFERENT object identity
// from the `node:fs` namespace under Vitest, so spying on it never intercepts the service's
// own calls either (measured: both reference the same underlying function only until one is
// reassigned). `vi.mock` intercepts the specifier itself, so every importer of `node:fs` in
// this file's module graph — including the service under test — resolves to the SAME mocked
// module. The factory spreads the real module and wraps only the three functions this suite
// exercises, so bcrypt's native-binding lookup (a separate `require('fs')` call, untouched by
// mocking the `node:fs` specifier) and every other fs export stay real.
const { mockReaddir, mockReadFile, mockExists } = vi.hoisted(() => ({
  mockReaddir: vi.fn(),
  mockReadFile: vi.fn(),
  mockExists: vi.fn(),
}));

vi.mock('node:fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs')>();
  return {
    ...actual,
    readdirSync: mockReaddir,
    readFileSync: mockReadFile,
    existsSync: mockExists,
  };
});

describe('ToolsLoadMigrationsService', () => {
  let service: ToolsLoadMigrationsService;

  const mockRepository = {
    insert: vi.fn(),
  };

  beforeEach(async () => {
    // `restoreMocks` resets these to a blank implementation before each test; every test
    // (or its `mockFsForMigrations` helper) sets the implementation it needs immediately.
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
    (mockReaddir as MockedFunction<any>).mockImplementation((dirPath: unknown) => {
      const p = String(dirPath);
      if (p.endsWith('migrations')) {
        return sqlFiles;
      }
      return [];
    });
    // readFileSync is overloaded; cast the mock at the boundary so the string
    // return type matches the utf-8 overload without a value-level double-cast.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (mockReadFile as MockedFunction<any>).mockImplementation((filePath: unknown) => {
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
