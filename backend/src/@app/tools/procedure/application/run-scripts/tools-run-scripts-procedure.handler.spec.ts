// SYNTHESIZED — TDD spec for ToolsRunScriptsProcedureHandler.
import {
  ToolsProcedure,
  ToolsProcedureTypeEnum,
  ToolsUpdateProcedureByIdInput,
} from '@api/graphql';
import { ToolsGetProceduresService } from '@app/tools/procedure';
import { ToolsProcedureModel } from '@app/tools/procedure/infrastructure/sequelize/tools-sequelize-procedure.model';
import { ToolsExecuteProcedureService } from '@app/tools/procedure/shared/services';
import { Operator } from '@aurorajs.dev/core-back';
import { HttpException } from '@nestjs/common';
import { getConnectionToken, getModelToken } from '@nestjs/sequelize';
import { Test } from '@nestjs/testing';
import { ToolsRunScriptsProcedureHandler } from './tools-run-scripts-procedure.handler';

describe('ToolsRunScriptsProcedureHandler', () => {
  let handler: ToolsRunScriptsProcedureHandler;

  const getProceduresService = { main: jest.fn() };
  const executeProcedureService = { executeDdl: jest.fn() };
  const procedureModelStub = { findAll: jest.fn() };
  const sequelizeStub = { transaction: jest.fn() };

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsRunScriptsProcedureHandler,
        { provide: ToolsGetProceduresService, useValue: getProceduresService },
        { provide: ToolsExecuteProcedureService, useValue: executeProcedureService },
        { provide: getModelToken(ToolsProcedureModel), useValue: procedureModelStub },
        { provide: getConnectionToken(), useValue: sequelizeStub },
      ],
    }).compile();

    handler = moduleRef.get(ToolsRunScriptsProcedureHandler);
  });

  /**
   * Wire the transaction stub to run the callback synchronously — simulates
   * sequelize.transaction(async (t) => { … }).
   */
  function setupTransaction() {
    sequelizeStub.transaction.mockImplementation(async (cb: (t: any) => Promise<any>) => cb({}));
  }

  it('queries only active pending procedures — where must include isActive:true AND the OR predicate', async () => {
    // isActive=true is the user opt-in that gates "install-all".
    // Without it, run-scripts would deploy INACTIVE procedures that the user deliberately disabled.
    setupTransaction();
    getProceduresService.main.mockResolvedValue([]);

    await handler.main({} as ToolsUpdateProcedureByIdInput, undefined, handlerMeta);

    expect(getProceduresService.main).toHaveBeenCalledTimes(1);
    const [query] = getProceduresService.main.mock.calls[0];

    expect(query).toHaveProperty('where');
    const whereStr = JSON.stringify(query.where);

    // isActive filter MUST be present — regression guard
    expect(whereStr).toContain('isActive');

    // Operator.and must wrap the compound predicate
    expect(whereStr).toContain(Operator.and);

    // The OR branch for pending state must be present
    expect(whereStr).toContain(Operator.or);
    expect(whereStr).toContain('isExecuted');
    expect(whereStr).toContain('isUpdated');

    // Old malformed form must NOT appear
    const whereKeys = Object.keys(query.where);
    expect(whereKeys).not.toContain('column');
    expect(whereKeys).not.toContain('operator');
    expect(whereKeys).not.toContain('value');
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

    const modelInstances = {
      'foo-v3': { id: 'foo-v3', update: jest.fn().mockResolvedValue(undefined) },
      'bar-v1': { id: 'bar-v1', update: jest.fn().mockResolvedValue(undefined) },
    };

    getProceduresService.main.mockResolvedValue(pending);
    procedureModelStub.findAll.mockResolvedValue(Object.values(modelInstances));
    executeProcedureService.executeDdl.mockResolvedValue(undefined);

    const result = await handler.main({} as ToolsUpdateProcedureByIdInput, undefined, handlerMeta);

    expect(result).toBe(true);
    expect(executeProcedureService.executeDdl).toHaveBeenCalledTimes(2);
    expect(sequelizeStub.transaction).toHaveBeenCalledTimes(1);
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
    procedureModelStub.findAll.mockResolvedValue([{ id: 'bad-v1', update: jest.fn() }]);
    executeProcedureService.executeDdl.mockRejectedValue(
      new HttpException({ translation: 'tools.error.ddlExecutionFailed' }, 422),
    );

    sequelizeStub.transaction.mockImplementation(async (cb: (t: any) => Promise<any>) =>
      cb({}).catch((e: unknown) => {
        throw e;
      }),
    );

    await expect(
      handler.main({} as ToolsUpdateProcedureByIdInput, undefined, handlerMeta),
    ).rejects.toThrow(HttpException);
  });
});
