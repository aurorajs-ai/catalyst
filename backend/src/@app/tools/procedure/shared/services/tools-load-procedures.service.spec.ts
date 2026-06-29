import { ToolsProcedureModel } from '@app/tools/procedure/infrastructure/sequelize/tools-sequelize-procedure.model';
import { getModelToken } from '@nestjs/sequelize';
import { Test } from '@nestjs/testing';
import * as fs from 'node:fs';
import { ToolsLoadProceduresService } from './tools-load-procedures.service';

// Mock node:fs at module level so properties are configurable before any import runs.
jest.mock('node:fs');

const mockReaddir = jest.mocked(fs.readdirSync);
const mockReadFile = jest.mocked(fs.readFileSync);
const mockExists = jest.mocked(fs.existsSync);

describe('ToolsLoadProceduresService', () => {
  let service: ToolsLoadProceduresService;

  const mockModel = {
    bulkCreate: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsLoadProceduresService,
        {
          provide: getModelToken(ToolsProcedureModel),
          useValue: mockModel,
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
      mockModel.bulkCreate.mockResolvedValue([]);

      await service.onApplicationBootstrap();

      // 3 rows total: calc_total v1, calc_total v2, audit_log v1
      expect(mockModel.bulkCreate).toHaveBeenCalledTimes(1);
      const [rows, options] = mockModel.bulkCreate.mock.calls[0];
      expect(rows).toHaveLength(3);
      expect(options).toMatchObject({
        updateOnDuplicate: expect.arrayContaining(['upScript', 'downScript']),
        conflictAttributes: expect.arrayContaining(['name', 'version']),
      });
    });

    it('each built row includes name, version, upScript, downScript, and a valid type', async () => {
      // validSql has "CREATE OR REPLACE FUNCTION" in the @up body → type must be FUNCTION
      mockFsForProcedures({ calculate_order_total: ['1.sql'] });
      mockModel.bulkCreate.mockResolvedValue([]);

      await service.onApplicationBootstrap();

      const rows: Array<Record<string, unknown>> = mockModel.bulkCreate.mock.calls[0][0];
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
      mockModel.bulkCreate.mockResolvedValue([]);

      await service.onApplicationBootstrap();
      await service.onApplicationBootstrap();

      expect(mockModel.bulkCreate).toHaveBeenCalledTimes(2);
      const firstCallRows: Array<Record<string, unknown>> = mockModel.bulkCreate.mock.calls[0][0];
      const secondCallRows: Array<Record<string, unknown>> = mockModel.bulkCreate.mock.calls[1][0];
      // UUIDs differ between runs; the upsert key (name+version) must be the same.
      expect(firstCallRows.map((r) => ({ name: r.name, version: r.version }))).toEqual(
        secondCallRows.map((r) => ({ name: r.name, version: r.version })),
      );
    });

    it('fails fast at boot when a SQL file is malformed (missing delimiter)', async () => {
      mockFsForProcedures({ bad_fn: ['1.sql'] }, 'no delimiters here');

      await expect(service.onApplicationBootstrap()).rejects.toThrow();
      expect(mockModel.bulkCreate).not.toHaveBeenCalled();
    });

    it('error message names the offending file path', async () => {
      mockFsForProcedures({ broken: ['3.sql'] }, 'invalid content');

      await expect(service.onApplicationBootstrap()).rejects.toThrow(
        /broken.*3\.sql|3\.sql.*broken/,
      );
    });
  });
});
