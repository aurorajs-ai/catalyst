// SYNTHESIZED — TDD spec for ToolsDownScriptProcedureHandler.
import { ToolsProcedureTypeEnum, ToolsUpdateProcedureByIdInput } from '@api/graphql';
import { ToolsFindProcedureByIdService } from '@app/tools/procedure';
import { ToolsProcedureModel } from '@app/tools/procedure/infrastructure/sequelize/tools-sequelize-procedure.model';
import { ToolsExecuteProcedureService } from '@app/tools/procedure/shared/services';
import { HttpException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/sequelize';
import { Test } from '@nestjs/testing';
import { ToolsDownScriptProcedureHandler } from './tools-down-script-procedure.handler';

describe('ToolsDownScriptProcedureHandler', () => {
  let handler: ToolsDownScriptProcedureHandler;

  const findProcedureByIdService = { main: jest.fn() };
  const executeProcedureService = { executeDdl: jest.fn() };
  const procedureModelStub = { findOne: jest.fn() };

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsDownScriptProcedureHandler,
        { provide: ToolsFindProcedureByIdService, useValue: findProcedureByIdService },
        { provide: ToolsExecuteProcedureService, useValue: executeProcedureService },
        { provide: getModelToken(ToolsProcedureModel), useValue: procedureModelStub },
      ],
    }).compile();

    handler = moduleRef.get(ToolsDownScriptProcedureHandler);
  });

  it('looks up by the exact payload.id — asserts correct find call', async () => {
    const payload: ToolsUpdateProcedureByIdInput = { id: 'uuid-proc' };
    const procedure = {
      id: 'uuid-proc',
      name: 'foo',
      type: ToolsProcedureTypeEnum.FUNCTION,
      version: 1,
      downScript: 'DROP FUNCTION IF EXISTS foo();',
    };
    findProcedureByIdService.main.mockResolvedValue(procedure);
    procedureModelStub.findOne.mockResolvedValue({
      update: jest.fn().mockResolvedValue(undefined),
    });
    executeProcedureService.executeDdl.mockResolvedValue(undefined);

    await handler.main(payload, undefined, handlerMeta);

    // Must call findById with the raw id string, NOT a {column,operator,value} QueryStatement
    expect(findProcedureByIdService.main).toHaveBeenCalledWith('uuid-proc', undefined, handlerMeta);
  });

  it('drops the procedure and clears execution state but does NOT touch isActive', async () => {
    // isActive is user-controlled opt-in (for run-all); uninstall manages execution state only.
    const payload: ToolsUpdateProcedureByIdInput = { id: 'uuid-proc' };
    const procedure = {
      id: 'uuid-ver',
      name: 'calculate_order_total',
      type: ToolsProcedureTypeEnum.FUNCTION,
      version: 3,
      downScript: 'DROP FUNCTION IF EXISTS calculate_order_total();',
      isActive: true,
      isExecuted: true,
    };
    const modelInstance = { update: jest.fn().mockResolvedValue(undefined) };

    findProcedureByIdService.main.mockResolvedValue(procedure);
    procedureModelStub.findOne.mockResolvedValue(modelInstance);
    executeProcedureService.executeDdl.mockResolvedValue(undefined);

    const result = await handler.main(payload, undefined, handlerMeta);

    expect(result).toBe(true);

    const [callArg] = executeProcedureService.executeDdl.mock.calls[0] as [
      { flagUpdates: Record<string, unknown> },
    ];

    // Execution state flags MUST be cleared
    expect(callArg.flagUpdates).toMatchObject({
      isExecuted: false,
      isUpdated: false,
      executedAt: null,
      checkedAt: null,
      hash: null,
    });

    // isActive MUST NOT be in flagUpdates — it is user-controlled, not deployment state
    expect(callArg.flagUpdates).not.toHaveProperty('isActive');
  });

  it('throws NotFoundException when procedure is not found', async () => {
    const payload: ToolsUpdateProcedureByIdInput = { id: 'missing' };
    findProcedureByIdService.main.mockResolvedValue(null);

    await expect(handler.main(payload, undefined, handlerMeta)).rejects.toThrow(NotFoundException);
  });

  it('throws HttpException when downScript is missing', async () => {
    const payload: ToolsUpdateProcedureByIdInput = { id: 'uuid-proc' };
    findProcedureByIdService.main.mockResolvedValue({
      id: 'uuid-ver',
      name: 'no_down',
      type: ToolsProcedureTypeEnum.FUNCTION,
      version: 1,
      downScript: null,
    });
    procedureModelStub.findOne.mockResolvedValue({ update: jest.fn() });

    await expect(handler.main(payload, undefined, handlerMeta)).rejects.toThrow(HttpException);
  });

  it('bubbles execution errors from ToolsExecuteProcedureService', async () => {
    const payload: ToolsUpdateProcedureByIdInput = { id: 'uuid-proc' };
    findProcedureByIdService.main.mockResolvedValue({
      id: 'uuid-ver',
      name: 'bad_fn',
      type: ToolsProcedureTypeEnum.FUNCTION,
      version: 1,
      downScript: 'DROP FUNCTION IF EXISTS bad_fn();',
    });
    procedureModelStub.findOne.mockResolvedValue({ update: jest.fn() });
    executeProcedureService.executeDdl.mockRejectedValue(
      new HttpException({ translation: 'tools.error.ddlExecutionFailed' }, 422),
    );

    await expect(handler.main(payload, undefined, handlerMeta)).rejects.toThrow(HttpException);
  });
});
