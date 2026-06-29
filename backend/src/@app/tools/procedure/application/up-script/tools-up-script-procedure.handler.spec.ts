// SYNTHESIZED — TDD spec for ToolsUpScriptProcedureHandler.
import {
  ToolsProcedure,
  ToolsProcedureTypeEnum,
  ToolsUpdateProcedureByIdInput,
} from '@api/graphql';
import { ToolsFindProcedureByIdService } from '@app/tools/procedure';
import { ToolsProcedureModel } from '@app/tools/procedure/infrastructure/sequelize/tools-sequelize-procedure.model';
import { ToolsExecuteProcedureService } from '@app/tools/procedure/shared/services';
import { HttpException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/sequelize';
import { Test } from '@nestjs/testing';
import { ToolsUpScriptProcedureHandler } from './tools-up-script-procedure.handler';

describe('ToolsUpScriptProcedureHandler', () => {
  let handler: ToolsUpScriptProcedureHandler;

  const findProcedureByIdService = { main: jest.fn() };
  const executeProcedureService = { executeDdl: jest.fn() };
  const procedureModelStub = { findOne: jest.fn() };

  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsUpScriptProcedureHandler,
        { provide: ToolsFindProcedureByIdService, useValue: findProcedureByIdService },
        { provide: ToolsExecuteProcedureService, useValue: executeProcedureService },
        { provide: getModelToken(ToolsProcedureModel), useValue: procedureModelStub },
      ],
    }).compile();

    handler = moduleRef.get(ToolsUpScriptProcedureHandler);
  });

  it('looks up by the exact payload.id — asserts correct find call', async () => {
    const payload: ToolsUpdateProcedureByIdInput = { id: 'uuid-proc' };
    const procedure: Partial<ToolsProcedure> = {
      id: 'uuid-proc',
      name: 'foo',
      type: ToolsProcedureTypeEnum.FUNCTION,
      version: 1,
      upScript: 'CREATE OR REPLACE FUNCTION foo() ...',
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

  it('deploys the procedure and sets execution state but does NOT touch isActive', async () => {
    // isActive is user-controlled opt-in (for run-all); install manages execution state only.
    const payload: ToolsUpdateProcedureByIdInput = { id: 'uuid-proc' };

    const procedure: Partial<ToolsProcedure> = {
      id: 'uuid-ver',
      name: 'calculate_order_total',
      type: ToolsProcedureTypeEnum.FUNCTION,
      version: 3,
      upScript:
        'CREATE OR REPLACE FUNCTION calculate_order_total() RETURNS void AS $$ $$ LANGUAGE sql;',
      isActive: false,
      isExecuted: false,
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

    // Execution state flags MUST be set
    expect(callArg.flagUpdates).toMatchObject({ isExecuted: true, isUpdated: false });
    expect(callArg.flagUpdates).toHaveProperty('executedAt');

    // isActive MUST NOT be in flagUpdates — it is user-controlled, not install state
    expect(callArg.flagUpdates).not.toHaveProperty('isActive');
  });

  it('throws NotFoundException when no procedure rows exist for the given id', async () => {
    const payload: ToolsUpdateProcedureByIdInput = { id: 'missing' };
    findProcedureByIdService.main.mockResolvedValue(null);

    await expect(handler.main(payload, undefined, handlerMeta)).rejects.toThrow(NotFoundException);
  });

  it('throws HttpException when the upScript is missing', async () => {
    const payload: ToolsUpdateProcedureByIdInput = { id: 'uuid-proc' };
    findProcedureByIdService.main.mockResolvedValue({
      id: 'uuid-ver',
      name: 'no_script',
      type: ToolsProcedureTypeEnum.FUNCTION,
      version: 1,
      upScript: null,
    });
    procedureModelStub.findOne.mockResolvedValue({ update: jest.fn() });

    await expect(handler.main(payload, undefined, handlerMeta)).rejects.toThrow(HttpException);
  });

  it('bubbles execution errors from ToolsExecuteProcedureService as-is', async () => {
    const payload: ToolsUpdateProcedureByIdInput = { id: 'uuid-proc' };
    findProcedureByIdService.main.mockResolvedValue({
      id: 'uuid-ver',
      name: 'bad_fn',
      type: ToolsProcedureTypeEnum.FUNCTION,
      version: 1,
      upScript: 'CREATE OR REPLACE FUNCTION bad_fn() ...',
    });
    procedureModelStub.findOne.mockResolvedValue({ update: jest.fn() });
    executeProcedureService.executeDdl.mockRejectedValue(
      new HttpException({ translation: 'tools.error.ddlExecutionFailed' }, 422),
    );

    await expect(handler.main(payload, undefined, handlerMeta)).rejects.toThrow(HttpException);
  });
});
