// SYNTHESIZED — TDD spec for ToolsRunScriptsProcedureHandler (Drizzle port, F3).
import {
  ToolsProcedure,
  ToolsProcedureTypeEnum,
  ToolsUpdateProcedureByIdInput,
} from '@api/graphql.js';
import { ToolsGetProceduresService } from '@app/tools/procedure/index.js';
import { ToolsExecuteProcedureService } from '@app/tools/procedure/shared/services/index.js';
import { QueryDslValidator, DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { HttpException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ToolsRunScriptsProcedureHandler } from './tools-run-scripts-procedure.handler.js';

describe('ToolsRunScriptsProcedureHandler', () => {
  let handler: ToolsRunScriptsProcedureHandler;

  const getProceduresService = { main: vi.fn() };
  const executeProcedureService = { executeDdl: vi.fn() };
  const dbStub = { transaction: vi.fn() };

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsRunScriptsProcedureHandler,
        { provide: ToolsGetProceduresService, useValue: getProceduresService },
        { provide: ToolsExecuteProcedureService, useValue: executeProcedureService },
        { provide: DRIZZLE_CONNECTION, useValue: dbStub },
      ],
    }).compile();

    handler = moduleRef.get(ToolsRunScriptsProcedureHandler);
  });

  /**
   * Wire the transaction stub to run the callback synchronously — simulates
   * db.transaction(async (tx) => { … }).
   */
  function setupTransaction() {
    dbStub.transaction.mockImplementation(async (cb: (tx: any) => Promise<any>) => cb({}));
  }

  it('queries only active pending procedures — where must include isActive:true AND the OR predicate (canonical Aurora Query DSL)', async () => {
    // isActive=true is the user opt-in that gates "install-all".
    // Without it, run-scripts would deploy INACTIVE procedures that the user deliberately disabled.
    // Canonical Aurora Query DSL: `and`/`or` as plain string keys (never `[Operator.and]`
    // computed brackets), every comparison as an operator OBJECT (`{ eq: value }`).
    setupTransaction();
    getProceduresService.main.mockResolvedValue([]);

    await handler.main({} as ToolsUpdateProcedureByIdInput, undefined, handlerMeta);

    expect(getProceduresService.main).toHaveBeenCalledTimes(1);
    const [query] = getProceduresService.main.mock.calls[0];

    expect(query).toHaveProperty('where');
    expect(query.where).toEqual({
      and: [
        { isActive: { eq: true } },
        { or: [{ isExecuted: { eq: false } }, { isUpdated: { eq: true } }] },
      ],
    });

    // ORDER must be the canonical array-of-objects form.
    expect(query.order).toEqual([
      { field: 'name', dir: 'asc' },
      { field: 'version', dir: 'desc' },
    ]);

    // ANTI-THEATER: feed the exact shape through the REAL validator — a mock-shape
    // assertion alone would happily pass even against the legacy/broken shape.
    expect(() => QueryDslValidator.validate(query)).not.toThrow();
  });

  it('deploys the highest version per procedure name in one transaction and returns true', async () => {
    setupTransaction();

    // Two procedures: foo@v3 (pending) and bar@v1 (pending).
    const pending: Partial<ToolsProcedure>[] = [
      {
        id: 'foo-v3',
        name: 'foo',
        type: ToolsProcedureTypeEnum.FUNCTION,
        version: 3,
        upScript: 'CREATE OR REPLACE FUNCTION foo() ...',
        isActive: true,
        isExecuted: false,
        isUpdated: false,
      },
      {
        id: 'bar-v1',
        name: 'bar',
        type: ToolsProcedureTypeEnum.FUNCTION,
        version: 1,
        upScript: 'CREATE OR REPLACE FUNCTION bar() ...',
        isActive: true,
        isExecuted: false,
        isUpdated: false,
      },
    ];

    getProceduresService.main.mockResolvedValue(pending);
    executeProcedureService.executeDdl.mockResolvedValue(undefined);

    const result = await handler.main({} as ToolsUpdateProcedureByIdInput, undefined, handlerMeta);

    expect(result).toBe(true);
    expect(executeProcedureService.executeDdl).toHaveBeenCalledTimes(2);
    expect(dbStub.transaction).toHaveBeenCalledTimes(1);
  });

  it('returns true with no deployments when there are no pending procedures', async () => {
    setupTransaction();
    getProceduresService.main.mockResolvedValue([]);

    const result = await handler.main({} as ToolsUpdateProcedureByIdInput, undefined, handlerMeta);

    expect(result).toBe(true);
    expect(executeProcedureService.executeDdl).not.toHaveBeenCalled();
  });

  it('propagates errors from executeDdl as HttpException (all-or-nothing rollback)', async () => {
    const pending: Partial<ToolsProcedure>[] = [
      {
        id: 'bad-v1',
        name: 'bad_fn',
        type: ToolsProcedureTypeEnum.FUNCTION,
        version: 1,
        upScript: 'CREATE OR REPLACE FUNCTION bad_fn() ...',
        isActive: true,
        isExecuted: false,
        isUpdated: false,
      },
    ];

    getProceduresService.main.mockResolvedValue(pending);
    executeProcedureService.executeDdl.mockRejectedValue(
      new HttpException({ translation: 'tools.error.ddlExecutionFailed' }, 422),
    );

    dbStub.transaction.mockImplementation(async (cb: (tx: any) => Promise<any>) =>
      cb({}).catch((e: unknown) => {
        throw e;
      }),
    );

    await expect(
      handler.main({} as ToolsUpdateProcedureByIdInput, undefined, handlerMeta),
    ).rejects.toThrow(HttpException);
  });
});
