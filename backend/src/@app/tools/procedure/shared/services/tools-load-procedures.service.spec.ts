import { ToolsDrizzleProcedureRepository } from '@app/tools/procedure/infrastructure/drizzle/tools-drizzle-procedure.repository';
import { Test } from '@nestjs/testing';
import { ToolsLoadProceduresService } from './tools-load-procedures.service';
import fs = require('fs');

// Targeted per-method spies (NOT jest.mock('node:fs') — that hoists above every import and
// auto-mocks the whole module, which also clobbers fs for transitive imports: the Drizzle
// repository barrel pulls in bcrypt's native loader, which needs a REAL fs.readdirSync to find
// its .node binding at import time. spyOn on the CJS `fs` module object (not the frozen
// `node:fs` ESM namespace) keeps every untouched export real and redefinable.
//
// Re-created in `beforeEach`, NOT at module scope: `restoreMocks` in the jest config restores
// every mock's ORIGINAL implementation before each test, which detaches a module-scope spy from
// `fs.readdirSync` after the first test — every later test then hits the REAL filesystem instead
// of the mock, and the assertions silently start reading this repo's actual procedure files.
let mockReaddir: jest.SpiedFunction<typeof fs.readdirSync>;
let mockReadFile: jest.SpiedFunction<typeof fs.readFileSync>;
let mockExists: jest.SpiedFunction<typeof fs.existsSync>;

describe('ToolsLoadProceduresService', () => {
  let service: ToolsLoadProceduresService;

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
        ToolsLoadProceduresService,
        {
          provide: ToolsDrizzleProcedureRepository,
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = moduleRef.get(ToolsLoadProceduresService);
  });

  const validSql =
    '-- @up\nCREATE OR REPLACE FUNCTION foo() RETURNS void AS $$ $$ LANGUAGE plpgsql;\n-- @down\nDROP FUNCTION IF EXISTS foo();\n';

  function mockFsForProcedures(procedures: Record<string, string[]>, fileContent = validSql): void {
    mockExists.mockReturnValue(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (mockReaddir as jest.MockedFunction<any>).mockImplementation((dirPath: unknown) => {
      const p = String(dirPath);
      const procedureNames = Object.keys(procedures);
      const trailingPart = procedureNames.find((name) => p.endsWith(name));
      if (trailingPart) {
        return procedures[trailingPart];
      }
      if (p.endsWith('procedures')) {
        return procedureNames;
      }
      return [];
    });
    // readFileSync is overloaded; cast the mock at the boundary so the string
    // return type matches the utf-8 overload without a value-level double-cast.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (mockReadFile as jest.MockedFunction<any>).mockReturnValue(fileContent);
  }

  describe('onApplicationBootstrap', () => {
    it('upserts one row per procedure+version from the SQL files', async () => {
      mockFsForProcedures({
        calc_total: ['1.sql', '2.sql'],
        audit_log: ['1.sql'],
      });
      mockRepository.insert.mockResolvedValue(undefined);

      await service.onApplicationBootstrap();

      // 3 rows total: calc_total v1, calc_total v2, audit_log v1
      expect(mockRepository.insert).toHaveBeenCalledTimes(1);
      const [rows, options] = mockRepository.insert.mock.calls[0];
      expect(rows).toHaveLength(3);
      expect(options.insertOptions).toMatchObject({
        conflictUpdateFields: expect.arrayContaining(['upScript', 'downScript']),
        conflictTarget: expect.arrayContaining(['name', 'version']),
      });
    });

    it('each built row includes name, version, upScript, downScript, and a valid type', async () => {
      // validSql has "CREATE OR REPLACE FUNCTION" in the @up body → type must be FUNCTION
      mockFsForProcedures({ calculate_order_total: ['1.sql'] });
      mockRepository.insert.mockResolvedValue(undefined);

      await service.onApplicationBootstrap();

      const rows: Array<Record<string, unknown>> = mockRepository.insert.mock.calls[0][0];
      expect(rows).toHaveLength(1);
      const row = rows[0];

      expect(row).toHaveProperty('name', 'calculate_order_total');
      expect(row).toHaveProperty('version', 1);
      expect(row).toHaveProperty('upScript');
      expect(row).toHaveProperty('downScript');
      expect(row.type).toBe('FUNCTION');
    });

    it('throws naming the file when the @up body has no CREATE keyword', async () => {
      const noCreateSql = '-- @up\nSELECT 1;\n-- @down\nDROP FUNCTION foo();\n';
      mockFsForProcedures({ bad_fn: ['1.sql'] }, noCreateSql);

      await expect(service.onApplicationBootstrap()).rejects.toThrow(
        /bad_fn.*1\.sql|1\.sql.*bad_fn/,
      );
    });

    it('is idempotent: calling twice upserts the same (name, version) keys both times', async () => {
      mockFsForProcedures({ my_fn: ['1.sql'] });
      mockRepository.insert.mockResolvedValue(undefined);

      await service.onApplicationBootstrap();
      await service.onApplicationBootstrap();

      expect(mockRepository.insert).toHaveBeenCalledTimes(2);
      const firstCallRows: Array<Record<string, unknown>> = mockRepository.insert.mock.calls[0][0];
      const secondCallRows: Array<Record<string, unknown>> = mockRepository.insert.mock.calls[1][0];
      // UUIDs differ between runs; the upsert key (name+version) must be the same.
      expect(firstCallRows.map((r) => ({ name: r.name, version: r.version }))).toEqual(
        secondCallRows.map((r) => ({ name: r.name, version: r.version })),
      );
    });

    it('fails fast at boot when a SQL file is malformed (missing delimiter)', async () => {
      mockFsForProcedures({ bad_fn: ['1.sql'] }, 'no delimiters here');

      await expect(service.onApplicationBootstrap()).rejects.toThrow();
      expect(mockRepository.insert).not.toHaveBeenCalled();
    });

    it('error message names the offending file path', async () => {
      mockFsForProcedures({ broken: ['3.sql'] }, 'invalid content');

      await expect(service.onApplicationBootstrap()).rejects.toThrow(
        /broken.*3\.sql|3\.sql.*broken/,
      );
    });
  });
});
